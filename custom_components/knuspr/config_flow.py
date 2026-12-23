"""Einrichtung der Knuspr-Integration."""
from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import aiohttp
import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.const import CONF_EMAIL, CONF_PASSWORD
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_create_clientsession
from homeassistant.helpers.selector import (
    BooleanSelector, TextSelector, TextSelectorConfig, TextSelectorType,
)

from .api import KnusprAuthError, KnusprError, ShopClient
from .const import CONF_ADMIN_ONLY, DOMAIN, ROHLIK_DOMAIN, ROHLIK_SITE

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
        return self.async_create_entry(
            title="Knuspr", data={CONF_EMAIL: email, CONF_PASSWORD: password}
        )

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
