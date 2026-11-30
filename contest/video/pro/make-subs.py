from pathlib import Path

ROOT = Path("C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/video")
OUT = ROOT / "pro"

LINES = [
    (0.20, 3.75, ["学网络安全，第一步不是装工具，", "是先知道边界。"], []),
    (3.90, 8.70, ["砺锋把法规和授权边界，", "放在新用户的第一屏：", "先读红线，再动手。"], ["先读红线"]),
    (8.85, 12.13, ["四门系统课，二十二节，", "每节一个检查点。"], ["四门系统课", "二十二节"]),
    (12.55, 16.74, ["进仿真靶场，抓包、解码、改请求，", "在沙箱里真拿 Flag。"], ["仿真靶场", "Flag"]),
    (18.95, 22.64, ["五十五道主题题，", "错题本和限时模考，随时检验。"], ["五十五道", "错题本"]),
    (22.79, 27.41, ["六套配色随你换；", "游客也有自己的本地档案，", "能导出，也能导入。"], ["六套配色", "本地档案"]),
    (28.30, 32.16, ["六阶段综合演练，", "从授权一路走到可交付报告。"], ["六阶段", "可交付报告"]),
    (33.50, 37.34, ["蓝红双轨岗位实战，", "沉淀成可导出的胜任力档案。"], ["蓝红双轨", "胜任力档案"]),
    (38.05, 41.87, ["训练都会变成可复盘记录：", "XP、通关、下一步。"], ["XP", "可复盘"]),
    (42.55, 45.25, ["欢迎扫码试用，也欢迎在评论区提建议。"], ["评论区"]),
]

GOLD = "{\\1c&H45C4F6&}"
WHITE = "{\\1c&HFFFFFF&}"


def ass_time(t: float) -> str:
    h = int(t // 3600)
    m = int(t % 3600 // 60)
    s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def srt_time(t: float) -> str:
    h = int(t // 3600)
    m = int(t % 3600 // 60)
    s = int(t % 60)
    ms = int(round((t - int(t)) * 1000))
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def emphasize(text: str, tokens) -> str:
    out = text
    for token in tokens:
        out = out.replace(token, f"{GOLD}{token}{WHITE}")
    return out


header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Microsoft YaHei,46,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,5,3,2,70,70,420,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

lines_ass = []
srt_blocks = []
for idx, (start, end, display, tokens) in enumerate(LINES, 1):
    s = max(0.10, start - 0.15)
    e = min(45.50, end + 0.25)
    ass_text = "\\N".join(emphasize(part, tokens) for part in display)
    if idx == len(LINES):
        ass_text = "{\\an2\\pos(540,1340)}" + ass_text
    plain = "\n".join(display)
    lines_ass.append(f"Dialogue: 0,{ass_time(s)},{ass_time(e)},Cap,,0,0,0,,{ass_text}")
    srt_blocks.append(f"{idx}\n{srt_time(s)} --> {srt_time(e)}\n{plain}\n")

(OUT / "subs.ass").write_text(header + "\n".join(lines_ass) + "\n", encoding="utf-8")
(OUT / "subs.srt").write_text("\n".join(srt_blocks), encoding="utf-8")
print("written subs.ass / subs.srt,", len(LINES), "cues")
