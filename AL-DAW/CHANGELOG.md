# Changelog

Alle wichtigen Änderungen an AL-DAW stehen hier. Die neueste Version steht zuoberst.

Versionen: `0.x.y-alpha` während der Alpha-Phase, danach `-beta`, später `1.0.0`.
- Die mittlere Zahl steigt bei neuen Funktionen.
- Die letzte Zahl steigt bei kleinen Korrekturen.

## [0.6.0-alpha] – 2026-11-26

### Neu
- Ducker (Sidechain-Kompressor): Eine Spur wird automatisch leiser, sobald auf einer anderen Spur etwas spielt, zum Beispiel Klatschen oder Hi-Hats. Zu finden unter «+ Effekt → Lautstärke».
- Der Ducker hört auf eine Spur, die man auswählt. Das klappt auch, wenn diese Spur stumm (M) ist.
- Regler: Wie stark, Empfindlich, Ducken und Zurückkommen. Voreinstellungen: Sanft, Pumpen, Kurz und knackig.
- Ein blauer Balken zeigt, wie viel leiser die Spur gerade ist.
- Lernpfad: neue freiwillige Aufgabe in Mission 8 («Bewegung im Klang»).

### Hinweis
- Der Ducker ist eingebaut und braucht kein Internet. Er läuft auch im Claude-Link und beim Exportieren.
- Zwei Spuren können nicht gegenseitig aufeinander hören. AL-DAW zeigt dann eine Meldung.

## [0.5.0-alpha] – 2026-11-26

### Neu
- Web-Plugins (Web Audio Modules, WAM 2.0): AL-DAW kann Instrumente und Effekte aus dem Internet laden, ähnlich wie VST-Plugins in grossen Programmen.
- Instrument «Web-Plugin» (mit Regler-Zeichen): Synth-101 und Spectrum: Modal, oder eine eigene Plugin-Adresse.
- 12 Effekt-Plugins unter «+ Effekt → Web-Plugins»: Big Muff, TS9 Overdrive, QuadraFuzz, Vox Amp 30, Grey Hole, KBVerb, Microverb, PingPongDelay, StonePhaser, ThruZeroFlanger, SweetWah, Spectroscope.
- «Plugin öffnen» zeigt das eigene Fenster des Plugins. Die Einstellungen werden im Projekt mitgespeichert.
- Klare Meldung, wenn ein Plugin nicht geladen werden kann.

### Hinweis
- Web-Plugins brauchen Internet und laufen nur in der Datei AL-DAW.html (Chrome oder Edge). Im Claude-Link blockiert der Browser das Nachladen.

## [0.4.0-alpha] – 2026-11-26

### Neu
- Speichern-Knopf und Strg + S: Beim ersten Mal wählt man einen Ordner (in Chrome/Edge mit der Datei AL-DAW.html). Danach speichert AL-DAW dort sofort ohne Nachfrage. Sonst wird die Datei heruntergeladen.
- Autosave alle 3 Minuten: als Datei «… .autosave.aldaw.json» im gewählten Ordner und als Zwischenstand im Browser (Menü → Zwischenstände, die letzten 8).
- Gespeicherte Projektdateien enthalten jetzt auch die eigenen Sounds und lassen sich auf einem anderen Gerät öffnen.
- Tonarten: Loops lassen sich in 8 Moll-Tonarten einfügen (A, H, C, D, E, F, Fis, G). Die Bibliothek zeigt Tonart und passende Dur-Tonart an.
- Tonart des ganzen Songs oben in der Kopfleiste: Beim Wechseln werden alle Noten-Clips mitverschoben.
- Quantisieren in der Piano-Roll: Raster 1/4, 1/8, 1/16, 1/32 und Triolen, Stärke 100 % oder 50 %. Noten neben dem Raster sind rot umrandet.
- Live-Aufnahme: In Piano-Roll und Drum-Sequencer mit «Aufnahme» die Tastatur oder die Klaviertasten in den Clip aufnehmen, wahlweise gleich ins Raster.
- 49 neue Loops (jetzt 100) und zwei neue Musikrichtungen mit Vorlagen: Funk und Trap.
- Lernpfad: Pfeile zur vorherigen und nächsten Mission. Neue freiwillige Aufgaben zu Tonart, Live-Aufnahme und Speichern.

### Geändert
- Der Rückgängig-Knopf heisst jetzt «Zurück» und ist beschriftet.
- «Nur passende Töne» und der Grundton (grün markiert) richten sich nach der Tonart des Songs.

## [0.3.0-alpha] – 2026-11-26

### Neu
- FM-Synthesizer: ein Instrument zum Selberbauen mit 7 Voreinstellungen (Glocke, E-Piano, Bass, Holz, Metall, Fläche, Laser), Wellenform, Verhältnis, Stärke, Glanz-Dauer und Lautstärke-Verlauf (A, D, S, R) mit Kurve.
- Einstellbare Instrumente haben ein eigenes Regler-Zeichen, in der Bibliothek und in der Instrumentenauswahl.
- Transposer: verschiebt alle Töne einer Spur um bis zu 12 Halbtöne nach oben oder unten (Instrument- und Audio-Spuren).
- Auto-Tune für Audio-Spuren: zieht gesungene Töne auf die Töne von A-Moll oder auf alle Töne. Viel Stärke ergibt den Roboter-Klang.
- Filter und Equalizer zeigen eine Frequenzkurve. Den Punkt auf der Kurve kann man ziehen.
- Spektrum-Anzeige im Filter und Equalizer: grau der Klang vorher, grün nachher. Beim Darüberfahren steht die Frequenz und der passende Ton (zum Beispiel «440 Hz ≈ A4»).
- Neue freiwillige Aufgaben: Auto-Tune (Mission 7), FM-Synthesizer und Transposer (Mission 10).

## [0.2.0-alpha] – 2026-11-26

### Neu
- Mission 1 hat eine neue Aufgabe: «Schalte die Schleife ein». So läuft die Musik ohne Pause weiter, während die Kinder lesen.
- Die Schleife wiederholt am Anfang den ganzen Song und wird automatisch länger, wenn Clips dazukommen. Ab Mission 5 können die Kinder selbst einen kürzeren Bereich wählen.
- Versionsnummer und «Was ist neu» im Menü und auf dem Startbildschirm.

### Geändert
- Mission 2 und 3 empfehlen in der Einleitung, die Schleife eingeschaltet zu lassen.
- Der Hilfetext zum Schleifen-Knopf ist kinderfreundlicher.
- Die Häkchen-Meldungen bei geschafften Aufgaben sind kürzer.

### Behoben
- Wenn man hinter dem Ende der Schleife startete, lief die Wiedergabe still weiter. Jetzt springt sie zurück an den Anfang der Schleife.

## [0.1.0-alpha] – 2026-11-26

### Neu
- Erste Version von AL-DAW: Arrangement-Ansicht mit bis zu 8 Spuren, Mute/Solo, Lautstärke, Panorama, Pegel, Abschnitte, Schleife, Raster, Zoom, Rückgängig.
- Bibliothek mit 51 Loops in 6 Musikrichtungen (Pop, Hip-Hop, House, Rock, Lo-Fi, Reggaeton), alle in A-Moll. 6 Vorlagen-Songs.
- 15 Instrumente und 4 Schlagzeuge, im Browser erzeugt (keine Sample-Dateien).
- Drum-Sequencer, Piano-Roll mit «Nur passende Töne», Audio-Clip-Editor (Tonhöhe, Rückwärts, Wiederholen).
- 8 Effekte: Hall, Echo, Filter mit Bewegung, Equalizer, Verzerrung, Lo-Fi, Tremolo, Chorus.
- Eigene Sounds hochladen und (wo erlaubt) aufnehmen.
- Lernpfad mit 11 Missionen, Freischalten von Funktionen, Freies Studio mit Urkunde.
- Hilfe-Modus: Erklärung beim Darüberfahren.
- Export als Audiodatei (.webm), Projekt als .json speichern und öffnen.
- Bereich für Lehrpersonen (Missionen freischalten, Fortschritt zurücksetzen, Spuren-Limit, Schullogo).
