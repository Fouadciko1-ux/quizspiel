# Quick Duel in die Stores bringen

Kein Mac nötig: GitHub baut beide Apps (Reiter **Actions → Apps**).

## 1. Vorher klären
- [x] **Impressum**: Name, Anschrift und E-Mail stehen in `js/config.js` unter `OPERATOR`. Bei einem Umzug dort ändern.
- [ ] **App-Name**: „Quick Duel“ muss im App Store noch frei sein. Das zeigt sich erst beim Anlegen der App.
- [ ] **App-Kennung** `de.quickduel.app`: nach dem ersten Hochladen nicht mehr änderbar.
- [ ] **Geheimen Supabase-Schlüssel austauschen** (Supabase → Project Settings → API Keys).
- [ ] **Vereine erraten** ist in den Apps abgeschaltet, weil die Logos geschützte Marken sind. Mit schriftlicher Erlaubnis der Rechteinhaber: `VEREINE=1` beim Schritt `npm run sync` in `.github/workflows/apps.yml` setzen.

## 2. Google Play
1. Konto auf play.google.com/console anlegen (einmalig 25 US-Dollar, Ausweisprüfung).
2. Neue private Konten müssen erst einen geschlossenen Test machen: mindestens 12 Personen, 14 Tage am Stück angemeldet. Am besten früh Freunde fragen.
3. Upload-Schlüssel erzeugen und gut aufbewahren:
   `keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000`
4. Auf GitHub unter Settings → Secrets and variables → Actions anlegen: `ANDROID_KEYSTORE_BASE64` (Inhalt von `base64 -w0 upload.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`).
5. Actions → Apps → Run workflow, Haken bei „Store-Fassungen“. Danach `android-playstore-aab` herunterladen und in der Play Console hochladen.

## 3. App Store
1. Apple Developer Program auf developer.apple.com (99 US-Dollar im Jahr).
2. Unter Certificates, Identifiers & Profiles → Identifiers die Kennung `de.quickduel.app` anlegen, dann auf appstoreconnect.apple.com eine neue App damit.
3. App Store Connect → Users and Access → Integrations: API-Schlüssel mit Rolle **Admin** erstellen.
4. Auf GitHub als Secrets: `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (ganzer Text der .p8-Datei).
5. Workflow wie oben starten. Die Fassung erscheint nach einigen Minuten in TestFlight und lässt sich dort zuerst auf dem eigenen iPhone testen.

Schlüssel und Passwörter nie in das Repository legen, es ist öffentlich.

Bricht der iPhone-Bau mit „not acquired by Runner“ ab, hatte GitHub gerade keinen Mac frei: einfach auf „Re-run failed jobs“ tippen.

## 4. Texte
**Name:** Quick Duel (falls vergeben: Quick Duel: Quiz-Duell)
**Untertitel (App Store, max. 30):** Flaggen, Tiere, Gedächtnis
**Kurzbeschreibung (Play, max. 80):** Schnelle Quiz-Duelle: Flaggen, Hauptstädte, Tiere und Gedächtnis.
**Suchwörter (App Store, max. 100):** `flaggen,hauptstädte,tiere,quiz,länder,geografie,erdkunde,memory,wissen,freunde,trivia,lernen`

**Beschreibung:**

> Wer ist schneller? In Quick Duel trittst du in kurzen Duellen gegen drei freche Computergegner an oder online gegen deine Freunde.
>
> MINISPIELE
> • Länder erraten: 195 Flaggen aus der ganzen Welt
> • Hauptstädte erraten: Kennst du sie wirklich alle?
> • Tier-Quiz: echte Fotos, von bekannt bis exotisch
> • Gedächtnis: Merke dir die Farbfolge
> • Zufall: Lass dich überraschen
>
> SO GEHT'S
> Zehn Fragen, vier Antworten, ein Gegner. Wer schneller richtig tippt, bekommt mehr Punkte. Du bestimmst, ob du 10 oder bis zu 20 Sekunden Zeit hast, und wählst Mittel, Schwer oder Extrem.
>
> MIT FREUNDEN
> Duell erstellen, Code oder Link schicken, losspielen. Jeder am eigenen Handy, ohne Anmeldung.
>
> DAS WARTET AUF DICH
> • Level, Avatare, Farben, Muster und Titel zum Freischalten
> • Tagesaufgaben, Erfolge und Rekorde
> • Alles außer Online-Duellen läuft ohne Internet
> • Keine Werbung, keine Käufe, kein Konto

**Kategorie:** Spiele → Quiz (App Store: Trivia, zweite: Lernspiele)
**Datenschutz-Adresse:** https://quizspiel-nine.vercel.app/datenschutz.html
**Support-Adresse:** https://quizspiel-nine.vercel.app/impressum.html
**Copyright:** Jahr und Name des Betreibers

### Für das Update 1.1 (erst nach der Freigabe von 1.0)
Version in `mobile/ios` und `mobile/android` auf 1.1.0 setzen, dann in beiden Beschreibungen ergänzen:

> • Fußball-Quiz: über 2.000 Fragen zu Vereinen, Spielern, Transfers und Titeln
> • Mehr oder Weniger: Welches Land hat mehr Einwohner, welches ist größer?

> • Football Quiz: over 2,000 questions about clubs, players, transfers and trophies
> • More or Less: which country has more people, which one is larger?

Die Oberfläche hat seit Version 2.4 der Webseite den dunkelblau-goldenen 3D-Look mit animierten Robotern. Vor dem Update App-Symbol, Startbild und Store-Bilder (`mobile/art/`) neu erzeugen; `render.cjs` muss dafür auf die Bilder aus `art/` umgestellt werden.

Neu in dieser Version: „Neuer 3D-Look, animierte Roboter und zwei neue Minispiele: Fußball-Quiz und Mehr oder Weniger.“ / “New 3D look, animated robots and two new mini games: Football Quiz and More or Less.”

### Englisch
Das Spiel gibt es auf Deutsch und Englisch. Die Sprache folgt dem Gerät und lässt sich in den Einstellungen umstellen.

**Name:** Quick Duel
**Subtitle:** Flags, Animals & Memory Quiz
**Short description (Play):** Fast quiz duels: flags, capitals, animals and memory. Play friends online.
**Promotional text:** Challenge your friends to fast quiz duels: flags, capitals, animals and memory. Free, no ads, no account.
**Keywords:** `trivia,geography,countries,capitals,world,friends,online,brain,learn,guess,photo,versus,multiplayer`

**Description:**

> Who is faster? In Quick Duel you face three cheeky computer opponents in short duels, or play online against your friends.
>
> MINI GAMES
> • Guess the Country: 195 flags from around the world
> • Guess the Capital: do you really know them all?
> • Animal Quiz: real photos, from familiar to exotic
> • Memory: remember the color sequence
> • Random: let us surprise you
>
> HOW IT WORKS
> Ten questions, four answers, one opponent. The faster you tap the right answer, the more points you get. You choose between 10 and 20 seconds per question and pick Medium, Hard or Extreme.
>
> WITH FRIENDS
> Create a duel, send the code or link, start playing. Everyone on their own phone, no sign-up. Works across languages: you can play in English while your friend plays in German.
>
> WHAT AWAITS YOU
> • Levels, avatars, colors, patterns and titles to unlock
> • Daily tasks, achievements and best scores
> • Everything except online duels works without internet
> • No ads, no purchases, no account

**Privacy policy:** https://quizspiel-nine.vercel.app/privacy.html
**Support:** https://quizspiel-nine.vercel.app/imprint.html
**Länder:** alle außer Festlandchina und Vietnam (dort sind für Spiele eigene Genehmigungen nötig).

**Hinweis für die Prüfer:** No login required. All content is bundled. To test online play, tap “PLAY WITH A FRIEND” → “CREATE DUEL” on one device and enter the 5-character code on a second device.

## 5. Bilder (Ordner `store/`)
| Datei | Wofür |
|---|---|
| `iphone-mittel/` (1206 × 2622) | App Store, „iPhone mit Dynamic Island (mittleres Display)“, das Pflichtfeld |
| `iphone-6.9/` (1290 × 2796) | App Store, großes iPhone (freiwillig, über „Medienverwaltung“) |
| `ipad-13/` (2064 × 2752) | App Store, iPad |
| `android/` (1080 × 1920) | Play Store, Handy |
| `en/…` | dieselben Bilder auf Englisch |
| `play-icon-512.png`, `play-grafik-1024x500.png` | Play Store |

## 6. Fragebögen
Vorschläge passend zum Spiel. Verantwortlich für die Angaben ist, wer die App veröffentlicht.

- **Werbung / In-App-Käufe:** nein.
- **Zielgruppe (Play):** ab 13 Jahren. Wer jüngere Kinder als Zielgruppe angibt, muss die strengeren Familien-Regeln erfüllen.
- **Altersfreigabe:** keine Gewalt, kein Glücksspiel, keine Käufe. „Nutzer können miteinander interagieren“: ja, sie sehen beim Online-Duell den Spielnamen des anderen. Kein Chat, kein Standort.
- **App-Datenschutz (Apple):** Name, Spielstand und IP-Adresse werden für das Online-Duell nur in Echtzeit übertragen, nicht für Tracking. Die Fassung geht davon aus, dass Supabase nichts davon länger speichert als für das Duell nötig. Bitte vor dem Ausfüllen in den Supabase-Logs nachsehen, wie lange IP-Adressen bleiben. Im Zweifel angeben: „Kennungen/Andere Daten, App-Funktion, nicht mit Identität verknüpft“.
- **Datensicherheit (Play):** Übertragung verschlüsselt: ja. Weitergabe an Dritte: nein (Supabase ist Dienstleister). Erfassung: gleiche Überlegung wie bei Apple.
- **Verschlüsselung (Apple):** nur übliches HTTPS, steht schon in der App.

## 7. Auf echten Geräten testen
- [ ] Startbild, Ton, Vibration, Drehen des Geräts, Notch und Gestenleiste
- [ ] Android: Zurück-Taste im Duell, im Fenster und im Hauptmenü
- [ ] Flugmodus: Quiz gegen den Computer läuft, Online zeigt eine verständliche Meldung
- [ ] Online-Duell iPhone gegen Android und App gegen Webseite
- [ ] App schließen und öffnen: Spielstand ist noch da

## Entwickeln
`npm ci`, dann `npm run sync` (Node 24). Danach `android/` in Android Studio oder `ios/App/App.xcodeproj` in Xcode öffnen. Icons: `art/render.cjs`, Store-Bilder: `art/screenshots.cjs`. Neue Versionsnummer in `android/app/build.gradle` (`versionName`) und im Xcode-Projekt (`MARKETING_VERSION`).

**Inhalte ändern:** Webseite und Apps müssen für Online-Duelle dieselben Fragen haben. Nach Änderungen an `js/data/` oder `js/games/tasks.js` also auch neue App-Fassungen hochladen. Bis dahin meldet das Spiel bei betroffenen Duellen „verschiedene Versionen“, statt falsch zu werten.
