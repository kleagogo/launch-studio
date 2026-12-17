#!/bin/bash
set -eu
tmp=$(mktemp -d)
curl -fsSL https://raw.githubusercontent.com/kleagogo/brandportal/c6336785942670dd975ab31a212994d1559db6a6/public/brand/pitho-hero.mp4 -o "$tmp/eye.mp4"
clip(){
ffmpeg -loglevel error -y -i "$1" -vf "$2,setsar=1,fade=in:d=0.25,fade=out:st=3.72:d=0.28,format=yuv420p" -an -t 4 -r 25 -c:v libx264 -preset fast -crf 17 "$tmp/$3.mp4"
echo "file '$tmp/$3.mp4'" >> "$tmp/list"
}
clip "$tmp/eye.mp4" 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720' 0
for i in 1 2 3 4;do
clip "public/kit/Gallery-$i.png" "scale=2560:-1,zoompan=z='1+0.07*on/100':x='iw/2-iw/zoom/2':y=0:d=100:s=1280x720:fps=25" "$i"
done
clip "$1" "scale=1280:720,loop=loop=100:size=1:start=0" 5
ffmpeg -loglevel error -y -f concat -safe 0 -i "$tmp/list" -c copy -movflags +faststart public/kit/pitho.mp4
