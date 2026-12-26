# Änderungen

## 0.6.4

- Design „OLED“: flach und rahmenlos, nur Eingeschaltetes bekommt eine Fläche

## 0.6.3

- Design „Standard“: Die Kachel hat jetzt dieselbe Fläche wie Bubble Card

## 0.6.2

- Designs: Die Karte folgt dem Stil-Umschalter (`hc-style-card`) und lässt sich im Editor einzeln einstellen: Dunkel, Hell, OLED, Smart Mirror, Frosted Glass, Frosted Hell, Liquid Glass, Window Glow (`design:`)

## 0.6.1

- Kompakte Kachel in denselben Maßen wie Bubble Card (50 px hoch, Symbol 38 px, gleiche Schriftgrößen)
- Hintergrund, Rundung und Unschärfe der Kachel kommen aus dem Design des Dashboards

## 0.6.0

- „Zuletzt gekauft am …“ mit Anzahl der Käufe an jedem Artikel, in der Produktansicht mit den einzelnen Käufen und Preisen
- Neuer Bereich „Gekaufte Artikel“ unter „Bestellt“: alle früheren Käufe durchsuchen, sortieren und filtern
- Aus der Suche mit einem Tippen in den eigenen Käufen weitersuchen

## 0.5.0

- Ausgaben, Kategorien, Artikel, Guthaben, Taschen und Xtra kommen jetzt aus dieser Integration, HA-RohlikCZ wird dafür nicht mehr gebraucht
- Kategorien und Artikel gibt es auch für den laufenden Monat
- Lieferschritte aus den Meldungen von Knuspr, „Geliefert“ auf allen Geräten gleich
- Stopps, sobald Knuspr sie meldet; genauer mit HA-RohlikCZ, solange diese Integration angemeldet ist
- Nächstes, freiestes und Express-Lieferfenster direkt aus den Lieferzeiten

## 0.4.0

- Anmeldung nur noch über die offizielle Freigabe von Knuspr. E-Mail und Passwort werden nicht mehr gebraucht und aus bestehenden Einträgen gelöscht, weil Knuspr diese Anmeldung für Programme sperrt
- Favoriten, Warenkorb und Lieferung kommen über die offizielle Schnittstelle, das Sortiment weiter ohne Anmeldung aus dem Shop
- Schritt und Stopps der Lieferung kommen aus der Integration HA-RohlikCZ, falls sie läuft

## 0.3.2

- Menü in der Handyansicht deutlich sichtbar: feste Leiste mit allen Bereichen statt wischbarer Knöpfe

## 0.3.1

- „Geliefert“ bleibt sechs Stunden sichtbar, Hinweis auf ein reserviertes Lieferfenster

## 0.3.0

- Neuer Bereich „Lieferung“: Restzeit, Schritte von „Eingeplant“ bis „Geliefert“, Zeitachse, Stopps, Nachricht des Kuriers und Inhalt der Bestellung
- Alle Lieferfenster mit freien Plätzen pro Tag, dazu Express, Standard und Eco; auf Wunsch wird Express beobachtet
- Neuer Bereich „Ausgaben“: Monat, Jahr und Gesamt mit Diagramm, Kategorien und Artikeln, dazu Konto und Xtra (nutzt die Integration HA-RohlikCZ)
- Warenkorb nach Kategorien gegliedert
- Symbol für die Integration

## 0.2.1

- „Stornieren“ ist gesperrt, sobald die Bestellung in der Liefertour ist

## 0.2.0

- Sortieren nach Preis und nach Preis pro kg, Liter oder Stück in Suche, Kategorien, Angeboten und Favoriten
- Filter nach Eigenmarken, Marke, Angeboten, BIO und mehr, in den Favoriten auch nach Verfügbarkeit
- Lieferung mit Ankunftszeit, Stopps und Status, auch ohne die zusätzliche Knuspr-Verbindung
- Kachel zeigt eine anstehende Lieferung, sonst Anzahl, Preis und Mindestbestellwert des Warenkorbs
- Suche, Menü und Warenkorb bleiben stehen, nur die Mitte scrollt; die Karte füllt den sichtbaren Bereich (Option `height`)
- Anmeldung für Kasse und Bestellungen funktioniert: Knuspr lässt „My Home Assistant“ nicht als Rückkehradresse zu, deshalb wird die Adresse aus dem Browser eingefügt
- Lange Badges werden umgebrochen statt abgeschnitten
- Suchleiste wird nicht mehr von der Kopfzeile verdeckt
- Kategorien ohne eigenes Bild zeigen ein passendes aus ihren Unterkategorien

## 0.1.2

- Angebote gelten jetzt auch, wenn ein Produkt über den Ersatzweg in den Warenkorb kommt
- Kategorien ohne eigenes Bild zeigen ein Produktbild
- „Angebote“ wiederholt nicht mehr die eigenen Favoriten
- Abstände in Panel-Ansichten, mehr Spalten auf mittelbreiten Bildschirmen

## 0.1.1

- Kasse, Lieferzeit, Bestellungen und Reklamationen: Anmeldung im Browser auf der Seite von Knuspr (OAuth), weil Knuspr E-Mail und Passwort für diese Schnittstelle nicht mehr annimmt

## 0.1.0

Erste Testversion.

- Anmeldung bei Knuspr, auf Wunsch mit den Zugangsdaten der Rohlík/Knuspr-Integration
- Karte in Shop-Optik mit Aufteilung für Smartphone, Tablet und Desktop
- Suche, Kategorien, Angebote, Favoriten und Produktdetails mit Badges, Streich- und Grundpreis
- Warenkorb, Lieferzeit, Kasse mit Link zur Zahlungsseite
- Bestellungen: nochmal bestellen, Kurier-Notiz, stornieren, reklamieren
- Kachel für das Dashboard
