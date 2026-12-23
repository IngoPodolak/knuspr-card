"""WebSocket-Schnittstelle für die Dashboard-Karte."""
from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback

from .api import KnusprAuthError, KnusprError
from .const import CONF_ADMIN_ONLY, DOMAIN
from .shop import PROTECTED

_LOGGER = logging.getLogger(__name__)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Befehle anmelden."""
    websocket_api.async_register_command(hass, ws_call)
    websocket_api.async_register_command(hass, ws_status)


def _entry(hass: HomeAssistant):
    return next(
        (e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED),
        None,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "knuspr/call",
        vol.Required("action"): str,
        vol.Optional("data", default=dict): dict,
    }
)
@websocket_api.async_response
async def ws_call(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Aktion der Karte ausführen."""
    entry = _entry(hass)
    if entry is None:
        connection.send_error(msg["id"], "not_ready", "Knuspr ist nicht eingerichtet oder nicht verbunden.")
        return
    admin_only = entry.options.get(CONF_ADMIN_ONLY, True)
    if msg["action"] in PROTECTED and admin_only and not connection.user.is_admin:
        connection.send_error(
            msg["id"], "unauthorized", "Das dürfen nur Administratoren (Einstellung der Integration)."
        )
        return
    try:
        result = await entry.runtime_data.run(msg["action"], dict(msg["data"]))
    except KnusprAuthError as err:
        entry.async_start_reauth(hass)
        connection.send_error(msg["id"], "auth", str(err))
    except KnusprError as err:
        connection.send_error(msg["id"], "knuspr", str(err))
    except Exception:
        _LOGGER.exception("Unerwarteter Fehler bei der Aktion %s", msg["action"])
        connection.send_error(msg["id"], "unknown", "Unerwarteter Fehler. Details stehen im Protokoll.")
    else:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): "knuspr/status"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_status(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Verbindungstest: Welche Wege funktionieren? Gibt keine Kontodaten aus."""
    entry = _entry(hass)
    result: dict[str, Any] = {"loaded": entry is not None}
    if entry is not None:
        shop = entry.runtime_data
        for name, test in (("shop", shop.web.categories), ("mcp", shop.mcp.tools)):
            try:
                value = await test()
                result[name] = value if name == "mcp" else "ok"
            except KnusprError as err:
                result[f"{name}_error"] = str(err)
    connection.send_result(msg["id"], result)
