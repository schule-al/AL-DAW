# AL-DAW

Ein Musikstudio im Browser für Kinder der 5. und 6. Klasse (10–13 Jahre). Die Kinder lernen in einem Lernpfad Schritt für Schritt, wie eine DAW (Digital Audio Workstation) funktioniert. Danach können sie im Freien Studio eigene Songs bauen.

**Status:** Alpha. Siehe [CHANGELOG.md](CHANGELOG.md).

## Online öffnen (GitHub Pages)

Sobald GitHub Pages eingeschaltet ist, läuft die App direkt im Browser unter:

**https://mrprimeminister6.github.io/AL-DAW/**

Einschalten: im Repo auf *Settings → Pages*, bei *Source* «Deploy from a branch» wählen, Branch `main` und Ordner `/ (root)`, dann *Save*. Die Seite `index.html` im Hauptordner leitet direkt zur App weiter. Die Datei `.nojekyll` sorgt dafür, dass GitHub die Dateien unverändert ausliefert.

## Funktionen

- Arrangement-Ansicht mit Spuren, Clips, Abschnitten und Schleife
- Loop-Bibliothek mit 6 Musikrichtungen, alle Loops in A-Moll
- 15 Instrumente, 4 Schlagzeuge, Drum-Sequencer, Piano-Roll
- 8 Effekte, davon 3 mit Modulation
- Eigene Sounds hochladen, Audio-Clips bearbeiten
- Lernpfad mit 11 Missionen; Funktionen werden nach und nach freigeschaltet
- Hilfe-Modus: Jeder Knopf wird beim Darüberfahren erklärt
- Export als Audiodatei, Projekte als Datei speichern

## Benutzen

`dist/AL-DAW.html` im Browser öffnen (Chrome oder Edge empfohlen). Es braucht keinen Server und keine Installation. Die Schriften werden von Google Fonts geladen; ohne Internet erscheint eine Ersatzschrift.

Alle Daten (Profile, Songs, eigene Sounds) bleiben im Browser auf dem jeweiligen Gerät. Nichts wird ins Internet geschickt.

**Lehrpersonen-Code:** steht in `src/screens.js` (`TEACHER_CODE`).

## Aufbau

```
src/
  engine.js    Audio: Instrumente, Schlagzeuge, Effekte (Web Audio API)
  content.js   Instrumente, Loops, Musikrichtungen, Vorlagen, Effekt-Definitionen
  learn.js     Missionen des Lernpfads und Hilfetexte
  app.js       Zustand, Speichern, Sequencer, Lernpfad-Logik, Export
  ui.js        Kopfleiste, Bibliothek, Arrangement, Lernpfad-Panel, Hilfe-Modus
  editors.js   Drum-Sequencer, Piano-Roll, Audio-Clip, Effekte
  screens.js   Startbildschirm, Dialoge, Tastatur, Start
  style.css    Gestaltung
build.sh       baut dist/al-daw.html (für Claude-Artifacts) und dist/AL-DAW.html (eigenständig)
VERSION        aktuelle Versionsnummer
CHANGELOG.md   Änderungen pro Version (wird in die App eingebaut: Menü → «Was ist neu»)
```

## Bauen

```
./build.sh
```

Braucht `bash` und `python3`.

## Versionen

- `0.x.y-alpha`: Alpha. Es wird noch viel geändert.
- `0.x.y-beta`: Beta. Erst wenn AL-DAW ausgiebig getestet ist, auch mit Kindern im Unterricht.
- `1.0.0`: erste stabile Version.

Bei jeder Änderung: `VERSION` erhöhen, Eintrag in `CHANGELOG.md` schreiben, `./build.sh` ausführen.

## Lizenz

Frei nutzbar für Schulen: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Nutzen, weitergeben und verändern ist erlaubt, solange der Name genannt wird, nichts verkauft wird und Änderungen unter derselben Lizenz weitergegeben werden. Details in [LICENSE](LICENSE).
