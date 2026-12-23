"""Einrichtung der Knuspr-Integration."""
from __future__ import annotations

import logging
import time
from collections.abc import Mapping
from typing import Any

import aiohttp
import voluptuous as vol
from yarl import URL

from homeassistant.config_entries import (
    SOURCE_RECONFIGURE, ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow,
)
from homeassistant.const import CONF_EMAIL, CONF_PASSWORD
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_create_clientsession
from homeassistant.helpers.selector import (
    BooleanSelector, TextSelector, TextSelectorConfig, TextSelectorType,
)

from .api import KnusprAuthError, KnusprError, ShopClient
from .const import (
    CONF_ADMIN_ONLY, CONF_CLIENT_ID, CONF_CLIENT_SECRET, CONF_OAUTH_TOKEN, DOMAIN,
    REDIRECT_URL, ROHLIK_DOMAIN, ROHLIK_SITE,
)
from .oauth import KnusprOAuth, async_register_client

_LOGGER = logging.getLogger(__name__)

CONF_ANSWER = "answer"

PASSWORD = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD, autocomplete="current-password"))
LOGIN_SCHEMA = vol.Schema(
    {
        vol.Required(CONF_EMAIL): TextSelector(
            TextSelectorConfig(type=TextSelectorType.EMAIL, autocomplete="username")
        ),
        vol.Required(CONF_PASSWORD): PASSWORD,
    }
)


class KnusprConfigFlow(ConfigFlow, domain=DOMAIN):
    """Anmeldung mit eigenen Zugangsdaten oder mit denen der Rohlík-Integration."""

    VERSION = 1

    def __init__(self) -> None:
        """Zwischenstand der Einrichtung."""
        self._data: dict[str, Any] = {}
        self._oauth: KnusprOAuth | None = None
        self._url = ""

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Optionen."""
        return KnusprOptionsFlow()

    async def _check(self, email: str, password: str) -> tuple[str | None, dict[str, str]]:
        client = ShopClient(
            async_create_clientsession(self.hass, cookie_jar=aiohttp.CookieJar(quote_cookie=False)),
            email,
            password,
        )
        try:
            data = await client.login() or {}
        except KnusprAuthError:
            return None, {"base": "invalid_auth"}
        except KnusprError:
            return None, {"base": "cannot_connect"}
        user_id = (data.get("user") or {}).get("id")
        return str(user_id or email.lower()), {}

    def _rohlik_entry(self) -> ConfigEntry | None:
        return next(
            (
                e for e in self.hass.config_entries.async_entries(ROHLIK_DOMAIN)
                if e.data.get("site") == ROHLIK_SITE and e.data.get(CONF_PASSWORD)
            ),
            None,
        )

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Auswahl anbieten, wenn Knuspr schon in der Rohlík-Integration angemeldet ist."""
        if self._rohlik_entry():
            return self.async_show_menu(step_id="user", menu_options=["reuse", "login"])
        return await self.async_step_login()

    async def async_step_reuse(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Zugangsdaten nach ausdrücklicher Bestätigung übernehmen."""
        source = self._rohlik_entry()
        if source is None:
            return await self.async_step_login()
        errors: dict[str, str] = {}
        if user_input is not None:
            email, password = source.data[CONF_EMAIL], source.data[CONF_PASSWORD]
            user_id, errors = await self._check(email, password)
            if user_id:
                return await self._create(user_id, email, password)
        return self.async_show_form(step_id="reuse", data_schema=vol.Schema({}), errors=errors)

    async def async_step_login(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Zugangsdaten eingeben."""
        errors: dict[str, str] = {}
        if user_input is not None:
            user_id, errors = await self._check(user_input[CONF_EMAIL], user_input[CONF_PASSWORD])
            if user_id:
                return await self._create(user_id, user_input[CONF_EMAIL], user_input[CONF_PASSWORD])
        return self.async_show_form(step_id="login", data_schema=LOGIN_SCHEMA, errors=errors)

    async def _create(self, user_id: str, email: str, password: str) -> ConfigFlowResult:
        await self.async_set_unique_id(user_id)
        self._abort_if_unique_id_configured()
        self._data = {CONF_EMAIL: email, CONF_PASSWORD: password}
        return await self.async_step_link()

    async def async_step_link(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Verbindung für Kasse und Bestellungen jetzt oder später."""
        return self.async_show_menu(step_id="link", menu_options=["connect", "later"])

    async def async_step_later(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ohne Kasse und Bestellungen einrichten."""
        return self.async_create_entry(title="Knuspr", data=self._data)

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Verbindung für Kasse und Bestellungen herstellen oder erneuern."""
        if user_input is None:
            return self.async_show_form(step_id="reconfigure", data_schema=vol.Schema({}))
        return await self.async_step_connect()

    async def async_step_connect(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Anmeldung bei Knuspr; die Rückkehradresse wird aus dem Browser hierher kopiert."""
        errors: dict[str, str] = {}
        if user_input is not None and self._oauth is not None:
            try:
                answer = URL(user_input[CONF_ANSWER].strip()).query
            except ValueError:
                answer = {}
            ours = answer.get("state") == URL(self._url).query["state"]
            if ours and "error" in answer:
                return self.async_abort(reason="access_denied")
            if ours and answer.get("code"):
                if token := await self._redeem(answer["code"]):
                    return self._connected(token)
                errors["base"] = "code_rejected"
                self._oauth = None  # Ein Code gilt nur einmal, deshalb ganz neu beginnen.
            else:
                errors[CONF_ANSWER] = "invalid_answer"
        if self._oauth is None:
            try:
                client_id, client_secret = await async_register_client(self.hass)
            except KnusprError:
                return self.async_abort(reason="cannot_connect")
            self._oauth = KnusprOAuth(self.hass, client_id, client_secret)
            self._url = await self._oauth.async_generate_authorize_url(self.flow_id)
        return self.async_show_form(
            step_id="connect",
            data_schema=vol.Schema({vol.Required(CONF_ANSWER): TextSelector()}),
            description_placeholders={"url": self._url, "example": f"{REDIRECT_URL}?code=…"},
            errors=errors,
        )

    async def _redeem(self, code: str) -> dict[str, Any] | None:
        """Code gegen Token tauschen."""
        assert self._oauth is not None
        try:
            token = await self._oauth.async_resolve_external_data(
                {"code": code, "state": {"redirect_uri": REDIRECT_URL}}
            )
            token["expires_in"] = int(token.get("expires_in") or 300)
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            _LOGGER.error("Knuspr hat kein Token geliefert: %s", type(err).__name__)
            return None
        token["expires_at"] = time.time() + token["expires_in"]
        if not token.get("refresh_token"):
            _LOGGER.warning("Knuspr erlaubt keine dauerhafte Verbindung; sie läuft bald ab")
        return token

    def _connected(self, token: dict[str, Any]) -> ConfigFlowResult:
        """Verbindung speichern."""
        assert self._oauth is not None
        update = {
            CONF_CLIENT_ID: self._oauth.client_id,
            CONF_CLIENT_SECRET: self._oauth.client_secret,
            CONF_OAUTH_TOKEN: token,
        }
        if self.source == SOURCE_RECONFIGURE:
            return self.async_update_reload_and_abort(
                self._get_reconfigure_entry(), data_updates=update
            )
        return self.async_create_entry(title="Knuspr", data={**self._data, **update})

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        """Neue Anmeldung nötig."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Neues Passwort abfragen."""
        entry = self._get_reauth_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            user_id, errors = await self._check(entry.data[CONF_EMAIL], user_input[CONF_PASSWORD])
            if user_id:
                return self.async_update_reload_and_abort(
                    entry, data_updates={CONF_PASSWORD: user_input[CONF_PASSWORD]}
                )
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=vol.Schema({vol.Required(CONF_PASSWORD): PASSWORD}),
            errors=errors,
        )


class KnusprOptionsFlow(OptionsFlow):
    """Optionen der Integration."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Rechte für Stornieren und Reklamieren."""
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        current = self.config_entry.options.get(CONF_ADMIN_ONLY, True)
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema({vol.Required(CONF_ADMIN_ONLY, default=current): BooleanSelector()}),
        )
