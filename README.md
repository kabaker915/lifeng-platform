# 砺锋 LIFENG · 攻防进阶平台

一个面向网络安全学习者的全栈训练平台：系统课程、仿真靶场、代码审计、主题题库、综合演练与岗位实战，全部在浏览器内合法完成。

在线体验：<https://lifeng-academy-yn0wku233h1.qoder.zone>

> **禁止商用。** 代码以 PolyForm Noncommercial License 1.0.0 授权，课程与题目内容以 CC BY-NC-SA 4.0 授权。
> 所有域名、账号与数据均为虚构（`.test` 与文档保留地址），不包含真实目标或客户信息。

## 亮点

- **游客优先**：无需注册即可进入训练；登录只用于保存与跨设备同步，游客进度会合并进账号。
- **本地档案**：游客进度自动写入本机快照，可在训练档案中导出/导入 JSON，换浏览器也能恢复。
- **配色自选**：琥珀、赛博、海盐、紫电、森野、莫兰迪（高饱和）六套三色方案，本机记忆，手机端单列适配。
- **法规优先**：新用户第一步读《网络安全法》《数据安全法》《个人信息保护法》与《刑法》第 285/286 条的边界，再进入课程与靶场。
- **系统课程**：4 门课、22 节课时，覆盖 Web、安全运营、内网与密码学，每节配检查点。
- **仿真靶场**：SQL 注入、IDOR、业务逻辑、Base64 令牌四类实验，目标站点、终端与会话在浏览器内联动。
- **按题型工具侧栏**：注入题实时抓包，密码题解码工具箱，越权对象枚举，逻辑漏洞请求构造器；题库、猎场与模考也有对应速查卡与提示。
- **代码审计挑战**：6 个真实风格的漏洞片段，定位漏洞行、选择利用路径与修复方案。
- **主题题库与模考**：55 道题、8 个主题、错题本、限时整卷模考与逐题复盘。
- **综合演练与岗位实战**：六阶段授权评估、可导出报告、蓝红双轨岗位胜任力档案。
- **一封信**：写给认真学习网络安全的同学，附公益 CTF 练习站点与授权边界说明。
- **独立 CTF Hub**：配套的分类巩固题库，纯前端、本地进度：<https://kabaker915.github.io/lifeng-ctfhub/>

## 技术栈

- 前端：React 18、TypeScript、Vite、React Router、lucide-react
- 本地后端：Express、node:sqlite、JWT、bcrypt
- 生产后端：Qoder Sites Functions（Deno）与 Postgres 存储适配层
- 样式：原生 CSS 设计令牌（深色战术风格），无 UI 框架依赖

## 本地运行

```bash
npm install
npm run dev
```

- 前端：<http://localhost:5173>
- API：<http://localhost:3001>

如需改端口：

```bash
PORT=3002 VITE_API_TARGET=http://localhost:3002 VITE_PORT=5175 npm run dev
```

演示账号（本地种子数据）：`demo@lifeng.test` / `lifeng2026`。也可以直接点「游客进入」。

## 构建与部署

```bash
npm run build        # 发布用：类型检查 + Sites 模式构建（加载 .env.sites，API 走 /functions/v1/app/api）
npm run build:local  # 仅本地预览：API 走 /api（代理到本地 Express）
```

发布到 Qoder Sites 前必须使用 Sites 模式构建，否则线上会请求 `/api/*` 并全部 404。

`server/` 用于本地开发；`functions/` 是 Qoder Sites 的无服务器后端，二者共用同一套 `content/` 内容（`server/content` 与 `functions/content` 保持同步）。

## 目录结构

```text
.
├── src/                 # React 前端
│   ├── components/      # Shell、ToolRail、TargetSite、Terminal 等
│   ├── pages/           # 作战台、课程、靶场、题库、演练、信件…
│   └── lib/             # API、类型、状态、靶场模拟引擎
├── server/              # 本地 Express API 与 SQLite
├── functions/           # Sites 生产函数与内容副本
├── dev/                 # 数据库结构、函数测试脚本
└── public/              # 静态资源
```

## 内容与安全边界

- 目标域名统一为 `.test`，日志中的 IP 使用 RFC 5737 文档保留地址（如 `203.0.113.0/24`）。
- 平台不提供真实目标、批量扫描、凭证窃取或武器化利用；所有实验均在浏览器沙箱内完成。
- 请勿将本项目技术用于任何未授权系统。真实测试必须有书面授权，并遵守当地法律法规。

## 许可

- **代码**：PolyForm Noncommercial License 1.0.0，全文见 [LICENSE](./LICENSE)。禁止任何商业使用。
- **课程、题目与文档内容**：CC BY-NC-SA 4.0，见 [LICENSE-CONTENT.md](./LICENSE-CONTENT.md)。允许非商业的转载、改编与教学使用，需保留署名并以相同方式共享。

Required Notice: Copyright 2026 kabaker915 (砺锋 LIFENG). Licensed under the PolyForm Noncommercial License 1.0.0. Commercial use is prohibited.

## 致同学

如果你正在自学网络安全，欢迎从「系统课程」页面或「致同学的一封信」开始。发现问题或有更好的题目想法，欢迎提 issue 或 pull request。

## 赛题材料

- `contest/forum-post.md`：StudyHack 作品帖（可直接粘贴到论坛，发布前替换 Qoder 账号/截图附件）
- `contest/砺锋LIFENG-StudyHack作品报告.docx`：带截图的完整作品报告
- `contest/video/lifeng-promo.mp4`：31.8 秒、60fps 横版演示（无配音，便于自行配音）
- `contest/video/vertical/lifeng-vertical-regular-90fps.mp4`：48.3 秒、90fps 竖版常规宣传版
- `contest/video/vertical/lifeng-vertical-webcoding-90fps.mp4`：48 秒、90fps 竖版 Web Coding 技术版
- `contest/video/vertical/口播-常规版.md`、`口播-webcoding版.md`：两版口播稿
- `contest/video/cover.png`：视频封面
- `contest/letter.md`：致大家的一封信
- `contest/screenshots/`：报告使用的运行截图
