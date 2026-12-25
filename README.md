# Knuspr Shop für Home Assistant

Bei [Knuspr](https://www.knuspr.de) einkaufen, ohne das Dashboard zu verlassen: stöbern, suchen, Favoriten, Warenkorb, Lieferzeit, Bestellungen und Reklamationen. Integration und Karte stecken in einem Paket, die Optik passt zu Bubble Card.

> Inoffizielles Projekt, nicht von Knuspr und nicht mit Knuspr verbunden. Testversion.

![Desktop](docs/images/desktop.png)

<img src="docs/images/handy.png" width="300" alt="Smartphone">

*Bilder mit Beispieldaten.*

## Was geht

| Bereich | Funktionen |
|---|---|
| Stöbern | Suche, Kategorien, Angebote, Favoriten, Produktdetails mit Zutaten und Nährwerten |
| Preise | Rabattpreis, Streichpreis, Grundpreis pro kg/l/Stück, Badges wie im Shop |
| Warenkorb | Mengen ändern, Mindestbestellwert, Ersparnis |
| Kasse | Lieferzeit wählen und reservieren, Verpackung, Kurier-Notiz, zu laufender Bestellung dazulegen |
| Lieferung | Restzeit, Schritte, Stopps, Nachricht des Kuriers, Inhalt, alle Lieferfenster mit freien Plätzen |
| Gekaufte Artikel | Alle früheren Käufe durchsuchen, nach letztem Kauf oder Häufigkeit sortieren, nachkaufen |
| Ausgaben | Monat, Jahr, Gesamt, Kategorien, Artikel, Guthaben, Taschen und Xtra; beim ersten Öffnen werden alle Bestellungen einmal gelesen |
| Bestellungen | Nochmal bestellen, Notiz ändern, stornieren, reklamieren |

## Was nicht geht

- **Verbindlich bestellen:** Knuspr gibt den letzten Schritt nicht frei. Die Karte öffnet dafür die Zahlungsseite von Knuspr.
- Favoriten ändern (das Herz ist nur eine Anzeige)
- Reklamationen mit Foto oder wegen abgelaufener Haltbarkeit

## Installation

1. **Einstellungen → Marketplace**: dieses Repository als eigenes Repository vom Typ *Integration* hinzufügen und herunterladen.
2. Home Assistant neu starten.
3. **Einstellungen → Geräte & Dienste → Integration hinzufügen → Knuspr Shop**.
4. Bei Knuspr anmelden, den Zugriff erlauben und den Schritten folgen. Ein Passwort speichert die Integration nicht. Läuft die Verbindung ab, lässt sie sich über **Neu konfigurieren** erneuern.
5. Im Dashboard die Karte **Knuspr Shop** hinzufügen. Eine Ressource muss nicht eingetragen werden.

## Karte

```yaml
type: custom:knuspr-card
```

| Option | Werte | Bedeutung |
|---|---|---|
| `mode` | `shop`, `tile` | Shop oder kleine Kachel |
| `layout` | `auto`, `phone`, `tablet`, `desktop` | Aufteilung, normalerweise nach Breite |
| `height` | z. B. `80vh` | Feste Höhe; ohne Angabe füllt die Karte den sichtbaren Bereich |
| `navigation_path` | z. B. `#Knuspr` | Ziel der Kachel |
| `shelves` | Liste | Eigene Regale auf der Startseite |

```yaml
type: custom:knuspr-card
shelves:
  - title: Meine Angebote
    kind: favorite-sales
  - title: Kühlregal
    kind: normal
    category: 532
```

Mögliche `kind`: `normal` (mit `category`), `favorite`, `sales`, `week-sales`, `favorite-sales`, `premium-sales`, `last-minute`, `multipack`, `bundles`. Die Nummer einer Kategorie steht in ihrer Adresse auf knuspr.de (`/c532-kuehlregal`).

## Sicherheit und Datenschutz

- Die Zugangsdaten liegen in Home Assistant und gehen nur an Knuspr.
- Stornieren und Reklamieren brauchen eine Bestätigung und sind in der Voreinstellung nur für Administratoren möglich.
- Alle anderen angemeldeten Home-Assistant-Benutzer können den Warenkorb ändern und die Bestellungen sehen.
- Produktbilder lädt der Browser direkt von Knuspr. In Home Assistant wird nichts gespeichert.

## Technik

Das Sortiment kommt ohne Anmeldung aus der Web-Schnittstelle von knuspr.de. Alles Persönliche (Favoriten, Warenkorb, Kasse, Bestellungen, Reklamationen) läuft über die offizielle [MCP-Schnittstelle](https://www.knuspr.de/mcp-docs). Die Web-Schnittstelle ist nicht dokumentiert und kann sich jederzeit ändern. Danke an [HA-RohlikCZ](https://github.com/dvejsada/HA-RohlikCZ) und [rohlik-mcp](https://github.com/tomaspavlin/rohlik-mcp) für die Vorarbeit.
