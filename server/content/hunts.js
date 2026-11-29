export const hunts = [
  {
    id: 'h-sqli-line',
    title: '拼接的查询',
    lang: 'Node.js / Express',
    cwe: 'CWE-89 SQL 注入',
    difficulty: '入门',
    minutes: 10,
    xp: 60,
    intro: '这是一段按用户名查询用户的后端接口。找出让攻击者能改变 SQL 语句结构的那一行，并选出正确的利用路径与修复方式。',
    file: 'routes/user.js',
    code: [
      "app.get('/api/user', (req, res) => {",
      "  const { name } = req.query;",
      "  const sql = \"SELECT id, email FROM users WHERE name = '\" + name + \"'\";",
      '  db.all(sql, (err, rows) => {',
      "    if (err) return res.status(500).json({ error: err.message });",
      '    res.json(rows);',
      '  });',
      '});'
    ],
    vulnLines: [3],
    vectors: [
      { id: 'sqli', label: 'SQL 注入：闭合引号后拼接任意条件' },
      { id: 'cmdi', label: '命令注入：拼接系统命令' },
      { id: 'traversal', label: '路径穿越：读取上级目录文件' },
      { id: 'xss', label: '存储型 XSS：脚本进入页面' }
    ],
    answerVector: 'sqli',
    fixes: [
      { id: 'param', label: '改用占位符绑定：db.all("SELECT id, email FROM users WHERE name = ?", [name])' },
      { id: 'escape', label: '在字符串里对单引号做转义后再拼接' },
      { id: 'hide', label: '隐藏 500 错误，避免回显数据库信息' },
      { id: 'waf', label: '在网关上加一条 SQL 关键字黑名单' }
    ],
    answerFix: 'param',
    hint: '关注 SELECT 语句是如何被拼出来的。',
    explain: {
      root: '用户输入 name 直接拼进 SQL 字符串，单引号可以提前闭合字符串，改变查询语法。',
      exploit: '传入 name=x\' OR \'1\'=\'1 可让条件恒真；更危险的是 UNION 查询读取其他表。',
      fix: '参数化查询固定语句结构，输入只能作为值绑定。转义、黑名单与错误隐藏都不能根治。'
    },
    safeSnippet: "db.all('SELECT id, email FROM users WHERE name = ?', [name], (err, rows) => {"
  },
  {
    id: 'h-traversal',
    title: '点号点点的下载接口',
    lang: 'Python / Flask',
    cwe: 'CWE-22 路径穿越',
    difficulty: '进阶',
    minutes: 10,
    xp: 60,
    intro: '文件下载接口把用户提供的文件名与固定目录拼接。选出问题行，并判断攻击者能做什么。',
    file: 'app/download.py',
    code: [
      "@app.route('/download')",
      'def download():',
      "    name = request.args.get('file', 'readme.txt')",
      "    base = '/srv/files'",
      '    path = os.path.join(base, name)',
      '    return send_file(path)'
    ],
    vulnLines: [5],
    vectors: [
      { id: 'traversal', label: '路径穿越：用 ../ 跳出 /srv/files 读取任意文件' },
      { id: 'sqli', label: 'SQL 注入：文件名进入数据库查询' },
      { id: 'ssrf', label: 'SSRF：让服务器请求外部地址' },
      { id: 'deser', label: '反序列化：构造恶意对象' }
    ],
    answerVector: 'traversal',
    fixes: [
      { id: 'realpath', label: '用 os.path.realpath 解析后校验结果仍以 /srv/files/ 开头' },
      { id: 'strip', label: '把文件名里的 .. 字符串替换为空' },
      { id: 'debug', label: '关闭 Flask debug 模式' },
      { id: 'size', label: '限制单次下载的文件大小' }
    ],
    answerFix: 'realpath',
    hint: '注意 os.path.join 遇到绝对路径或 ../ 时的行为。',
    explain: {
      root: '文件名未经规范化直接参与路径拼接。以 / 开头的绝对路径会丢弃 base，../ 也能跳出目录。',
      exploit: 'file=../../../../etc/passwd 或 file=/etc/shadow 可读取任意可读文件，泄露配置与凭据。',
      fix: '解析 realpath 后校验前缀是否在允许目录内，拒绝绝对路径；替换字符串或过滤 .. 容易被编码绕过。'
    },
    safeSnippet: "path = os.path.realpath(os.path.join(base, name))\nif not path.startswith(base + os.sep): abort(403)"
  },
  {
    id: 'h-lfi',
    title: 'include 后面的变量',
    lang: 'PHP 8',
    cwe: 'CWE-98 文件包含',
    difficulty: '进阶',
    minutes: 12,
    xp: 60,
    intro: '一个用参数切换页面模板的旧接口。找出可被控制进入 include 的变量，并选择正确的修补方式。',
    file: 'index.php',
    code: [
      '<?php',
      "$page = $_GET['page'] ?? 'home';",
      "include(__DIR__ . '/pages/' . $page . '.php');",
      '?>'
    ],
    vulnLines: [3],
    vectors: [
      { id: 'lfi', label: '本地文件包含：包含日志或上传文件，可能进一步执行代码' },
      { id: 'sqli', label: 'SQL 注入：page 参数进入查询' },
      { id: 'csrf', label: 'CSRF：伪造用户请求' },
      { id: 'xss', label: '反射型 XSS：脚本回显到页面' }
    ],
    answerVector: 'lfi',
    fixes: [
      { id: 'allowlist', label: '建立 page 到固定模板路径的白名单映射' },
      { id: 'ext', label: '强制拼接 .php 后缀即可' },
      { id: 'strip', label: '过滤参数中的点号与斜杠' },
      { id: 'errors', label: '关闭 display_errors' }
    ],
    answerFix: 'allowlist',
    hint: '参数最终进入了 include。拼接后缀并不能阻止路径穿越。',
    explain: {
      root: 'include 的路径由 GET 参数决定，攻击者可以通过 ../ 或绝对路径包含任意 PHP 文件。',
      exploit: '包含日志文件并写入 PHP 代码（日志投毒）常被用于从 LFI 升级为命令执行。',
      fix: '白名单映射是最可靠的方式：只允许 home、about 等固定页面。过滤点号与斜杠难以覆盖编码与协议包装器。'
    },
    safeSnippet: "$pages = ['home' => 'home.php', 'about' => 'about.php'];\ninclude __DIR__ . '/pages/' . ($pages[$page] ?? 'home.php');"
  },
  {
    id: 'h-cmdi',
    title: 'ping 工具的副作用',
    lang: 'Node.js / Express',
    cwe: 'CWE-78 命令注入',
    difficulty: '入门',
    minutes: 10,
    xp: 60,
    intro: '一个方便运维的在线 ping 接口。找出让输入进入 shell 的那一行，并判断危害。',
    file: 'routes/tools.js',
    code: [
      "const { exec } = require('child_process');",
      "app.post('/ping', (req, res) => {",
      '  const host = req.body.host;',
      '  exec(`ping -c 2 ${host}`, (err, stdout) => {',
      '    res.send(stdout);',
      '  });',
      '});'
    ],
    vulnLines: [4],
    vectors: [
      { id: 'cmdi', label: '命令注入：用 ; 或 && 追加系统命令' },
      { id: 'ssrf', label: 'SSRF：让服务器访问内网' },
      { id: 'traversal', label: '路径穿越：读取系统文件' },
      { id: 'proto', label: '原型链污染：修改对象属性' }
    ],
    answerVector: 'cmdi',
    fixes: [
      { id: 'execfile', label: '改用 execFile("ping", ["-c", "2", host])，并校验 host 为合法 IP/域名' },
      { id: 'space', label: '过滤输入中的空格' },
      { id: 'quote', label: '把 host 包进单引号再拼接' },
      { id: 'timeout', label: '给命令加 5 秒超时' }
    ],
    answerFix: 'execfile',
    hint: '模板字符串把用户输入交给了 shell。',
    explain: {
      root: 'exec 通过 shell 执行整条字符串，host 中的 ;、&&、$() 都会成为新的命令。',
      exploit: 'host=127.0.0.1; cat /etc/passwd 即可执行任意命令；反弹 shell 后会完全接管主机。',
      fix: 'execFile/spawn 以参数数组执行，不经 shell。同时对 host 做严格的格式校验与白名单。'
    },
    safeSnippet: 'execFile(\'ping\', [\'-c\', \'2\', validatedHost], { timeout: 5000 }, cb);'
  },
  {
    id: 'h-jwt-decode',
    title: '只解码不验签的令牌',
    lang: 'Node.js / Express',
    cwe: 'CWE-347 签名校验缺失',
    difficulty: '进阶',
    minutes: 12,
    xp: 60,
    intro: '后台接口用 JWT 判断管理员身份。阅读代码，找出信任链断裂的位置。',
    file: 'routes/admin.js',
    code: [
      "app.get('/admin', (req, res) => {",
      "  const token = req.headers.authorization?.split(' ')[1];",
      '  const claims = jwt.decode(token);',
      "  if (claims?.role === 'admin') return res.json(adminData);",
      '  res.status(403).end();',
      '});'
    ],
    vulnLines: [3],
    vectors: [
      { id: 'forge', label: '伪造 JWT：修改 claims 后重新编码，无需签名' },
      { id: 'fixation', label: '会话固定：预置他人会话标识' },
      { id: 'csrf', label: 'CSRF：诱导管理员访问恶意页面' },
      { id: 'sqli', label: 'SQL 注入：令牌进入查询' }
    ],
    answerVector: 'forge',
    fixes: [
      { id: 'verify', label: '使用 jwt.verify 校验签名，并固定允许的算法' },
      { id: 'exp', label: '检查 claims.exp 是否过期即可' },
      { id: 'base64', label: '把令牌再做一次 base64 编码' },
      { id: 'short', label: '缩短令牌有效期到 5 分钟' }
    ],
    answerFix: 'verify',
    hint: 'decode 与 verify 的差别，决定了令牌是否可信。',
    explain: {
      root: 'jwt.decode 只解析 payload，不校验签名。任何人都能构造 claims，服务端却直接信任 role。',
      exploit: '攻击者把 role 改为 admin，用任意密钥重新编码，甚至使用 alg=none，即可访问后台。',
      fix: '使用 verify 并指定算法白名单（如 HS256/RS256），校验签发者、受众与有效期，密钥由服务端安全管理。'
    },
    safeSnippet: "const claims = jwt.verify(token, SECRET, { algorithms: ['HS256'] });"
  },
  {
    id: 'h-ssrf',
    title: '好心的抓取接口',
    lang: 'Node.js / Express',
    cwe: 'CWE-918 SSRF',
    difficulty: '困难',
    minutes: 12,
    xp: 60,
    intro: '一个根据 URL 抓取网页标题的服务。找出它为什么能变成通往内网的门。',
    file: 'routes/preview.js',
    code: [
      "app.post('/fetch', async (req, res) => {",
      '  const url = req.body.url;',
      '  const resp = await fetch(url);',
      "  res.type('text').send(await resp.text());",
      '});'
    ],
    vulnLines: [3],
    vectors: [
      { id: 'ssrf', label: 'SSRF：请求内网服务与云元数据地址' },
      { id: 'redirect', label: '开放重定向：让浏览器跳到外部站点' },
      { id: 'xss', label: 'XSS：把响应写入页面' },
      { id: 'deser', label: '反序列化：响应体被构造为对象' }
    ],
    answerVector: 'ssrf',
    fixes: [
      { id: 'allow', label: '域名白名单 + 解析后校验 IP 不落在内网网段，并禁止跟随重定向' },
      { id: 'httpsonly', label: '只允许 https 协议' },
      { id: 'length', label: '限制响应体大小为 1MB' },
      { id: 'ua', label: '伪造一个常见浏览器 User-Agent' }
    ],
    answerFix: 'allow',
    hint: '服务端替用户发起请求，这个能力可以被指向哪里？',
    explain: {
      root: '接口未限制目标地址，服务端会请求任意 URL，包括内网与云元数据服务。',
      exploit: 'url=http://169.254.169.254/latest/meta-data/iam/security-credentials/ 可读取实例临时凭据；扫描 10.0.0.0/8 可探内网。',
      fix: '白名单限制域名；解析后校验 IP 不在私网/回环/元数据网段；禁止重定向或对每一跳重新校验；出站请求走代理隔离。'
    },
    safeSnippet: '// 校验协议、解析 IP、阻断内网与元数据网段，禁止跟随重定向\nawait assertPublicUrl(url);'
  }
];

export const huntMap = new Map(hunts.map((h) => [h.id, h]));
