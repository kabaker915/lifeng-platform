import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts

ROOT = Path("C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/video/pro")
OUT = ROOT / "voice"
OUT.mkdir(exist_ok=True)
FFPROBE = "C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"

VOICE = "zh-CN-YunjianNeural"
RATE = "+8%"

# cues = scene start times in the 45.6s cut
LINES = [
    (0.20, "学网络安全，第一步不是装工具，是先知道边界。"),
    (2.10, "砺锋把法规和授权边界，放在新用户的第一屏：先读红线，再动手。"),
    (7.70, "四门系统课，二十二节，每节一个检查点。"),
    (12.55, "进仿真靶场，抓包、解码、改请求，在沙箱里真拿 Flag。"),
    (18.95, "五十五道主题题，错题本和限时模考，随时检验。"),
    (22.20, "六套配色随你换；游客也有自己的本地档案，能导出，也能导入。"),
    (28.30, "六阶段综合演练，从授权一路走到可交付报告。"),
    (33.50, "蓝红双轨岗位实战，沉淀成可导出的胜任力档案。"),
    (38.05, "训练都会变成可复盘记录：XP、通关、下一步。"),
    (42.55, "欢迎扫码试用，也欢迎在评论区提建议。"),
]


def duration_of(path: Path) -> float:
    import re

    result = subprocess.run([FFPROBE, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    match = re.search(r"Duration: (\d+):(\d+):(\d+\.\d+)", result.stderr)
    if not match:
        raise RuntimeError(f"no duration for {path}")
    h, m, s = match.groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


async def synth():
    import asyncio as aio

    files = []
    for i, (cue, text) in enumerate(LINES):
        path = OUT / f"line-{i:02d}.mp3"
        if not path.exists() or path.stat().st_size < 1024:
            for attempt in range(6):
                try:
                    await edge_tts.Communicate(text, VOICE, rate=RATE).save(str(path))
                    break
                except Exception as error:  # transient network resets
                    print(f"line {i} attempt {attempt + 1} failed: {type(error).__name__}")
                    await aio.sleep(3 + attempt * 2)
            else:
                raise RuntimeError(f"line {i} tts failed")
        files.append((cue, path, duration_of(path)))
    return files


files = asyncio.run(synth())

gap = 0.26
placement = []
prev_end = -1.0
for cue, path, dur in files:
    start = max(cue, prev_end + gap)
    placement.append((start, path, dur))
    prev_end = start + dur

print("voice:", VOICE, "rate:", RATE)
for i, (start, path, dur) in enumerate(placement):
    print(f"line {i:02d} start={start:6.2f} dur={dur:5.2f} end={start + dur:6.2f}")
print(f"last end = {prev_end:.2f}s (video 45.57s)")

meta = [
    {"start": round(start, 3), "file": str(path).replace("\\", "/"), "dur": round(dur, 3)}
    for start, path, dur in placement
]
(OUT / "placement.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
