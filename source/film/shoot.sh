# bash shoot.sh <name> <grid.npz> <options...>: the finished pictures, then the frames between them. Picks up where it stopped.
B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"; n=$1; g=$2; shift 2; F=84
K=$(echo " $* " | grep -oE ' keys=[0-9]+' | cut -d= -f2); K=${K:-4}
for try in 1 2 3 4 5 6; do
  [ "$(ls out | grep -c "^${n}_far..exr")" -ge $K ] && break
  "$B" -b --factory-startup -P scene.py -- $g "out/${n}_#.png" w=1920 samples=20 frames=$F "$@" 2>&1 | grep --line-buffered -E "FRAME|Error|line [0-9]" | grep --line-buffered -v cycles
done
for try in 1 2 3 4 5 6 7 8; do
  [ "$(ls out | grep -c "^${n}_00..\.png")" -ge $F ] && break
  while [ -f pause ]; do sleep 5; done
  "$B" -b --factory-startup -P scene.py -- $g "out/${n}_#.png" w=1600 samples=3 frames=$F "$@" fly=1 2>&1 | grep --line-buffered -E "FRAME|Error|line [0-9]" | grep --line-buffered -v cycles
done
ls out | grep -c "^${n}_00..\.png"
