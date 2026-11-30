import fs from 'node:fs';

const scenes = [
  { id: 's2', kicker: '01 / 法规优先', title: '先知道红线，再动手', bullets: ['《网络安全法》《数据安全法》《个人信息保护法》', '《刑法》第 285 / 286 条 · 三条底线'] },
  { id: 's3', kicker: '02 / 系统课程', title: '4 门课 · 22 节课时', bullets: ['Web / 安全运营 / 内网 / 密码学', '每节检查点，进度自动计入档案'] },
  { id: 's4', kicker: '03 / 仿真靶场', title: '在沙箱里真实通关', bullets: ['抓包 · 解码 · 对象枚举 · 请求构造', '注入 / 越权 / 逻辑 / 密码学四类实验'] },
  { id: 's5', kicker: '04 / 题库与工具', title: '刷题、错题本、限时模考', bullets: ['55 道主题题 · 8 个主题 · 逐题复盘', '按题型出现的工具与提示'] },
  { id: 's6', kicker: '05 / 配色与本地档案', title: '游客也有自己的数据', bullets: ['六套三色 / 高饱和配色，本机记忆', '本地快照 · 导出 / 导入 JSON'] },
  { id: 's7', kicker: '06 / 综合演练', title: '从授权到可交付报告', bullets: ['信息收集 → 攻击面测绘 → 漏洞验证', '合规边界 → 影响评估 → 报告评分'] },
  { id: 's8', kicker: '07 / 岗位实战', title: '蓝红双轨作品集', bullets: ['业务交付物 · 就绪度评估', '可导出的岗位胜任力档案'] },
  { id: 's9', kicker: '08 / 训练档案', title: '110 XP，记录每一次通关', bullets: ['连续训练 · 靶场通过 · 正确率', '游客进度可导出 / 导入'] },
];

const css = `
*{box-sizing:border-box}html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:transparent}
body{font-family:'Microsoft YaHei','PingFang SC',sans-serif}
.wrap{position:absolute;left:100px;top:912px;width:916px}
.kicker{font-family:Consolas,monospace;font-size:33px;letter-spacing:.18em;color:#61e7df}
.title{margin-top:24px;font-size:66px;line-height:1.16;font-weight:700;color:#ffffff;letter-spacing:.01em}
.rule{margin:30px 0 26px;width:120px;height:6px;border-radius:3px;background:linear-gradient(90deg,#00e5d0,#f05fd0)}
ul{margin:0;padding:0;list-style:none}
li{position:relative;padding-left:28px;margin-top:14px;font-size:31px;line-height:1.55;color:#bdb6aa}
li::before{content:'';position:absolute;left:2px;top:14px;width:9px;height:9px;border-radius:2px;transform:rotate(45deg);background:#f0b94a}
`;

for (const s of scenes) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
  <div class="wrap">
    <div class="kicker">${s.kicker}</div>
    <div class="title">${s.title}</div>
    <div class="rule"></div>
    <ul>${s.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>
  </div>
</body></html>`;
  fs.writeFileSync(`pro/text-${s.id}.html`, html, 'utf8');
}
console.log('text html written:', scenes.map((s) => s.id).join(','));
