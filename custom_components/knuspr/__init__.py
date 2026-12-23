"""Knuspr-Einkauf für Home Assistant."""
from __future__ import annotations

from pathlib import Path

import aiohttp

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_EMAIL, CONF_PASSWORD
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed, ConfigEntryNotReady
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_create_clientsession
from homeassistant.helpers.typing import ConfigType

from .api import KnusprAuthError, KnusprError, McpClient, ShopClient
from .const import CARD_FILE, DOMAIN, STATIC_URL, VERSION
from .oauth import TokenProvider
from .shop import KnusprShop
from .websocket import async_register

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type KnusprConfigEntry = ConfigEntry[KnusprShop]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Karte ausliefern und Schnittstelle für die Karte anmelden."""
    folder = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(folder), cache_headers=True)]
    )
    add_extra_js_url(hass, f"{STATIC_URL}/{CARD_FILE}?v={VERSION}")
    async_register(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: KnusprConfigEntry) -> bool:
    """Verbindung prüfen und Shop bereitstellen."""
    if CONF_PASSWORD in entry.data:
        # Bis 0.3 lag hier das Passwort. Es wird nicht mehr gebraucht.
        hass.config_entries.async_update_entry(
            entry, data={k: v for k, v in entry.data.items() if k not in (CONF_EMAIL, CONF_PASSWORD)}
        )
    token = TokenProvider(hass, entry)
    try:
        await token()
    except KnusprAuthError as err:
        raise ConfigEntryAuthFailed(str(err)) from err
    except KnusprError as err:
        raise ConfigEntryNotReady(str(err)) from err
    # Eigene Sitzung, damit Shop-Cookies nie an die MCP-Schnittstelle gehen und umgekehrt.
    entry.runtime_data = KnusprShop(
        ShopClient(async_create_clientsession(hass, cookie_jar=aiohttp.CookieJar(quote_cookie=False))),
        McpClient(async_create_clientsession(hass, cookie_jar=aiohttp.DummyCookieJar()), token),
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: KnusprConfigEntry) -> bool:
    """Eintrag entladen."""
    return True
