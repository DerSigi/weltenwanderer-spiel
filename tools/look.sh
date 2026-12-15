#!/bin/sh
# tools/look.sh camX camZ höhe zielX zielZ out.jpg
ARGS=$(python3 -c "import math;cx,cz,h,tx,tz=map(float,'$1 $2 $3 $4 $5'.split());d=math.hypot(tx-cx,tz-cz);print(f'{cx},{cz},{math.atan2(-(tx-cx),-(tz-cz))},{-math.atan2(h*0.8,d)},{h}')")
"$(dirname "$0")/shot.sh" "$ARGS" "$6"
