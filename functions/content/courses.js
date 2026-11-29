export const courses = [
  {
    id: 'course-web',
    title: 'Web 安全系统课',
    kicker: '系统课 01',
    tagline: '沿着一次请求的路径，把认证、注入、浏览器边界与业务逻辑串成完整攻击面。',
    description: '不背漏洞清单，而是理解信任边界在哪里断裂。每节课配一个检查点，建议与靶场、题库交替进行。',
    level: '入门 → 进阶',
    minutes: 168,
    outcomes: [
      '能画出一次请求的完整往返并标出可控点',
      '能区分认证、授权与业务逻辑三类问题',
      '能写出可复现、可修复的验证结论'
    ],
    lessons: [
      {
        id: 'l-web-01',
        no: 1,
        title: '请求、会话与信任边界',
        minutes: 18,
        xp: 20,
        summary: '所有 Web 漏洞都发生于「服务端相信了不该相信的东西」。先学会把一次请求拆成可测试的字段。',
        blocks: [
          { type: 'p', text: '安全测试的起点不是工具，而是结构：一个请求由方法、路径、请求头与请求体组成，响应由状态行、响应头与响应体组成。每一部分都可能是信任边界的入口。' },
          { type: 'code', lang: 'http', text: 'POST /login HTTP/1.1\nHost: mall.example.test\nContent-Type: application/x-www-form-urlencoded\nCookie: sid=8f3a1c9d\n\nusername=alice&password=alice123' },
          { type: 'h', text: '三个最常被信任的字段' },
          { type: 'ul', items: [
            'Host 与转发头：决定虚拟主机、跳转地址与部分鉴权逻辑，测试时关注 X-Forwarded-For / X-Forwarded-Host 是否被直接信任。',
            'Cookie：服务端认你是谁的依据。HttpOnly 阻止脚本读取，但阻止不了请求被重放。',
            'Content-Type：决定服务端如何解析请求体，改写它常能打开另一条解析路径。'
          ] },
          { type: 'h', text: '状态码是路标' },
          { type: 'table', head: ['状态码', '含义', '测试意义'], rows: [
            ['200', '成功', '接口存在并返回数据'],
            ['302', '重定向', '登录成功/失败的常见表现，关注 Location'],
            ['401', '未认证', '缺少或失效的会话'],
            ['403', '无权限', '有身份但被拒绝，值得更换对象再试'],
            ['500', '服务端错误', '输入触发了未处理异常，错误回显常泄露实现细节']
          ] },
          { type: 'callout', text: '练习：打开开发者工具，登录任意网站，只看请求头，找出哪些值随登录状态变化。' }
        ],
        takeaways: ['能拆出请求行、头、体', '理解 Cookie 与会话的关系', '会用状态码判断下一步该测什么'],
        checkpoint: {
          q: '登录成功后服务端返回 302 并带 Set-Cookie，最准确的判断是？',
          options: ['响应没有数据，说明登录失败', '会话令牌已下发，后续请求会携带该 Cookie', '302 说明存在开放重定向漏洞', '必须看到 200 才算登录成功'],
          answer: 1,
          explain: '302 搭配 Set-Cookie 是典型的「登录成功，跳转首页」。会话令牌通过 Cookie 下发，后续请求自动携带。'
        }
      },
      {
        id: 'l-web-02',
        no: 2,
        title: '认证与授权：你是谁 vs 你能看什么',
        minutes: 28,
        xp: 24,
        summary: '认证只回答身份，授权才决定权限。绝大多数越权都不是「绕过登录」，而是「登录后没人检查归属」。',
        blocks: [
          { type: 'p', text: '认证（Authentication）证明你是谁；授权（Authorization）决定你能访问哪些对象、执行哪些动作。两者混在一起写，就会出现「登录即可访问一切」的系统。' },
          { type: 'h', text: '两类越权' },
          { type: 'ul', items: [
            '水平越权：同角色、不同用户之间的数据互访，典型是订单、地址、发票、导出。',
            '垂直越权：低权限角色执行高权限操作，典型是普通用户调用 /admin 接口。'
          ] },
          { type: 'code', lang: 'js', text: "// 错误：只校验登录\napp.get('/api/orders/:id', auth, (req, res) => {\n  const order = db.get('SELECT * FROM orders WHERE id = ?', [req.params.id]);\n  res.json(order);\n});\n\n// 正确：绑定会话用户\nconst order = db.get(\n  'SELECT * FROM orders WHERE id = ? AND user_id = ?',\n  [req.params.id, req.user.id]\n);" },
          { type: 'p', text: '测试方法：准备两个同权限账号，互相访问对方的对象编号；再观察导出、批量、下载类接口是否复用了同一套查询。修复后对不存在与无权限统一返回 404，减少枚举信号。' },
          { type: 'callout', text: '令牌类问题：JWT 只 decode 不 verify、alg=none、弱 HMAC 密钥，都会让「认证」本身失效。' }
        ],
        takeaways: ['能区分认证失败与授权缺失', '会用双账号做对象级对照', '知道对象查询必须绑定会话用户'],
        checkpoint: {
          q: 'alice 用自己会话请求 /api/orders/1002 返回了 bob 的订单，这属于？',
          options: ['认证绕过', '水平越权（对象级授权缺失）', '垂直越权', 'CSRF'],
          answer: 1,
          explain: '会话有效、身份明确，但服务端没有校验订单归属，属于水平越权。'
        }
      },
      {
        id: 'l-web-03',
        no: 3,
        title: '注入：当数据变成代码',
        minutes: 30,
        xp: 26,
        summary: 'SQL、命令、模板、LDAP 注入共享同一个根因：输入被当作语法。修复永远是「结构固定、数据绑定」。',
        blocks: [
          { type: 'p', text: '注入不是「输入里有特殊字符」，而是「特殊字符改变了语句结构」。因此过滤黑名单只能提高成本，不能根治。' },
          { type: 'code', lang: 'sql', text: "SELECT id FROM users\nWHERE username = 'admin'-- ' AND password = 'x'" },
          { type: 'h', text: '测试顺序' },
          { type: 'ul', items: [
            '判断注入点：单引号是否导致报错，布尔条件是否改变页面或数据。',
            '判断回显：联合查询能读数据，还是只能布尔/时间盲注。',
            '最小证明：读 version() 或当前库名即可，不导出业务数据。',
            '控制影响：盲注 sleep 控制在 1 秒内，避免影响业务。'
          ] },
          { type: 'code', lang: 'js', text: "// 错误：字符串拼接\nconst sql = \"SELECT * FROM users WHERE name = '\" + name + \"'\";\n\n// 正确：占位符，结构与数据分离\ndb.all('SELECT * FROM users WHERE name = ?', [name]);" },
          { type: 'p', text: '命令注入同理：优先使用 execFile/spawn 并以数组传参，避免经过 shell 解析；无法避免时做严格白名单，而不是替换几个字符。' },
          { type: 'callout', text: 'ORM 不是免死金牌：raw/原生 SQL 接口里拼接输入，同样会注入。' }
        ],
        takeaways: ['能解释注入的根因是结构与数据未分离', '会手工做最小验证', '记住参数化与数组传参两种正确写法'],
        checkpoint: {
          q: '下列哪种修复能从根源上防止 SQL 注入？',
          options: ['过滤单引号', '参数化查询绑定输入', '把所有输入转成大写', '在 WAF 中加入黑名单'],
          answer: 1,
          explain: '参数化查询先编译语句结构再绑定值，输入无法改变语法。过滤与 WAF 只能增加绕过成本。'
        }
      },
      {
        id: 'l-web-04',
        no: 4,
        title: '浏览器边界：XSS、CSRF 与 CSP',
        minutes: 28,
        xp: 24,
        summary: '浏览器的同源策略是最后一道墙。XSS 让脚本进入页面，CSRF 让浏览器替攻击者发请求，CSP 与 SameSite 是两道护栏。',
        blocks: [
          { type: 'p', text: 'XSS 的本质是「不可信内容被当作脚本执行」。反射型只在一次响应中回显，存储型会持久化，影响所有访问者；DOM 型发生在浏览器端把数据写入危险 sink。' },
          { type: 'ul', items: [
            '输出编码要按上下文：HTML、属性、URL、JavaScript 各有不同规则。',
            'CSP 通过限制脚本来源与内联执行降低利用面，但不能替代输出编码。',
            'HttpOnly 降低会话被脚本读取的风险，但不阻止 XSS 以用户身份发请求。'
          ] },
          { type: 'p', text: 'CSRF 利用的是浏览器自动携带凭证。防御核心是「请求必须带一个攻击者无法预知的值」：SameSite Cookie 限制跨站携带，CSRF Token 让伪造请求缺少关键参数。' },
          { type: 'code', lang: 'http', text: 'Set-Cookie: sid=8f3a1c9d; HttpOnly; Secure; SameSite=Lax\nContent-Security-Policy: default-src \'self\'; script-src \'self\'; object-src \'none\'' },
          { type: 'callout', text: '存储型 XSS 的证据只需证明脚本在浏览器执行，不要窃取或外传真实会话。' }
        ],
        takeaways: ['能区分反射型、存储型、DOM 型 XSS', '理解 SameSite 与 CSRF Token 的组合', '知道 CSP 的定位与边界'],
        checkpoint: {
          q: '防御 CSRF 最核心的措施组合是？',
          options: ['对 Cookie 加密并频繁更换密钥', 'SameSite Cookie + 服务端校验 CSRF Token', '禁止所有跨域请求', '仅在 HTTPS 下运行'],
          answer: 1,
          explain: 'CSRF 利用浏览器自动携带凭证。SameSite 限制跨站携带，Token 让请求必须携带攻击者无法预知的值。'
        }
      },
      {
        id: 'l-web-05',
        no: 5,
        title: '服务端请求与文件：SSRF、穿越与上传',
        minutes: 32,
        xp: 26,
        summary: '当服务端替用户发请求、读文件、存文件时，攻击面从浏览器转移到了内网与磁盘。',
        blocks: [
          { type: 'p', text: 'SSRF 是服务端请求伪造：攻击者让服务器访问内网服务或云元数据。高价值目标包括 169.254.169.254、内网管理面板与仅对服务器开放的数据库。' },
          { type: 'ul', items: [
            '防御：目标地址白名单、解析后二次校验 IP、禁用危险协议、使用 IMDSv2。',
            '路径穿越：../ 跳出预期目录。修复要规范化路径并校验结果仍在允许目录内。',
            '文件上传：校验扩展名与内容、随机文件名、存储与解析分离、上传目录禁止执行脚本。'
          ] },
          { type: 'code', lang: 'js', text: "// 路径穿越的正确校验\nconst root = path.resolve('/srv/files');\nconst target = path.resolve(root, userPath);\nif (!target.startsWith(root + path.sep)) throw new Error('forbidden');" },
          { type: 'p', text: '上传题常见的错误是只在前端限制类型。服务端必须独立校验，并把文件存到不可执行的位置；图片处理库也要注意历史漏洞与内存风险。' },
          { type: 'callout', text: '测试 SSRF 时优先访问自己控制的白名单地址或平台提供的回显端点，不要扫描客户内网。' }
        ],
        takeaways: ['能说出 SSRF 的三个高价值目标', '会写路径规范化后的目录校验', '记住上传的三道闸门'],
        checkpoint: {
          q: '即使上传校验被绕过，哪种配置仍能阻止 WebShell 执行？',
          options: ['上传目录禁止脚本解析并置于独立存储', '重命名文件为 .jpg', '限制上传文件大小', '前端限制文件选择类型'],
          answer: 0,
          explain: '关键在存储与执行分离。上传目录不解析脚本、使用独立域名或对象存储，使恶意文件无法执行。'
        }
      },
      {
        id: 'l-web-06',
        no: 6,
        title: '业务逻辑与安全设计',
        minutes: 32,
        xp: 26,
        summary: '逻辑漏洞没有 payload 库，只有对业务规则的理解。价格、数量、状态、并发，是最常见的四类突破口。',
        blocks: [
          { type: 'p', text: '业务逻辑漏洞的特点是「请求完全合法，但顺序或数值不合理」。扫描器很难发现，必须手工理解流程。' },
          { type: 'ul', items: [
            '价格与折扣：客户端提交金额、优惠券叠加、负数数量、零元订单。',
            '状态机：跳过支付直接确认、重复退款、越权取消他人订单。',
            '并发与幂等：同一请求并发多次，库存、余额、积分被重复扣减或增加。',
            '风控：验证码可复用、频率限制只在前端、设备指纹可伪造。'
          ] },
          { type: 'code', lang: 'js', text: "// 错误：信任客户端金额\ntotal = req.body.price * qty;\n\n// 正确：服务端按 SKU 与规则重算\nconst product = db.getProduct(sku);\nconst total = product.price * qty;\nif (!Number.isInteger(qty) || qty < 1) throw new Error('invalid qty');" },
          { type: 'p', text: '安全设计要把关键规则放在服务端：金额重算、状态机校验、幂等键、并发锁。测试时用最小请求证明影响，不重复刷单、不制造真实资损。' },
          { type: 'callout', text: '报告里写清业务影响（资损、越权、数据泄露）比堆砌请求更重要。' }
        ],
        takeaways: ['能从流程中找客户端可控的关键字段', '知道金额与状态必须服务端重算', '理解并发与幂等的测试方法'],
        checkpoint: {
          q: '结算时客户端提交 price 字段，服务端应如何处理？',
          options: ['校验 price 是否为数字即可', '忽略客户端金额，按 SKU 在服务端重新计算', '把 price 存入隐藏字段再提交', '对 price 做前端加密'],
          answer: 1,
          explain: '价格必须由服务端依据数据库与规则计算。校验格式无法防止篡改，隐藏字段与前端加密同样可被重放。'
        }
      }
    ]
  },
  {
    id: 'course-ops',
    title: '安全运营系统课',
    kicker: '系统课 02',
    tagline: '从一条日志到一份研判结论：检测、排查、应急与复盘。',
    description: '面向安全运营与服务岗位。以 Windows 安全日志、Web 访问日志与主机排查为主线，建立可复用的分析流程。',
    level: '入门 → 进阶',
    minutes: 180,
    outcomes: [
      '能读懂常见 Windows 安全事件与 Web 日志字段',
      '能把告警还原成一条可解释的时间线',
      '能按六阶段完成一次小型应急响应'
    ],
    lessons: [
      {
        id: 'l-ops-01',
        no: 1,
        title: '日志基础与时间线',
        minutes: 28,
        xp: 20,
        summary: '日志分析的核心不是关键词，而是时间线：谁在什么时间、从哪里、做了什么、结果如何。',
        blocks: [
          { type: 'p', text: '安全运营每天面对的是海量日志。有效的分析先把问题变成时间线：统一时区、对齐主机与网络时间、按主体（账号/主机/IP）聚合。' },
          { type: 'h', text: '三类常用日志' },
          { type: 'ul', items: [
            'Windows 安全日志：登录、特权分配、进程创建、服务安装。',
            'Web 访问日志：源 IP、时间、方法、路径、状态码、UA、字节数。',
            '应用与数据库日志：认证失败、异常堆栈、慢查询与批量导出。'
          ] },
          { type: 'code', lang: 'log', text: '203.0.113.77 - - [29/Nov/2026:21:04:11 +0800] "GET /admin.php?cmd=whoami HTTP/1.1" 200 412 "-" "curl/8.4.0"' },
          { type: 'p', text: '字段缺失时不要猜：先确认日志级别、采集链路与时区，再判断「没有记录」是没发生还是没采到。' },
          { type: 'callout', text: '证据保全：原始日志打包后计算 sha256，记录保管链，避免二次修改。' }
        ],
        takeaways: ['能列出时间线需要的字段', '知道三类日志各自的价值', '理解日志缺失不等于事件未发生'],
        checkpoint: {
          q: '排查一次可疑登录，最值得优先对齐的信息是？',
          options: ['浏览器书签', '主机、网络设备与应用日志的时间与时区', 'DNS 缓存大小', '磁盘剩余空间'],
          answer: 1,
          explain: '时间线是分析骨架。时区不一致会让事件顺序完全错乱，必须先对齐。'
        }
      },
      {
        id: 'l-ops-02',
        no: 2,
        title: '账号与登录检测',
        minutes: 32,
        xp: 24,
        summary: '4624、4625、4768、4769 是账号侧最重要的四个事件。失败洪峰后的成功登录，是最经典的入侵信号。',
        blocks: [
          { type: 'table', head: ['事件 ID', '含义', '关注点'], rows: [
            ['4624', '登录成功', '登录类型 2 交互、3 网络、10 远程桌面；关注来源 IP 与账号'],
            ['4625', '登录失败', '失败原因、来源、频率；洪峰后紧跟 4624 要重点核查'],
            ['4768', '请求 TGT', 'Kerberos 初始认证，异常加密类型值得关注'],
            ['4769', '请求 TGS', '服务票据请求，大量 RC4 可能是 Kerberoasting'],
            ['4672', '分配特殊权限', '管理员登录后常见的伴随事件']
          ] },
          { type: 'p', text: '爆破与撞库的典型形态：同一账号短时间内大量 4625，随后一次 4624；或同一来源 IP 对多个账号尝试。横向移动则常见类型 3 网络登录与类型 10 远程桌面。' },
          { type: 'code', lang: 'text', text: 'index=security EventCode=4625\n| stats count by src_ip, TargetUserName\n| where count > 20\n| sort - count' },
          { type: 'p', text: '只看单条日志容易误判。把账号、来源、登录类型、后续进程与网络连接放在同一条时间线上，才能区分正常运维与攻击。' },
          { type: 'callout', text: '不要仅凭 4625 就封禁：先确认是否存在业务系统的定时任务或错误配置。' }
        ],
        takeaways: ['记住四个关键登录事件', '能识别爆破成功的模式', '知道登录类型 2/3/10 的差异'],
        checkpoint: {
          q: '同一账号短时间大量 4625 后紧跟一次 4624，最应关注什么？',
          options: ['磁盘剩余空间', '暴力破解成功的可能，需核查来源与后续行为', '打印服务状态', 'DNS 解析延迟'],
          answer: 1,
          explain: '失败洪峰后成功登录是撞库/爆破得手的典型模式，应立即核查来源 IP、登录类型与后续操作。'
        }
      },
      {
        id: 'l-ops-03',
        no: 3,
        title: 'ATT&CK 与检测工程',
        minutes: 32,
        xp: 24,
        summary: '检测规则不是越多越好，而是能解释「哪个行为、在什么上下文、为什么异常」。',
        blocks: [
          { type: 'p', text: 'ATT&CK 把攻击行为拆成战术与技术，例如 T1110 暴力破解、T1078 有效账号、T1059 命令执行、T1505.003 WebShell。检测规则应映射到具体技术，便于覆盖度评估。' },
          { type: 'ul', items: [
            '规则要写清数据源、字段、阈值与例外，避免只写关键词。',
            '先建基线再告警：同一命令在运维脚本里常见，在 Web 进程里就异常。',
            '误报要归因：数据质量、业务变化还是规则过宽，分别处理。',
            '用 ATT&CK 覆盖矩阵找空白，而不是堆规则数量。'
          ] },
          { type: 'code', lang: 'yaml', text: 'title: Web 进程派生子 shell\nlogsource:\n  product: windows\n  category: process_creation\ndetection:\n  parent: w3wp.exe\n  child: cmd.exe\n  condition: parent and child\nlevel: high' },
          { type: 'p', text: '好的检测能回答三个问题：攻击者做了什么、我们能否看见、看见后如何处置。规则上线后要持续调优，记录每次变更的原因。' },
          { type: 'callout', text: '规则命中不等于入侵。先验证上下文，再决定是否升级为事件。' }
        ],
        takeaways: ['能把行为映射到 ATT&CK 技术', '知道基线与上下文的重要性', '理解误报归因的三类原因'],
        checkpoint: {
          q: 'Web 服务进程 w3wp.exe 派生 cmd.exe，最适合的判断是？',
          options: ['正常现象，无需关注', '高风险行为，可能为 WebShell 或命令注入', '一定是杀毒软件', '只说明服务器重启'],
          answer: 1,
          explain: 'Web 进程直接派生命令行是典型的高风险父子进程关系，需要结合命令行与后续网络行为验证。'
        }
      },
      {
        id: 'l-ops-04',
        no: 4,
        title: 'WebShell 与主机排查',
        minutes: 32,
        xp: 24,
        summary: 'WebShell 排查靠交叉：访问日志找可疑请求，文件系统找落地脚本，进程与网络找执行痕迹。',
        blocks: [
          { type: 'p', text: 'WebShell 是攻击者在 Web 目录留下的脚本后门。单看文件内容容易被混淆绕过，单看日志又可能缺少上下文，必须交叉比对。' },
          { type: 'ul', items: [
            '访问日志：异常 UA、可疑参数、POST 到不存在页面后返回 200、短时间内固定间隔请求。',
            '文件系统：最近变动的脚本文件、异常权限、与正常业务命名不符的文件。',
            '进程与网络：Web 进程派生的 shell、对外连接、异常监听端口。',
            '计划任务与服务：持久化常见位置，检查最近创建项。'
          ] },
          { type: 'code', lang: 'bash', text: 'find /var/www -name "*.php" -newermt "2026-11-01"\ngrep -rE "eval\\(|assert\\(|base64_decode\\(" /var/www\nss -lntp\njournalctl -u nginx --since "2026-11-29 00:00"' },
          { type: 'p', text: '确认 WebShell 后先隔离主机、保全证据，再清除。直接删除文件会破坏时间线与样本，影响后续溯源。' },
          { type: 'callout', text: '排查时不要执行可疑脚本，也不要直接在生产机上打开样本。' }
        ],
        takeaways: ['会从三类数据交叉定位 WebShell', '知道常见持久化位置', '记住先取证再清除'],
        checkpoint: {
          q: '排查 Webshell 时，最值得交叉对照的两类数据是？',
          options: ['Web 访问日志与目录中最近变动的脚本文件', '浏览器书签与历史记录', 'DHCP 租约与 ARP 表', '邮件队列与 DNS 缓存'],
          answer: 0,
          explain: '访问日志定位可疑请求，文件变更时间与内容定位落地脚本。两者时间线比对是排查核心。'
        }
      },
      {
        id: 'l-ops-05',
        no: 5,
        title: '应急响应六阶段',
        minutes: 28,
        xp: 20,
        summary: '准备、识别、遏制、清除、恢复、复盘。顺序错了，证据和业务都会受损。',
        blocks: [
          { type: 'p', text: '应急响应的第一目标不是「马上删掉可疑文件」，而是「限制影响范围并保留证据」。重启、重装、删除都会破坏时间线。' },
          { type: 'ol', items: [
            '准备：预案、联系人、工具与权限，平时就要演练。',
            '识别：确认事件真实性、影响范围与级别。',
            '遏制：隔离主机、封禁出口、冻结账号，先止血。',
            '清除：在证据保全后移除恶意文件、账号与持久化。',
            '恢复：验证系统干净后逐步恢复业务，持续监控。',
            '复盘：根因、改进项、责任人与截止时间。'
          ] },
          { type: 'p', text: '证据保全包括内存、磁盘、日志与网络连接。采集前记录时间、主机与操作人，采集后计算哈希并妥善保管。' },
          { type: 'callout', text: '对外沟通要克制：未确认的信息不公开，涉及个人信息时遵守最小化原则。' }
        ],
        takeaways: ['记住六阶段的顺序与目标', '知道遏制优先于清除', '理解证据保全的基本要求'],
        checkpoint: {
          q: '主机确认被入侵后，应急响应的优先动作是？',
          options: ['立即格式化重装', '隔离受控主机并保全证据，再开展清除', '先删除可疑文件', '先发布对外公告'],
          answer: 1,
          explain: '遏制与取证优先。重启、删除、重装都会破坏证据与时间线，影响根因分析。'
        }
      },
      {
        id: 'l-ops-06',
        no: 6,
        title: '告警研判、IOC 与复盘',
        minutes: 28,
        xp: 20,
        summary: '研判是把告警变成结论的过程：证据是否充分、影响是否明确、下一步做什么。',
        blocks: [
          { type: 'p', text: '告警研判要回答四个问题：发生了什么、是否真实、影响多大、需要谁处理。证据不足时，结论要写成「待确认」，而不是猜测。' },
          { type: 'ul', items: [
            'IOC 是可用于检索的指标：IP、域名、URL、文件哈希、进程名、注册表项。',
            'IOC 有时效性，攻击者会更换基础设施；TTP 比单点指标更稳定。',
            '研判记录要包含查询语句、时间范围、数据源与结论。',
            '复盘要产出可执行的改进项，而不是「加强监控」这类空话。'
          ] },
          { type: 'code', lang: 'text', text: '结论：疑似爆破成功\n证据：同一账号 37 次 4625 + 1 次类型 3 的 4624，来源 203.0.113.77\n影响：该账号为普通业务账号，未见管理员组变更\n下一步：冻结账号、核查登录后进程与网络连接、通知业务负责人' },
          { type: 'p', text: '对外报告先写结论与影响，再写证据与建议。开发和管理者需要的是「改哪里、怎么验证」，不是完整攻击链。' },
          { type: 'callout', text: '把每次研判沉淀成规则或剧本，下一次同类告警就能更快闭环。' }
        ],
        takeaways: ['能按四问法组织研判结论', '理解 IOC 与 TTP 的差异', '会写可执行的复盘改进项'],
        checkpoint: {
          q: '一条合格的修复建议应当包含？',
          options: ['「加强安全意识」等原则性表述', '具体修改位置、方案与验证标准', '漏洞利用的完整工具链', '其他客户的同类案例'],
          answer: 1,
          explain: '修复建议要可执行：改哪一层、怎么改、修复后如何验证。空泛建议无法排期落地。'
        }
      }
    ]
  },
  {
    id: 'course-intranet',
    title: '内网渗透系统课',
    kicker: '系统课 03',
    tagline: '从一台主机到一片域：身份、票据、凭据与攻击路径。',
    description: '以授权评估为前提，理解 AD 的认证与授权机制，掌握常见的枚举、横向与检测思路。本课程只用于合法授权的环境。',
    level: '进阶',
    minutes: 150,
    outcomes: [
      '能解释 Kerberos 与 NTLM 的认证流程',
      '能画出从普通账号到域管的攻击路径',
      '知道对应的检测点与加固措施'
    ],
    lessons: [
      {
        id: 'l-ad-01',
        no: 1,
        title: 'AD 基础与认证协议',
        minutes: 30,
        xp: 24,
        summary: '域、OU、组、GPO 构成管理结构；Kerberos 与 NTLM 构成认证底座。理解结构，才能理解路径。',
        blocks: [
          { type: 'p', text: 'Active Directory 用域（Domain）、林（Forest）、组织单位（OU）、组（Group）与组策略（GPO）管理成千上万的主机与账号。攻击者关注的是「谁能控制谁」。' },
          { type: 'ul', items: [
            '域控（DC）负责认证与目录服务，是最高价值目标。',
            'OU 用于组织与下发策略，误配置可能导致批量权限。',
            '组嵌套与 ACL 决定实际权限，不能只看组名。',
            'LDAP 用于查询目录，常被用于枚举账号、组与计算机。'
          ] },
          { type: 'p', text: 'Kerberos 的核心是票据：先向 KDC 请求 TGT，再用 TGT 请求服务票据 TGS，最后凭 TGS 访问服务。NTLM 则是挑战-响应式认证，凭据以哈希形式参与计算。' },
          { type: 'table', head: ['协议', '特点', '常见风险'], rows: [
            ['Kerberos', '票据机制，支持委派', '票据窃取、Kerberoasting、委派滥用'],
            ['NTLM', '挑战响应，兼容性广', 'Pass-the-Hash、Relay、弱签名'],
            ['LDAP', '目录查询', '匿名/弱认证枚举、注入']
          ] },
          { type: 'callout', text: '所有内网测试都必须有书面授权与明确范围，禁止触碰范围外系统。' }
        ],
        takeaways: ['能解释域、OU、组与 GPO 的作用', '理解 Kerberos 三段票据流程', '知道 NTLM 的哈希认证特点'],
        checkpoint: {
          q: 'Kerberos 认证中，客户端访问服务前通常持有的票据是？',
          options: ['TGT 和该服务的 TGS', '只需要明文密码', '只需要 NTLM 哈希', '不需要任何票据'],
          answer: 0,
          explain: '客户端先用 TGT 向 KDC 申请目标服务的 TGS，再凭 TGS 访问服务。'
        }
      },
      {
        id: 'l-ad-02',
        no: 2,
        title: 'Kerberos 与票据攻击',
        minutes: 32,
        xp: 26,
        summary: 'Kerberoasting 针对服务账号，黄金票据针对 KDC 信任。防御的核心是强口令、最小权限与日志。',
        blocks: [
          { type: 'p', text: 'Kerberoasting：任何域用户都可以为注册了 SPN 的服务账号请求 TGS，票据的一部分用服务账号口令派生密钥加密，攻击者可离线破解。服务账号口令强度决定风险。' },
          { type: 'code', lang: 'text', text: '4769 事件：请求 TGS\n关注：ServiceName、TicketEncryptionType（0x17 为 RC4）、账号与来源\n异常：普通账号短时间内请求大量不同 SPN' },
          { type: 'ul', items: [
            '黄金票据：伪造 TGT，需要 KRBTGT 哈希，影响整个域，检测困难。',
            '白银票据：伪造特定服务的 TGS，需要服务账号哈希。',
            '委派滥用：非约束委派、约束委派与 RBCD 配置不当会放大权限。'
          ] },
          { type: 'p', text: '防御：服务账号使用长随机口令或组托管服务账号（gMSA），限制 SPN 暴露，监控异常 4769，定期轮换 KRBTGT（谨慎操作），并落实分层管理员模型。' },
          { type: 'callout', text: '票据攻击的检测要结合基线：先知道正常业务会请求哪些 SPN，再看异常。' }
        ],
        takeaways: ['理解 Kerberoasting 的原理与前提', '知道黄金/白银票据的差异', '能列出三条防御措施'],
        checkpoint: {
          q: 'Kerberoasting 主要针对哪类账号？',
          options: ['注册了 SPN 的服务账号', '所有本地管理员', '域控的 DNS 记录', 'Exchange 邮件队列'],
          answer: 0,
          explain: '攻击者为 SPN 请求服务票据，离线破解票据中的加密部分。服务账号口令强度与加密类型决定风险。'
        }
      },
      {
        id: 'l-ad-03',
        no: 3,
        title: '凭据与横向移动',
        minutes: 30,
        xp: 24,
        summary: 'Pass-the-Hash、NTLM Relay 与远程服务滥用，是横向移动的三条常见路径。',
        blocks: [
          { type: 'p', text: '横向移动的本质是「用已有凭据访问更多主机」。凭据可能来自内存、配置、共享文件、浏览器或密码复用。' },
          { type: 'ul', items: [
            'Pass-the-Hash：持有 NTLM 哈希即可完成认证，无需明文。',
            'NTLM Relay：中继截获的认证到未强制签名的主机。',
            '远程服务：SMB、WinRM、WMI、RDP、计划任务都可能被滥用。',
            '凭据保护：LAPS 让本地管理员口令唯一并轮换，Credential Guard 保护内存凭据。'
          ] },
          { type: 'p', text: '防御要点：强制 SMB 签名与 EPA、禁用 NTLM 或限制其使用、最小化本地管理员、分层管理、监控类型 3/10 登录与远程服务创建。' },
          { type: 'code', lang: 'text', text: '4624 类型 3 + 4672 + 4688（远程服务创建）\n同一账号短时间内登录多台主机\n来源主机与目标主机不在同一业务分组' },
          { type: 'callout', text: '测试凭据复用时，使用自己可控的测试账号，避免触发账号锁定影响业务。' }
        ],
        takeaways: ['理解 PtH 与 Relay 的前提条件', '知道 SMB 签名与 EPA 的作用', '能列出三条横向检测信号'],
        checkpoint: {
          q: 'NTLM Relay 能成功的关键条件之一是？',
          options: ['目标主机的 SMB 签名未强制启用', '目标开启了防火墙', '攻击者知道明文密码', '目标使用 Kerberos 认证'],
          answer: 0,
          explain: '未强制 SMB 签名时，攻击者可中继截获的 NTLM 认证到其他主机。启用签名与 EPA 能缓解。'
        }
      },
      {
        id: 'l-ad-04',
        no: 4,
        title: '枚举与攻击路径',
        minutes: 30,
        xp: 24,
        summary: 'BloodHound 把 AD 的关系图化：用户、组、计算机、会话、ACL。攻击路径往往藏在一条不起眼的边里。',
        blocks: [
          { type: 'p', text: '内网评估不是盲目扫描，而是建模：有哪些身份、哪些主机、哪些权限关系，从当前身份到高价值目标的最短路径是什么。' },
          { type: 'ul', items: [
            '节点：用户、组、计算机、OU、GPO、域。',
            '边：MemberOf、AdminTo、HasSession、GenericAll、WriteDACL、ForceChangePassword 等。',
            '高价值目标：域管、域控、备份系统、虚拟化平台、代码仓库。',
            'ACL 滥用常比漏洞利用更隐蔽，例如对某组有写权限即可加人。'
          ] },
          { type: 'code', lang: 'text', text: '路径示例：\n普通用户 -> 对 Helpdesk 组有 GenericAll -> 加入 Helpdesk\nHelpdesk -> 对服务器 S 有本地管理员 -> 读取会话\n服务器 S -> 域管曾登录 -> 获取凭据 -> 域控' },
          { type: 'p', text: '枚举要控制噪声：优先使用只读查询，避免大规模扫描；记录每个动作的时间与来源，便于报告与复现。' },
          { type: 'callout', text: '攻击路径的价值在于修复：找到那条边，切断它，比单个漏洞修补更能降低整体风险。' }
        ],
        takeaways: ['理解 BloodHound 的节点与边', '能描述一条从普通用户到域管的路径', '知道 ACL 滥用的隐蔽性'],
        checkpoint: {
          q: 'BloodHound 在授权评估中的主要用途是？',
          options: ['暴力破解密码', '可视化 AD 关系并寻找提权与横向路径', '拦截网络流量', '扫描开放端口'],
          answer: 1,
          explain: 'BloodHound 将用户、组、计算机、会话等关系图化，帮助发现最短攻击路径与 ACL 滥用。'
        }
      },
      {
        id: 'l-ad-05',
        no: 5,
        title: '检测、加固与授权边界',
        minutes: 28,
        xp: 22,
        summary: '内网安全的终点不是「打进去」，而是「看得见、挡得住、说得清」。',
        blocks: [
          { type: 'p', text: '检测要覆盖身份、主机与网络三层：异常登录、特权分配、进程创建、服务安装、远程连接与横向流量。' },
          { type: 'table', head: ['层次', '数据源', '典型信号'], rows: [
            ['身份', '安全日志、KDC 日志', '4625 洪峰、异常 4769、特权组变更'],
            ['主机', '进程、服务、计划任务', 'Web 进程派生 shell、异常服务安装'],
            ['网络', 'DNS、代理、流量', '非常规内网访问、长连接、数据外传']
          ] },
          { type: 'ul', items: [
            '加固：分层管理员、最小权限、LAPS、SMB 签名、禁用不必要协议。',
            '监控：为关键变更建立基线告警，定期回顾规则命中。',
            '授权：范围、时间窗、禁止动作、应急联系人，缺一不可。',
            '报告：路径、证据、影响、修复与复测，形成闭环。'
          ] },
          { type: 'callout', text: '越界即停：发现范围外系统存在漏洞，停止操作并第一时间报告授权联系人。' }
        ],
        takeaways: ['能按三层组织内网检测', '记住四项加固措施', '理解授权边界的重要性'],
        checkpoint: {
          q: 'LAPS 解决的核心问题是？',
          options: ['域用户密码过期提醒', '本地管理员口令在各机器上唯一并自动轮换', 'Kerberos 票据加密强度', 'DNS 记录污染'],
          answer: 1,
          explain: 'LAPS 为每台机器管理独立的本地管理员口令并定期轮换，降低横向传递风险。'
        }
      }
    ]
  },
  {
    id: 'course-crypto',
    title: '密码学与编码系统课',
    kicker: '系统课 04',
    tagline: '编码、加密、哈希、签名：把四个常被混淆的概念一次讲清。',
    description: '不推导数学公式，重点讲清楚每个工具的边界、常见误用与在 Web 安全中的真实表现。',
    level: '入门',
    minutes: 130,
    outcomes: [
      '能区分编码、加密、哈希与签名',
      '能识别常见的密码学误用',
      '能独立分析 Base64/JWT 类令牌问题'
    ],
    lessons: [
      {
        id: 'l-crypto-01',
        no: 1,
        title: '编码、加密、哈希：三者边界',
        minutes: 24,
        xp: 20,
        summary: 'Base64 不是加密，哈希不可逆，加密需要密钥。混淆这三者，是很多漏洞的起点。',
        blocks: [
          { type: 'p', text: '编码（Encoding）解决「如何表示」：Base64、Hex、URL 编码都能被任何人还原，不提供机密性。加密（Encryption）用密钥保护内容，可逆。哈希（Hashing）把任意输入映射为固定长度摘要，不可逆，用于完整性校验。' },
          { type: 'table', head: ['类型', '是否可逆', '是否需要密钥', '典型用途'], rows: [
            ['Base64 / Hex', '可逆', '不需要', '传输与表示'],
            ['对称加密', '可逆', '需要', '数据保密'],
            ['非对称加密', '可逆', '公私钥', '密钥交换、签名'],
            ['哈希', '不可逆', '通常不需要', '完整性、口令存储']
          ] },
          { type: 'code', lang: 'bash', text: 'echo -n "user=alice&role=guest" | base64\necho dXNlcj1hbGljZSZyb2xlPWd1ZXN0 | base64 -d' },
          { type: 'p', text: '在 Web 中，最典型的误用是把 Base64 当加密：前端把 role 编码进 token，服务端解码后直接信任。攻击者只需解码、修改、重新编码。' },
          { type: 'callout', text: '判断一个字符串是不是 Base64：字符集与长度只是线索，真正确认要解码看内容。' }
        ],
        takeaways: ['能准确区分编码、加密、哈希', '知道 Base64 不提供安全性', '能识别「编码当加密」的误用'],
        checkpoint: {
          q: 'Base64 编码能提供下列哪一项？',
          options: ['机密性，只有持有密钥的人能还原', '把任意字节表示为文本，任何人都能还原', '完整性，内容被改动后无法通过校验', '不可否认性，发送者无法否认'],
          answer: 1,
          explain: 'Base64 是编码不是加密：没有密钥，任何人都能解码。'
        }
      },
      {
        id: 'l-crypto-02',
        no: 2,
        title: '对称加密与工作模式',
        minutes: 28,
        xp: 22,
        summary: 'AES 本身是安全的，出事的多是模式与用法：ECB、固定 IV、缺少完整性校验。',
        blocks: [
          { type: 'p', text: '对称加密用同一密钥加解密，速度快，适合批量数据。真正需要理解的是工作模式：ECB、CBC、CTR、GCM。' },
          { type: 'ul', items: [
            'ECB：相同明文块产生相同密文块，会泄露结构，不应使用。',
            'CBC：需要随机且不可预测的 IV；只加密不认证会遭受填充预言与篡改。',
            'CTR：把分组密码变成流密码，绝不能复用 nonce。',
            'GCM：带认证的加密（AEAD），同时保证机密性与完整性，是现代首选。'
          ] },
          { type: 'code', lang: 'js', text: "// 推荐：AES-GCM，随机 IV，认证标签随密文一起保存\nconst iv = crypto.getRandomValues(new Uint8Array(12));\nconst cipher = crypto.createCipheriv('aes-256-gcm', key, iv);\nconst enc = Buffer.concat([cipher.update(plain), cipher.final()]);\nconst tag = cipher.getAuthTag();" },
          { type: 'p', text: '常见错误：把密钥硬编码在前端、复用 IV、用 ECB、只加密不校验完整性。加密只能解决机密性，不能替代授权与输入校验。' },
          { type: 'callout', text: '看到密文可以随意修改并影响解密结果时，优先怀疑缺少完整性保护。' }
        ],
        takeaways: ['知道 ECB 为什么不能用', '理解 IV 与 nonce 的要求', '优先选择 AEAD（如 GCM）'],
        checkpoint: {
          q: 'AES-GCM 相比 AES-CBC 的核心优势是？',
          options: ['密钥更短', '同时提供机密性与完整性认证', '不需要 IV', '速度更快十倍'],
          answer: 1,
          explain: 'GCM 是 AEAD 模式，加密同时生成认证标签，能发现篡改；CBC 本身不提供完整性。'
        }
      },
      {
        id: 'l-crypto-03',
        no: 3,
        title: '哈希、口令与随机数',
        minutes: 26,
        xp: 20,
        summary: '哈希用于完整性，口令要用加盐慢哈希。随机数不够随机，密钥就会可预测。',
        blocks: [
          { type: 'p', text: '哈希函数把任意输入映射为固定长度摘要，具备单向性与抗碰撞性。下载文件后比对 SHA-256，就是完整性校验。' },
          { type: 'ul', items: [
            'MD5 与 SHA-1 已不适合安全用途，碰撞攻击成熟。',
            '口令存储要用 bcrypt、scrypt 或 Argon2，自带盐与成本参数。',
            '盐让相同口令产生不同哈希，抵抗彩虹表；盐不需要保密。',
            '随机数：安全场景必须使用 CSPRNG（如 crypto.randomBytes），不能用 Math.random。'
          ] },
          { type: 'code', lang: 'js', text: "// 口令哈希（示意）\nconst hash = await bcrypt.hash(password, 12);\nconst ok = await bcrypt.compare(input, hash);" },
          { type: 'p', text: '哈希不能证明文件安全，只能证明内容未变。攻击者可以给你一个带恶意代码但哈希正确的文件。' },
          { type: 'callout', text: '看到「忘记密码能找回原密码」，说明口令不是用哈希存储的，而是可逆加密，属于设计缺陷。' }
        ],
        takeaways: ['知道 MD5/SHA-1 的局限', '记住口令要用加盐慢哈希', '理解 CSPRNG 的必要性'],
        checkpoint: {
          q: '存储用户口令时，最合适的做法是？',
          options: ['直接存 MD5，速度更快', '使用 bcrypt / Argon2 等加盐慢哈希', '用 Base64 编码后存储', '用 AES 加密并共享密钥'],
          answer: 1,
          explain: '口令要加盐并使用计算成本可调的慢哈希，抵抗彩虹表与离线爆破。'
        }
      },
      {
        id: 'l-crypto-04',
        no: 4,
        title: '非对称、签名与 TLS',
        minutes: 26,
        xp: 20,
        summary: '公钥加密解决密钥分发，数字签名解决身份与完整性，TLS 把两者组合成安全通道。',
        blocks: [
          { type: 'p', text: '非对称加密使用公钥与私钥：公钥加密、私钥解密，或私钥签名、公钥验签。它计算较慢，通常用于密钥交换与签名，而不是直接加密大量数据。' },
          { type: 'ul', items: [
            '签名保证完整性与不可否认性，前提是私钥安全、验签逻辑正确。',
            '证书把公钥与身份绑定，由受信任的 CA 签发。',
            'TLS 握手校验证书链与主机名，协商会话密钥，之后用对称加密传输数据。',
            'HSTS 强制浏览器使用 HTTPS，降低降级与中间人风险。'
          ] },
          { type: 'code', lang: 'text', text: '客户端 -> 服务端：支持的协议与密码套件\n服务端 -> 客户端：证书链\n客户端：校验签发链、有效期、主机名\n双方：密钥交换 -> 会话密钥 -> 加密通信' },
          { type: 'p', text: '常见错误：跳过证书校验（verify=False）、自定义「加密」协议、把签名当加密用。HTTPS 只保护传输，不修复应用层漏洞。' },
          { type: 'callout', text: '抓包工具能解密 HTTPS，是因为你在客户端安装了它的根证书，而不是 TLS 被攻破。' }
        ],
        takeaways: ['理解公私钥的两种用法', '知道证书校验的三个要点', '记住 HTTPS 不修复应用漏洞'],
        checkpoint: {
          q: 'HTTPS 抵御中间人攻击的关键环节是？',
          options: ['把请求体做 Base64 编码', '校验证书链与主机名，并完成密钥交换', '在 Cookie 中存放密码', '使用固定端口 443'],
          answer: 1,
          explain: 'TLS 握手校验证书证明服务端身份，协商会话密钥保证加密与完整性。仅使用 443 端口不能防止中间人。'
        }
      },
      {
        id: 'l-crypto-05',
        no: 5,
        title: '令牌实战：JWT 与可篡改凭证',
        minutes: 26,
        xp: 22,
        summary: 'JWT 不是加密容器，而是可签名可验证的声明。只解码不验签，等于没有认证。',
        blocks: [
          { type: 'p', text: 'JWT 由 Header、Payload、Signature 三段组成，前两段只是 Base64URL 编码，任何人可读。安全性完全依赖签名校验与声明校验。' },
          { type: 'code', lang: 'text', text: 'eyJhbGciOiJIUzI1NiJ9.eyJ1aWQiOjEsInJvbGUiOiJndWVzdCJ9.5m2...\n\nHeader  -> {"alg":"HS256"}\nPayload -> {"uid":1,"role":"guest"}\nSignature -> HMAC(header + "." + payload, secret)' },
          { type: 'ul', items: [
            '必须验证签名，并固定算法，拒绝 alg=none 与算法混淆。',
            '校验 exp、nbf、aud、iss，避免过期令牌与跨受众使用。',
            'HMAC 密钥要足够长且保密；不要把敏感数据放进 Payload。',
            '注销与权限变更要有服务端状态或短有效期配合。'
          ] },
          { type: 'p', text: '与 JWT 类似，自定义 token 若只做编码或简单拼接，也必须视为可篡改。正确做法是服务端签名，或直接使用服务端会话。' },
          { type: 'callout', text: '分析令牌时先解码看声明，再验证签名与过期；能改内容并生效，才是真正的漏洞。' }
        ],
        takeaways: ['能拆解 JWT 三段', '知道验签与声明校验缺一不可', '理解「可篡改凭证」的判断方法'],
        checkpoint: {
          q: '服务端只调用 jwt.decode() 不验证签名，会带来什么后果？',
          options: ['令牌无法过期', '攻击者可伪造任意 claims，例如把 role 改为 admin', '令牌体积变大', '服务端会自动拒绝所有请求'],
          answer: 1,
          explain: 'decode 只解码不验签。攻击者可修改载荷重新编码，服务端仍会信任其中的角色与用户标识。'
        }
      }
    ]
  }
];

export const courseMap = new Map(courses.map((c) => [c.id, c]));

export const lessonMap = new Map(
  courses.flatMap((course) =>
    course.lessons.map((lesson) => [lesson.id, { ...lesson, courseId: course.id, courseTitle: course.title }])
  )
);

export const allLessons = [...lessonMap.values()];
