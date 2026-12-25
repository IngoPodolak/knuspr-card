"""Aktionen der Karte. Jede Aktion prüft ihre Eingaben selbst."""
from __future__ import annotations

import asyncio
import logging
import time
from datetime import datetime, timedelta
from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol

from .api import (
    BERLIN, KnusprConnectionError, KnusprError, McpClient, SHELF_TYPES, ShopClient,
    normalize_account, normalize_card, normalize_cart, normalize_checkout, normalize_delivery, normalize_order,
    normalize_slots,
)
from .const import BASE_URL
from .spending import OrderBook

_LOGGER = logging.getLogger(__name__)

FAVOURITES_TTL = 600
DELIVERY_TTL = 45
ACCOUNT_TTL = 300
ARRIVED_FOR = timedelta(hours=6)

PID = vol.All(vol.Coerce(int), vol.Range(min=1))
SORTS = vol.In(["recommended", "price-asc", "price-desc", "unit-price-asc"])
FILTERS = vol.All([vol.All(str, vol.Match(r"^[^:]{1,80}:.{1,120}$"))], vol.Length(max=20))
CLAIM_REASONS = {
    "missing_item": "Item missing",
    "bad_quality": "Bad quality",
    "damaged_item": "Item damaged",
    "grocery_substitution": "Wrong item delivered",
    "bad_weight": "Wrong weight",
    "pests": "Pests",
    "other": "Other issue",
}

Handler = Callable[["KnusprShop", dict[str, Any]], Awaitable[Any]]
ACTIONS: dict[str, tuple[vol.Schema, Handler]] = {}
# Aktionen mit Folgen: nur mit confirm=true und (je nach Option) nur für Administratoren.
PROTECTED = {"cancel_order", "claim"}


def action(name: str, schema: dict[Any, Any] | None = None) -> Callable[[Handler], Handler]:
    """Aktion unter ihrem Namen registrieren."""

    def register(func: Handler) -> Handler:
        ACTIONS[name] = (vol.Schema(schema or {}), func)
        return func

    return register


class KnusprShop:
    """Verbindet Shop-Daten und Kontofunktionen."""

    def __init__(self, web: ShopClient, mcp: McpClient, book: OrderBook | None = None) -> None:
        self.web = web
        self.mcp = mcp
        self.book = book or OrderBook(mcp, web)
        self._account: tuple[float, dict[str, Any]] | None = None
        self._eta: tuple[Any, str] | None = None
        self._cart_lock = asyncio.Lock()
        self._favourites: tuple[float, list[int]] | None = None
        self._favourites_lock = asyncio.Lock()
        self._next: tuple[float, dict[str, Any] | None] | None = None
        self._next_lock = asyncio.Lock()

    async def run(self, name: str, data: dict[str, Any]) -> Any:
        """Aktion ausführen."""
        if name not in ACTIONS:
            raise KnusprError("Diese Aktion gibt es nicht.")
        schema, handler = ACTIONS[name]
        confirmed = data.pop("confirm", False) is True
        if name in PROTECTED and not confirmed:
            raise KnusprError("Diese Aktion muss ausdrücklich bestätigt werden.")
        try:
            valid = schema(data)
        except vol.Invalid as err:
            raise KnusprError(f"Ungültige Angabe: {err}") from err
        return await handler(self, valid)

    # --- Persönliches zum Sortiment ---

    async def favourite_ids(self) -> list[int]:
        """Nummern aller Favoriten."""
        async with self._favourites_lock:
            now = time.monotonic()
            if self._favourites is None or now - self._favourites[0] > FAVOURITES_TTL:
                body = await self.mcp.call("get_all_user_favorites")
                rows = (body.get("data") if isinstance(body, dict) else body) or []
                ids = [r["productId"] for r in rows if isinstance(r.get("productId"), int)]
                self._favourites = (now, list(dict.fromkeys(ids)))
            return self._favourites[1]

    async def _marked(self, products: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Herz und letzten Kauf ergänzen. Der Shop kennt uns nicht, wir aber schon."""
        await self.book.load()
        bought = self.book.purchases()
        try:
            ids: set[int] | None = set(await self.favourite_ids())
        except KnusprError as err:
            _LOGGER.debug("Favoriten nicht verfügbar: %s", err)
            ids = None
        marked = []
        for product in products:
            product = {**product}
            if ids is not None:
                product["favourite"] = product["id"] in ids
            if entry := bought.get(product["id"]):
                product["bought"] = {"last": entry["last"], "times": len(entry["history"])}
            marked.append(product)
        return marked

    @action("purchases")
    async def _purchases(self, data: dict[str, Any]) -> Any:
        """Alle je gekauften Artikel, zuletzt gekaufte zuerst."""
        await self.book.refresh()
        bought = self.book.purchases()
        cards = {card["id"]: card for card in await self.web.cards(list(bought))}
        products = []
        for pid, entry in bought.items():
            card = cards.get(pid)
            if card is None:
                latest = entry["history"][0]
                price = round(latest["spent"] / latest["units"], 2) if latest["units"] else latest["spent"]
                card = {
                    "id": pid, "name": entry["name"], "amount": "", "unit": "", "price": price,
                    "original_price": None, "unit_price": None, "image": None, "flag": None,
                    "badges": [], "max": None, "page": False,
                }
            gone = pid not in cards or card["archived"]
            products.append(
                {
                    **card,
                    "gone": gone,
                    "in_stock": not gone and card["in_stock"],
                    "terms": self.book.category_text(pid),
                }
            )
        await self.web.add_brands([product for product in products if not product["gone"]])
        products = await self._marked(products)
        return {
            "products": products,
            "total": len(products),
            "loading": self.book.loading and not products,
            "error": self.book.error,
        }

    # --- Stöbern ---

    @action("search", {
        vol.Required("query"): vol.All(str, vol.Strip, vol.Length(min=1, max=100)),
        vol.Optional("offset", default=0): vol.All(int, vol.Range(min=0, max=2000)),
        vol.Optional("sort", default="recommended"): SORTS,
        vol.Optional("filters", default=list): FILTERS,
    })
    async def _search(self, data: dict[str, Any]) -> Any:
        result = await self.web.search(
            data["query"], data["offset"], sort=data["sort"], filters=data["filters"]
        )
        return {**result, "products": await self._marked(result["products"])}

    @action("filters", {
        vol.Exclusive("query", "source"): vol.All(str, vol.Strip, vol.Length(min=1, max=100)),
        vol.Exclusive("kind", "source"): vol.In(sorted(SHELF_TYPES)),
        vol.Optional("category"): PID,
        vol.Optional("filters", default=list): FILTERS,
    })
    async def _filters(self, data: dict[str, Any]) -> Any:
        return await self.web.filters(
            data["filters"], data.get("query"), data.get("kind", "normal"), data.get("category")
        )

    @action("delivery", {vol.Optional("refresh", default=False): bool})
    async def _delivery(self, data: dict[str, Any]) -> Any:
        async with self._next_lock:
            now = time.monotonic()
            if data["refresh"] or self._next is None or now - self._next[0] > DELIVERY_TTL:
                self._next = (now, await self._next_delivery())
            return self._next[1]

    async def _next_delivery(self) -> dict[str, Any] | None:
        body = await self.mcp.call("fetch_orders", {"limit": 5, "order_type": "upcoming"})
        orders = [o for o in body.get("orders") or [] if o.get("id")]
        if orders:
            order = min(orders, key=lambda o: (o.get("deliverySlot") or {}).get("timeRange") or "9")
            result = normalize_delivery(order, body.get("deliveryAnnouncements") or [])
            _LOGGER.debug(
                "Lieferung: Zustand %s, Schritt %s, Ankündigungen %s",
                order.get("state"), result["status"], body.get("deliveryAnnouncements"),
            )
            # Verschwindet die Ankündigung, gilt die letzte genannte Ankunftszeit weiter.
            if result["eta"]:
                self._eta = (result["id"], result["eta"])
            elif self._eta and self._eta[0] == result["id"]:
                result["eta"] = self._eta[1]
                result["status"] = result["status"] or "IN_QUEUE"
            return result
        # Nichts mehr offen: Eine gerade gelieferte Bestellung noch einige Stunden zeigen.
        body = await self.mcp.call("fetch_orders", {"limit": 1, "order_type": "delivered"})
        for order in body.get("orders") or []:
            result = normalize_delivery({**order, "state": "DELIVERED"}, [])
            if result["till"] and datetime.now(BERLIN) - datetime.fromisoformat(result["till"]) < ARRIVED_FOR:
                return result
        return None

    @action("account", {vol.Optional("refresh", default=False): bool})
    async def _account_values(self, data: dict[str, Any]) -> Any:
        now = time.monotonic()
        if data["refresh"] or self._account is None or now - self._account[0] > ACCOUNT_TTL:
            user, bags = await asyncio.gather(
                self.mcp.call("get_user_info"), self.mcp.call("get_user_reusable_bags_info"),
                return_exceptions=True,
            )
            if isinstance(user, BaseException):
                raise user
            if isinstance(bags, BaseException):
                _LOGGER.debug("Taschen nicht verfügbar: %s", bags)
                bags = {}
            self._account = (now, normalize_account(user, bags))
        await self.book.refresh(force=data["refresh"])
        return {
            "values": {**self._account[1], **self.book.summary()},
            "loading": self.book.loading,
            "error": self.book.error,
        }

    @action("shelf", {
        vol.Required("kind"): str,
        vol.Optional("category"): PID,
        vol.Optional("page", default=0): vol.All(int, vol.Range(min=0, max=100)),
        vol.Optional("size", default=12): vol.All(int, vol.Range(min=1, max=50)),
        vol.Optional("sort", default="recommended"): SORTS,
        vol.Optional("filters", default=list): FILTERS,
    })
    async def _shelf(self, data: dict[str, Any]) -> Any:
        page, size = data["page"], data["size"]
        if data["kind"] == "favorite":
            ids = await self.favourite_ids()
            cards = await self.web.cards(ids[page * size : (page + 1) * size])
            return {
                "products": await self._marked(cards),
                "next": page + 1 if len(ids) > (page + 1) * size else None,
            }
        if data["kind"] == "favorite-sales":
            body = await self.mcp.call(
                "get_discounted_items",
                {"sale_type": "favorite-sales", "limit": size, "page": page, "sort": data["sort"]},
            )
            cards = [normalize_card(raw) for raw in body.get("products") or []]
            return {"products": await self._marked(cards), "next": page + 1 if len(cards) >= size else None}
        result = await self.web.shelf(
            data["kind"], data.get("category"), page, size, data["sort"], data["filters"]
        )
        return {**result, "products": await self._marked(result["products"])}

    @action("favourites")
    async def _favourites(self, data: dict[str, Any]) -> Any:
        cards = await self.web.cards(await self.favourite_ids())
        products = await self._marked([card for card in cards if not card["archived"]])
        await self.web.add_brands(products)
        return {"products": products, "total": len(products)}

    @action("categories", {vol.Optional("parent"): PID})
    async def _categories(self, data: dict[str, Any]) -> Any:
        return await self.web.categories(data.get("parent"))

    @action("product", {vol.Required("product_id"): PID})
    async def _product(self, data: dict[str, Any]) -> Any:
        product = (await self._marked([await self.web.product(data["product_id"])]))[0]
        if entry := self.book.purchases().get(product["id"]):
            product["bought"]["history"] = entry["history"][:50]
        return product

    @action("cards", {vol.Required("product_ids"): vol.All([PID], vol.Length(min=1, max=100))})
    async def _cards(self, data: dict[str, Any]) -> Any:
        return await self.web.cards(data["product_ids"])

    # --- Warenkorb ---

    async def cart(self) -> dict[str, Any]:
        """Warenkorb mit Streich- und Grundpreisen aus den Produktkarten."""
        cart = normalize_cart(await self.mcp.call("get_cart"))
        if cart["items"]:
            try:
                cards = {c["id"]: c for c in await self.web.cards([i["id"] for i in cart["items"]])}
            except KnusprConnectionError:
                cards = {}
            for item in cart["items"]:
                card = cards.get(item["id"]) or {}
                item["unit_price"] = card.get("unit_price")
                original = card.get("original_price")
                full = round(original * item["quantity"], 2) if original else None
                item["original_price"] = full if full and full > item["price"] else None
                item["badges"] = [b for b in card.get("badges") or [] if b["pos"] == "price"]
        if not cart["savings"]:
            cart["savings"] = round(
                sum(i["original_price"] - i["price"] for i in cart["items"] if i.get("original_price")), 2
            )
        return cart

    @action("cart")
    async def _cart(self, data: dict[str, Any]) -> Any:
        return await self.cart()

    @action("set_quantity", {
        vol.Required("product_id"): PID,
        vol.Required("quantity"): vol.All(int, vol.Range(min=0, max=99)),
    })
    async def _set_quantity(self, data: dict[str, Any]) -> Any:
        product_id, wanted = data["product_id"], data["quantity"]
        async with self._cart_lock:
            current = normalize_cart(await self.mcp.call("get_cart"))
            have = next((i["quantity"] for i in current["items"] if i["id"] == product_id), 0)
            if have and wanted != have:
                await self.mcp.call("update_cart_item", {"product_id": product_id, "quantity": wanted})
            elif wanted and not have:
                await self.mcp.call(
                    "add_items_to_cart", {"items": [{"productId": product_id, "quantity": wanted}]}
                )
            return await self.cart()

    @action("clear_cart")
    async def _clear_cart(self, data: dict[str, Any]) -> Any:
        async with self._cart_lock:
            await self.mcp.call("clear_cart")
            return await self.cart()

    @action("repeat_order", {vol.Required("order_id"): PID})
    async def _repeat_order(self, data: dict[str, Any]) -> Any:
        async with self._cart_lock:
            await self.mcp.call("repeat_order", data)
            return await self.cart()

    # --- Lieferzeit und Kasse ---

    @action("slots", {
        vol.Required("day"): vol.All(int, vol.Range(min=0, max=3)),
        vol.Optional("quarter", default=False): bool,
    })
    async def _slots(self, data: dict[str, Any]) -> Any:
        return normalize_slots(
            await self.mcp.call(
                "get_timeslots_checkout",
                {"timeslots_day": str(data["day"]), "include_15min_slots": data["quarter"]},
            )
        )

    async def checkout(self) -> dict[str, Any]:
        """Kasse samt Link zur Zahlungsseite, sobald alles ausgefüllt ist."""
        result = normalize_checkout(await self.mcp.call("get_checkout"))
        result["link"] = None
        if result["ready"]:
            link = (await self.mcp.call("get_checkout_link")).get("checkout_link")
            if isinstance(link, str) and link.startswith(f"{BASE_URL}/"):
                result["link"] = link
        return result

    @action("checkout")
    async def _checkout(self, data: dict[str, Any]) -> Any:
        return await self.checkout()

    @action("select_slot", {vol.Required("slot_id"): PID})
    async def _select_slot(self, data: dict[str, Any]) -> Any:
        await self.mcp.call("change_timeslot_checkout", {"timeslot_id": str(data["slot_id"])})
        return await self.checkout()

    @action("reserve_slot", {
        vol.Required("slot_id"): PID,
        vol.Required("slot_type"): vol.In(["ON_TIME", "VIRTUAL"]),
    })
    async def _reserve_slot(self, data: dict[str, Any]) -> Any:
        return await self.mcp.call(
            "reserve_timeslot", {"timeslot_id": data["slot_id"], "slot_type": data["slot_type"]}
        )

    @action("unreserve_slot")
    async def _unreserve_slot(self, data: dict[str, Any]) -> Any:
        return await self.mcp.call("unreserve_timeslot")

    @action("checkout_options", {
        vol.Optional("note"): vol.All(str, vol.Length(max=230)),
        vol.Optional("packaging"): vol.In(["PAPER_BAGS", "REUSABLE_BAGS"]),
        vol.Optional("use_credits"): bool,
        vol.Optional("suborder"): bool,
    })
    async def _checkout_options(self, data: dict[str, Any]) -> Any:
        if "note" in data:
            await self.mcp.call("update_courier_instructions_checkout", {"note": data["note"]})
        if "packaging" in data:
            await self.mcp.call(
                "change_checkout_packaging", {"selected_packaging": data["packaging"]}
            )
        if "use_credits" in data:
            await self.mcp.call(
                "update_payment_method_checkout", {"use_credits": data["use_credits"]}
            )
        if "suborder" in data:
            await self.mcp.call("set_checkout_as_suborder", {"is_suborder": data["suborder"]})
        return await self.checkout()

    # --- Bestellungen ---

    @action("orders", {vol.Optional("limit", default=8): vol.All(int, vol.Range(min=1, max=15))})
    async def _orders(self, data: dict[str, Any]) -> Any:
        body = await self.mcp.call("fetch_orders", {"limit": data["limit"], "order_type": "both"})
        orders = [normalize_order(order) for order in body.get("orders") or []]
        missing = [i["id"] for o in orders for i in o["items"] if i["id"] and not i["image"]]
        if missing:
            try:
                images = {c["id"]: c["image"] for c in await self.web.cards(missing)}
            except KnusprConnectionError:
                images = {}
            for order in orders:
                for item in order["items"]:
                    item["image"] = item["image"] or images.get(item["id"])
        return {
            "orders": orders,
            "announcements": [
                {"title": a.get("title") or "", "content": a.get("content") or "", "delayed": bool(a.get("isDelayed"))}
                for a in body.get("deliveryAnnouncements") or []
            ],
        }

    @action("order_note", {
        vol.Required("order_id"): PID,
        vol.Required("note"): vol.All(str, vol.Length(max=250)),
    })
    async def _order_note(self, data: dict[str, Any]) -> Any:
        return await self.mcp.call("update_order_courier_note", data)

    @action("cancel_order", {vol.Required("order_id"): PID})
    async def _cancel_order(self, data: dict[str, Any]) -> Any:
        result = await self.mcp.call(
            "cancel_order",
            {"order_id": data["order_id"], "customer_confirmed": True, "readd_items_to_cart": True},
        )
        status = result.get("status") if isinstance(result, dict) else None
        if status != "cancelled":
            raise KnusprError(
                "Knuspr hat die Stornierung nicht bestätigt. Bitte prüfe die Bestellung."
                if status in (None, "unknown")
                else "Diese Bestellung lässt sich nicht mehr stornieren."
            )
        return {"status": status}

    @action("claim", {
        vol.Required("order_id"): PID,
        vol.Required("reason"): vol.In(list(CLAIM_REASONS)),
        vol.Optional("text", default=""): vol.All(str, vol.Length(max=600)),
        vol.Required("items"): vol.All(
            [{
                vol.Required("inventory_id"): PID,
                vol.Required("pieces"): vol.All(int, vol.Range(min=1, max=99)),
                vol.Required("name"): vol.All(str, vol.Length(min=1, max=200)),
            }],
            vol.Length(min=1, max=20),
        ),
    })
    async def _claim(self, data: dict[str, Any]) -> Any:
        names = ", ".join(item["name"] for item in data["items"])
        comment = f"{CLAIM_REASONS[data['reason']]}: {names}"
        if text := data["text"].strip():
            comment += f". Customer note (German): {text}"
        result = await self.mcp.call(
            "submit_claim",
            {
                "order_id": data["order_id"],
                "items": [
                    {
                        "inventoryId": item["inventory_id"],
                        "claimedPieces": item["pieces"],
                        "reason": data["reason"],
                    }
                    for item in data["items"]
                ],
                "commentary": comment[:1020],
            },
        )
        claim_id = result.get("claimId") if isinstance(result, dict) else None
        if not claim_id:
            message = result.get("message") if isinstance(result, dict) else None
            raise KnusprError(str(message or "Knuspr hat die Reklamation nicht bestätigt.")[:400])
        return {"claim_id": claim_id, "credits": result.get("creditsAmount")}
