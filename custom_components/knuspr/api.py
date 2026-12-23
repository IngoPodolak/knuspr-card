"""Zugriff auf Knuspr: Shop-Daten (Web) und Kontofunktionen (offizielle MCP-Schnittstelle)."""
from __future__ import annotations

import asyncio
import json
import logging
import re
import time
from collections.abc import Awaitable, Callable
from datetime import datetime
from typing import Any
from urllib.parse import quote

import aiohttp

from .const import BASE_URL, CDN_URL, MCP_URL, VERSION

_LOGGER = logging.getLogger(__name__)

TIMEOUT = aiohttp.ClientTimeout(total=25)
LOGIN_MAX_AGE = 2 * 3600
CARD_CHUNK = 40
CARD_TTL = 300
MAX_FAVOURITE_PAGES = 40
SORT_WINDOW = 200
BRAND_TTL = 24 * 3600
OWN_BRAND_FILTER = "knuspr-eigenmarken:knuspr-eigenmarken"
SHELF_TYPES = {
    "normal", "sales", "week-sales", "favorite-sales", "premium-sales",
    "last-minute", "multipack", "bundles", "favorite",
}


class KnusprError(Exception):
    """Allgemeiner Fehler; der Text ist für die Anzeige gedacht."""


class KnusprAuthError(KnusprError):
    """Anmeldung abgelehnt."""


class KnusprConnectionError(KnusprError):
    """Knuspr nicht erreichbar oder unerwartete Antwort."""


def image_url(path: Any) -> str | None:
    """Vollständige Bildadresse; nur https wird durchgelassen."""
    if isinstance(path, dict):
        path = path.get("path")
    if not isinstance(path, str) or not path:
        return None
    if path.startswith("https://"):
        return path
    if path.startswith("/") and not path.startswith("//"):
        return CDN_URL + path
    return None


def _color(value: Any) -> str | None:
    return value if isinstance(value, str) and re.fullmatch(r"#[0-9A-Fa-f]{3,8}", value) else None


def normalize_card(raw: dict[str, Any]) -> dict[str, Any]:
    """Produktkarte des Shops auf das Format der Dashboard-Karte bringen."""
    prices = raw.get("prices") or {}
    stock = raw.get("stock") or {}
    sale = prices.get("salePrice")
    original = prices.get("originalPrice")
    style = prices.get("salePriceStyle") or {}
    on_sale = sale is not None
    return {
        "id": raw.get("productId"),
        "name": raw.get("name") or "",
        "amount": raw.get("textualAmount") or "",
        "unit": raw.get("unit") or "",
        "price": sale if on_sale else original,
        "original_price": original if on_sale and original != sale else None,
        "unit_price": prices.get("unitPrice"),
        "currency": prices.get("currency") or "EUR",
        "sale_id": prices.get("saleId"),
        "price_bg": _color(style.get("backgroundColor")),
        "price_fg": _color(style.get("textColor")),
        "image": image_url(raw.get("image")),
        "flag": image_url(raw.get("countryOfOriginFlagIconPath")),
        "favourite": bool((raw.get("favorites") or {}).get("favorite")),
        "in_stock": stock.get("availabilityStatus", "AVAILABLE") == "AVAILABLE",
        "max": stock.get("maxAvailableAmount"),
        "badges": [
            {
                "pos": "price" if badge.get("position") == "PRICE" else "product",
                "slug": badge.get("slug") or "",
                "text": badge["text"],
                "fg": _color(badge.get("textColor")),
                "bg": _color(badge.get("backgroundColor")),
            }
            for badge in raw.get("badges") or []
            if badge.get("text")
        ],
    }


def normalize_cart(payload: dict[str, Any]) -> dict[str, Any]:
    """Warenkorb vereinheitlichen (Web und MCP liefern dieselbe Struktur)."""
    data = payload.get("data") or {}
    items = []
    for key, item in (data.get("items") or {}).items():
        quantity = item.get("quantity") or 0
        items.append(
            {
                "id": int(item.get("productId") or key),
                "line_id": item.get("orderFieldId"),
                "name": item.get("productName") or "",
                "amount": item.get("textualAmount") or "",
                "unit": item.get("unit") or "",
                "quantity": quantity,
                "price": item.get("price") or 0,
                "currency": item.get("currency") or "EUR",
                "category": item.get("primaryCategoryName") or "",
                "image": image_url(item.get("imgPath")),
                "favourite": bool(item.get("favourite")),
                "max": item.get("maxBasketAmount"),
                "discount": item.get("salePercents") or 0,
            }
        )
    return {
        "items": items,
        "total": data.get("totalPrice") or 0,
        "savings": data.get("totalSavings") or 0,
        "minimum": data.get("minimalOrderPrice") or 0,
        "count": sum(item["quantity"] for item in items),
        "messages": [
            re.sub(r"<[^>]+>", "", banner["message"])
            for banner in data.get("cartBanners") or []
            if banner.get("message")
        ],
    }


def normalize_slots(payload: dict[str, Any]) -> dict[str, Any]:
    """Lieferfenster eines Tages als flache Liste."""
    day = (payload.get("data") or {}).get("availabilityDays") or {}
    if isinstance(day, list):
        day = day[0] if day else {}
    slots = []
    for entries in (day.get("slots") or {}).values():
        for slot in entries or []:
            capacity = slot.get("capacityPercent")
            free = capacity if isinstance(capacity, (int, float)) else 0
            slot_id = slot.get("slotId")
            slots.append(
                {
                    "id": slot_id,
                    "type": slot.get("slotType"),
                    "window": re.sub(r"\s*\(.*\)$", "", slot.get("timeWindow") or ""),
                    "price": (slot.get("price") or {}).get("amount"),
                    "free": free,
                    "available": slot_id is not None,
                    "reservable": bool(slot.get("reservationEnabled")),
                    "hold_minutes": slot.get("reservationDurationMinutes"),
                }
            )
    slots.sort(key=lambda slot: slot["window"])
    return {"date": day.get("date"), "slots": slots}


def normalize_checkout(payload: dict[str, Any]) -> dict[str, Any]:
    """Kassendaten ohne unnötige persönliche Angaben (kein Name, Telefon, E-Mail)."""
    sections = payload.get("sections") or {}
    address = sections.get("addressSection") or {}
    courier = sections.get("courierSection") or {}
    packaging = sections.get("packagingSection") or {}
    payment = sections.get("paymentSection") or {}
    slot = sections.get("timeslotSection") or {}
    details = payload.get("order_details") or {}
    card = payload.get("saved_card") or {}
    suborder = payload.get("suborder") or {}
    return {
        "ready": bool(payload.get("checkout_ready")),
        "address": address.get("delivery_address"),
        "note": courier.get("delivery_note") or "",
        "call": bool(courier.get("call_on_arrival")),
        "packaging": packaging.get("selected_packaging"),
        "payment": payment.get("selected_method"),
        "card": card.get("card_display") if card.get("has_saved_card") else None,
        "card_brand": card.get("card_brand"),
        "slot_id": slot.get("slot_id"),
        "slot_text": slot.get("delivery_time") if slot.get("slot_id") else None,
        "total": details.get("estimated_total"),
        "hold": details.get("card_hold_total"),
        "breakdown": details.get("price_breakdown") or [],
        "suborder_available": bool(suborder.get("available")),
        "suborder": bool(suborder.get("is_suborder") or suborder.get("enabled")),
    }


def normalize_order(raw: dict[str, Any]) -> dict[str, Any]:
    """Bestellung samt Reklamationsdaten; die Anschrift wird weggelassen."""
    warranty = raw.get("warrantyInfo") or {}
    composition = raw.get("priceComposition") or {}

    def amount(key: str) -> float:
        return (composition.get(key) or {}).get("amount") or 0

    def claim(item: dict[str, Any], enabled: bool) -> dict[str, Any]:
        return {
            "inventory_id": item.get("inventoryId"),
            "id": item.get("productId"),
            "name": item.get("name") or "",
            "remaining": item.get("remainingPieces") or 0,
            "claimed": bool(item.get("alreadyClaimed")),
            "price": item.get("pricePerPiece"),
            "enabled": enabled and (item.get("remainingPieces") or 0) > 0,
        }

    return {
        "id": raw.get("id"),
        "state": raw.get("state"),
        "ordered": raw.get("orderTime"),
        "slot": (raw.get("deliverySlot") or {}).get("timeRange"),
        "total": raw.get("totalPrice"),
        "goods": amount("goods"),
        "credits": amount("creditsUsed"),
        "count": raw.get("itemsCount"),
        "note": raw.get("deliveryNote"),
        "add_until": raw.get("addItemsUntil"),
        "actions": raw.get("availableActions") or [],
        "items": [
            {
                "id": item.get("id"),
                "name": item.get("name") or "",
                "amount": item.get("textualAmount") or "",
                "quantity": item.get("quantity") or item.get("amount") or 1,
                "image": image_url((item.get("images") or [None])[0]),
            }
            for item in raw.get("items") or []
        ],
        "claim_active": bool(warranty.get("warrantyActive")),
        "claims": [claim(i, True) for i in warranty.get("enabledData") or []]
        + [claim(i, False) for i in warranty.get("disabledData") or []],
    }


def sort_cards(cards: list[dict[str, Any]], sort: str) -> list[dict[str, Any]]:
    """Nach Preis oder Grundpreis sortieren; kg, l und Stück bleiben getrennt."""
    if sort == "unit-price-asc":
        units = [card["unit"] for card in cards]
        return sorted(
            cards,
            key=lambda c: (
                c["unit_price"] is None, -units.count(c["unit"]), c["unit"], c["unit_price"] or 0
            ),
        )
    if sort in ("price-asc", "price-desc"):
        sign = -1 if sort == "price-desc" else 1
        return sorted(cards, key=lambda c: (c["price"] is None, sign * (c["price"] or 0)))
    return cards


def normalize_filters(payload: dict[str, Any]) -> dict[str, Any]:
    """Filtergruppen des Shops."""
    return {
        "count": payload.get("productsCount"),
        "groups": [
            {
                "title": group.get("title") or "",
                "tag": group.get("tag") or "",
                "options": [
                    {
                        "id": f"{option['key']}:{option['value']}",
                        "title": option.get("title") or "",
                        "count": option.get("matchingProductCount"),
                    }
                    for option in group.get("options") or []
                    if option.get("key") and option.get("value")
                ],
            }
            for group in payload.get("filterGroups") or []
            if group.get("options")
        ],
    }


def _time(value: Any) -> datetime | None:
    try:
        parsed = datetime.fromisoformat(value)
    except (TypeError, ValueError):
        return None
    return parsed if parsed.tzinfo else None


def normalize_delivery(order: dict[str, Any], tracking: dict[str, Any]) -> dict[str, Any]:
    """Nächste Lieferung; Anschrift, Kurier und Standort werden weggelassen."""
    slot = order.get("deliverySlot") or tracking.get("deliverySlot") or {}
    progress = tracking.get("progress") or {}
    early = tracking.get("earlyDelivery") or {}
    status = progress.get("deliveryStatus")
    since = _time(slot.get("since"))
    eta = _time(progress.get("estimatedArrival"))
    floor = (_time(early.get("allowedFrom")) if early.get("requested") else None) or since
    if eta and floor and status == "IN_QUEUE" and eta < floor:
        eta = floor  # Vor Beginn des Fensters liefert Knuspr nicht.
    till = _time(slot.get("till"))
    stops = progress.get("stopsBefore")
    return {
        "id": order.get("id"),
        "since": since.isoformat() if since else None,
        "till": till.isoformat() if till else None,
        "eta": eta.isoformat() if eta else None,
        "status": status,
        "stops": stops if isinstance(stops, int) else None,
        "count": order.get("itemsTotalQuantity") or order.get("itemsCount"),
        "total": ((order.get("priceComposition") or {}).get("total") or {}).get("amount"),
    }


class ShopClient:
    """Lesender Zugriff auf den Shop, dazu Ersatzweg für den Warenkorb."""

    def __init__(self, session: aiohttp.ClientSession, email: str, password: str) -> None:
        self._session = session
        self._email = email
        self._password = password
        self._logged_in_at = 0.0
        self._login_lock = asyncio.Lock()
        self._cards: dict[int, tuple[float, dict[str, Any]]] = {}
        self._brands: dict[int, str] = {}
        self._own_brands: tuple[float, set[str]] | None = None

    async def login(self, force: bool = False) -> dict[str, Any] | None:
        """Anmelden; nach zwei Stunden wird die Sitzung erneuert."""
        async with self._login_lock:
            age = time.monotonic() - self._logged_in_at
            if self._logged_in_at and not force and age < LOGIN_MAX_AGE:
                return None
            status, body = await self._send(
                "POST",
                "/services/frontend-service/login",
                json={"email": self._email, "password": self._password, "name": ""},
            )
            code = body.get("status") if isinstance(body, dict) else None
            if status in (401, 403) or code == 401:
                raise KnusprAuthError("Knuspr hat die Anmeldung abgelehnt.")
            if status >= 400 or code != 200:
                raise KnusprConnectionError("Die Anmeldung bei Knuspr ist fehlgeschlagen.")
            self._logged_in_at = time.monotonic()
            self._cards.clear()
            return body.get("data") or {}

    async def _send(self, method: str, path: str, **kwargs: Any) -> tuple[int, Any]:
        try:
            async with self._session.request(
                method,
                BASE_URL + path,
                timeout=TIMEOUT,
                headers={"Accept": "application/json", "User-Agent": f"ha-knuspr/{VERSION}"},
                **kwargs,
            ) as response:
                text = await response.text()
                try:
                    body = json.loads(text) if text else {}
                except ValueError:
                    body = None
                return response.status, body
        except (aiohttp.ClientError, TimeoutError) as err:
            raise KnusprConnectionError("Knuspr ist gerade nicht erreichbar.") from err

    async def request(self, method: str, path: str, **kwargs: Any) -> Any:
        """Anfrage mit Anmeldung; bei abgelaufener Sitzung einmal neu anmelden."""
        await self.login()
        status, body = await self._send(method, path, **kwargs)
        if status in (401, 403):
            await self.login(force=True)
            status, body = await self._send(method, path, **kwargs)
        if status >= 400 or body is None:
            raise KnusprConnectionError(f"Knuspr meldet einen Fehler ({status}).")
        return body

    async def cards(self, ids: list[int], category_type: str = "normal") -> list[dict[str, Any]]:
        """Produktkarten in der gewünschten Reihenfolge, mit kurzem Zwischenspeicher."""
        now = time.monotonic()
        missing = [
            pid for pid in dict.fromkeys(ids)
            if pid not in self._cards or now - self._cards[pid][0] > CARD_TTL
        ]

        async def fetch(chunk: list[int]) -> None:
            query = "&".join(f"products={pid}" for pid in chunk)
            body = await self.request(
                "GET", f"/api/v1/products/card?{query}&categoryType={quote(category_type, safe='')}"
            )
            for raw in body if isinstance(body, list) else []:
                card = normalize_card(raw)
                if card["id"] is not None:
                    self._cards[card["id"]] = (time.monotonic(), card)

        chunks = [missing[i : i + CARD_CHUNK] for i in range(0, len(missing), CARD_CHUNK)]
        for start in range(0, len(chunks), 3):
            await asyncio.gather(*(fetch(chunk) for chunk in chunks[start : start + 3]))
        return [self._cards[pid][1] for pid in dict.fromkeys(ids) if pid in self._cards]

    async def search(
        self, query: str, offset: int = 0, limit: int = 30,
        sort: str = "recommended", filters: list[str] | None = None,
    ) -> dict[str, Any]:
        """Produktsuche ohne gesponserte Treffer.

        Der Shop sortiert Suchtreffer nicht nach Preis. Dafür werden die passendsten
        Treffer geladen und hier sortiert.
        """
        by_price = sort != "recommended"
        chosen = [dict(zip(("filterSlug", "valueSlug"), f.split(":", 1))) for f in filters or []]
        body = await self.request(
            "GET",
            "/services/frontend-service/search-metadata",
            params={
                "search": query,
                "offset": "0" if by_price else str(offset),
                "limit": str(SORT_WINDOW if by_price else limit),
                "companyId": "1",
                "filterData": json.dumps({"filters": chosen}),
                "canCorrect": "true",
            },
        )
        data = body.get("data") or {}
        sponsored = {
            product.get("productId")
            for product in data.get("productList") or []
            if product.get("productPromotionType") == "SPONSORED"
            or any(badge.get("slug") == "promoted" for badge in product.get("badge") or [])
        }
        found = data.get("productIds") or [p.get("productId") for p in data.get("productList") or []]
        ids = [pid for pid in found if isinstance(pid, int) and pid not in sponsored]
        total = data.get("totalHits") or len(ids)
        products = await self.cards(ids)
        if by_price:
            available = len(products)
            products = sort_cards(products, sort)[offset : offset + limit]
            window = available if total > SORT_WINDOW else None
        else:
            available, window = total, None
        return {
            "products": products,
            "total": total,
            "window": window,
            "next": offset + limit if offset + limit < available else None,
        }

    async def filters(
        self, chosen: list[str], query: str | None = None,
        kind: str = "normal", category: int | None = None,
    ) -> dict[str, Any]:
        """Verfügbare Filter mit Trefferzahlen für eine Suche oder ein Regal."""
        if query is not None:
            path, body = "search", {"search": query, "query": query, "filters": chosen}
        else:
            path = "category"
            body = {"categoryId": category, "categoryType": kind, "filters": chosen}
        return normalize_filters(await self.request("POST", f"/api/v1/filters/{path}", json=body))

    async def brands(self, ids: list[int]) -> dict[int, str]:
        """Marke je Produkt; ändert sich nicht und wird deshalb behalten."""
        missing = [pid for pid in ids if pid not in self._brands]

        async def fetch(chunk: list[int]) -> None:
            query = "&".join(f"products={pid}" for pid in chunk)
            for item in await self.request("GET", f"/api/v1/products?{query}"):
                if item.get("id") is not None:
                    self._brands[item["id"]] = item.get("brand") or ""

        chunks = [missing[i : i + CARD_CHUNK] for i in range(0, len(missing), CARD_CHUNK)]
        for start in range(0, len(chunks), 3):
            await asyncio.gather(*(fetch(chunk) for chunk in chunks[start : start + 3]))
        return {pid: self._brands.get(pid, "") for pid in ids}

    async def own_brands(self) -> set[str]:
        """Namen der Knuspr-Eigenmarken, gesammelt über alle Hauptkategorien."""
        now = time.monotonic()
        if self._own_brands and now - self._own_brands[0] < BRAND_TTL:
            return self._own_brands[1]
        body = await self.request("GET", "/api/v1/categories/normal/subcategories")
        ids = body.get("categoryIds") or []
        names: set[str] = set()
        for start in range(0, len(ids), 4):
            results = await asyncio.gather(
                *(self.filters([OWN_BRAND_FILTER], category=cid) for cid in ids[start : start + 4])
            )
            for result in results:
                options = [o for g in result["groups"] for o in g["options"]]
                # Ohne Eigenmarken in der Kategorie könnte der Filter wirkungslos sein.
                if any(o["id"] == OWN_BRAND_FILTER for o in options):
                    names |= {o["title"] for o in options if o["id"].startswith("marke:")}
        self._own_brands = (now, names)
        return names

    async def delivery(self) -> dict[str, Any] | None:
        """Nächste Lieferung samt Verfolgung oder None."""
        orders = await self.request("GET", "/api/v3/orders/upcoming")
        orders = [o for o in orders if o.get("id")] if isinstance(orders, list) else []
        if not orders:
            return None
        order = min(orders, key=lambda o: (o.get("deliverySlot") or {}).get("since") or "9")
        try:
            tracking = await self.request("GET", f"/api/v2/orders/{int(order['id'])}/delivery-tracking")
        except KnusprConnectionError:
            tracking = {}  # Solange nichts unterwegs ist, gibt es keine Verfolgung.
        return normalize_delivery(order, tracking if isinstance(tracking, dict) else {})

    async def shelf(
        self, kind: str, category: int | None = None, page: int = 0, size: int = 12,
        sort: str = "recommended", filters: list[str] | None = None,
    ) -> dict[str, Any]:
        """Regal: Kategorie, Angebote oder Favoriten."""
        if kind not in SHELF_TYPES:
            raise KnusprError("Unbekanntes Regal.")
        if kind == "normal" and category is None:
            raise KnusprError("Für dieses Regal fehlt die Kategorie.")
        path = f"/{category}" if category is not None else ""
        body = await self.request(
            "GET",
            f"/api/v1/categories/{kind}{path}/products",
            params=[
                ("page", str(page)), ("size", str(size)), ("sort", sort),
                *(("filter", entry) for entry in filters or [""]), ("excludeProductIds", ""),
            ],
        )
        data = body.get("data", body) if isinstance(body, dict) else {}
        ads = {ad.get("productId") for ad in data.get("interactiveProductCardAds") or []}
        batch = data.get("productIds") or []
        ids = [pid for pid in batch if isinstance(pid, int) and pid not in ads]
        card_type = kind if kind != "favorite" else "normal"
        return {
            "products": await self.cards(ids, card_type),
            "next": page + 1 if len(batch) >= size else None,
        }

    async def favourites(self) -> dict[str, Any]:
        """Alle Favoriten."""
        products: list[dict[str, Any]] = []
        for page in range(MAX_FAVOURITE_PAGES):
            result = await self.shelf("favorite", page=page, size=50)
            products += result["products"]
            if result["next"] is None:
                break
        unique = {product["id"]: {**product, "favourite": True} for product in products}
        try:
            brands, own = await asyncio.gather(self.brands(list(unique)), self.own_brands())
        except KnusprConnectionError as err:
            _LOGGER.debug("Favoriten ohne Marken: %s", err)
        else:
            for pid, product in unique.items():
                product["brand"], product["own"] = brands[pid], brands[pid] in own
        return {"products": list(unique.values()), "total": len(unique)}

    async def categories(self, parent: int | None = None) -> list[dict[str, Any]]:
        """Kategorien der obersten Ebene oder Unterkategorien."""
        path = f"/{parent}" if parent is not None else ""
        body = await self.request("GET", f"/api/v1/categories/normal{path}/subcategories")
        ids = [cid for cid in body.get("categoryIds") or [] if isinstance(cid, int)]
        if not ids:
            return []
        query = "&".join(f"categories={cid}" for cid in ids)
        found = await self.request("GET", f"/api/v1/categories?{query}&type=normal")
        by_id = {
            item.get("categoryId"): {
                "id": item.get("categoryId"),
                "name": item.get("name") or "",
                "image": next((url for i in item.get("images") or [] if (url := image_url(i))), None),
                "more": bool(item.get("hasSubcategories")),
            }
            for item in found
        }
        found_ids = [cid for cid in ids if cid in by_id]

        used = {category["image"] for category in by_id.values()}

        async def fill_image(category: dict[str, Any]) -> None:
            # Manche Kategorien haben kein eigenes Bild: Unterkategorie, sonst ein Produkt.
            candidates: list[str | None] = []
            try:
                if parent is None and category["more"]:
                    candidates = [c["image"] for c in await self.categories(category["id"])]
                if not any(url and url not in used for url in candidates):
                    shelf = await self.shelf("normal", category["id"], size=8)
                    candidates += [p["image"] for p in shelf["products"]]
            except KnusprConnectionError as err:
                _LOGGER.debug("Kein Bild für Kategorie %s: %s", category["id"], err)
            category["image"] = next(
                (url for url in candidates if url and url not in used),
                next((url for url in candidates if url), None),
            )
            used.add(category["image"])

        missing = [by_id[cid] for cid in found_ids if not by_id[cid]["image"]]
        for start in range(0, len(missing), 4):
            await asyncio.gather(*(fill_image(c) for c in missing[start : start + 4]))
        return [by_id[cid] for cid in found_ids]

    async def product(self, product_id: int) -> dict[str, Any]:
        """Produktdetails mit Zutaten und Nährwerten."""
        cards = await self.cards([product_id])
        if not cards:
            raise KnusprError("Dieses Produkt gibt es nicht mehr.")

        async def optional(path: str) -> dict[str, Any]:
            try:
                body = await self.request("GET", path)
            except KnusprConnectionError:
                return {}
            return body if isinstance(body, dict) else {}

        detail, composition = await asyncio.gather(
            optional(f"/api/v1/products/{product_id}"),
            optional(f"/api/v1/products/{product_id}/composition"),
        )

        def title(entry: dict[str, Any]) -> str:
            inner = ", ".join(title(sub) for sub in entry.get("ingredients") or [])
            return f"{entry.get('title') or ''} ({inner})" if inner else entry.get("title") or ""

        nutrition = (composition.get("nutritionalValues") or [{}])[0]
        allergens = (composition.get("allergens") or {}).get("contained") or []
        return {
            **cards[0],
            "brand": detail.get("brand"),
            "category_id": detail.get("mainCategoryId"),
            "images": [url for i in detail.get("images") or [] if (url := image_url(i))][:6],
            "countries": [c["name"] for c in detail.get("countries") or [] if c.get("name")],
            "ingredients": composition.get("plainIngredients")
            or ", ".join(title(entry) for entry in composition.get("ingredients") or []),
            "allergens": [a if isinstance(a, str) else a.get("title") or a.get("name") or "" for a in allergens],
            "portion": nutrition.get("portion"),
            "nutrition": {
                key: value
                for key, value in (nutrition.get("values") or {}).items()
                if isinstance(value, dict) and value.get("amount") is not None
            },
        }

    async def cart(self) -> dict[str, Any]:
        """Warenkorb über den Shop."""
        return normalize_cart(await self.request("GET", "/services/frontend-service/v2/cart"))

    async def add(self, product_id: int, quantity: int) -> None:
        """Ersatzweg: Produkt samt laufendem Angebot in den Warenkorb legen."""
        cards = await self.cards([product_id])
        sale_id = cards[0]["sale_id"] if cards else None
        await self.request(
            "POST",
            "/services/frontend-service/v2/cart",
            json={
                "actionId": sale_id, "productId": product_id, "quantity": quantity,
                "recipeId": None, "source": "true:Shopping Lists",
            },
        )

    async def remove(self, line_id: int) -> None:
        """Ersatzweg: Zeile über den Shop entfernen."""
        await self.request(
            "DELETE", "/services/frontend-service/v2/cart", params={"orderFieldId": str(line_id)}
        )


def parse_rpc(content_type: str, text: str, request_id: int) -> dict[str, Any]:
    """JSON-RPC-Antwort aus JSON oder einem Ereignisstrom (SSE) lesen."""
    if "text/event-stream" not in content_type:
        return json.loads(text)
    for block in re.split(r"\r?\n\r?\n", text):
        data = "\n".join(
            line[5:].lstrip() for line in block.splitlines() if line.startswith("data:")
        )
        if not data:
            continue
        message = json.loads(data)
        if message.get("id") == request_id and ("result" in message or "error" in message):
            return message
    raise ValueError("keine Antwort im Ereignisstrom")


class McpClient:
    """Kleiner Client für die offizielle Knuspr-Schnittstelle (MCP über HTTP)."""

    def __init__(
        self, session: aiohttp.ClientSession, token: Callable[..., Awaitable[str]]
    ) -> None:
        self._session = session
        self._token = token
        self._session_id: str | None = None
        self._protocol = "2025-06-18"
        self._ready = False
        self._next_id = 0
        self._lock = asyncio.Lock()

    async def _post(self, payload: dict[str, Any]) -> tuple[int, str, str, str | None]:
        headers = {
            "Accept": "application/json, text/event-stream",
            "Content-Type": "application/json",
            "User-Agent": f"ha-knuspr/{VERSION}",
            "Authorization": f"Bearer {await self._token()}",
        }
        if self._session_id:
            headers["Mcp-Session-Id"] = self._session_id
        if self._ready:
            headers["MCP-Protocol-Version"] = self._protocol
        try:
            async with self._session.post(
                MCP_URL, json=payload, headers=headers, timeout=TIMEOUT, allow_redirects=False
            ) as response:
                return (
                    response.status,
                    response.headers.get("Content-Type", ""),
                    await response.text(),
                    response.headers.get("Mcp-Session-Id"),
                )
        except (aiohttp.ClientError, TimeoutError) as err:
            raise KnusprConnectionError("Die Knuspr-Schnittstelle ist nicht erreichbar.") from err

    async def _rpc(
        self, method: str, params: dict[str, Any], renewed: bool = False
    ) -> dict[str, Any]:
        self._next_id += 1
        request_id = self._next_id
        status, content_type, text, session_id = await self._post(
            {"jsonrpc": "2.0", "id": request_id, "method": method, "params": params}
        )
        if status == 401 and not renewed:
            # Abgelehnt heißt: nicht ausgeführt. Mit frischem Token einmal wiederholen.
            await self._token(force=True)
            return await self._rpc(method, params, renewed=True)
        if status in (401, 403):
            raise KnusprAuthError(
                "Die Knuspr-Schnittstelle hat die Anmeldung abgelehnt. "
                "Bitte in der Integration „Neu konfigurieren“ wählen."
            )
        if status == 404 and self._session_id:
            self._reset()
            raise _SessionExpired
        if status >= 300:
            raise KnusprConnectionError(f"Die Knuspr-Schnittstelle meldet einen Fehler ({status}).")
        if session_id:
            self._session_id = session_id
        try:
            message = parse_rpc(content_type, text, request_id)
        except ValueError as err:
            raise KnusprConnectionError("Unerwartete Antwort der Knuspr-Schnittstelle.") from err
        if "error" in message:
            raise KnusprError(str((message["error"] or {}).get("message") or "Unbekannter Fehler"))
        return message.get("result") or {}

    def _reset(self) -> None:
        self._session_id = None
        self._ready = False

    async def _connect(self) -> None:
        async with self._lock:
            if self._ready:
                return
            self._session_id = None
            result = await self._rpc(
                "initialize",
                {
                    "protocolVersion": self._protocol,
                    "capabilities": {},
                    "clientInfo": {"name": "home-assistant-knuspr", "version": VERSION},
                },
            )
            self._protocol = result.get("protocolVersion") or self._protocol
            self._ready = True
            await self._post({"jsonrpc": "2.0", "method": "notifications/initialized"})

    async def tools(self) -> list[str]:
        """Namen der freigegebenen Funktionen."""
        await self._connect()
        result = await self._rpc("tools/list", {})
        return [tool.get("name") for tool in result.get("tools") or []]

    async def call(self, tool: str, arguments: dict[str, Any] | None = None, *, retry: bool = True) -> Any:
        """Funktion aufrufen und das JSON-Ergebnis zurückgeben."""
        await self._connect()
        try:
            result = await self._rpc("tools/call", {"name": tool, "arguments": arguments or {}})
        except _SessionExpired:
            # Bei abgelaufener Sitzung wurde nichts ausgeführt, ein zweiter Versuch ist sicher.
            if not retry:
                raise KnusprConnectionError("Die Sitzung bei Knuspr ist abgelaufen.") from None
            return await self.call(tool, arguments, retry=False)
        text = "\n".join(
            part.get("text") or "" for part in result.get("content") or [] if part.get("type") == "text"
        )
        data = result.get("structuredContent")
        if data is None:
            try:
                data = json.loads(text)
            except ValueError:
                data = {"message": text}
        elif set(data) == {"result"}:
            data = data["result"]
            if isinstance(data, str):
                try:
                    data = json.loads(data)
                except ValueError:
                    data = {"message": data}
        failed = result.get("isError") or (isinstance(data, dict) and data.get("success") is False)
        if failed:
            message = data.get("message") or data.get("error") if isinstance(data, dict) else None
            raise KnusprError(str(message or text or "Knuspr hat die Aktion abgelehnt.")[:400])
        return data


class _SessionExpired(KnusprConnectionError):
    """Interne Kennung: MCP-Sitzung ist abgelaufen."""

    def __init__(self) -> None:
        super().__init__("Die Sitzung bei Knuspr ist abgelaufen.")
