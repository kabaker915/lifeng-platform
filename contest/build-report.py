from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path("C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db")
SHOT = ROOT / "contest" / "screenshots" / "hq"
SHOT2 = ROOT / "contest" / "screenshots"
VID = ROOT / "contest" / "video" / "vertical" / "shots"
OUT = ROOT / "contest" / "砺锋LIFENG-StudyHack作品报告-脱敏版.docx"

GOLD = RGBColor(0xB0, 0x8A, 0x2E)
GRAY = RGBColor(0x66, 0x66, 0x66)

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(2)
sec.top_margin = sec.bottom_margin = Cm(2)

normal = doc.styles["Normal"]
normal.font.name = "Microsoft YaHei"
normal.font.size = Pt(10.5)
normal.element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
normal.paragraph_format.line_spacing = 1.35
normal.paragraph_format.space_after = Pt(6)


def set_font(run, size=None, bold=None, color=None):
    run.font.name = "Microsoft YaHei"
    run._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    if size:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if color is not None:
        run.font.color.rgb = color


def para(text="", size=10.5, bold=False, color=None, align=None, space=6, italic=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space)
    if align:
        p.alignment = align
    if text:
        r = p.add_run(text)
        set_font(r, size, bold, color)
        r.font.italic = italic
    return p


def h1(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(6)
    r = p.add_run(text)
    set_font(r, 16, True, GOLD)


def h2(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run(text)
    set_font(r, 12.5, True)


def bullet(text, bold_prefix=None):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(3)
    if bold_prefix:
        r = p.add_run(bold_prefix)
        set_font(r, 10.5, True)
    r = p.add_run(text)
    set_font(r, 10.5)


def number(text):
    p = doc.add_paragraph(style="List Number")
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run(text)
    set_font(r, 10.5)


def img(path, width_cm, caption):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(str(path), width=Cm(width_cm))
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(10)
    r = cap.add_run(caption)
    set_font(r, 9, False, GRAY)
    r.font.italic = True


def table(headers, rows, widths=None):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        cell = t.rows[0].cells[i]
        cell.text = ""
        r = cell.paragraphs[0].add_run(h)
        set_font(r, 9.5, True)
    for row in rows:
        cells = t.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = ""
            r = cells[i].paragraphs[0].add_run(str(value))
            set_font(r, 9)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


# ---------------- 封面 ----------------
for _ in range(3):
    doc.add_paragraph()
para("STUDYHACK · 2026", 12, True, GOLD, WD_ALIGN_PARAGRAPH.CENTER, 18)
para("砺锋 LIFENG 攻防进阶平台", 30, True, None, WD_ALIGN_PARAGRAPH.CENTER, 10)
para("作品报告 · 操作过程与平台演示", 15, False, GRAY, WD_ALIGN_PARAGRAPH.CENTER, 28)
para("在线体验  lifeng-academy-yn0wku233h1.qoder.zone", 11, False, None, WD_ALIGN_PARAGRAPH.CENTER, 4)
para("参赛者  苏同学（个人信息已脱敏）    日期  2026 年 11 月 30 日", 10.5, False, None, WD_ALIGN_PARAGRAPH.CENTER, 24)
para(
    "脱敏声明：应本人要求，本报告中的姓名、GitHub 账号、Qoder 账号等个人信息均已脱敏；"
    "大赛要求核验的账号信息见作品帖。所有演练域名、账号与数据均为虚构的 .test 环境。",
    9, False, GRAY, WD_ALIGN_PARAGRAPH.CENTER, 6,
)
doc.add_page_break()

# ---------------- 一 ----------------
h1("一、一句话介绍")
para(
    "砺锋 LIFENG 是一个「零基础可上手」的网络安全训练平台：任何人打开链接、不注册就能进入，"
    "沿着「法规与边界 → 系统课程 → 仿真靶场 → 题库模考 → 综合演练 → 岗位实战」一条路径训练，"
    "每一次作答、通关和报告都会沉淀成可复盘的训练档案。"
)
para(
    "它面向三类人：刚接触安全、不知道先学什么的学生；需要一个安全练习场、又怕越界的转行者；"
    "以及希望用作品集证明能力的求职者。平台由主站与独立的砺锋 CTF Hub 组成，"
    "所有演练资产均为虚构 .test 环境，不连接任何真实目标。"
)

# ---------------- 二 ----------------
h1("二、为什么做")
para(
    "自学网络安全最难的往往不是资料不够，而是没有顺序、没有安全的练习场、没有反馈：收藏夹越来越满，"
    "能力却没有长进；想动手，又不知道边界在哪；跟着教程敲一遍，换个场景就不会。"
)
para(
    "同时，网络安全的第一步应该是法规与授权边界。未经授权访问、获取数据、控制或破坏系统，"
    "不只是违规，可能直接触犯《网络安全法》《数据安全法》《个人信息保护法》和《刑法》第 285/286 条。"
    "因此平台把「法规与一封信」放在新用户进入后的第一屏，再进入课程与靶场。"
)

# ---------------- 三 ----------------
h1("三、怎么用：五步上手（评委可照做）")
number("打开公网链接，进入登录页；无需注册，点「继续以游客身份」直接进入（图 1）。")
number("先读首访提示中的「法规与信」：知道授权范围、数据最小化与刑法边界（图 2）。")
number("进「系统课程」：4 门课、22 节课时，按顺序学习并完成每节检查点（图 3、图 4）。")
number("进「靶场」：在仿真商城完成注入、越权、逻辑或编码实验，侧栏配抓包与解码工具（图 5、图 6）。")
number("去做题、模考、综合演练或岗位实战；登录可跨设备保存，游客进度可导出/导入（图 7、图 8）。")

img(SHOT / "00-login.png", 16, "图 1：线上登录页。Qoder 身份登录仅用于保存进度，游客可直接进入。")
img(SHOT / "01-law-modal.png", 16, "图 2：新用户首次进入的「法规与信」提示，只提示一次；作战台常驻法规条。")
img(SHOT / "07-courses.png", 16, "图 3：系统课程列表。覆盖 Web、安全运营、内网与密码学，共 4 门课、22 节课时。")
img(SHOT / "02-lesson.png", 16, "图 4：课时阅读页。每节配检查点与请求示例，完成后自动计入训练档案。")
img(SHOT / "08-lab-tools.png", 16, "图 5：仿真靶场。右侧为目标站点与终端，可按题型调出抓包、解码、枚举与请求构造工具。")
img(SHOT / "03-lab-flag.png", 16, "图 6：密码学靶场通关。「解码 → 篡改 role → 导出管理员报表 → 提交 Flag」的真实链路。")

# ---------------- 四 ----------------
h1("四、操作过程记录（按实际操作顺序）")
para("下表是一次完整的真实操作记录，与上方截图一一对应，可按图复现。")
table(
    ["步骤", "操作", "看到的结果", "截图"],
    [
        ["1", "打开公网链接", "登录页：Qoder 身份入口 + 游客进入", "图 1"],
        ["2", "点「继续以游客身份」", "免注册进入作战台，匿名档案自动创建", "—"],
        ["3", "阅读首访「法规与信」", "法规速览、授权三条件与三条底线", "图 2"],
        ["4", "进入系统课程 → 第一课", "课时正文、请求示例与检查点", "图 3 / 图 4"],
        ["5", "进入密码学靶场", "目标站点、终端与侧栏解码工具", "图 5"],
        ["6", "解码 token、改 role、导出报表、提交 Flag", "「已通关」徽章，获得 110 XP", "图 6"],
        ["7", "进入题库，切换赛博配色", "密码学主题题 + 工具侧栏；六套配色实时生效", "图 7"],
        ["8", "打开训练档案，导出本地备份", "连续训练天数、通关数、本地快照 JSON", "图 8"],
        ["9", "进入综合演练", "六阶段证据链：授权、测绘、验证、边界、影响、报告", "图 9"],
        ["10", "进入岗位实战", "蓝队 / 红队双轨方向与交付物清单", "图 10"],
        ["11", "返回作战台", "累计 110 XP、靶场通过 1/4、下一步建议", "图 11"],
    ],
    [1.2, 6.2, 6.4, 2.2],
)

# ---------------- 五 ----------------
h1("五、平台演示（按模块）")
para(
    "平台按「开始 → 训练 → 评估 → 档案」组织：课程解决顺序，靶场与题库解决练习和反馈，"
    "演练与岗位实战解决真实作业与交付，档案把所有训练沉淀为可复盘的记录。"
)
img(SHOT / "04-bank-theme.png", 16, "图 7：题库与配色面板。55 道主题题、错题本与限时模考；六套三色/高饱和配色本机记忆。")
img(SHOT / "05-backup.png", 16, "图 8：训练档案与本地档案。游客进度自动生成快照，可导出/导入 JSON，登录后自动合并。")
img(SHOT / "06-mission.png", 16, "图 9：综合演练。六阶段授权评估，含授权信息、范围边界与终端侦察记录，最终产出可交付报告。")
img(VID / "career.png", 16, "图 10：岗位实战。蓝队安全运营与红队授权渗透双轨，按真实岗位交付物验收。")
img(SHOT / "10-dashboard.png", 16, "图 11：作战台。累计 XP、连续训练、靶场通过与题库正确率一览，并给出下一步训练建议。")
img(VID / "ctfhub.png", 16, "图 12：独立部署的砺锋 CTF Hub。24 道 Web、密码学、日志与杂项挑战，纯前端、进度保存在本地。")

# ---------------- 六 ----------------
h1("六、移动端适配")
para(
    "手机端逐页检查并修复了侧边栏抽屉问题：抽屉层级高于遮罩、可点击关闭与跳转后自动收起，"
    "导航触控高度 44px，菜单按钮 40px，并适配了刘海屏安全区。以下为真实移动视口（430×932）截图。"
)
img(SHOT / "m1-closed.png", 7.2, "图 13：手机端登录页。")
img(SHOT / "m2-open.png", 7.2, "图 14：手机端侧边抽屉。层级正确、可滚动、点击导航后自动收起。")
img(SHOT / "m3-nav.png", 7.2, "图 15：手机端课程页（抽屉跳转后自动收起）。")
img(SHOT2 / "theme-picker-mobile.png", 7.2, "图 16：手机端配色面板。六套配色单列排列，选择本机记忆。")

# ---------------- 七 ----------------
h1("七、用 Qoder 做出来的过程")
para(
    "整个项目在 Qoder 中完成，采用「设计先行、分批实现、每批验证」的方式：先梳理信息架构与"
    "「课程—靶场—题库—演练—档案」路径，再分批编码，并在本地与线上逐批回归。"
)
table(
    ["阶段", "交给 Qoder 的工作", "我做的调整 / 结果"],
    [
        ["1 起步与部署", "搭建 React + TypeScript 前端、Sites Functions 生产后端并发布", "确认游客优先与公开访问"],
        ["2 游客优先", "免登录可用、进度本地保存、登录自动合并", "账号不作为使用门槛"],
        ["3 内容体系", "生成并校对 4 门课 22 节、4 个靶场、6 个审计挑战、55 题", "逐条校对虚构资产与解析"],
        ["4 法规优先", "信件法规章节、作战台法规条、新用户首访提示", "只提示一次，老用户不打扰"],
        ["5 主题与移动端", "六套三色/高饱和配色（含赛博）、524px 逐页适配", "实机复查抽屉与配色面板"],
        ["6 游客本地数据", "备份/恢复 API、本机快照、导出/导入 JSON", "双游客会话验证恢复"],
        ["7 视频与文档", "录屏自动化、剪辑与封面、报告与作品帖", "确认节奏与画面"],
        ["8 发布与排障", "Sites 发布、GitHub 推送、线上 404 与抽屉层级修复", "线上复验登录与手机菜单"],
    ],
    [3.0, 8.0, 5.0],
)
para("以下为开发对话节选（已脱敏，仅保留关键指令与处理结果）：", 10.5, False, None, None, 4)
dialog = [
    ("布置到 qoder.zone。", "完成 Qoder Sites 部署（Functions + 数据库），先在预览确认登录与读写。"),
    ("账号非必须，登录可以存进度。", "改为游客优先：免登录可用、进度本地保存，登录后合并。"),
    ("0 基础的人进来也能找到方向，致信只在新用户进入时提示。", "导航改为「开始→训练→评估→档案」，首访弹信、关闭后不再弹。"),
    ("网络安全第一步应该是学习网络安全法规，加入信件和作战台。", "信件新增法规模块；作战台常驻法规条并列入新用户计划第一项。"),
    ("增加配色自选并适配手机端，上传 GitHub。", "六套配色落地为 CSS 变量，逐页检查 524px 无横向溢出。"),
    ("游客也应该有自己的本地数据。", "新增备份/恢复 API 与本机快照，支持导出/导入与登录合并。"),
    ("做两版竖屏 90fps 与口播稿；后改 60fps 提清晰度。", "重录 120fps 素材、60fps 输出，逐段文字卡对齐并加 AI 配音与字幕。"),
    ("项目登录不上，游客也进不去。", "定位为发布构建未加载 Sites 环境变量，修正构建并重新发布，游客与登录均验证通过。"),
]
for i, (u, a) in enumerate(dialog, 1):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run(f"对话 {i} · 我：")
    set_font(r, 9.5, True, GOLD)
    r = p.add_run(u)
    set_font(r, 9.5)
    r = p.add_run("　Qoder：")
    set_font(r, 9.5, True, GOLD)
    r = p.add_run(a)
    set_font(r, 9.5, False, GRAY)

para(
    "使用的 Qoder 账号与 GitHub 仓库地址已按本人要求脱敏，核验信息见大赛作品帖。",
    9, False, GRAY,
)

# ---------------- 八 ----------------
h1("八、验证记录与合规")
bullet("线上可访问：公网链接可打开，课程、信件、靶场、题库与档案页正常加载。", "线上：")
bullet("密码学靶场完成「解码 → 篡改 role → 导出报表 → 提交 Flag」全链路，获得 110 XP。", "靶场：")
bullet("真实移动视口（430×932）下菜单可打开、可点击、跳转自动收起；524px 无横向溢出。", "移动端：")
bullet("两个游客会话之间导出/导入备份，进度与作答完整恢复；登录后自动合并。", "数据：")
bullet("构建通过（TypeScript 无类型错误），发布后线上接口、游客会话与登录入口均验证正常。", "构建：")
bullet("所有演练资产为虚构 .test 域名与文档保留地址，不含真实目标；平台把法规学习置于技术训练之前，明确「只测授权资产、数据最小化、发现漏洞先报告」三条底线。", "合规：")
bullet("代码 PolyForm Noncommercial 1.0.0；内容 CC BY-NC-SA 4.0；禁止商用，保留署名（署名已脱敏）。", "许可：")

# ---------------- 附录 ----------------
h1("附录：致大家的一封信（节选）")
para(
    "网络安全的第一步，不是装工具，而是学法规、知道边界。未经授权访问、获取数据、控制或破坏系统，"
    "不只是「违规」，可能直接触犯《网络安全法》《数据安全法》《个人信息保护法》和《刑法》第 285/286 条。"
)
para(
    "我为什么做砺锋？因为自学网络安全最难受的地方，不是资料少，而是不知道先学什么、找不到安全的地方动手、"
    "做完之后没有反馈。所以我做了这个游客优先的训练平台，把「法规与边界 → 系统课程 → 仿真靶场 → 题库与模考 → 综合演练」"
    "放在同一条路径上，每一步都留下可复盘的记录。"
)
para(
    "三条底线：只测授权资产；数据最小化；发现漏洞先报告。技术能力决定你能走多快，边界意识决定你能走多远。"
)
para("苏同学（署名已脱敏） · 砺锋 LIFENG 维护者 · 2026 年 11 月 30 日", 10, False, GRAY)

doc.save(OUT)
print("saved", OUT)
