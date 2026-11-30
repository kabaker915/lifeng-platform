#!/usr/bin/env bash
set -e
cd "C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/video"
FF="C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
B="hq"
V="vertical/hq"

screen_part() {
  local out="$1" ss="$2" dur="$3"
  "$FF" -y -hide_banner -loglevel error -ss "$ss" -t "$dur" -i "$B/raw-capture.mkv" \
    -loop 1 -i "$V/bg.png" -loop 1 -i "$V/mask.png" -loop 1 -i "$V/frame.png" \
    -filter_complex "[0:v]scale=1008:574:force_original_aspect_ratio=increase,crop=1008:574[scr];[scr][2:v]alphamerge[rs];[1:v][rs]overlay=36:450[v1];[v1][3:v]overlay=36:450,format=yuv420p[v]" \
    -map "[v]" -r 60 -t "$dur" -c:v libx264 -preset ultrafast -crf 14 "$out"
}

card_part() {
  local src="$1" out="$2"
  "$FF" -y -hide_banner -loglevel error -loop 1 -i "$src" \
    -vf "zoompan=z='min(1.04,1+0.04*on/240)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=60,fade=t=in:st=0:d=0.25,fade=t=out:st=3.75:d=0.25,format=yuv420p" \
    -frames:v 240 -c:v libx264 -preset ultrafast -crf 14 "$out"
}

screen_part "$B/reg-p1.mp4" 0.8 6.0
screen_part "$B/reg-p2.mp4" 12.8 4.5
screen_part "$B/reg-p3.mp4" 21.0 5.5
screen_part "$B/reg-p4.mp4" 27.5 4.0
screen_part "$B/reg-p5.mp4" 31.0 4.6
card_part "$V/card-hunt.png" "$B/reg-c1.mp4"
card_part "$V/card-mission.png" "$B/reg-c2.mp4"
card_part "$V/card-career.png" "$B/reg-c3.mp4"
card_part "$V/card-ctfhub.png" "$B/reg-c4.mp4"
screen_part "$B/reg-p6.mp4" 42.0 5.2
"$FF" -y -hide_banner -loglevel error -loop 1 -i "$V/outro.png" \
  -vf "fade=t=in:st=0:d=0.3,format=yuv420p" -frames:v 150 -r 60 -c:v libx264 -preset ultrafast -crf 14 "$B/reg-o.mp4"

cat > "$B/reg-list.txt" <<EOF
file 'reg-p1.mp4'
file 'reg-p2.mp4'
file 'reg-p3.mp4'
file 'reg-p4.mp4'
file 'reg-p5.mp4'
file 'reg-c1.mp4'
file 'reg-c2.mp4'
file 'reg-c3.mp4'
file 'reg-c4.mp4'
file 'reg-p6.mp4'
file 'reg-o.mp4'
EOF

"$FF" -y -hide_banner -loglevel error -f concat -safe 0 -i "$B/reg-list.txt" -c copy "$B/reg-60.mp4"
echo "regular 60fps built"
