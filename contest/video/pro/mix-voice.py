import re
import subprocess
from pathlib import Path

ROOT = Path("C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/video")
VOICE = ROOT / "pro" / "voice"
FFMPEG = "C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
VIDEO = ROOT / "lifeng-douyin-pro-60fps-1.56x.mp4"
OUT = ROOT / "lifeng-douyin-pro-60fps-1.56x-dub.mp4"

CUES = [0.20, 2.10, 7.70, 12.55, 18.95, 22.20, 28.30, 33.50, 38.05, 42.55]
GAP = 0.15
BASE_TEMPO = 1.30
END_LIMIT = 45.25


def duration_of(path: Path) -> float:
    result = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    match = re.search(r"Duration: (\d+):(\d+):(\d+\.\d+)", result.stderr)
    h, m, s = match.groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


files = sorted(VOICE.glob("line-*.mp3"))
durs = [duration_of(f) for f in files]

plan = []
prev_end = -1.0
for i, (cue, dur) in enumerate(zip(CUES, durs)):
    start = max(cue, prev_end + GAP)
    tempo = BASE_TEMPO
    if i == len(files) - 1 and start + dur / tempo > END_LIMIT:
        tempo = min(1.8, dur / (END_LIMIT - start))
    new_dur = dur / tempo
    plan.append((start, file := files[i], tempo, new_dur))
    prev_end = start + new_dur
    print(f"line {i:02d} start={start:6.2f} tempo={tempo:4.2f} dur={new_dur:5.2f} end={start + new_dur:6.2f}")
print(f"last end = {prev_end:.2f}s")

wavs = []
for i, (start, path, tempo, _) in enumerate(plan):
    wav = VOICE / f"line-{i:02d}.wav"
    subprocess.run(
        [FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(path),
         "-filter:a", f"atempo={tempo:.4f},aresample=48000,aformat=channel_layouts=stereo",
         "-c:a", "pcm_s16le", str(wav)],
        check=True,
    )
    wavs.append(wav)

# build a non-overlapping timeline by concatenating silence + line segments
pieces = []
cursor = 0.0
for i, (start, _, _, dur) in enumerate(plan):
    gap = max(0.0, start - cursor)
    if gap > 0.01:
        gap_wav = VOICE / f"gap-{i:02d}.wav"
        subprocess.run(
            [FFMPEG, "-y", "-hide_banner", "-loglevel", "error",
             "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", f"{gap:.3f}",
             "-c:a", "pcm_s16le", str(gap_wav)],
            check=True,
        )
        pieces.append(gap_wav)
    pieces.append(wavs[i])
    cursor = start + dur

tail = 45.60 - cursor
if tail > 0.01:
    tail_wav = VOICE / "gap-tail.wav"
    subprocess.run(
        [FFMPEG, "-y", "-hide_banner", "-loglevel", "error",
         "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", f"{tail:.3f}",
         "-c:a", "pcm_s16le", str(tail_wav)],
        check=True,
    )
    pieces.append(tail_wav)

concat_list = VOICE / "concat.txt"
concat_list.write_text("\n".join(f"file '{p.as_posix()}'" for p in pieces), encoding="utf-8")
timeline = VOICE / "timeline.wav"
subprocess.run(
    [FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0",
     "-i", str(concat_list), "-c", "copy", str(timeline)],
    check=True,
)

subprocess.run(
    [FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(VIDEO), "-i", str(timeline),
     "-map", "0:v", "-map", "1:a",
     "-c:v", "copy", "-af", "loudnorm=I=-15:TP=-1.2:LRA=9",
     "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
     "-movflags", "+faststart", str(OUT)],
    check=True,
)
print("written", OUT)
