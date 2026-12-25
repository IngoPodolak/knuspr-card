"""Tests mit erfundenen Daten; es wird nie eine echte Verbindung aufgebaut."""
import json
from unittest.mock import AsyncMock, patch

import pytest
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.knuspr.api import (
    KnusprAuthError, KnusprError, McpClient, ShopClient,
    image_url, normalize_card, normalize_delivery, sort_cards, normalize_checkout, normalize_order, normalize_slots, parse_rpc,
)
from custom_components.knuspr.const import DOMAIN, MCP_URL
from custom_components.knuspr.shop import KnusprShop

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
    return KnusprShop(ShopClient(session), McpClient(session, AsyncMock(return_value="t")))


def answers(**tools):
    """Antworten der offiziellen Schnittstelle; Listen werden der Reihe nach geliefert."""
    async def call(tool, arguments=None):
        value = tools[tool]
        return value.pop(0) if isinstance(value, list) else value
    return AsyncMock(side_effect=call)


async def test_quantity(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    shop.web.cards = AsyncMock(return_value=[normalize_card(card(sale=0.89))])
    shop.mcp.call = answers(get_cart=[cart(2), cart(3)], update_cart_item={})
    result = await shop.run("set_quantity", {"product_id": 1, "quantity": 3})
    shop.mcp.call.assert_any_await("update_cart_item", {"product_id": 1, "quantity": 3})
    assert result["items"][0]["original_price"] == 3.75 and result["savings"] == 1.08
    shop.mcp.call = answers(get_cart=[cart(), cart(1)], add_items_to_cart={})
    await shop.run("set_quantity", {"product_id": 1, "quantity": 1})
    shop.mcp.call.assert_any_await("add_items_to_cart", {"items": [{"productId": 1, "quantity": 1}]})


async def test_favourites_and_hearts(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    shop.mcp.call = answers(get_all_user_favorites={"data": [{"productId": 1}, {"productId": 2}]},
                            get_discounted_items={"products": [card(1, 0.89)]})
    gone = {**card(2), "archived": True}
    shop.web.cards = AsyncMock(return_value=[normalize_card(card(1)), normalize_card(gone)])
    shop.web.brands = AsyncMock(return_value={1: "Miil"})
    shop.web.own_brands = AsyncMock(return_value={"Miil"})
    result = await shop.run("favourites", {})
    assert [(p["id"], p["brand"], p["own"]) for p in result["products"]] == [(1, "Miil", True)]
    shop.web.shelf = AsyncMock(return_value={"products": [{"id": 2}, {"id": 3}], "next": None})
    hearts = await shop.run("shelf", {"kind": "sales"})
    assert [p["favourite"] for p in hearts["products"]] == [True, False]
    assert (await shop.run("shelf", {"kind": "favorite-sales"}))["products"][0]["price"] == 0.89
    assert sum(c.args[0] == "get_all_user_favorites" for c in shop.mcp.call.await_args_list) == 1


async def test_browsing_works_without_connection(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    shop.mcp.call = AsyncMock(side_effect=KnusprAuthError("x"))
    shop.web.search = AsyncMock(return_value={"products": [{"id": 2}], "next": None})
    assert (await shop.run("search", {"query": "x"}))["products"] == [{"id": 2}]


async def test_delivery(hass, aioclient_mock):
    shop = make_shop(async_get_clientsession(hass))
    order = {"id": 5, "itemsCount": 12, "totalPrice": 42.9, "address": "Musterweg 1", "deliverySlot": {"timeRange": "2030-01-01 15:00-16:00"}}
    news = [{"content": "Dein Einkauf kommt in <span>40</span> Minuten, um ca. <span>15:20</span> Uhr, bei dir an."}]
    shop.mcp.call = answers(fetch_orders={"orders": [order], "deliveryAnnouncements": news})
    result = await shop.run("delivery", {})
    assert (result["since"], result["eta"], result["status"]) == ("2030-01-01T15:00:00+01:00", "2030-01-01T15:20:00+01:00", "IN_QUEUE")
    assert "Musterweg" not in json.dumps(result) and (result["count"], result["total"]) == (12, 42.9)
    assert normalize_delivery(order, [])["status"] is None
    # Verschwindet die Ankündigung, bleibt die Ankunftszeit stehen.
    shop.mcp.call = answers(fetch_orders={"orders": [order]})
    assert (await shop.run("delivery", {"refresh": True}))["eta"] == "2030-01-01T15:20:00+01:00"
    shop._next = None
    shop.mcp.call = answers(fetch_orders={"data": None, "is_empty": True})
    assert await shop.run("delivery", {}) is None


async def test_delivered_order_stays_for_hours(hass, aioclient_mock):
    from datetime import datetime, timedelta
    from custom_components.knuspr.api import BERLIN
    shop = make_shop(async_get_clientsession(hass))
    for hours, status in ((2, "DELIVERED"), (30, None)):
        start = datetime.now(BERLIN) - timedelta(hours=hours)
        slot = f"{start:%Y-%m-%d %H:%M}-{start + timedelta(minutes=30):%H:%M}"
        shop.mcp.call = answers(fetch_orders=[{}, {"orders": [{"id": 5, "state": "DELIVERED", "deliverySlot": {"timeRange": slot}}]}])
        result = await shop.run("delivery", {"refresh": True})
        assert (result and result["status"]) == status


@pytest.mark.parametrize(("title", "text", "status", "stops"), [
    ("Deine Bestellung ist unterwegs!", "Noch 6 Stopps bis zu dir.", "ON_THE_WAY", 6),
    ("Dein Einkauf wird gerade zusammengestellt.", "Er ist bald unterwegs.", None, None),
    ("", "Dein Kurier steht vor deiner <b>Tür</b>.", "ARRIVED", None),
    ("", "Dein Einkauf ist unterwegs. Du bist als Nächstes dran.", "ON_THE_WAY", 0),
])
def test_steps_from_message(title, text, status, stops):
    result = normalize_delivery({"id": 5, "state": "NEW"}, [{"title": title, "content": text}])
    assert (result["status"], result["stops"]) == (status, stops)
    assert "<" not in result["message"]["text"]


def history(day, pid, total=10.0, number=None):
    return {"id": number or int(day.replace("-", "")), "orderTime": f"{day}T10:00:00.000+0100", "totalPrice": total, "itemsCount": 2,
            "address": "Musterweg 1", "selectedPackaging": "REUSABLE_BAGS",
            "items": [{"id": pid, "name": f"Produkt {pid}", "quantity": 2, "totalPrice": 12.0}]}


async def test_spending(hass, hass_storage, freezer):
    from homeassistant.helpers.storage import Store
    from custom_components.knuspr.spending import OrderBook
    freezer.move_to("2030-03-15 12:00:00+00:00")
    orders = [history("2030-03-10", 1), history("2030-01-05", 2), history("2029-12-31", 1), history("2029-12-31", 3, number=9), history("2028-05-01", 4)]
    calls = []

    async def call(tool, args=None):
        if tool == "get_user_info":
            return {"name": "Toni", "email": "x@example.com", "xtra": {"active": True, "active_until": "02.04.2030", "remaining_days": 18, "limits": {"orders_without_min_remaining": 3, "free_express_remaining": 0}}, "credits": {"totalCreditsAmount": 0}}
        if tool == "get_user_reusable_bags_info":
            return {"current": 6, "max": 50}
        if tool == "get_all_user_favorites":
            return {"data": [{"productId": 1}]}
        calls.append(args)
        assert args["date_from"] != args["date_to"]
        found = [o for o in orders if args["date_from"] <= o["orderTime"][:10] < args["date_to"]]
        return {"orders": found[:2]} if found else {"data": None, "is_empty": True}

    def book():
        return OrderBook(shop.mcp, shop.web, Store(hass, 1, "knuspr.test.orders"))

    shop = make_shop(async_get_clientsession(hass))
    shop.mcp.call = call
    shop.web.product_categories = AsyncMock(return_value={1: {"0": "Obst", "1": "Beeren"}, 2: {"0": "Obst"}})
    shop.book = book()
    orders[-1]["deliverySlot"] = {"timeRange": "2028-05-03 11:00-12:00"}
    assert (await shop.run("account", {}))["loading"]
    await shop.book.refresh(wait=True)
    result = await shop.run("account", {})
    values = result["values"]
    assert len(calls) < 10
    assert not result["loading"] and result["error"] is None
    assert (values["monthly_spent"]["state"], values["yearly_spent"]["state"], values["alltime_spent"]["state"]) == (10, 20, 50)
    assert values["alltime_spent"]["attributes"]["by_year"]["2029"] == {"total": 20}
    assert values["months"][-1] == {"at": "2030-03-01T00:00:00", "total": 10} and len(values["months"]) == 12
    assert values["months"][0]["at"].startswith("2029-04")
    top = values["categories_l0_all_time"]["attributes"]
    assert top["total"] == 60 and [(c["name"], c["spent"]) for c in top["categories"]] == [("Obst", 36), ("Uncategorized", 24)]
    assert values["items_all_time"]["attributes"]["items"][0] == {"id": 1, "name": "Produkt 1", "spent": 24, "units": 4, "avg_unit_price": 6}
    assert values["no_limit"]["state"] == 3 and values["bags_amount"]["attributes"]["Max Bags"] == 50
    assert not any(word in json.dumps([result, hass_storage]) for word in ("Musterweg", "Toni", "example.com"))

    # Gekaufte Artikel, auch solche, die es im Shop nicht mehr gibt.
    shop.web.cards = AsyncMock(return_value=[normalize_card(card(1)), normalize_card({**card(2), "archived": True})])
    shop.web.brands = AsyncMock(return_value={1: "Miil"})
    shop.web.own_brands = AsyncMock(return_value=set())
    past = (await shop.run("purchases", {}))["products"]
    assert [(p["id"], p["bought"]["last"], p["bought"]["times"], p["gone"]) for p in past] == [
        (1, "2030-03-10", 2, False), (2, "2030-01-05", 1, True), (3, "2029-12-31", 1, True), (4, "2028-05-01", 1, True)]
    assert past[0]["terms"] == "Obst Beeren" and past[2]["price"] == 6 and past[2]["page"] is False
    shop.web.product = AsyncMock(return_value={"id": 1})
    detail = await shop.run("product", {"product_id": 1})
    assert detail["bought"]["history"] == [{"date": "2030-03-10", "units": 2, "spent": 12}, {"date": "2029-12-31", "units": 2, "spent": 12}]

    # Nach einem Neustart wird nur noch Neues gelesen.
    calls.clear()
    orders.insert(0, history("2030-03-14", 1, 5.5))
    shop.book = book()
    await shop.book.refresh(wait=True)
    assert calls[0]["date_from"] == "2030-02-17"
    assert shop.book.summary()["monthly_spent"]["state"] == 15.5
    assert shop.book.purchases()[1]["last"] == "2030-03-14"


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


TOKEN = {"client_id": "abc", "client_secret": "s",
         "token": {"access_token": "a0", "refresh_token": "r0", "expires_in": 300, "expires_at": 9999999999}}


async def test_websocket_rights_and_old_password(hass, frontend, aioclient_mock, hass_ws_client, hass_read_only_access_token):
    await setup_deps(hass)
    entry = MockConfigEntry(domain=DOMAIN, data={**CREDS, **TOKEN})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert "password" not in entry.data and "email" not in entry.data
    entry.runtime_data.run = AsyncMock(return_value={"ok": True})

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "knuspr/call", "action": "cart"})
    assert (await client.receive_json())["result"] == {"ok": True}

    guest = await hass_ws_client(hass, hass_read_only_access_token)
    await guest.send_json_auto_id({"type": "knuspr/call", "action": "cancel_order", "data": {"order_id": 1, "confirm": True}})
    assert (await guest.receive_json())["error"]["code"] == "unauthorized"

    entry.runtime_data.run = AsyncMock(side_effect=KnusprAuthError("x"))
    await client.send_json_auto_id({"type": "knuspr/call", "action": "cart"})
    assert (await client.receive_json())["error"]["code"] == "auth"
    await hass.async_block_till_done()
    assert any(entry.async_get_active_flows(hass, {"reauth"}))


async def test_mcp_renews_token_once(hass, aioclient_mock):
    aioclient_mock.post(MCP_URL, status=401)
    token = AsyncMock(return_value="t")
    with pytest.raises(KnusprAuthError):
        await McpClient(async_get_clientsession(hass), token).call("get_cart")
    assert sum(1 for call in token.await_args_list if call.kwargs.get("force")) == 1


@pytest.mark.parametrize("source", ["user", "reconfigure", "reauth"])
async def test_connect_and_refresh(hass, frontend, aioclient_mock, source):
    from custom_components.knuspr.const import REGISTER_URL, TOKEN_URL
    from yarl import URL

    await setup_deps(hass)
    aioclient_mock.post(REGISTER_URL, status=201, json={"client_id": "abc", "client_secret": "s"})
    aioclient_mock.post(TOKEN_URL, json={"access_token": "a1", "refresh_token": "r1", "expires_in": 300})
    if source == "user":
        flow = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    else:
        entry = MockConfigEntry(domain=DOMAIN, data=CREDS)  # alter Eintrag ohne Freigabe
        entry.add_to_hass(hass)
        assert not await hass.config_entries.async_setup(entry.entry_id)
        flow = (await entry.start_reconfigure_flow(hass) if source == "reconfigure"
                else hass.config_entries.flow.async_progress()[0])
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
    assert flow["type"] == "create_entry" if source == "user" else flow["reason"] == f"{source}_successful"
    await hass.async_block_till_done()
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert set(entry.data) == {"client_id", "client_secret", "token"} and entry.data["token"]["access_token"] == "a1"

    aioclient_mock.clear_requests()
    aioclient_mock.post(TOKEN_URL, json={"access_token": "a2", "expires_in": 300})
    provider = entry.runtime_data.mcp._token
    assert await provider() == "a1"
    assert await provider(force=True) == "a2"
    assert entry.data["token"]["refresh_token"] == "r1"


def test_sort_keeps_units_apart():
    cards = [{"id": i, "price": p, "unit": u, "unit_price": up} for i, p, u, up in
             [(1, 3, "kg", 9), (2, 1, "l", 1), (3, 2, "kg", 4), (4, None, "kg", None)]]
    assert [c["id"] for c in sort_cards(cards, "unit-price-asc")] == [3, 1, 2, 4]
    assert [c["id"] for c in sort_cards(cards, "price-desc")] == [1, 3, 2, 4]


async def test_search_sorts_and_filters(hass, aioclient_mock):
    client = ShopClient(async_get_clientsession(hass))
    client.request = AsyncMock(return_value={"data": {"productIds": [1, 2, 3], "totalHits": 3}})
    client.cards = AsyncMock(return_value=[{"id": i, "price": p, "unit": "kg", "unit_price": 1} for i, p in [(1, 3), (2, 1), (3, 2)]])
    result = await client.search("milch", 1, 1, "price-asc", ["marke:miil"])
    assert [p["id"] for p in result["products"]] == [3] and result["next"] == 2
    assert json.loads(client.request.await_args.kwargs["params"]["filterData"]) == {"filters": [{"filterSlug": "marke", "valueSlug": "miil"}]}


async def test_favourites_know_own_brands(hass, aioclient_mock):
    client = ShopClient(async_get_clientsession(hass))

    async def request(method, path, **kwargs):
        if path.startswith("/api/v1/products?"):
            return [{"id": 1, "brand": "Miil"}, {"id": 2, "brand": "Zewa"}]
        if path.endswith("subcategories"):
            return {"categoryIds": [7]}
        return {"filterGroups": [{"tag": "options", "options": [{"key": "knuspr-eigenmarken", "value": "knuspr-eigenmarken", "title": "E"}]},
                                 {"tag": "marke", "options": [{"key": "marke", "value": "miil", "title": "Miil"}]}]}

    client.request = request
    products = [{"id": 1}, {"id": 2}]
    await client.add_brands(products)
    assert [(p["brand"], p["own"]) for p in products] == [("Miil", True), ("Zewa", False)]


async def test_bad_filter_rejected(hass, aioclient_mock):
    with pytest.raises(KnusprError, match="Ungültig"):
        await make_shop(async_get_clientsession(hass)).run("search", {"query": "x", "filters": ["ohne"]})
