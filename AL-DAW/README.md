# AL-DAW

Ein Musikstudio im Browser für Kinder der 5. und 6. Klasse (10–13 Jahre). Die Kinder lernen in einem Lernpfad Schritt für Schritt, wie eine DAW (Digital Audio Workstation) funktioniert. Danach können sie im Freien Studio eigene Songs bauen.

**Status:** Alpha. Siehe [CHANGELOG.md](CHANGELOG.md).

## Online öffnen (GitHub Pages)

Sobald GitHub Pages eingeschaltet ist, läuft die App direkt im Browser unter:

**https://schule-al.github.io/AL-DAW/**

Einschalten: im Repo auf *Settings → Pages*, bei *Source* «Deploy from a branch» wählen, Branch `main` und Ordner `/ (root)`, dann *Save*. Die Seite `index.html` im Hauptordner leitet direkt zur App weiter. Die Datei `.nojekyll` sorgt dafür, dass GitHub die Dateien unverändert ausliefert.

## Funktionen

- Arrangement-Ansicht mit Spuren, Clips, Abschnitten, Schleife und Master-Spur
- Clips schneiden (Schere, Strg + E), ein- und ausblenden
- Automation für Lautstärke, Panorama, Effekt-Regler und Tempo
- Taktarten 2/4, 3/4, 4/4, 5/4 und 6/8
- Loop-Bibliothek mit 9 Musikrichtungen (darunter Walzer in 3/4), in 8 Tonarten einfügbar
- 17 eingebaute Instrumente (darunter FM-Synthesizer und Sampler), 4 Schlagzeuge, Drum-Sequencer, Piano-Roll, Akkord-Tasten
- 13 Effekte, darunter Auto-Tune, Stimmhöhe, Ducker (Sidechain) und Mastering; fertige Stimm-Effekte
- Web-Plugins (WAM 2.0) in der Datei AL-DAW.html mit Internet
- Eigene Sounds hochladen, Aufnahme direkt auf die Spur mit Vorzähler und mehreren Versuchen
- MIDI-Keyboard mit Anschlagstärke
- Liedtext-Notizblock
- Lernpfad mit 11 Missionen; Funktionen werden nach und nach freigeschaltet
- Hilfe-Modus: Jeder Knopf wird beim Darüberfahren erklärt
- Leistungs-Modus mit Last-Anzeige für langsamere Geräte
- Export als WAV oder MP3 (in wenigen Sekunden) oder in Echtzeit; Songs als .aldaw-Datei speichern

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
  app.js       Zustand, Sequencer, Tempo-Karte, Lernpfad-Logik, Echtzeit-Export
  save.js      Dateiformat .aldaw (ZIP), Speichern, Autosave, Öffnen
  pro.js       Automation, Schneiden/Blenden, Master und Mastering, Akkord-Tasten, Sampler,
               MIDI, Aufnahme auf die Spur, Leistungs-Modus, Schnell-Export WAV/MP3, Liedtext
  ui.js        Kopfleiste, Bibliothek, Arrangement, Lernpfad-Panel, Hilfe-Modus
  editors.js   Drum-Sequencer, Piano-Roll, Audio-Clip, Effekte
  screens.js   Startbildschirm, Dialoge, Tastatur, Start
  style.css    Gestaltung
build.sh       baut dist/al-daw.html (für Claude-Artifacts) und dist/AL-DAW.html (eigenständig)
VERSION        aktuelle Versionsnummer
CHANGELOG.md   Änderungen pro Version (wird in die App eingebaut: Menü → «Was ist neu»)
```

## Dateiformat .aldaw

Ein Song wird als `Songname.aldaw` gespeichert. Die Datei ist ein ZIP-Archiv:

```
aldaw.json         Steckbrief: Format-Version, App-Version, Name, Tempo, Tonart, Liste der Sounds
project.json       der Song: Spuren, Clips, Noten, Effekte, Automation, Master, Abschnitte, Liedtext
sounds/<id>.<ext>  eigene Sounds und Aufnahmen als Originaldateien (wav, mp3, ogg, webm …)
```

Autosave-Dateien heissen `Songname.autosave.aldaw`. Im Claude-Link wird die Datei als `Songname.aldaw.zip` heruntergeladen (der Browser erlaubt dort keine eigene Endung); sie lässt sich genauso öffnen. Ältere `.aldaw.json`-Dateien werden weiterhin gelesen.

## MP3-Export

Für MP3 lädt AL-DAW beim ersten Export die Bibliothek lamejs 1.2.1 von cdnjs.cloudflare.com. Ohne Internet wird automatisch eine WAV-Datei gespeichert.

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

**Frei nutzbar für Schulen:** [CC BY-NC 4.0](LICENSE). Nutzen, weitergeben und anpassen ist erlaubt, wenn die Herkunft genannt wird und das Programm nicht kommerziell verwendet wird. Name und Logo des Schulhauses Altstetterstrasse sind davon ausgenommen.
