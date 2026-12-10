# Veröffentlichen – Checkliste

Stand: 10.12.2026. Alles ist vorbereitet; veröffentlicht wird erst nach Nics Entscheid. Die Version bleibt in der Alpha.

## Was schon bereit ist
- `index.html`: Startseite mit «App öffnen», «Herunterladen», Bildern und Hinweisen. Liest die Version automatisch aus dem Changelog.
- `AL-DAW/dist/AL-DAW.html`: die App selbst, direkt verlinkbar.
- `.nojekyll`: GitHub liefert alle Dateien unverändert aus.
- `docs/bilder/`: Bildschirmfotos für die Startseite.
- `LICENSE`: CC BY-NC 4.0 (frei nutzbar für Schulen).

## Vor dem Veröffentlichen klären
- **Lehrpersonen-Code:** steht fest im Code (`AL-DAW/src/screens.js`). In einem öffentlichen Repository kann ihn jedes Kind nachlesen und den Lernpfad überspringen.

## Wenn wir veröffentlichen (ca. 5 Minuten)
1. GitHub: **Settings → General → Danger Zone → Change visibility → Make public**.
2. **Settings → Pages**: *Source* «Deploy from a branch», Branch `main`, Ordner `/ (root)`, *Save*.
3. 1–2 Minuten warten, dann https://mrprimeminister6.github.io/AL-DAW/ öffnen und testen.
