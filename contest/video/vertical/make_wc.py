from pathlib import Path
import base64

root = Path('C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db')
logo = base64.b64encode((root / 'public/favicon.svg').read_bytes()).decode()
qr = base64.b64encode(Path('qr.png').read_bytes()).decode()
lab = base64.b64encode(Path('shots/lab.png').read_bytes()).decode()
theme = base64.b64encode((root / 'contest/screenshots/theme-picker-mobile.png').read_bytes()).decode()

css = '''
*{box-sizing:border-box}html,body{margin:0;width:720px;height:1280px;overflow:hidden}
body{font-family:'Microsoft YaHei','PingFang SC',sans-serif;background:#0b0c14;color:#f2f0ea}
.mono{font-family:Consolas,'Cascadia Mono',monospace;letter-spacing:.05em}
.glow{position:absolute;border-radius:50%;filter:blur(80px);opacity:.35}
.g1{width:380px;height:380px;left:-160px;top:-120px;background:#00e5d0}
.g2{width:360px;height:360px;right:-140px;bottom:-140px;background:#f05fd0}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.03) 1px,transparent 1px);background-size:40px 40px;mask-image:linear-gradient(180deg,rgba(0,0,0,.5),transparent 75%)}
.brand{position:absolute;left:36px;top:34px;display:flex;align-items:center;gap:13px}
.brand img{width:48px;height:48px;border-radius:11px}
.brand .a{font-size:10px;color:#61e7df;letter-spacing:.16em}
.brand .b{font-size:24px;font-weight:600;margin-top:2px}
.badge{position:absolute;right:30px;top:46px;font-size:10px;color:#f0b94a;border:1px solid rgba(240,185,74,.4);border-radius:999px;padding:6px 10px;background:rgba(240,185,74,.08)}
.kicker{position:absolute;left:48px;top:142px;font-size:12px;color:#61e7df;letter-spacing:.16em}
.title{position:absolute;left:48px;top:172px;width:620px;font-size:44px;line-height:1.16;letter-spacing:-.03em;font-weight:600}
.sub{position:absolute;left:48px;top:300px;width:620px;font-size:20px;line-height:1.7;color:#aeb7c5}
.content{position:absolute;left:48px;top:340px;width:624px}
.code{background:#07080f;border:1px solid #2a303c;border-radius:14px;padding:16px;font-family:Consolas,'Cascadia Mono',monospace;font-size:16px;line-height:1.58;color:#c9d3e0;white-space:pre-wrap;overflow:hidden}
.code .k{color:#61e7df}.code .s{color:#f0c96d}.code .c{color:#758196}.code .p{color:#f59acb}
.chip{display:inline-block;border:1px solid rgba(240,185,74,.35);background:rgba(240,185,74,.07);color:#f0c96d;border-radius:999px;padding:8px 14px;font-size:17px;margin:6px 6px 0 0}
.box{border:1px solid #2a303c;background:#10121b;border-radius:13px;padding:14px 18px;font-size:19px;line-height:1.55}
.box b{color:#61e7df;font-weight:500}
.arrow{text-align:center;color:#5b6678;font-size:22px;line-height:1.4;margin:6px 0}
.note{font-size:15px;line-height:1.7;color:#8f9aab;margin-top:14px}
.tables{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tcard{border:1px solid #2a303c;background:#0e1018;border-radius:10px;padding:10px 12px}
.tcard b{display:block;font-size:17px;color:#61e7df;font-family:Consolas,monospace}
.tcard span{font-size:13px;color:#8f9aab}
.swatches{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 16px}
.sw{display:flex;align-items:center;gap:8px;font-size:15px;color:#c5b7ae;border:1px solid #2a303c;border-radius:10px;padding:8px 10px}
.sw i{display:block;width:26px;height:26px;border-radius:7px}
.timeline{display:flex;flex-direction:column;gap:12px}
.tl{display:flex;gap:14px;align-items:flex-start}
.tl .n{width:38px;height:38px;flex:none;border-radius:50%;border:1px solid rgba(97,231,223,.45);background:rgba(97,231,223,.08);color:#61e7df;display:grid;place-items:center;font-family:Consolas,monospace;font-size:15px}
.tl b{display:block;font-size:19px;font-weight:500}.tl span{font-size:15px;color:#8f9aab;line-height:1.6}
.links{display:flex;flex-direction:column;gap:14px;margin-top:8px}
.link{border:1px solid #2a303c;background:#0e1018;border-radius:12px;padding:12px 14px;font-size:17px}
.link b{display:block;font-size:12px;color:#8f9aab;letter-spacing:.12em;margin-bottom:4px}.link span{color:#61e7df;font-family:Consolas,monospace;font-size:15px}
'''

def page(name, body):
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head><body>
<div class="glow g1"></div><div class="glow g2"></div><div class="grid"></div>
<div class="brand"><img src="data:image/svg+xml;base64,{logo}"><div><div class="a mono">LIFENG · PRACTICE RANGE</div><div class="b">砺锋 LIFENG</div></div></div>
<div class="badge mono">WEB CODING · 2026</div>
{body}</body></html>'''
    Path(name + '.html').write_text(html, encoding='utf-8')

page('wc-01', f'''
<div class="kicker mono">WEB CODING · STUDYHACK 2026</div>
<div style="position:absolute;left:48px;top:190px;width:620px;font-size:64px;font-weight:600;letter-spacing:-.04em;line-height:1.1">砺锋<br><span style="color:#f0b94a">LIFENG</span></div>
<div style="position:absolute;left:48px;top:400px;width:600px;font-size:25px;line-height:1.6;color:#c5b7ae">从法规第一步，<br>到独立授权评估。</div>
<div style="position:absolute;left:48px;top:540px;width:620px">
<span class="chip">React 18</span><span class="chip">TypeScript</span><span class="chip">Vite</span><span class="chip">Express</span><span class="chip">SQLite</span><span class="chip">Sites Functions</span><span class="chip">Postgres</span>
</div>
<div style="position:absolute;left:48px;top:790px;width:620px;font-size:18px;line-height:1.9;color:#8f9aab">游客可用 · 4 门课程 · 4 个靶场 · 55 道题<br>6 套配色 · 游客本地档案 · 独立 CTF Hub</div>
<div style="position:absolute;left:48px;bottom:60px;font-size:14px;color:#8f9aab">github.com/kabaker915/lifeng-platform</div>
''')

page('wc-02', f'''
<div class="kicker mono">01 / ARCHITECTURE</div><div class="title">一套内容，两种运行</div>
<div class="content">
<div class="box"><b>Browser</b> · React 18 + TypeScript + Vite<br><span style="font-size:15px;color:#8f9aab">课程 / 靶场 / 题库 / 演练 / 主题</span></div>
<div class="arrow">↓</div>
<div class="box"><b>API</b> · Express + node:sqlite <span style="color:#8f9aab">（本地）</span><br><b>Sites Functions</b> + Postgres <span style="color:#8f9aab">（生产）</span><br><span style="font-size:15px;color:#8f9aab">会话 / 进度 / 备份 / 演练 / 报告</span></div>
<div class="arrow">↓</div>
<div class="box"><b>Content layer</b> · server/content + functions/content<br><span style="font-size:15px;color:#8f9aab">课程、靶场、题库、猎场、演练、岗位案例双份同步</span></div>
<div class="note">同一套页面与内容，既能本地开发，也能由 Qoder Sites 公网发布。CTF Hub 独立仓库、独立部署。</div>
</div>
''')

page('wc-03', f'''
<div class="kicker mono">02 / GUEST-FIRST</div><div class="title">游客优先：先能用，再登录</div>
<div class="sub" style="top:270px;font-size:17px">平台身份无效时不阻塞游客；进度写入匿名档案，登录后自动合并。</div>
<div class="content" style="top:370px">
<pre class="code"><span class="c">// functions/app.mjs</span>
<span class="k">const</span> tryPlatformUser = (ctx) => {{
  <span class="k">try</span> {{ <span class="k">return</span> requireUser(ctx); }}
  <span class="k">catch</span> (error) {{
    <span class="k">if</span> (error?.status === <span class="s">401</span>
      || error?.code === <span class="s">'invalid_user_context'</span>) {{
      <span class="k">return</span> <span class="s">null</span>; <span class="c">// 回退游客</span>
    }}
    <span class="k">throw</span> error;
  }}
}};</pre>
<div class="note"><b style="color:#f0c96d">/api/backup</b> 导出完整快照 · <b style="color:#f0c96d">/api/backup/restore</b> 按最高成绩合并<br>localStorage 自动快照 · 导出/导入 JSON · 登录合并进账号</div>
</div>
''')

page('wc-04', f'''
<div class="kicker mono">03 / LAB ENGINE</div><div class="title">把工具放进做题现场</div>
<div class="content" style="top:330px">
<pre class="code" style="font-size:15px"><span class="c">// src/lib/labEngine.ts</span>
request(method, rawPath, headers = {{}}, body = <span class="s">''</span>) {{
  <span class="k">const</span> response = <span class="k">this</span>.handle(method, rawPath, headers, body);
  <span class="k">this</span>.traffic.push({{
    method, url, status: response.status,
    responseBody: response.body,
    at: <span class="k">new</span> Date().toISOString(),
  }});
  <span class="k">return</span> response;
}}</pre>
<div style="margin-top:12px;font-size:15px;color:#8f9aab">抓包 · 解码 · 对象枚举 · 请求构造</div>
<div style="margin-top:12px;border:1px solid #2a303c;border-radius:12px;overflow:hidden"><img style="width:100%;display:block" src="data:image/png;base64,{lab}"></div>
</div>
''')

page('wc-05', f'''
<div class="kicker mono">04 / DATA MODEL</div><div class="title">可复盘的训练数据</div>
<div class="sub" style="top:270px;font-size:17px">统计从事件、进度与作答实时计算；备份覆盖全部核心表。</div>
<div class="content" style="top:370px">
<div class="tables">
<div class="tcard"><b>events</b><span>XP / 通关 / 学习事件</span></div>
<div class="tcard"><b>progress</b><span>笔记 / 课程 / 靶场 / 猎场</span></div>
<div class="tcard"><b>attempts</b><span>题目作答与错题</span></div>
<div class="tcard"><b>exams</b><span>模考记录与评分</span></div>
<div class="tcard"><b>mission_state</b><span>六阶段演练与证据</span></div>
<div class="tcard"><b>reports</b><span>报告草稿 / 分数 / 反馈</span></div>
<div class="tcard"><b>career_profiles</b><span>蓝红方向与胜任力</span></div>
<div class="tcard"><b>case_progress</b><span>岗位交付物与得分</span></div>
</div>
<div class="note">游客本地快照包含进度、事件、作答、模考、演练、报告与岗位案例；导入时校验类型、长度与已知内容。</div>
</div>
''')

page('wc-06', f'''
<div class="kicker mono">05 / THEME SYSTEM</div><div class="title">六套配色，一套令牌</div>
<div class="content" style="top:320px">
<div class="swatches">
<div class="sw"><i style="background:#e0b04a"></i>琥珀</div><div class="sw"><i style="background:#5ee7e0"></i>赛博</div><div class="sw"><i style="background:#4fd1c5"></i>海盐</div>
<div class="sw"><i style="background:#b48cf2"></i>紫电</div><div class="sw"><i style="background:#8fd96b"></i>森野</div><div class="sw"><i style="background:#d29aa6"></i>莫兰迪</div>
</div>
<pre class="code" style="font-size:15px"><span class="c">/* 只改 CSS 变量，组件无需感知 */</span>
html[data-theme=<span class="s">"cyber"</span>] {{
  <span class="k">--amber</span>: oklch(<span class="s">0.86 0.18 195</span>);
  <span class="k">--blue</span>:  oklch(<span class="s">0.76 0.22 330</span>);
  <span class="k">--accent-3</span>: oklch(<span class="s">0.9 0.2 115</span>);
}}</pre>
<div style="margin-top:12px;display:flex;gap:12px;align-items:flex-start">
<img style="width:300px;border:1px solid #2a303c;border-radius:10px" src="data:image/png;base64,{theme}">
<div style="font-size:15px;line-height:1.7;color:#8f9aab">选择保存在本机<br>524px 宽度逐页检查<br>无横向溢出，单列适配</div>
</div>
</div>
''')

page('wc-07', f'''
<div class="kicker mono">06 / QODER WORKFLOW</div><div class="title">用 Qoder 完成闭环</div>
<div class="content" style="top:330px">
<div class="timeline">
<div class="tl"><span class="n">01</span><div><b>迁移与设计</b><span>信息架构、游客流程、法规优先引导，先确认再编码。</span></div></div>
<div class="tl"><span class="n">02</span><div><b>Agent 全栈</b><span>React/TS 前端、Express/SQLite 本地、Functions/Postgres 生产同步修改。</span></div></div>
<div class="tl"><span class="n">03</span><div><b>Skills & MCP</b><span>Sites 部署、浏览器回归、GitHub CLI 推送双仓库。</span></div></div>
<div class="tl"><span class="n">04</span><div><b>内容与玩法</b><span>课程、靶场、题库、猎场、演练、岗位案例、信件与 CTF Hub。</span></div></div>
<div class="tl"><span class="n">05</span><div><b>验证与发布</b><span>类型检查、构建、真实页面回归、Sites 公网发布。</span></div></div>
<div class="tl"><span class="n">06</span><div><b>持续迭代</b><span>配色、移动端、游客本地档案、综合演练修复。</span></div></div>
</div>
</div>
''')

page('wc-08', f'''
<div class="kicker mono">07 / TRY & FEEDBACK</div><div class="title">欢迎试用与提建议</div>
<div class="sub" style="top:270px;font-size:17px">所有资产均为虚构 .test 环境；代码与内容禁止商用。</div>
<div class="content" style="top:360px">
<div class="links">
<div class="link"><b>LIVE DEMO</b><span>lifeng-academy-yn0wku233h1.qoder.zone</span></div>
<div class="link"><b>GITHUB</b><span>github.com/kabaker915/lifeng-platform</span></div>
<div class="link"><b>CTF HUB</b><span>kabaker915.github.io/lifeng-ctfhub</span></div>
</div>
<div style="margin-top:26px;display:flex;gap:20px;align-items:center">
<div style="background:#f7f4ec;padding:10px;border-radius:12px"><img style="width:170px;height:170px;display:block" src="data:image/png;base64,{qr}"></div>
<div style="font-size:18px;line-height:1.8;color:#aeb7c5">扫码体验<br><span style="color:#f0c96d">欢迎在 GitHub / 评论区<br>提出你的建议。</span></div>
</div>
</div>
''')
print('slides html written')
