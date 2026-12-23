"""Anmeldung an der offiziellen Knuspr-Schnittstelle im Browser (OAuth mit PKCE)."""
from __future__ import annotations

import logging
from typing import Any

import aiohttp

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.config_entry_oauth2_flow import (
    LocalOAuth2ImplementationWithPkce, OAuth2Session,
)

from .api import TIMEOUT, KnusprAuthError, KnusprConnectionError
from .const import (
    AUTHORIZE_URL, CONF_CLIENT_ID, CONF_CLIENT_SECRET, CONF_OAUTH_TOKEN, DOMAIN, MCP_URL,
    REDIRECT_URL, REGISTER_URL, SCOPES, TOKEN_URL,
)

_LOGGER = logging.getLogger(__name__)

NOT_CONNECTED = (
    "Für Kasse, Lieferzeit und Bestellungen fehlt die Knuspr-Verbindung. Öffne Einstellungen → "
    "Geräte & Dienste → Knuspr Shop und wähle im Menü des Eintrags „Neu konfigurieren“."
)


class KnusprOAuth(LocalOAuth2ImplementationWithPkce):
    """OAuth-Zugang mit der eigenen Client-Kennung dieses Home Assistant."""

    def __init__(self, hass: HomeAssistant, client_id: str, client_secret: str) -> None:
        super().__init__(
            hass, DOMAIN, client_id, AUTHORIZE_URL, TOKEN_URL, client_secret=client_secret
        )

    @property
    def redirect_uri(self) -> str:
        """Rückkehradresse, die Knuspr zulässt."""
        return REDIRECT_URL

    @property
    def extra_authorize_data(self) -> dict[str, Any]:
        """Berechtigungen und Ziel der Anmeldung."""
        return {"scope": SCOPES, "resource": MCP_URL, **super().extra_authorize_data}

    @property
    def extra_token_resolve_data(self) -> dict[str, Any]:
        """Ziel auch beim Einlösen angeben."""
        return {"resource": MCP_URL, **super().extra_token_resolve_data}


async def async_register_client(hass: HomeAssistant) -> tuple[str, str]:
    """Dieses Home Assistant bei Knuspr als Client anmelden (dynamische Registrierung)."""
    try:
        async with async_get_clientsession(hass).post(
            REGISTER_URL,
            json={
                "client_name": "Home Assistant (Knuspr Shop)",
                "redirect_uris": [REDIRECT_URL],
                "grant_types": ["authorization_code", "refresh_token"],
                "response_types": ["code"],
                "token_endpoint_auth_method": "client_secret_post",
                "scope": SCOPES,
            },
            timeout=TIMEOUT,
        ) as response:
            if response.status not in (200, 201):
                _LOGGER.error(
                    "Registrierung bei Knuspr fehlgeschlagen (%s): %s",
                    response.status, (await response.text())[:300],
                )
                raise KnusprConnectionError("Knuspr hat die Registrierung abgelehnt.")
            data = await response.json(content_type=None)
    except (aiohttp.ClientError, TimeoutError, ValueError) as err:
        raise KnusprConnectionError("Knuspr ist gerade nicht erreichbar.") from err
    if not isinstance(data, dict) or not data.get("client_id"):
        raise KnusprConnectionError("Knuspr hat keine Client-Kennung geliefert.")
    return data["client_id"], data.get("client_secret") or ""


class TokenProvider:
    """Liefert ein gültiges Zugriffstoken und erneuert es bei Bedarf."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self._hass = hass
        self._entry = entry
        self._session: OAuth2Session | None = None
        if entry.data.get(CONF_OAUTH_TOKEN) and entry.data.get(CONF_CLIENT_ID):
            self._session = OAuth2Session(
                hass,
                entry,
                KnusprOAuth(hass, entry.data[CONF_CLIENT_ID], entry.data.get(CONF_CLIENT_SECRET, "")),
            )

    async def __call__(self, force: bool = False) -> str:
        """Zugriffstoken; force erneuert auch ein noch gültiges."""
        if self._session is None:
            raise KnusprAuthError(NOT_CONNECTED)
        token = self._session.token
        if force:
            self._hass.config_entries.async_update_entry(
                self._entry,
                data={**self._entry.data, CONF_OAUTH_TOKEN: {**token, "expires_at": 0}},
            )
        if not self._session.valid_token and not token.get("refresh_token"):
            raise KnusprAuthError(NOT_CONNECTED)
        try:
            await self._session.async_ensure_token_valid()
        except aiohttp.ClientResponseError as err:
            if err.status in (400, 401, 403):
                raise KnusprAuthError(NOT_CONNECTED) from err
            raise KnusprConnectionError("Knuspr ist gerade nicht erreichbar.") from err
        except (aiohttp.ClientError, TimeoutError) as err:
            raise KnusprConnectionError("Knuspr ist gerade nicht erreichbar.") from err
        return self._session.token["access_token"]
