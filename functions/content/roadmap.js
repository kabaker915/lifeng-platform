export const stages = [
  {
    id: 'foundation',
    no: 1,
    title: '基础底座',
    tagline: '先把网络、系统和授权这三块地基打牢',
    intro: '不需要任何安全经验。目标是能独立看懂一个请求、定位一台主机上的服务，并且清楚授权的边界在哪里。',
    output: '产出：完成基础诊断题，能画出一次登录请求的完整往返。',
    modules: [
      { id: 'm-http', type: 'note', ref: 'n-http', title: '读懂一个 HTTP 请求', desc: '请求行、请求头、Cookie 与状态码', minutes: 12 },
      { id: 'm-linux', type: 'note', ref: 'n-linux', title: 'Linux 命令行生存手册', desc: '端口、进程、日志与权限的排查组合', minutes: 14 },
      { id: 'm-recon', type: 'note', ref: 'n-recon', title: '信息收集：先授权，再动手', desc: '被动与主动收集、记录规范', minutes: 16 },
      { id: 'm-basics-quiz', type: 'bank', ref: 'basics', title: '基础诊断 · 网络与 Web', desc: '做对 8 道基础题，确认地基没有空洞', minutes: 15, need: 8 }
    ]
  },
  {
    id: 'web-core',
    no: 2,
    title: 'Web 漏洞核心',
    tagline: '注入、越权、信任边界，三类问题覆盖大多数实战',
    intro: '从原理到动手：先在仿真商城里绕过登录，再用双账号证明越权，篡改一次价格，最后拆开一枚被当作「加密」的 Base64 令牌。每个实验都围绕「服务端不能相信客户端」展开。',
    output: '产出：四个靶场 Flag，加上两段代码审计的正确结论。',
    modules: [
      { id: 'm-sqli-note', type: 'note', ref: 'n-sqli', title: 'SQL 注入：一个引号引起的边界失守', desc: '成因、最小验证与参数化修复', minutes: 18 },
      { id: 'm-sqli-lab', type: 'lab', ref: 'lab-sqli', title: '靶场 · 登录框下的引号', desc: '在仿真商城中绕过认证并取得 Flag', minutes: 25 },
      { id: 'm-authz-note', type: 'note', ref: 'n-authz', title: '越权：登录了，不等于能看', desc: 'IDOR、水平/垂直越权与双账号对照', minutes: 16 },
      { id: 'm-idor-lab', type: 'lab', ref: 'lab-idor', title: '靶场 · 订单接口的裂缝', desc: '利用会话与对象编号读取他人订单', minutes: 30 },
      { id: 'm-upload-note', type: 'note', ref: 'n-upload', title: '上传与业务逻辑：服务端不能相信浏览器', desc: '三道闸门与服务端重算', minutes: 15 },
      { id: 'm-logic-lab', type: 'lab', ref: 'lab-logic', title: '靶场 · 价格参数的谎言', desc: '篡改结算金额，验证服务端是否重算', minutes: 25 },
      { id: 'm-crypto-lab', type: 'lab', ref: 'lab-crypto', title: '靶场 · 被编码的凭证', desc: '解码 Base64 令牌并篡改角色', minutes: 20 },
      { id: 'm-hunt-sqli', type: 'hunt', ref: 'h-sqli-line', title: '漏洞猎场 · 拼接的查询', desc: '从五行代码里定位注入点', minutes: 10 },
      { id: 'm-hunt-cmdi', type: 'hunt', ref: 'h-cmdi', title: '漏洞猎场 · ping 工具的副作用', desc: '命令注入的入口与修复', minutes: 10 },
      { id: 'm-web-quiz', type: 'bank', ref: 'web', title: 'Web 漏洞专题训练', desc: '做对 10 道 Web 题，覆盖注入、鉴权、逻辑', minutes: 20, need: 10 },
      { id: 'm-crypto-quiz', type: 'bank', ref: 'crypto', title: '密码学与编码专题', desc: '做对 4 道编码、哈希与令牌题', minutes: 15, need: 4 }
    ]
  },
  {
    id: 'identity',
    no: 3,
    title: '账号体系与内网',
    tagline: '从单个请求走到一个域，身份是最大的杠杆',
    intro: '理解 Kerberos、凭据来源与横向路径，同时用代码审计补齐令牌与路径处理的知识。这一阶段开始接近真实红队工作。',
    output: '产出：一张 AD 关系图，两段代码审计结论，五道内网题。',
    modules: [
      { id: 'm-ad-note', type: 'note', ref: 'n-ad', title: '内网与 AD：从一台主机到一片域', desc: 'Kerberos、凭据来源、横向与日志', minutes: 18 },
      { id: 'm-hunt-jwt', type: 'hunt', ref: 'h-jwt-decode', title: '漏洞猎场 · 只解码不验签的令牌', desc: 'JWT 鉴权绕过的经典写法', minutes: 10 },
      { id: 'm-hunt-traversal', type: 'hunt', ref: 'h-traversal', title: '漏洞猎场 · 点号点点的下载接口', desc: '路径穿越与目录约束', minutes: 10 },
      { id: 'm-intranet-quiz', type: 'bank', ref: 'intranet', title: '内网与身份专题', desc: '做对 5 道内网题', minutes: 15, need: 5 }
    ]
  },
  {
    id: 'operation',
    no: 4,
    title: '完整作业与报告',
    tagline: '从信息收集到报告交付，走完一条完整的证据链',
    intro: '这是平台的综合演练：在虚构商城上完成授权测试的六个阶段，中途做一次合规边界判断，最后写出一份能交给开发的报告。',
    output: '产出：一份可导出的渗透测试报告，评分与修复建议。',
    modules: [
      { id: 'm-mission', type: 'mission', ref: 'm-src', title: '综合演练 · 海豚商城授权评估', desc: '信息收集到报告，六阶段一条龙', minutes: 60 },
      { id: 'm-report-note', type: 'note', ref: 'n-report', title: '渗透报告：让开发看得懂、改得动', desc: '结构、风险评级与证据规范', minutes: 15 },
      { id: 'm-ops-note', type: 'note', ref: 'n-ops', title: '应急响应：先把时间线冻住', desc: '六阶段流程与证据保全', minutes: 16 },
      { id: 'm-cloud-note', type: 'note', ref: 'n-cloud', title: '云上攻击面：配置就是边界', desc: '凭据、元数据、存储与容器', minutes: 14 },
      { id: 'm-ops-quiz', type: 'bank', ref: 'ops', title: '安全运营专题', desc: '做对 5 道运营与应急题', minutes: 15, need: 5 }
    ]
  },
  {
    id: 'expert',
    no: 5,
    title: '专家化',
    tagline: '方法论、变体分析与可复用的研究记录',
    intro: '专家与熟练工的区别在于：能从一个点延伸出一类问题，能把过程沉淀为可复用的方法，能指挥一次完整的作业。',
    output: '产出：全部猎场通关，综合报告评分达到 85 以上。',
    modules: [
      { id: 'm-research-note', type: 'note', ref: 'n-research', title: '漏洞挖掘：从攻击面到可复现', desc: '建模、枚举、验证、变体', minutes: 18 },
      { id: 'm-hunt-lfi', type: 'hunt', ref: 'h-lfi', title: '漏洞猎场 · include 后面的变量', desc: 'PHP 文件包含与白名单', minutes: 12 },
      { id: 'm-hunt-ssrf', type: 'hunt', ref: 'h-ssrf', title: '漏洞猎场 · 好心的抓取接口', desc: 'SSRF 与内网边界', minutes: 12 },
      { id: 'm-all-hunts', type: 'capstone', ref: 'hunts', title: '猎场总验收', desc: '六个代码审计挑战全部完成', minutes: 30, need: 6 },
      { id: 'm-expert-quiz', type: 'bank', ref: 'all', title: '全科综合训练', desc: '累计做对 20 道题', minutes: 30, need: 20 },
      { id: 'm-capstone', type: 'capstone', ref: 'report', title: '毕业答卷 · 报告达到 85 分', desc: '综合演练报告经评估达到专家级', minutes: 20, need: 85 }
    ]
  }
];

export const noteIds = new Set(['n-http', 'n-linux', 'n-recon', 'n-sqli', 'n-authz', 'n-upload', 'n-ad', 'n-cloud', 'n-ops', 'n-report', 'n-research']);
