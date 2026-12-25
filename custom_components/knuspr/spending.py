"""Ausgaben: Bestellhistorie einmal laden, danach nur Neues, und daraus alle Summen bilden."""
from __future__ import annotations

import asyncio
import logging
import re
import time
from collections import defaultdict
from collections.abc import Callable, Coroutine
from datetime import date, datetime, timedelta
from typing import Any, Protocol

from .api import BERLIN, KnusprError, McpClient, ShopClient

_LOGGER = logging.getLogger(__name__)

FIRST_DAY = date(2015, 1, 1)
SYNC_TTL = 1800
RECHECK_DAYS = 21  # So lange können Gutschriften eine Bestellung noch verändern.
MAX_PAGES = 200
ROWS = 100
LEVELS = {"categories_l0": "0", "categories": "1", "categories_l2": "2", "categories_l3": "3"}
NO_CATEGORY = "Uncategorized"


class Storage(Protocol):
    """Der Teil von Home Assistants Store, der hier gebraucht wird."""

    async def async_load(self) -> dict[str, Any] | None: ...
    async def async_save(self, data: dict[str, Any]) -> None: ...


def _row(name: str, spent: float, units: float) -> dict[str, Any]:
    return {
        "name": name,
        "spent": round(spent, 2),
        "units": round(units, 2),
        "avg_unit_price": round(spent / units, 2) if units else 0,
    }


class OrderBook:
    """Gelieferte Bestellungen mit Artikeln; bleibt in Home Assistant gespeichert."""

    def __init__(
        self,
        mcp: McpClient,
        web: ShopClient,
        store: Storage | None = None,
        spawn: Callable[[Coroutine[Any, Any, None]], asyncio.Task[None]] = asyncio.create_task,
    ) -> None:
        self._mcp = mcp
        self._web = web
        self._store = store
        self._spawn = spawn
        self._data: dict[str, Any] | None = None
        self._task: asyncio.Task[None] | None = None
        self._synced: float | None = None
        self.error: str | None = None
        self._revision = object()  # Wechselt, sobald sich Bestellungen ändern.
        self._bought: tuple[object, dict[int, dict[str, Any]]] | None = None

    async def load(self) -> None:
        """Gespeicherten Stand lesen."""
        if self._data is None:
            stored = await self._store.async_load() if self._store else None
            if self._data is None:
                self._revision = object()
                self._data = stored or {"orders": {}, "categories": {}, "complete": False}

    @property
    def loading(self) -> bool:
        """Läuft gerade ein Abgleich?"""
        return self._task is not None and not self._task.done()

    async def refresh(self, force: bool = False, wait: bool = False) -> None:
        """Bei Bedarf im Hintergrund abgleichen."""
        await self.load()
        stale = self._synced is None or time.monotonic() - self._synced > SYNC_TTL
        if not self.loading and (force or stale):
            self._task = self._spawn(self._sync())
        if wait and self._task is not None:
            await asyncio.shield(self._task)

    async def _sync(self) -> None:
        self.error = None
        try:
            await self._sync_orders()
            await self._sync_categories()
        except KnusprError as err:
            self.error = str(err)
            _LOGGER.warning("Ausgaben konnten nicht abgeglichen werden: %s", err)
        except Exception:
            self.error = "Die Bestellungen konnten nicht gelesen werden."
            _LOGGER.exception("Ausgaben konnten nicht abgeglichen werden")
        # Auch nach einem Fehler nicht bei jedem Aufruf sofort wieder anfragen.
        self._synced = time.monotonic()

    async def _save(self) -> None:
        if self._store:
            await self._store.async_save(self._data)

    async def _sync_orders(self) -> None:
        orders = self._data["orders"]
        start = FIRST_DAY
        if self._data["complete"] and orders:
            newest = date.fromisoformat(max(order["date"] for order in orders.values()))
            start = newest - timedelta(days=RECHECK_DAYS)
        end = datetime.now(BERLIN).date() + timedelta(days=1)
        seen: set[str] = set()
        for _ in range(MAX_PAGES):
            body = await self._mcp.call(
                "fetch_orders",
                {
                    "order_type": "delivered",
                    "limit": 15,
                    "date_from": start.isoformat(),
                    "date_to": end.isoformat(),
                },
            )
            page = {
                str(raw["id"]): entry
                for raw in body.get("orders") or []
                if raw.get("id") and (entry := self._entry(raw))
            }
            if not page:
                break
            fresh = page.keys() - seen
            seen |= fresh
            orders.update(page)
            self._revision = object()
            await self._save()
            # Der Endtag zählt bei Knuspr nicht mit. Deshalb einen Tag überlappen, damit an der
            # Seitengrenze keine zweite Bestellung desselben Tages fehlt.
            if fresh:
                oldest = min(max(order["date"], order["slot"]) for order in page.values())
                end = min(end, date.fromisoformat(oldest) + timedelta(days=1))
            else:
                oldest = min(order["date"] for order in page.values())
                end = min(end - timedelta(days=1), date.fromisoformat(oldest))
            if end <= start:
                break
        self._data["complete"] = True
        await self._save()

    @staticmethod
    def _entry(raw: dict[str, Any]) -> dict[str, Any] | None:
        """Nur behalten, was für die Auswertung nötig ist; keine Anschrift."""
        try:
            day = date.fromisoformat((raw.get("orderTime") or "")[:10]).isoformat()
            total = float(raw["totalPrice"])
        except (KeyError, TypeError, ValueError):
            return None
        slot = (raw.get("deliverySlot") or {}).get("timeRange") or ""
        return {
            "date": day,
            "slot": slot[:10] if re.match(r"\d{4}-\d\d-\d\d", slot) else day,
            "time": raw["orderTime"],
            "total": total,
            "count": raw.get("itemsCount") or 0,
            "bags": raw.get("selectedPackaging"),
            "items": [
                [item["id"], item.get("name") or "", item.get("quantity") or 1, item.get("totalPrice") or 0]
                for item in raw.get("items") or []
                if item.get("id")
            ],
        }

    async def _sync_categories(self) -> None:
        known = self._data["categories"]
        wanted = {
            item[0] for order in self._data["orders"].values() for item in order["items"]
        }
        missing = sorted(pid for pid in wanted if str(pid) not in known)
        for start in range(0, len(missing), 50):
            chunk = missing[start : start + 50]
            found = await self._web.product_categories(chunk)
            # Nicht mehr geführte Produkte bleiben leer und werden nicht ständig neu gefragt.
            known.update({str(pid): found.get(pid, {}) for pid in chunk})
            await self._save()

    def purchases(self) -> dict[int, dict[str, Any]]:
        """Je Artikel: Name, letzter Kauf, Häufigkeit und einzelne Käufe, neueste zuerst."""
        orders = (self._data or {}).get("orders") or {}
        if self._bought is None or self._bought[0] is not self._revision:
            found: dict[int, dict[str, Any]] = {}
            for order in sorted(orders.values(), key=lambda order: order["time"], reverse=True):
                for pid, name, units, spent in order["items"]:
                    entry = found.setdefault(pid, {"name": name, "last": order["date"], "history": []})
                    entry["history"].append({"date": order["date"], "units": units, "spent": spent})
            self._bought = (self._revision, found)
        return self._bought[1]

    def category_text(self, product_id: int) -> str:
        """Alle Kategorien eines Artikels, damit auch danach gesucht werden kann."""
        return " ".join(((self._data or {}).get("categories") or {}).get(str(product_id), {}).values())

    def summary(self) -> dict[str, Any]:
        """Alle Werte im Format der Karte."""
        assert self._data is not None
        orders = sorted(self._data["orders"].values(), key=lambda order: order["time"])
        if not orders:
            return {}
        today = datetime.now(BERLIN).date()
        year, month = f"{today:%Y}", f"{today:%Y-%m}"
        spans = {
            "all_time": orders,
            "this_year": [o for o in orders if o["date"].startswith(year)],
            "this_month": [o for o in orders if o["date"].startswith(month)],
        }

        def total(rows: list[dict[str, Any]], **extra: Any) -> dict[str, Any]:
            spent = round(sum(o["total"] for o in rows), 2)
            average = round(spent / len(rows), 2) if rows else 0
            return {
                "state": spent,
                "attributes": {"order_count": len(rows), "average_order_value": average, **extra},
            }

        by_year: dict[str, float] = defaultdict(float)
        by_month: dict[str, float] = defaultdict(float)
        for order in orders:
            by_year[order["date"][:4]] += order["total"]
            by_month[order["date"][:7]] += order["total"]
        months = []
        for back in range(11, -1, -1):
            number = today.year * 12 + today.month - 1 - back
            key = f"{number // 12}-{number % 12 + 1:02d}"
            months.append({"at": f"{key}-01T00:00:00", "total": round(by_month[key], 2)})

        last = orders[-1]
        values = {
            "monthly_spent": total(spans["this_month"]),
            "yearly_spent": total(spans["this_year"]),
            "alltime_spent": total(
                orders,
                first_order_date=orders[0]["date"],
                by_year={key: {"total": round(value, 2)} for key, value in by_year.items()},
            ),
            "last_order": {
                "state": last["time"],
                "attributes": {"Items": last["count"], "Price": last["total"]},
            },
            "is_reusable": {
                "state": "off" if last["bags"] == "PAPER_BAGS" else "on",
                "attributes": {},
            },
            "months": months,
        }
        for span, rows in spans.items():
            values |= self._breakdown(span, rows)
        return values

    def _breakdown(self, span: str, orders: list[dict[str, Any]]) -> dict[str, Any]:
        items: dict[int, list[Any]] = {}
        groups: dict[str, dict[str, list[float]]] = {
            key: defaultdict(lambda: [0.0, 0.0]) for key in LEVELS
        }
        for order in orders:
            for pid, name, units, spent in order["items"]:
                item = items.setdefault(pid, [name, 0.0, 0.0])
                item[0] = name
                item[1] += spent
                item[2] += units
                levels = self._data["categories"].get(str(pid)) or {}
                for key, level in LEVELS.items():
                    group = groups[key][levels.get(level) or NO_CATEGORY]
                    group[0] += spent
                    group[1] += units
        whole = round(sum(item[1] for item in items.values()), 2)
        lists = {
            key: ("categories", [_row(name, *sums) for name, sums in group.items()])
            for key, group in groups.items()
        }
        lists["items"] = ("items", [{"id": pid, **_row(*item)} for pid, item in items.items()])
        return {
            f"{key}_{span}": {
                "state": len(rows),
                "attributes": {
                    kind: sorted(rows, key=lambda row: -row["spent"])[:ROWS],
                    "total": whole,
                },
            }
            for key, (kind, rows) in lists.items()
        }
