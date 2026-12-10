#!/bin/bash
# Baut AL-DAW aus src/ zu einer einzigen HTML-Datei.
set -e
cd "$(dirname "$0")"
VERSION=$(tr -d '[:space:]' < VERSION)
mkdir -p dist
CHANGES=$(python3 - <<'PY'
import json, re
txt = open('CHANGELOG.md', encoding='utf-8').read()
out = []
for block in re.split(r'\n## ', txt)[1:]:
    head, *rest = block.split('\n')
    m = re.match(r'\[(.+?)\]\s*[–-]\s*(.+)', head)
    if not m: continue
    v = {'version': m.group(1), 'date': m.group(2).strip(), 'groups': []}
    for g in re.split(r'\n### ', '\n' + '\n'.join(rest))[1:]:
        gl = g.split('\n')
        items = [l[2:].strip() for l in gl[1:] if l.startswith('- ')]
        v['groups'].append({'title': gl[0].strip(), 'items': items})
    out.append(v)
print(json.dumps(out, ensure_ascii=False).replace('<', '\\u003c'))
PY
)
{
echo '<title>AL-DAW</title>'
echo '<meta name="claude:viewport-fit-sides" content="cover">'
echo '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
echo '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@500;600;700&family=Unbounded:wght@700&display=swap">'
echo '<style>'; cat src/style.css; echo '</style>'
echo '<div id="app"><header id="top"></header><main id="main"><aside id="browser"></aside><section id="arr"><div id="arrScroll"><div id="arrInner"></div></div></section><aside id="mission"></aside></main><section id="detail"></section></div><div id="toast" aria-live="polite"></div>'
echo '<script>'
echo "const ALDAW_VERSION = '$VERSION';"
echo "const ALDAW_CHANGES = $CHANGES;"
cat src/engine.js src/content.js src/learn.js src/app.js src/save.js src/pro.js src/ui.js src/editors.js src/screens.js
echo '</script>'
} > dist/al-daw.html
SEARCH='AL-DAW ist ein Musikstudio im Browser für Schulkinder der 5. und 6. Klasse: Spuren, Loops aus mehreren Musikrichtungen, Drum-Sequencer, Piano-Roll, Effekte, Automation und Mastering. Ein Lernpfad mit Missionen schaltet die Funktionen Schritt für Schritt frei. Dunkle Oberfläche im Stil einer Profi-DAW mit Arrangement-Ansicht.'
{ echo '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  echo '<title>AL-DAW</title>'
  echo "<meta name=\"claude:search\" content=\"$SEARCH\">"
  sed '1,2d' dist/al-daw.html | sed '/^<div id="app">/,$d'
  echo '</head><body>'
  sed -n '/^<div id="app">/,$p' dist/al-daw.html
  echo '</body></html>'; } > dist/AL-DAW.html
echo "AL-DAW $VERSION gebaut: $(wc -c < dist/AL-DAW.html) Bytes"
