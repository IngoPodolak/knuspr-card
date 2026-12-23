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
    SOURCE_REAUTH, SOURCE_RECONFIGURE, ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    BooleanSelector, TextSelector,
)

from .api import KnusprError
from .const import (
    CONF_ADMIN_ONLY, CONF_CLIENT_ID, CONF_CLIENT_SECRET, CONF_OAUTH_TOKEN, DOMAIN,
    REDIRECT_URL,
)
from .oauth import KnusprOAuth, async_register_client

_LOGGER = logging.getLogger(__name__)

CONF_ANSWER = "answer"


class KnusprConfigFlow(ConfigFlow, domain=DOMAIN):
    """Anmeldung über die offizielle Freigabe von Knuspr, ohne Passwort."""

    VERSION = 1

    def __init__(self) -> None:
        """Zwischenstand der Einrichtung."""
        self._oauth: KnusprOAuth | None = None
        self._url = ""

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Optionen."""
        return KnusprOptionsFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ablauf erklären, dann bei Knuspr anmelden."""
        return await self._explain("user", user_input)

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Verbindung erneuern."""
        return await self._explain("reconfigure", user_input)

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        """Verbindung ist abgelaufen."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Verbindung erneuern."""
        return await self._explain("reauth_confirm", user_input)

    async def _explain(self, step_id: str, user_input: dict[str, Any] | None) -> ConfigFlowResult:
        if user_input is None:
            return self.async_show_form(step_id=step_id, data_schema=vol.Schema({}))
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
            return self.async_update_reload_and_abort(self._get_reconfigure_entry(), data=update)
        if self.source == SOURCE_REAUTH:
            return self.async_update_reload_and_abort(self._get_reauth_entry(), data=update)
        return self.async_create_entry(title="Knuspr", data=update)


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
