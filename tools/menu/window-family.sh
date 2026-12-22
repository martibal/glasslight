#!/bin/sh
# Renders every layer of one family's chapter window and writes the WebP files and pane outlines.
#   sh tools/menu/window-family.sh <name> <chapters>     e.g. sh tools/menu/window-family.sh formbrett 9
set -e
NAME=$1; N=$2; T=/tmp/window-$NAME; OUT=public/media/window/$NAME
mkdir -p $T $OUT
R="python3 tools/menu/window3d.py 810 1755 32"
k=0; while [ $k -le $N ]; do N=$N MODE=state LIT=$k $R $T/s$k.png > $T/log 2>&1; k=$((k+1)); done
N=$N MODE=alllit PG=0.5 $R $T/lit.png > $T/log 2>&1
N=$N MODE=rim LIT=0 PG=0.4 $R $T/rim.png > $T/log 2>&1
N=$N MODE=num LIT=0 $R $T/num.png > $T/log 2>&1
PROJ=$T/panes.json N=$N MODE=state LIT=0 python3 tools/menu/window3d.py 810 1755 1 $T/x.png > $T/log 2>&1
for f in $T/s*.png $T/lit.png $T/rim.png; do b=$(basename $f .png); python3 -c "from PIL import Image;Image.open('$f').convert('RGB').save('$OUT/$b.webp',quality=86)"; done
python3 -c "from PIL import Image;Image.open('$T/num.png').save('$OUT/num.webp',quality=90)"
python3 -c "import json;p=json.load(open('$T/panes.json'));json.dump({'width':810,'height':1755,'panes':[[[round(x*810,1),round(y*1755,1)] for x,y in q] for q in p]},open('src/menu/window-$NAME.json','w'))"
echo done $NAME
