#!/bin/sh
# tools/sim.sh "x,z" "KeyW,ShiftLeft:180:yaw" out.jpg [extra]
timeout 170 google-chrome --headless=new --no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=1280,720 --virtual-time-budget=60000 --dump-dom "file://$(cd "$(dirname "$0")/.." && pwd)/dist/index.html?shot=$1&demo=fp&sim=$2&$4" 2>/dev/null | python3 -c "
import sys,re,base64,html; d=sys.stdin.read(); m=re.search(r'base64,([A-Za-z0-9+/=]+)', d)
open('$3','wb').write(base64.b64decode(m.group(1))) if m else print('KEIN BILD'); s=re.search(r'<pre id=\"simlog\">([^<]*)',d); print(html.unescape(s.group(1)).replace(' | ','\n') if s else 'kein log')"
