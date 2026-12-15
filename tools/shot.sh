#!/bin/sh
# tools/shot.sh "x,z,yaw,pitch,höhe" out.jpg
timeout 170 google-chrome --headless=new --no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=1280,720 --virtual-time-budget=60000 --dump-dom "file://$(cd "$(dirname "$0")/.." && pwd)/dist/index.html?shot=$1&$3" 2>/dev/null | python3 -c "
import sys,re,base64; d=sys.stdin.read(); m=re.search(r'base64,([A-Za-z0-9+/=]+)', d)
open('$2','wb').write(base64.b64decode(m.group(1))) if m else print('KEIN BILD'); print(re.search(r'<title>([^<]*)',d).group(1))"
