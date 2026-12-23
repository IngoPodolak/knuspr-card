"""Tests mit erfundenen Daten; es wird nie eine echte Verbindung aufgebaut."""
import json
from unittest.mock import AsyncMock, patch

import pytest
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.knuspr.api import (
    KnusprAuthError, KnusprConnectionError, KnusprError, McpClient, ShopClient,
    image_url, normalize_card, normalize_delivery, sort_cards, normalize_checkout, normalize_order, normalize_slots, parse_rpc,
)
from custom_components.knuspr.const import BASE_URL, DOMAIN, MCP_URL
from custom_components.knuspr.shop import KnusprShop

LOGIN = f"{BASE_URL}/services/frontend-service/login"
CART = f"{BASE_URL}/services/frontend-service/v2/cart"
CREDS = {"email": "test@example.com", "password": "geheim"}


def card(pid=1, sale=None):
    return {
        "productId": pid, "name": f"Produkt {pid}", "textualAmount": "100 g", "unit": "kg",
        "image": {"path": f"https://cdn.knuspr.de/{pid}.jpg"}, "favorites": {"favorite": True},
        "countryOfOriginFlagIconPath": None,
        "badges": [{"position": "PRICE", "text": "-28 %", "textColor": "#1C2529", "backgroundColor": "red;x:1"}],
        "prices": {"originalPrice": 1.25, "salePrice": sale, "unitPrice": 8.9, "currency": "EUR",
                   "salePriceStyle": {"backgroundColor": "#FFE55A"} if sale else None},
        "stock": {"availabilityStatus": "AVAILABLE", "maxAvailableAmount": 50},
    }


def cart(quantity=0):
    items = {"1": {"productId": 1, "orderFieldId": 77, "productName": "Produkt 1", "quantity": quantity,
                   "price": round(0.89 * quantity, 2), "imgPath": "/images/1.jpg"}} if quantity else {}
    return {"status": 200, "data": {"items": items, "totalPrice": round(0.89 * quantity, 2), "minimalOrderPrice": 39}}


def test_card_sale_and_colors():
    result = normalize_card(card(sale=0.89))
    assert (result["price"], result["original_price"], result["unit_price"]) == (0.89, 1.25, 8.9)
    assert result["price_bg"] == "#FFE55A"
    assert result["badges"][0]["bg"] is None  # fremde Zeichen kommen nicht ins CSS
    plain = normalize_card(card())
    assert plain["price"] == 1.25 and plain["original_price"] is None


def test_image_url_only_https():
    assert image_url("/images/a.jpg") == "https://cdn.knuspr.de/images/a.jpg"
    assert image_url("//evil.example/a.jpg") is None
    assert image_url("javascript:alert(1)") is None


def test_slots():
    slot = {"timeWindow": "08:00 – 09:00 (8AM - 9AM)", "slotId": 5, "slotType": "VIRTUAL",
            "reservationEnabled": True, "price": {"amount": 0}, "capacityPercent": 45}
    full = {"timeWindow": "07:00 – 08:00 (7AM - 8AM)", "capacityPercent": "NO CAPACITY"}
    result = normalize_slots({"data": {"availabilityDays": {"date": "2030-01-01", "slots": {"8": [slot], "7": [full]}}}})
    assert [s["window"] for s in result["slots"]] == ["07:00 – 08:00", "08:00 – 09:00"]
    assert result["slots"][0]["available"] is False and result["slots"][1]["free"] == 45


def test_checkout_hides_contact():
    result = normalize_checkout({"sections": {"contactSection": {"phone": "+490000", "email": "x@example.com"}}})
    assert "+490000" not in json.dumps(result) and "x@example.com" not in json.dumps(result)


def test_order_claims():
    order = normalize_order({
        "id": 9, "state": "DELIVERED", "address": "Musterweg 1", "totalPrice": 5,
        "items": [{"id": 1, "name": "A", "quantity": 2}, {"id": 2, "name": "B", "amount": 3, "images": ["https://cdn.knuspr.de/2.jpg"]}],
        "warrantyInfo": {"warrantyActive": True, "enabledData": [{"inventoryId": 3, "productId": 1, "name": "A", "remainingPieces": 0}]},
    })
    assert "Musterweg" not in json.dumps(order)
    assert [i["quantity"] for i in order["items"]] == [2, 3]
    assert order["claims"][0]["enabled"] is False


def test_parse_rpc_sse():
    stream = 'event: message\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\n\ndata: {"jsonrpc":"2.0","id":4,"result":{"ok":1}}\n\n'
    assert parse_rpc("text/event-stream", stream, 4)["result"] == {"ok": 1}
    with pytest.raises(ValueError):
        parse_rpc("text/event-stream", "data: {}\n\n", 4)


def make_shop(session):
    return KnusprShop(ShopClient(session, **CREDS), McpClient(session, AsyncMock(return_value="t")))


async def test_relogin_after_401(hass, aioclient_mock):
    aioclient_mock.post(LOGIN, json={"status": 200, "data": {"user": {"id": 1}}})
    aioclient_mock.get(CART, status=401)
    client = ShopClient(async_get_clientsession(hass), **CREDS)
    with pytest.raises(KnusprConnectionError):
        await client.cart()
    assert [c[0] for c in aioclient_mock.mock_calls] == ["POST", "GET", "POST", "GET"]


async def test_login_rejected(hass, aioclient_mock):
    aioclient_mock.post(LOGIN, json={"status": 401})
    with pytest.raises(KnusprAuthError):
        await ShopClient(async_get_clientsession(hass), **CREDS).login()


async def test_quantity_uses_official_interface_and_fallback(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    shop.web.cards = AsyncMock(return_value=[normalize_card(card(sale=0.89))])
    from custom_components.knuspr.api import normalize_cart
    shop.web.cart = AsyncMock(side_effect=[normalize_cart(cart(2)), normalize_cart(cart(3))])
    shop.mcp.call = AsyncMock()
    result = await shop.run("set_quantity", {"product_id": 1, "quantity": 3})
    shop.mcp.call.assert_awaited_once_with("update_cart_item", {"product_id": 1, "quantity": 3})
    assert result["items"][0]["original_price"] == 3.75 and result["savings"] == 1.08

    # Schnittstelle fällt aus, hat aber schon gewirkt: Es darf nichts doppelt hinzukommen.
    shop.web.cart = AsyncMock(side_effect=[normalize_cart(cart(2)), normalize_cart(cart(3)), normalize_cart(cart(3))])
    shop.mcp.call = AsyncMock(side_effect=KnusprConnectionError("x"))
    shop.web.add = AsyncMock()
    await shop.run("set_quantity", {"product_id": 1, "quantity": 3})
    shop.web.add.assert_not_awaited()


async def test_protected_actions_need_confirmation(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    shop.mcp.call = AsyncMock(return_value={"status": "cancelled"})
    with pytest.raises(KnusprError):
        await shop.run("cancel_order", {"order_id": 1})
    shop.mcp.call.assert_not_awaited()
    assert await shop.run("cancel_order", {"order_id": 1, "confirm": True}) == {"status": "cancelled"}
    shop.mcp.call = AsyncMock(return_value={"status": "unknown"})
    with pytest.raises(KnusprError, match="nicht bestätigt"):
        await shop.run("cancel_order", {"order_id": 1, "confirm": True})


async def test_claim_needs_claim_id(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    data = {"order_id": 1, "reason": "bad_quality", "text": "matschig", "confirm": True,
            "items": [{"inventory_id": 3, "pieces": 1, "name": "Tomaten"}]}
    shop.mcp.call = AsyncMock(return_value={"message": "Frist abgelaufen"})
    with pytest.raises(KnusprError, match="Frist"):
        await shop.run("claim", dict(data))
    shop.mcp.call = AsyncMock(return_value={"claimId": 5, "creditsAmount": 2.49})
    assert (await shop.run("claim", dict(data)))["credits"] == 2.49
    assert shop.mcp.call.await_args.args[1]["commentary"].startswith("Bad quality: Tomaten")


async def test_checkout_link_must_be_knuspr(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    shop.mcp.call = AsyncMock(side_effect=[{"checkout_ready": True}, {"checkout_link": "https://www.knuspr.de.evil.example/"}])
    assert (await shop.run("checkout", {}))["link"] is None
    shop.mcp.call = AsyncMock(side_effect=[{"checkout_ready": True}, {"checkout_link": "https://www.knuspr.de/pay-by-link"}])
    assert (await shop.run("checkout", {}))["link"]


async def test_mcp_call(hass, aioclient_mock):
    calls = []

    async def respond(method, url, data):
        from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse
        calls.append(data["method"])
        results = {"initialize": {"protocolVersion": "2025-06-18"},
                   "tools/call": {"content": [{"type": "text", "text": '{"success": true, "a": 1}'}]}}
        body = {"jsonrpc": "2.0", "id": data.get("id"), "result": results.get(data["method"], {})}
        return AiohttpClientMockResponse(method, url, json=body, headers={"Content-Type": "application/json", "Mcp-Session-Id": "s"})

    aioclient_mock.post(MCP_URL, side_effect=respond)
    client = McpClient(async_get_clientsession(hass), AsyncMock(return_value="t"))
    assert (await client.call("get_cart"))["a"] == 1
    assert calls == ["initialize", "notifications/initialized", "tools/call"]


@pytest.fixture
def frontend():
    with patch("custom_components.knuspr.add_extra_js_url"):
        yield


async def setup_deps(hass):
    from homeassistant.setup import async_setup_component
    hass.config.components.add("frontend")
    assert await async_setup_component(hass, "http", {})
    assert await async_setup_component(hass, "websocket_api", {})


async def test_flow_reuse_and_websocket(hass, frontend, aioclient_mock, hass_ws_client, hass_read_only_access_token):
    await setup_deps(hass)
    aioclient_mock.post(LOGIN, json={"status": 200, "data": {"user": {"id": 1}}})
    MockConfigEntry(domain="rohlikcz", data={**CREDS, "site": "de"}).add_to_hass(hass)
    flow = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert flow["type"] == "menu"
    flow = await hass.config_entries.flow.async_configure(flow["flow_id"], {"next_step_id": "reuse"})
    assert flow["type"] == "form"  # erst nach Bestätigung wird kopiert
    flow = await hass.config_entries.flow.async_configure(flow["flow_id"], {})
    assert flow["type"] == "menu" and flow["step_id"] == "link"
    flow = await hass.config_entries.flow.async_configure(flow["flow_id"], {"next_step_id": "later"})
    assert flow["type"] == "create_entry"
    await hass.async_block_till_done()
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    entry.runtime_data.run = AsyncMock(return_value={"ok": True})

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "knuspr/call", "action": "cart"})
    assert (await client.receive_json())["result"] == {"ok": True}

    guest = await hass_ws_client(hass, hass_read_only_access_token)
    await guest.send_json_auto_id({"type": "knuspr/call", "action": "cancel_order", "data": {"order_id": 1, "confirm": True}})
    assert (await guest.receive_json())["error"]["code"] == "unauthorized"


async def test_flow_manual_wrong_password(hass, frontend, aioclient_mock):
    await setup_deps(hass)
    aioclient_mock.post(LOGIN, json={"status": 401})
    flow = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert flow["step_id"] == "login"
    flow = await hass.config_entries.flow.async_configure(flow["flow_id"], CREDS)
    assert flow["errors"] == {"base": "invalid_auth"}


async def test_fallback_add_keeps_sale(hass, aioclient_mock):
    aioclient_mock.post(LOGIN, json={"status": 200, "data": {}})
    aioclient_mock.post(CART, json={"status": 200})
    client = ShopClient(async_get_clientsession(hass), **CREDS)
    client.cards = AsyncMock(return_value=[{"id": 1, "sale_id": 555}])
    await client.add(1, 2)
    assert aioclient_mock.mock_calls[-1][2]["actionId"] == 555


async def test_mcp_renews_token_once(hass, aioclient_mock):
    aioclient_mock.post(MCP_URL, status=401)
    token = AsyncMock(return_value="t")
    with pytest.raises(KnusprAuthError):
        await McpClient(async_get_clientsession(hass), token).call("get_cart")
    assert sum(1 for call in token.await_args_list if call.kwargs.get("force")) == 1


async def test_connect_and_refresh(hass, frontend, aioclient_mock):
    from custom_components.knuspr.const import REGISTER_URL, TOKEN_URL
    from yarl import URL

    await setup_deps(hass)
    hass.config.components.add("my")
    aioclient_mock.post(LOGIN, json={"status": 200, "data": {"user": {"id": 1}}})
    aioclient_mock.post(REGISTER_URL, status=201, json={"client_id": "abc", "client_secret": "s"})
    aioclient_mock.post(TOKEN_URL, json={"access_token": "a1", "refresh_token": "r1", "expires_in": 300})
    entry = MockConfigEntry(domain=DOMAIN, data=CREDS, unique_id="1")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    with pytest.raises(KnusprAuthError, match="Neu konfigurieren"):
        await entry.runtime_data.mcp.call("get_checkout")

    flow = await entry.start_reconfigure_flow(hass)
    flow = await hass.config_entries.flow.async_configure(flow["flow_id"], {})
    assert flow["type"] == "form" and flow["step_id"] == "connect"
    query = URL(flow["description_placeholders"]["url"]).query
    assert query["redirect_uri"] == "http://localhost:33418/callback"
    assert query["client_id"] == "abc" and query["code_challenge_method"] == "S256" and query["resource"] == MCP_URL
    for wrong in ("quatsch", f"{query['redirect_uri']}?code=c&state=fremd"):
        flow = await hass.config_entries.flow.async_configure(flow["flow_id"], {"answer": wrong})
        assert flow["errors"] == {"answer": "invalid_answer"}
    answer = str(URL(query["redirect_uri"]).with_query(code="c", state=query["state"]))
    flow = await hass.config_entries.flow.async_configure(flow["flow_id"], {"answer": f" {answer} "})
    sent = aioclient_mock.mock_calls[-1][2] if "code" in (aioclient_mock.mock_calls[-1][2] or {}) else next(
        c[2] for c in aioclient_mock.mock_calls if isinstance(c[2], dict) and c[2].get("code"))
    assert sent["redirect_uri"] == query["redirect_uri"] and sent["code_verifier"]
    assert flow["reason"] == "reconfigure_successful"
    await hass.async_block_till_done()
    assert entry.data["email"] == CREDS["email"] and entry.data["token"]["access_token"] == "a1"

    aioclient_mock.clear_requests()
    aioclient_mock.post(TOKEN_URL, json={"access_token": "a2", "expires_in": 300})
    provider = entry.runtime_data.mcp._token
    assert await provider() == "a1"
    assert await provider(force=True) == "a2"
    assert entry.data["token"]["refresh_token"] == "r1"


def test_delivery_without_personal_data():
    order = {"id": 5, "itemsTotalQuantity": 12, "deliverySlot": {"since": "2030-01-01T15:00:00+01:00", "till": "2030-01-01T16:00:00+01:00"},
             "priceComposition": {"total": {"amount": 42.9}}}
    tracking = {"courier": {"displayName": "Toni"}, "destination": {"latitude": 1.5, "longitude": 2.5},
                "progress": {"deliveryStatus": "IN_QUEUE", "estimatedArrival": "2030-01-01T13:40:00Z", "stopsBefore": 6}}
    result = normalize_delivery(order, tracking)
    assert result["eta"] == "2030-01-01T15:00:00+01:00"  # nicht vor Beginn des Fensters
    assert (result["stops"], result["count"], result["total"]) == (6, 12, 42.9)
    assert "Toni" not in json.dumps(result) and "1.5" not in json.dumps(result)
    tracking["progress"]["deliveryStatus"] = "ON_THE_WAY"
    assert normalize_delivery(order, tracking)["eta"] == "2030-01-01T13:40:00+00:00"
    assert normalize_delivery(order, {})["eta"] is None


def test_sort_keeps_units_apart():
    cards = [{"id": i, "price": p, "unit": u, "unit_price": up} for i, p, u, up in
             [(1, 3, "kg", 9), (2, 1, "l", 1), (3, 2, "kg", 4), (4, None, "kg", None)]]
    assert [c["id"] for c in sort_cards(cards, "unit-price-asc")] == [3, 1, 2, 4]
    assert [c["id"] for c in sort_cards(cards, "price-desc")] == [1, 3, 2, 4]


async def test_search_sorts_and_filters(hass, aioclient_mock):
    client = ShopClient(async_get_clientsession(hass), **CREDS)
    client.request = AsyncMock(return_value={"data": {"productIds": [1, 2, 3], "totalHits": 3}})
    client.cards = AsyncMock(return_value=[{"id": i, "price": p, "unit": "kg", "unit_price": 1} for i, p in [(1, 3), (2, 1), (3, 2)]])
    result = await client.search("milch", 1, 1, "price-asc", ["marke:miil"])
    assert [p["id"] for p in result["products"]] == [3] and result["next"] == 2
    assert json.loads(client.request.await_args.kwargs["params"]["filterData"]) == {"filters": [{"filterSlug": "marke", "valueSlug": "miil"}]}


async def test_favourites_know_own_brands(hass, aioclient_mock):
    client = ShopClient(async_get_clientsession(hass), **CREDS)
    client.shelf = AsyncMock(return_value={"products": [{"id": 1}, {"id": 2}], "next": None})

    async def request(method, path, **kwargs):
        if path.startswith("/api/v1/products?"):
            return [{"id": 1, "brand": "Miil"}, {"id": 2, "brand": "Zewa"}]
        if path.endswith("subcategories"):
            return {"categoryIds": [7]}
        return {"filterGroups": [{"tag": "options", "options": [{"key": "knuspr-eigenmarken", "value": "knuspr-eigenmarken", "title": "E"}]},
                                 {"tag": "marke", "options": [{"key": "marke", "value": "miil", "title": "Miil"}]}]}

    client.request = request
    result = await client.favourites()
    assert [(p["brand"], p["own"]) for p in result["products"]] == [("Miil", True), ("Zewa", False)]


async def test_bad_filter_rejected(hass, aioclient_mock):
    with pytest.raises(KnusprError, match="Ungültig"):
        await make_shop(async_get_clientsession(hass)).run("search", {"query": "x", "filters": ["ohne"]})
