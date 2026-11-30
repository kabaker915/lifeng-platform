#!/usr/bin/env bash
set -e
cd "C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/video"
FF="C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
P="pro"
V="vertical"
mkdir -p "$P/parts"

scene() {
  local out="$1" ss="$2" dur="$3" text="$4"
  "$FF" -y -hide_banner -loglevel error -ss "$ss" -t "$dur" -i "$P/raw2.mkv" \
    -loop 1 -i "$P/bg.png" -loop 1 -i "$P/mask.png" -loop 1 -i "$P/frame.png" -loop 1 -i "$P/$text" \
    -filter_complex "[0:v]fps=60,scale=1008:567[scr];[scr][2:v]alphamerge[rs];[1:v][rs]overlay=36:300[v1];[v1][3:v]overlay=36:300[v2];[4:v]format=rgba,fade=t=in:st=0.35:d=0.5:alpha=1[txt];[v2][txt]overlay=0:0,format=yuv420p[v]" \
    -map "[v]" -r 60 -t "$dur" -c:v libx264 -preset veryfast -crf 10 "$out"
}

card() {
  local out="$1" img="$2" dur="$3" zoom="$4" frames="$5"
  "$FF" -y -hide_banner -loglevel error -loop 1 -i "$img" \
    -vf "zoompan=z='min(1.0+$zoom,1.0+$zoom*on/$frames)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=60,fade=t=in:st=0:d=0.4,format=yuv420p" \
    -frames:v "$frames" -r 60 -c:v libx264 -preset veryfast -crf 10 "$out"
}

transition() {
  local a="$1" b="$2" off="$3" out="$4"
  "$FF" -y -hide_banner -loglevel error -i "$a" -i "$b" \
    -filter_complex "[0:v]tpad=stop_mode=clone:stop_duration=0.6,format=yuv420p[a];[1:v]format=rgba,fade=t=in:st=0:d=0.5:alpha=1,setpts=PTS+$off/TB[b];[a][b]overlay=enable='gte(t,$off)',format=yuv420p[v]" \
    -map "[v]" -r 60 -c:v libx264 -preset veryfast -crf 10 "$out"
}

# scenes
card "$P/parts/s1.mp4" "$V/cover-vertical.png" 3.5 0.03 210
scene "$P/parts/s2.mp4" 4.7 9.3 "text-s2.png"
scene "$P/parts/s3.mp4" 17.0 8.0 "text-s3.png"
scene "$P/parts/s4.mp4" 27.6 10.5 "text-s4.png"
scene "$P/parts/s5.mp4" 38.2 5.6 "text-s5.png"
scene "$P/parts/s6.mp4" 43.9 10.0 "text-s6.png"
scene "$P/parts/s7.mp4" 54.1 8.7 "text-s7.png"
scene "$P/parts/s8.mp4" 63.0 7.6 "text-s8.png"
scene "$P/parts/s9.mp4" 70.8 7.5 "text-s9.png"
card "$P/parts/s10.mp4" "$V/hq/outro.png" 5.0 0.02 300

# crossfade chain (0.5s)
DUR=(3.5 9.3 8.0 10.5 5.6 10.0 8.7 7.6 7.5 5.0)
cur="$P/parts/s1.mp4"
acc=${DUR[0]}
for i in 2 3 4 5 6 7 8 9 10; do
  off=$(awk "BEGIN{printf \"%.3f\", $acc-0.5}")
  transition "$cur" "$P/parts/s$i.mp4" "$off" "$P/parts/chain-$i.mp4"
  cur="$P/parts/chain-$i.mp4"
  acc=$(awk "BEGIN{printf \"%.3f\", $acc + ${DUR[$i-1]} - 0.5}")
done

"$FF" -y -hide_banner -loglevel warning -i "$cur" -c:v libx264 -preset slow -crf 15 -profile:v high -level 4.2 -pix_fmt yuv420p -movflags +faststart "lifeng-douyin-pro-60fps.mp4"
echo "built lifeng-douyin-pro-60fps.mp4"
