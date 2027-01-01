# Quick Duel

Arcade-Handyspiel (Web-App, ohne Build-Schritt). Start: `npm start`, dann http://localhost:8080. Es braucht einen Webserver, ein Doppelklick auf `index.html` reicht nicht.

## Aufbau
- `js/games/` Minispiele: `catalog.js` (Texte), `tasks.js` (Aufgaben aus Startwert), `views.js` (Anzeige und Eingabe; `quiz` für alle Quizspiele, `memory` für Gedächtnis), `spot.js` (Finde den Unterschied)
- `js/data/` Inhalte: `countries.js` (195 Staaten), `animals.js` (Tiere), `clubs.js` (457 Fußballvereine), `football.js` (Fakten und Fragen des Fußball-Quiz samt Englisch), `stats.js` (Einwohner und Flächen), `cars.js` (99 Automarken, 827 Fotos), `spots.js` (Suchbilder), `credits.js` und `credits-cars.js` (Bildnachweise)
- `flags/`, `animals/`, `clubs/`, `cars/` Bilder als WebP, Dateiname = Kennung
- `art/` 3D-Grafiken als WebP: `dreh/` (je Minispiel ein Streifen aus 20 Bildern einer Drehung), `3d/` (Modelle der Roboter), `figuren/` (je Figur die Ebenen `koerper`, `kopf-…` und `augen-…` für die Stimmungen normal, happy, sad; dazu ein kleines Standbild), `symbole/`. Erzeugt mit Blender aus `art-src/`
- `js/opponents/ai.js` Computergegner, Werte in `SKILL`
- `js/duel.js` Ablauf eines Duells
- `js/core/` Zufall, Uhr, Wertung, Fortschritt, Speichern, Ton (ohne Oberfläche)
- `mobile/` iPhone- und Android-App (Capacitor), Anleitung für die Stores: `mobile/STORE.md`
- `js/main.js`, `js/ui/`, `css/` Menüs, Zeichnungen, Effekte. `stage3d.js`: lebendige 3D-Roboter (three.js in `js/vendor/`), `world.js`: Hintergrund, Farbstimmung je Bildschirm, Funken, Übergänge

## Daten pflegen
Ändert sich eine Hauptstadt oder ein Ländername, genügt eine Zeile in `js/data/countries.js`. Städte, die teilweise richtig wären (Regierungssitz, frühere Hauptstadt), gehören in die Spalte „gesperrt“. Ein neues Tier braucht eine Zeile in `animals.js`, ein Foto in `animals/` und einen Eintrag in `credits.js`. `npm test` meldet Lücken und Doppelte.

Ein neuer Verein braucht eine Zeile in `clubs.js` und ein Logo in `clubs/` (480 × 480, durchsichtig, ohne Namen, Kürzel und Jahreszahl). Die Logos sind Marken der Vereine: Vor einer Veröffentlichung in App-Stores ist deren Erlaubnis zu klären.

**Fußball-Quiz:** `football.js` enthält Tabellen (Vereine, Titel, Turniere, Kader, Spieler, Stationen, Transfers) und einzelne Fragen; daraus entstehen beim Laden über 2.400 Fragen auf Deutsch und Englisch. Stufe 1 bis 4 heißt leicht, mittel, schwer, Experte; wie oft welche Stufe kommt, steht in `CLUB_MIX` (`tasks.js`). `group` verhindert, dass zwei Fragen zum selben Spieler, Endspiel oder Verein in einem Duell stehen. Nur Abgeschlossenes mit Jahreszahl aufnehmen, sonst veralten Fragen. Abgeglichen im Dezember 2026 mit offenen Datensätzen: martj42/international_results, jfjelstul/worldcup, ewenme/transfers, jalapic/engsoccerdata, openfootball, salimt/football-datasets.

**Mehr oder Weniger:** `stats.js` einmal im Jahr aus den Weltbankdaten (SP.POP.TOTL) erneuern und `STATS_YEAR` anpassen. Paare, bei denen zwei Quellen verschiedene Sieger hätten, sortiert `clear` in `tasks.js` aus.

Beide Spiele gehören nicht zu älteren App-Fassungen. Online klappt ein Duell nur, wenn beide Seiten sie haben.

## 3D-Grafiken ändern
`pip install bpy numpy scikit-image pillow`, dann in `art-src/`: `LAND=ne_50m_land.geojson python games.py ziel laender` (Küstenlinien: Natural Earth, gemeinfrei), `python figures.py ziel medium` (Gegner; die 18 Spielfiguren stehen in `cast.py`), `python symbols.py ziel trophy` und danach `python pack.py ziel ../art/figuren 400` (Symbole 256; schreibt bei Figuren auch `js/data/eyes.js`, dafür immer alle Figuren auf einmal packen). Die Spielbilder haben einen festen Rahmen und werden nur auf 400 verkleinert. Die Ebenen bewegt das CSS: Blinzeln, Blick, Kopf; `setMood` und `act` in `js/ui/art.js` zeigen Freude und Ärger. `SIZE` und `SPP` steuern Größe und Qualität. Alle Motive teilen sich Licht und Werkstoffe aus `studio.py`. Ein neues Minispiel braucht einen Streifen in `art/dreh/`: `python turn.py ../art/dreh laender`.

**Lebendige Roboter:** `python robots.py ../art/3d medium` schreibt die Modelle. Bewegungen (`ACTS`), Gesichter (`FACES`) und Eigenheiten (`TRAIT`) stehen in `js/ui/stage3d.js`. Hat ein Gerät keine schnelle 3D-Grafik, zeigt das Spiel die Standbilder aus `art/figuren/`. Zum Testen: `?3d=1` erzwingt 3D, `?3d=0` schaltet es ab.

## Automarken und Suchbilder
**Automarken erraten:** je Foto eine Zeile in `cars.js` (Marke, Modell, Stufe, Ansicht v/h/s), ein Bild in `cars/` und ein Eintrag in `credits-cars.js`. Nur Fotos mit freier Lizenz. `SISTERS` nennt Marken, deren Autos sich zu ähnlich sehen und nie zusammen zur Wahl stehen.

**Marken erkennen:** `brands.js` (Marke, Produktart, Stufe je Foto), Bilder in `marken/`, Nachweise in `credits-brands.js`. Falsche Antworten kommen aus derselben Produktart (`POOL`). Automarken nutzen die Fotos aus `cars/` mit.

**Fußballspieler erkennen:** `players.js` (Kennung = Wikidata-Nummer = Bildname in `spieler/`), Nachweise in `credits-players.js`. Nur Fotos mit freier Lizenz, die eindeutig diesem Spieler zugeordnet sind.

**Solo-Modus:** `js/solo.js`, Ziele in `SOLO` (`catalog.js`), Aufgaben aus `createSolo` (`tasks.js`), Spielstand unter `state.solo` (`progress.js`).

**Finde den Unterschied:** `python suche.py ziel [szene]` (Rohbilder nach `ART_TMP`) rendert ein Grundbild und je Unterschied eine Variante, `python suche_pack.py ziel rohbilder` schneidet daraus `suche/` und `spots.js` mit den Trefferflächen. Ein Duell lost aus, welche Unterschiede links oder rechts stehen. Zahl der Unterschiede und Zeit: `SPOT_ROUNDS` in `tasks.js`.

## Webseite und Online-Dienst einrichten
1. **Vercel**: Repository importieren, Framework „Other“, kein Build-Befehl, Ausgabeordner leer lassen.
2. **Supabase**: Projekt anlegen (Region Europa), unter Realtime → Settings muss öffentlicher Zugriff auf Kanäle erlaubt sein. Tabellen braucht es nicht.
3. Projekt-URL und öffentlichen Schlüssel (publishable / anon) in `js/config.js` eintragen. Der geheime Schlüssel gehört nie in dieses Projekt.

## Online gegen Freunde
Wer ein Duell erstellt, bekommt einen Code aus 5 Zeichen und einen Link (`#duell-CODE`). Alle Geräte mit demselben Code sind in einem Supabase-Kanal (`js/online/net.js`). Auf claude.ai läuft die Verbindung stattdessen über die Seite selbst (nur eingeladene, angemeldete Personen). Es werden nur Spielername, Avatar und Spielstand des Duells übertragen und nichts davon gespeichert.

- `js/online/lobby.js`: Angebote, Beitritt, Revanche. Benutzt nur `presence`, weil auch eingeladene Gäste das dürfen. Es wird immer der ganze Stand gesendet, verlorene Pakete schaden nicht.
- `js/online/friend.js`: `FriendOpponent`, prüft alles, was vom anderen Gerät kommt, und erkennt Aufgeben und Verbindungsabbruch. Solche Duelle zählen nicht.

Ein Duell ist durch `{ gameId, difficulty, seed, avoid, seconds }` vollständig beschrieben: Beide Geräte erzeugen daraus dieselben Aufgaben. `Duel` kennt nur ein Gegner-Objekt:

| Methode | Aufgabe |
|---|---|
| `start({ setup, tasks, mode, clock, onEvent })` | vorbereiten |
| `ready(bad)` | nur online: warten, bis beide alle Bilder haben; liefert fehlende |
| `sync(round)` | nur online: warten, bis beide in der Runde sind |
| `begin(round)` | Runde oder Frage beginnt |
| `send(event)`, `progress(round, n)` | eigenes Ergebnis bzw. Zwischenstand melden |
| `hurry()` | eigener Spieler ist fertig (nur Computer) |
| `stop()` | Duell endet |

`onEvent(ev)`: Quiz `{ i, ms, ok, pick }`, Gedächtnis `{ i, taps, done, ms }` und Zwischenstände `{ i, progress }`.

Test mit zwei Geräten: `PART=duell node tests/online.cjs bilderordner`, weitere Teile: `memory`, `revanche`, `abbruch`, `sonder`. Mit `NET=1` davor wird die Webseiten-Fassung mit Code geprüft. Beide Verbindungen sind dort nachgebaut. `js/vendor/realtime.js` ist `@supabase/realtime-js` 2.121.0 (MIT), mit esbuild zu einer Datei gebündelt.

## Tests
- `npm test` prüft Aufgaben, Wertung, Gegnerstärke und Fortschritt
- `node tests/native.cjs` prüft die App-Brücke (Anleitung in der Datei)
- `node tests/e2e.cjs [Bilderordner]` spielt alle Minispiele im Browser (Playwright und laufender Server nötig)
