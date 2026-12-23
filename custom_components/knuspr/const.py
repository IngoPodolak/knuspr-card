"""Konstanten der Knuspr-Integration."""
from __future__ import annotations

DOMAIN = "knuspr"
VERSION = "0.3.2"

BASE_URL = "https://www.knuspr.de"
CDN_URL = "https://cdn.knuspr.de"
MCP_URL = "https://mcp.knuspr.de/mcp"

# Domain der Integration, deren Zugangsdaten auf Wunsch übernommen werden.
ROHLIK_DOMAIN = "rohlikcz"
ROHLIK_SITE = "de"

CONF_ADMIN_ONLY = "admin_only"

STATIC_URL = "/knuspr_static"
CARD_FILE = "knuspr-card.js"

# Anmeldung an der offiziellen Schnittstelle (OAuth)
AUTHORIZE_URL = "https://identity.knuspr.de/oauth2/authorize"
TOKEN_URL = "https://identity.knuspr.de/oauth2/token"
REGISTER_URL = "https://identity.knuspr.de/connect/register"
# Knuspr erlaubt fremden Programmen nur den eigenen Rechner als Rückkehradresse. Dort läuft
# nichts: Der Nutzer kopiert die Adresse aus dem Browser in die Einrichtung.
REDIRECT_URL = "http://localhost:33418/callback"
SCOPES = "openid email roles"
CONF_CLIENT_ID = "client_id"
CONF_CLIENT_SECRET = "client_secret"
CONF_OAUTH_TOKEN = "token"
