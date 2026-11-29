import { questionMap } from './questions.js';

const clamp = (value) => Math.min(100, Math.max(0, Math.round(value)));

export const careerRoles = [
  {
    id: 'blue',
    name: '蓝队 · 安全运营',
    shortName: '安全运营',
    tagline: '守住一班岗：从告警研判到复盘交付',
    description: '面向 SOC 分析师、安全运营与应急响应岗位。训练告警分级、日志研判、检测规则、应急时间线与交接沟通。',
    outcomes: [
      '独立完成一班告警研判并写清交接记录',
      '在限定时间内完成一次入侵事件的时间线与复盘',
      '把日志特征写成可验证的检测规则',
      '用业务语言向管理层说明风险、责任与时限',
    ],
    requiredCases: ['case-soc', 'case-ir', 'case-detection', 'case-report'],
    missionRequired: false,
    competencies: [
      { key: 'triage', label: '告警研判', weight: 25 },
      { key: 'response', label: '应急响应', weight: 25 },
      { key: 'detection', label: '检测工程', weight: 20 },
      { key: 'communication', label: '沟通与交付', weight: 15 },
      { key: 'foundation', label: '日志与基础', weight: 15 },
    ],
  },
  {
    id: 'red',
    name: '红队 · 授权渗透',
    shortName: '授权渗透',
    tagline: '从攻击面到可交付的授权评估',
    description: '面向渗透测试、红队与安全服务岗位。训练侦察、Web 漏洞、内网身份、合规边界和企业级报告沟通。',
    outcomes: [
      '在授权范围内完成一条可复现的证据链',
      '用对象级授权和最小证明验证真实风险',
      '把技术发现写成开发能排期、管理层能决策的报告',
      '在报告与沟通中守住合规边界',
    ],
    requiredCases: ['case-report', 'case-detection'],
    missionRequired: true,
    competencies: [
      { key: 'recon', label: '侦察与攻击面', weight: 20 },
      { key: 'web', label: 'Web 与注入', weight: 25 },
      { key: 'identity', label: '内网与身份', weight: 20 },
      { key: 'delivery', label: '交付与沟通', weight: 25 },
      { key: 'compliance', label: '合规边界', weight: 10 },
    ],
  },
];

export const businessCases = [
  {
    id: 'case-soc',
    title: '夜班告警研判与交接',
    subtitle: 'SOC 值班 · 三张工单',
    roleTags: ['blue'],
    minutes: 35,
    xp: 180,
    difficulty: '进阶',
    brief:
      '你是某电商 SOC 的夜班分析师。接班后收到三条告警，需要判断真伪、定级和处置，并在交班前写一份下一班可以直接执行的交接记录。所有资产、日志和人员均为虚构演练。',
    artifact: {
      title: '夜班告警与日志片段',
      type: 'logs',
      text:
        '[03:12] WAF  POST /login  23 次来自 203.0.113.77  含 SQL 关键字\n' +
        '[03:18] WinSec  FIN-DB-02  4625（svc_backup）×37  来源 203.0.113.77\n' +
        '[03:19] WinSec  FIN-DB-02  4624（svc_backup，类型 3）  来源 203.0.113.77\n' +
        '[03:21] EDR     FIN-DB-02  svc_backup 启动 powershell -enc ...\n' +
        '[04:02] VPN     用户 li.ming 登录失败 ×12  来源 198.51.100.23  无成功记录\n' +
        '[04:15] DNS     WEB-01(10.20.5.18) 每 60 秒查询 cdn-sync-7f.xyz  进程 w3wp.exe\n' +
        '[04:18] 资产表  FIN-DB-02 为财务数据库主机；svc_backup 为备份服务账号',
    },
    tasks: [
      {
        id: 't1',
        type: 'single',
        prompt: '03:18–03:21 的登录失败、成功和 PowerShell 启动，应如何定性处置？',
        options: [
          { id: 'a', label: '误报：备份账号每天都会登录，继续观察' },
          { id: 'b', label: '确认失陷：高危，升级事件并隔离主机、禁用账号、保全证据' },
          { id: 'c', label: '中危：只封禁来源 IP，账号保持可用' },
          { id: 'd', label: '低危：记录到交接班，下一班再处理' },
        ],
        answers: ['b'],
        explain: '短时间失败洪峰后成功，且立即出现编码 PowerShell，符合凭据爆破成功后的执行特征。应先遏制和取证，而不是只封 IP。',
      },
      {
        id: 't2',
        type: 'single',
        prompt: 'VPN 上 li.ming 的 12 次失败、没有成功记录，最合适的结论是？',
        options: [
          { id: 'a', label: '确认失陷，立即全公司断网' },
          { id: 'b', label: '攻击尝试但未成功：中低危，封禁来源并观察账号后续行为' },
          { id: 'c', label: '完全误报，不需要记录' },
          { id: 'd', label: '中危，要求用户重装终端' },
        ],
        answers: ['b'],
        explain: '没有成功登录，不应升级为失陷；但持续尝试需要封禁来源并观察账号，避免后续撞库成功。',
      },
      {
        id: 't3',
        type: 'single',
        prompt: 'WEB-01 的 w3wp.exe 周期性解析新域名 cdn-sync-7f.xyz，最应关注什么？',
        options: [
          { id: 'a', label: '正常 CDN 同步，无需处理' },
          { id: 'b', label: '疑似命令控制外联：高危，隔离主机、保全证据并升级' },
          { id: 'c', label: '低危：只记录域名，下一班再看' },
          { id: 'd', label: '误报：DNS 查询本身没有危害' },
        ],
        answers: ['b'],
        explain: 'Web 进程发起规律性外联且域名可疑，优先怀疑 Webshell/C2。应保全网络与进程证据，再判断影响。',
      },
      {
        id: 't4',
        type: 'multi',
        prompt: '交接记录中必须包含哪些内容，下一班才能直接接手？',
        options: [
          { id: 'a', label: '本班已采取的措施与结果' },
          { id: 'b', label: '未闭环的风险与需要谁跟进' },
          { id: 'c', label: '证据存放位置与时间线' },
          { id: 'd', label: '个人对攻击者身份的猜测' },
          { id: 'e', label: '完整导出财务数据库内容作为附件' },
        ],
        answers: ['a', 'b', 'c'],
        explain: '交接要能让下一班行动：做了什么、还差什么、证据在哪。猜测和超范围数据导出都不属于合格交接。',
      },
    ],
    deliverable: [
      {
        key: 'summary',
        label: '本班摘要',
        hint: '至少 60 字：发生了什么、影响了哪些资产',
        minLength: 60,
        placeholder: '03:18 发现财务数据库主机出现备份账号的失败洪峰后成功登录，并伴随编码 PowerShell……',
      },
      {
        key: 'actions',
        label: '已采取措施',
        hint: '至少 40 字：隔离、禁用、封禁、取证分别做了什么',
        minLength: 40,
        placeholder: '已隔离 FIN-DB-02，禁用 svc_backup，封禁 203.0.113.77……',
      },
      {
        key: 'pending',
        label: '未闭环事项',
        hint: '至少 30 字：哪些风险还没排除，需要哪些角色',
        minLength: 30,
        placeholder: 'WEB-01 外联尚未确认是否为 C2，等待主机组协助……',
      },
      {
        key: 'nextShift',
        label: '下一班重点',
        hint: '至少 20 字：下一班最先做什么',
        minLength: 20,
        placeholder: '优先确认 WEB-01 进程链与 cdn-sync-7f.xyz 的解析记录……',
      },
    ],
    debrief:
      '一次合格的夜班交接，不是复述所有告警，而是把「已确认、已处置、未闭环、下一步」分开写清楚。避免把未验证的猜测写成事实，也不要在交接阶段超范围导出业务数据。',
  },
  {
    id: 'case-ir',
    title: '从钓鱼邮件到横向移动',
    subtitle: '应急响应 · 时间线与复盘',
    roleTags: ['blue'],
    minutes: 45,
    xp: 220,
    difficulty: '进阶',
    brief:
      '周一 09:20，财务同事报告打开了一封「发票」邮件。日志显示 Web 服务器出现 Webshell，随后备份账号被用于访问文件服务器。你需要完成时间线、遏制与证据保全，并写一份给管理层看的复盘摘要。',
    artifact: {
      title: '事件时间线片段',
      type: 'logs',
      text:
        '09:20  财务 王璐 打开 发票_20261124.docx，随后访问外部域名\n' +
        '09:22  代理日志：45.77.13.20（虚构 C2）与办公网建立 HTTPS 会话\n' +
        '09:31  WEB-01 上传 shell.aspx，w3wp.exe 启动 cmd.exe\n' +
        '10:05  FIN-DB-02 出现 LSASS 访问与凭据读取告警\n' +
        '10:22  svc_backup 从 WEB-01 通过 SMB 连接 FILE-02\n' +
        '10:40  FILE-02 管理共享被访问，部分财务目录被列出\n' +
        '10:52  EDR 检测到可疑服务创建（名称随机）',
    },
    tasks: [
      {
        id: 't1',
        type: 'single',
        prompt: '这起事件最合理的攻击链顺序是？',
        options: [
          { id: 'a', label: '钓鱼邮件 → Webshell → 凭据访问 → 横向移动 → 文件访问' },
          { id: 'b', label: 'Webshell → 钓鱼邮件 → 文件访问 → 凭据访问' },
          { id: 'c', label: '凭据访问 → 钓鱼邮件 → Webshell → 横向移动' },
          { id: 'd', label: '文件访问 → 横向移动 → 钓鱼邮件 → Webshell' },
        ],
        answers: ['a'],
        explain: '初始访问来自钓鱼邮件，随后落地 Webshell，读取凭据后横向到文件服务器。时间顺序本身就是证据。',
      },
      {
        id: 't2',
        type: 'multi',
        prompt: '当前最优先的遏制动作有哪些？',
        options: [
          { id: 'a', label: '隔离 WEB-01 与 FILE-02' },
          { id: 'b', label: '禁用 svc_backup 并重置相关凭据' },
          { id: 'c', label: '封禁 C2 地址与域名' },
          { id: 'd', label: '立即格式化所有服务器' },
          { id: 'e', label: '删除可疑文件，暂不取证' },
        ],
        answers: ['a', 'b', 'c'],
        explain: '先限制扩散、冻结被利用的身份并阻断外联；重装和删除会破坏证据，应在取证后按流程进行。',
      },
      {
        id: 't3',
        type: 'multi',
        prompt: '哪些证据需要优先保全？',
        options: [
          { id: 'a', label: '主机内存镜像和进程链' },
          { id: 'b', label: '磁盘与日志副本，并记录哈希' },
          { id: 'c', label: '网络连接与 DNS 解析记录' },
          { id: 'd', label: '钓鱼邮件的原始邮件头与附件' },
          { id: 'e', label: '只截一张桌面截图即可' },
        ],
        answers: ['a', 'b', 'c', 'd'],
        explain: '内存、磁盘/日志、网络连接和邮件原始证据共同支撑时间线与根因。截图只是补充，不能替代原始证据。',
      },
      {
        id: 't4',
        type: 'single',
        prompt: '关于对外沟通，当前最合适的做法是？',
        options: [
          { id: 'a', label: '在公开群里同步完整攻击细节，提醒大家' },
          { id: 'b', label: '先向应急负责人和业务负责人报告已知事实与影响，保留证据，不对外猜测' },
          { id: 'c', label: '等完全查清后再通知任何人' },
          { id: 'd', label: '直接联系媒体说明事件' },
        ],
        answers: ['b'],
        explain: '应急沟通要分层：先让负责处置与业务决策的人知道事实，再按流程对外沟通。公开细节会扩大风险。',
      },
    ],
    deliverable: [
      {
        key: 'timeline',
        label: '时间线摘要',
        hint: '至少 60 字：从初始访问到横向移动',
        minLength: 60,
        placeholder: '09:20 钓鱼邮件被打开，09:31 Web 服务器出现 Webshell，10:05 出现凭据访问……',
      },
      {
        key: 'rootCause',
        label: '根因',
        hint: '至少 40 字：入口、权限和监控分别哪里失守',
        minLength: 40,
        placeholder: '入口是钓鱼邮件附件，Web 目录可执行脚本，备份账号权限过大……',
      },
      {
        key: 'containment',
        label: '遏制与根除',
        hint: '至少 40 字：隔离、凭据、后门与恢复',
        minLength: 40,
        placeholder: '已隔离主机、禁用账号并轮换凭据，清除随机服务与计划任务……',
      },
      {
        key: 'lessons',
        label: '改进项',
        hint: '至少 40 字：检测、权限、流程',
        minLength: 40,
        placeholder: '补充钓鱼附件检测、最小权限、备份账号分层管理和演练……',
      },
      {
        key: 'execSummary',
        label: '管理层摘要',
        hint: '至少 60 字：业务影响、当前状态、需要决策什么',
        minLength: 60,
        placeholder: '本次事件影响了财务相关服务，目前已隔离受控，客户数据未证实外泄，需要管理层批准……',
      },
    ],
    debrief:
      '应急复盘的读者不只是技术团队。时间线要能被复核，根因要指向机制而不是某个人，改进项要能被排期。管理层摘要只讲业务影响、当前状态和需要什么决策。',
  },
  {
    id: 'case-detection',
    title: '把日志写成一条检测规则',
    subtitle: '检测工程 · 暴力破解后成功',
    roleTags: ['blue', 'red'],
    minutes: 30,
    xp: 200,
    difficulty: '进阶',
    brief:
      '安全运营发现一类高风险模式：同一来源在短时间内多次登录失败后突然成功。你需要把这条业务风险写成结构化检测规则，并用样例日志验证它不会误报。',
    artifact: {
      title: '样例日志',
      type: 'logs',
      text:
        '样例 A：203.0.113.77\n  10:01–10:06  EventID 4625 ×5（用户 svc_backup）\n  10:07        EventID 4624（同一用户，类型 3）\n\n样例 B：10.20.1.15\n  10:10        EventID 4625 ×1（用户 li.ming）\n  10:11        EventID 4624（同一用户，工作站登录）\n\n样例 C：198.51.100.9\n  10:00–10:40  EventID 4625 ×12（多用户，无成功记录）',
    },
    tasks: [
      {
        id: 't1',
        type: 'single',
        prompt: '这条规则应基于哪类日志源？',
        options: [
          { id: 'a', label: 'Windows 安全日志' },
          { id: 'b', label: 'Web 访问日志' },
          { id: 'c', label: 'DNS 查询日志' },
          { id: 'd', label: '邮件网关日志' },
        ],
        answers: ['a'],
        explain: '4625 与 4624 是 Windows 安全日志中的登录失败/成功事件，规则应从这里取数。',
      },
      {
        id: 't2',
        type: 'multi',
        prompt: '规则需要用到哪些字段？',
        options: [
          { id: 'a', label: 'EventID' },
          { id: 'b', label: '来源 IP / 工作站名' },
          { id: 'c', label: '用户名' },
          { id: 'd', label: '事件时间' },
          { id: 'e', label: 'HTTP 状态码' },
        ],
        answers: ['a', 'b', 'c', 'd'],
        explain: '检测暴力破解后成功，需要事件类型、来源、账号和时间窗口；HTTP 状态码属于 Web 日志，不适用于这条规则。',
      },
      {
        id: 't3',
        type: 'single',
        prompt: '失败阈值设为多少更贴近样例 A，又能避开样例 B？',
        options: [
          { id: 'a', label: '2 次' },
          { id: 'b', label: '5 次' },
          { id: 'c', label: '10 次' },
          { id: 'd', label: '20 次' },
        ],
        answers: ['b'],
        explain: '样例 A 在 6 分钟内失败 5 次后成功；样例 B 只有 1 次失败，阈值设为 5 可以区分。',
      },
      {
        id: 't4',
        type: 'single',
        prompt: '关联成功登录的时间窗口应设为？',
        options: [
          { id: 'a', label: '1 分钟' },
          { id: 'b', label: '5 分钟' },
          { id: 'c', label: '10 分钟' },
          { id: 'd', label: '60 分钟' },
        ],
        answers: ['c'],
        explain: '10 分钟能覆盖样例 A 的失败洪峰与成功登录，同时避免把无关的长时间登录放在同一窗口里。',
      },
      {
        id: 't5',
        type: 'single',
        prompt: '这条规则的严重级别应设为？',
        options: [
          { id: 'a', label: '低危' },
          { id: 'b', label: '中危' },
          { id: 'c', label: '高危' },
          { id: 'd', label: '信息' },
        ],
        answers: ['c'],
        explain: '失败后成功通常意味着凭据可能已被攻破，属于需要立即核实的高风险信号。',
      },
      {
        id: 't6',
        type: 'multi',
        prompt: '用当前规则测试三段样例，哪些应该触发告警？',
        options: [
          { id: 'a', label: '样例 A' },
          { id: 'b', label: '样例 B' },
          { id: 'c', label: '样例 C' },
        ],
        answers: ['a'],
        explain: 'A 满足阈值、窗口和成功关联；B 未达到失败阈值；C 没有成功登录，应该交给其他规则处理。',
      },
    ],
    deliverable: [
      {
        key: 'ruleTitle',
        label: '规则名称',
        hint: '至少 8 字，说明检测意图',
        minLength: 8,
        placeholder: '短时间多次登录失败后成功',
      },
      {
        key: 'falsePositive',
        label: '误报说明',
        hint: '至少 30 字：哪些正常业务可能命中',
        minLength: 30,
        placeholder: '服务账号批量任务、用户连续输错密码后成功，需要结合账号类型和来源白名单……',
      },
      {
        key: 'response',
        label: '处置建议',
        hint: '至少 30 字：分析师接到告警先做什么',
        minLength: 30,
        placeholder: '先核实来源和账号，确认是否本人操作；必要时锁定账号、封禁来源并检查后续访问……',
      },
    ],
    debrief:
      '检测规则的价值不在「写了」，而在「能验证」。阈值、窗口、关联条件和误报说明缺一不可。Sigma 规则只是表达方式，核心是你能解释它为什么能区分攻击与正常。\n\n参考规则：\nlogsource: windows security\ndetection:\n  failures: EventID = 4625\ngroupby: IpAddress\nthreshold: 5 / 10m\ncorrelate: EventID = 4624 (same IpAddress)\nlevel: high',
  },
  {
    id: 'case-report',
    title: '把技术发现交给管理层',
    subtitle: '企业级报告 · 业务沟通',
    roleTags: ['blue', 'red'],
    minutes: 30,
    xp: 200,
    difficulty: '进阶',
    brief:
      '技术报告已经确认：订单接口存在水平越权，任意登录用户可读取他人手机号与地址，影响约 12 万用户。现在你需要按企业评审标准，完成摘要、定级、修复责任与管理层沟通。',
    artifact: {
      title: '技术发现摘要（节选）',
      type: 'report',
      text:
        '发现：订单详情接口存在水平越权（IDOR）\n' +
        '复现：alice 会话请求 /api/v1/orders/1002，返回 bob 的手机号与地址\n' +
        '影响：约 120,000 名注册用户，每月 41,000 条订单\n' +
        '证据：请求/响应已脱敏，原始证据离线保存\n' +
        '当前状态：未修复，接口仍在生产环境可用',
    },
    tasks: [
      {
        id: 't1',
        type: 'single',
        prompt: '哪一段最适合放在报告开头的执行摘要里？',
        options: [
          { id: 'a', label: '接口存在 IDOR，CVSS 8.1，详见附录里的原始请求。' },
          { id: 'b', label: '订单接口缺失对象级授权，普通用户可读取他人手机号与地址，影响约 12 万用户，建议 72 小时内修复。' },
          { id: 'c', label: '攻击者可以使用 Burp 修改订单编号，成功获取数据。' },
          { id: 'd', label: '这是一个常见问题，建议开发以后注意权限。' },
        ],
        answers: ['b'],
        explain: '执行摘要要在一句话里说清业务影响、范围和行动建议；技术细节可以放在后面的复现章节。',
      },
      {
        id: 't2',
        type: 'single',
        prompt: '企业评审中，最合适的风险定级、修复责任与时限组合是？',
        options: [
          { id: 'a', label: '中危 / 安全团队 / 30 天' },
          { id: 'b', label: '高危 / 订单业务研发负责人 / 72 小时' },
          { id: 'c', label: '严重 / 客服团队 / 7 天' },
          { id: 'd', label: '低危 / 运维团队 / 下个版本' },
        ],
        answers: ['b'],
        explain: '影响 PII、利用门槛低、涉及全量订单，按高危处理；修复责任应落到能改服务的业务研发，时限要可执行并验证。',
      },
      {
        id: 't3',
        type: 'multi',
        prompt: '交付给客户与开发前，哪些内容必须脱敏或最小化？',
        options: [
          { id: 'a', label: '手机号、地址等个人信息' },
          { id: 'b', label: '有效的会话令牌与内部密钥' },
          { id: 'c', label: '完整用户数据库导出' },
          { id: 'd', label: '测试账号与脱敏请求样例' },
        ],
        answers: ['a', 'b', 'c'],
        explain: '报告只保留证明所需的最小证据；测试账号和脱敏请求可用于复现，不应被删掉。',
      },
      {
        id: 't4',
        type: 'multi',
        prompt: '一份可被企业直接排期的报告，至少应包含哪些部分？',
        options: [
          { id: 'a', label: '授权范围与方法' },
          { id: 'b', label: '业务影响与风险评级' },
          { id: 'c', label: '可复现步骤与最小证据' },
          { id: 'd', label: '修复方案与复测标准' },
          { id: 'e', label: '攻击工具的完整输出' },
        ],
        answers: ['a', 'b', 'c', 'd'],
        explain: '范围、影响、复现、修复与复测构成可执行报告；工具输出只应在必要时摘录，不能替代结论。',
      },
    ],
    deliverable: [
      {
        key: 'execSummary',
        label: '管理层摘要',
        hint: '至少 80 字：业务影响、风险、建议动作',
        minLength: 80,
        placeholder: '订单接口存在对象级授权缺失，普通用户可读取他人订单中的手机号与地址，影响约 12 万注册用户。建议在 72 小时内由订单业务研发完成服务端归属校验并复测……',
      },
      {
        key: 'stakeholderNote',
        label: '干系人沟通说明',
        hint: '至少 40 字：对业务与客服怎么说明',
        minLength: 40,
        placeholder: '对外沟通只说明已发现的异常访问风险与处置进度，不披露技术细节和用户数据；客服按统一话术响应问询……',
      },
    ],
    debrief:
      '企业报告不是技术日志的堆叠。执行摘要回答「发生了什么、影响多大、要谁在什么时候做什么」；技术章节回答「怎么复现、怎么修、怎么验证」。证据最小化与责任闭环是评审的底线。',
  },
];

export const caseMap = new Map(businessCases.map((item) => [item.id, item]));
export const roleMap = new Map(careerRoles.map((item) => [item.id, item]));

export function gradeCase(caseId, submission) {
  const caseDef = caseMap.get(caseId);
  if (!caseDef) return null;
  const answers = submission?.answers && typeof submission.answers === 'object' ? submission.answers : {};
  const deliverable = submission?.deliverable && typeof submission.deliverable === 'object' ? submission.deliverable : {};
  const taskResults = [];
  let taskCorrect = 0;
  for (const task of caseDef.tasks) {
    const raw = answers[task.id];
    const chosen = Array.isArray(raw) ? [...new Set(raw.map(String))].sort() : [];
    const expected = [...task.answers].sort();
    const correct = chosen.length === expected.length && chosen.every((value, index) => value === expected[index]);
    if (correct) taskCorrect += 1;
    taskResults.push({ taskId: task.id, chosen, correct, answers: task.answers, explain: task.explain });
  }
  const deliverableResults = [];
  let deliverablePoints = 0;
  for (const field of caseDef.deliverable) {
    const value = String(deliverable[field.key] ?? '').trim();
    const ratio = Math.min(1, value.length / field.minLength);
    deliverablePoints += ratio;
    deliverableResults.push({
      key: field.key,
      label: field.label,
      length: value.length,
      minLength: field.minLength,
      met: value.length >= field.minLength,
    });
  }
  const taskRatio = taskResults.length ? taskCorrect / taskResults.length : 1;
  const deliverableRatio = deliverableResults.length ? deliverablePoints / deliverableResults.length : 1;
  const score = Math.round(taskRatio * 60 + deliverableRatio * 40);
  return {
    score,
    passed: score >= 70,
    taskRatio: Math.round(taskRatio * 100),
    deliverableRatio: Math.round(deliverableRatio * 100),
    taskResults,
    deliverableResults,
    debrief: caseDef.debrief,
  };
}

export function computeCareer(roleId, context) {
  const role = roleMap.get(roleId);
  if (!role) return null;
  const progress = context.progress || new Map();
  const correctByTopic = context.correctByTopic || {};
  const caseScores = context.caseScores || {};
  const missionPhases = context.missionPhases || {};
  const reportScore = Number(context.reportScore) || 0;
  const has = (type, id) => progress.has(`${type}:${id}`);
  const notes = (id) => has('note', id);
  const cases = businessCases.map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    minutes: item.minutes,
    xp: item.xp,
    difficulty: item.difficulty,
    roleTags: item.roleTags,
    required: role.requiredCases.includes(item.id),
    score: Number(caseScores[item.id]) || 0,
    delivered: (Number(caseScores[item.id]) || 0) >= 70,
  }));
  const caseScore = (id) => Number(caseScores[id]) || 0;
  const labsDone = [...progress.values()].filter((item) => item.type === 'lab').length;
  const huntsDone = [...progress.values()].filter((item) => item.type === 'hunt' && (item.score ?? 0) >= 100).length;
  const basic = correctByTopic.basics || 0;
  const web = correctByTopic.web || 0;
  const code = correctByTopic.code || 0;
  const intranet = correctByTopic.intranet || 0;
  const ops = correctByTopic.ops || 0;
  const compliance = correctByTopic.compliance || 0;
  const phase = (id) => (missionPhases[id] ? 1 : 0);

  let values;
  if (role.id === 'blue') {
    values = {
      triage: clamp(ops * 7 + caseScore('case-soc') * 0.45 + caseScore('case-report') * 0.1),
      response: clamp(caseScore('case-ir') * 0.6 + ops * 5 + (notes('n-ops') ? 15 : 0)),
      detection: clamp(caseScore('case-detection') * 0.7 + code * 4 + (notes('n-http') ? 5 : 0)),
      communication: clamp(caseScore('case-report') * 0.5 + (notes('n-report') ? 20 : 0) + reportScore * 0.1),
      foundation: clamp(basic * 6 + (notes('n-http') ? 10 : 0) + (notes('n-linux') ? 10 : 0)),
    };
  } else {
    values = {
      recon: clamp((notes('n-recon') ? 25 : 0) + phase('p1') * 15 + phase('p2') * 15 + caseScore('case-report') * 0.1),
      web: clamp(labsDone * 18 + web * 3 + huntsDone * 4),
      identity: clamp((notes('n-ad') ? 25 : 0) + intranet * 8 + (progress.has('hunt:h-jwt-decode') ? 15 : 0)),
      delivery: clamp(reportScore * 0.35 + caseScore('case-report') * 0.35 + caseScore('case-detection') * 0.2 + (notes('n-report') ? 10 : 0)),
      compliance: clamp(compliance * 10 + phase('p4') * 20 + caseScore('case-report') * 0.1),
    };
  }
  const competencies = role.competencies.map((item) => ({
    ...item,
    value: values[item.key] ?? 0,
  }));
  const totalWeight = competencies.reduce((sum, item) => sum + item.weight, 0);
  const readiness = clamp(competencies.reduce((sum, item) => sum + item.value * item.weight, 0) / totalWeight);
  const requiredCases = cases.filter((item) => item.required);
  const missingRequired = requiredCases.filter((item) => !item.delivered);
  const missionReady = !role.missionRequired || reportScore >= 70;
  const ready = readiness >= 80 && missingRequired.length === 0 && missionReady;
  const level =
    readiness >= 90 ? '可带教'
      : readiness >= 80 ? '可独立'
        : readiness >= 60 ? '可协助'
          : readiness >= 40 ? '见习'
            : '待补强';
  const nextActions = [];
  if (missingRequired.length) {
    const next = missingRequired[0];
    nextActions.push({ label: `完成交付物《${next.title}》`, href: `/career/case/${next.id}` });
  }
  if (role.missionRequired && !missionReady) {
    nextActions.push({ label: '完成综合演练报告并达到 70 分', href: '/mission?view=report' });
  }
  const lowest = [...competencies].sort((a, b) => a.value - b.value)[0];
  if (lowest && lowest.value < 80) {
    const links = role.id === 'blue'
      ? {
          triage: '/career/case/case-soc', response: '/career/case/case-ir', detection: '/career/case/case-detection',
          communication: '/career/case/case-report', foundation: '/roadmap/note/n-http',
        }
      : {
          recon: '/roadmap/note/n-recon', web: '/labs', identity: '/roadmap/note/n-ad',
          delivery: '/mission?view=report', compliance: '/bank?topic=compliance',
        };
    nextActions.push({ label: `补强 ${lowest.label}（${lowest.value}）`, href: links[lowest.key] || '/roadmap' });
  }

  return {
    role,
    readiness,
    level,
    ready,
    missionReady,
    missingRequired: missingRequired.map((item) => item.id),
    competencies,
    cases,
    requiredCases: requiredCases.map((item) => item.id),
    nextActions: nextActions.slice(0, 3),
    portfolio: {
      caseDeliverables: cases.filter((item) => item.score > 0),
      technicalReport: reportScore || null,
      notesDone: [...progress.values()].filter((item) => item.type === 'note').length,
      labsDone,
      huntsDone,
    },
    generatedAt: new Date().toISOString(),
  };
}
