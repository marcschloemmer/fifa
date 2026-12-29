# FC Draft

Privater FUT-Draft-Simulator für Snake-Drafts unter Freunden. Läuft lokal im Browser.

## Start

```bash
cd draft-app && npm install && npm run dev
```

Dann `http://localhost:5173` öffnen. Die erzeugten Spielerdaten (`draft-app/public/data/`) sind eingecheckt, die Roh-CSVs nicht – zum Starten braucht es sie nicht.

## Ablauf

1. Edition (FC 26 / FC 27), 2–10 Teilnehmer, Mindestwertung und Bankgröße wählen.
2. Auslosung der Reihenfolge.
3. Jeder wählt eine Formation aus 5.
4. Snake-Draft: 11 Startelf-Runden, danach die Bank. Pack-Reveal mit Walkout ab 86+, Rückgängig per Button oder Strg+Z, automatisches Speichern mit Fortsetzen nach dem Neuladen.
5. Am Ende Podium und Export als Text (für den MS-Teams-Chat) oder als PNG-Bild.

## Spielerdaten aktualisieren

Die Roh-CSVs liegen nur lokal (gitignored).

- FC 27: `npm run data:fc27` (Eingabe `draft-app/raw-data/fc27/players.csv`)
- FC 26: `npm run data:fc26` (Eingabe `draft-app/raw-data/fc26/ea_fc26_players.csv`)
- Neue Edition: CSV nach `raw-data/` legen, dann
  `node scripts/convert-players.ts --edition <id> --label "<Name>" --input <csv> --mapping ea`

- Vereinslogos und Flaggen: `npm run data:logos` lädt sie von der EA-Ratings-API (`public/data/logos.json`).

Alle Befehle in `draft-app/` ausführen.

## Tests

```bash
npm run test
npm run lint
npm run build
```

## Online stellen (GitHub Pages)

Einmalig in GitHub unter *Settings → Pages → Build and deployment → Source* „GitHub Actions“ wählen. Danach deployt jeder Push auf `master` automatisch nach `https://marcschloemmer.github.io/fifa/`.

`raw-data/` wird nie veröffentlicht (gitignored), nur `public/data/*.json`.

## Hinweis

Spielerdaten und Bilder gehören EA. Nur privat nutzen, nicht öffentlich hosten.
