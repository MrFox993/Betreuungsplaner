# Betreuungsplaner

Ein responsiver Familienplaner zur Abstimmung von Kita-Schließtagen, Urlaub und Betreuung zwischen Mama und Papa.

## Funktionen

- Jahreskalender mit Monats- und Jahresübersicht
- Manuelle Zuordnung zu Mama, Papa oder beiden Eltern
- Automatische, blockweise Verteilung von Kita-Schließtagen
- Unabhängige Urlaubsplanung und gemeinsamer Urlaub
- Berücksichtigung von Elternzeit und individuellen freien Tagen
- Unterschiedliche Arbeitstage und Bundesländer für Mama, Papa und Kita
- Gesetzliche Feiertage und Schulferien in NRW und Niedersachsen
- Jahresübersicht mit Urlaubsblöcken und Verbrauch
- Kompakter und großer PDF-Kalenderexport
- JSON-Export und -Import zur Datensicherung

## Datenspeicherung

Die Daten werden lokal im Browser gespeichert. Eine automatische Cloud-Synchronisierung ist derzeit nicht enthalten. Die Übertragung zwischen Geräten erfolgt über den JSON-Export und -Import.

## Technik

Statische HTML-Anwendung mit CSS und Vanilla JavaScript. Kein Build-Schritt erforderlich.

## Deployment

Das Projekt ist für Vercel als statische Website ausgelegt. Commits auf dem verbundenen Produktionsbranch (üblicherweise `main`) werden von Vercel automatisch deployed.
