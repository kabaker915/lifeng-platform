export const topicLabels = {
  basics: '网络与 Web 基础',
  web: 'Web 漏洞',
  crypto: '密码学与编码',
  code: '代码安全',
  intranet: '内网与身份',
  ops: '运营与应急',
  cloud: '云与容器',
  compliance: '合规与报告'
};

export const questions = [
  // ---------- basics ----------
  { id: 'q-basics-01', topic: 'basics', difficulty: 1, stem: '服务器返回 403 状态码，最准确的解释是？', options: ['请求的资源不存在', '服务器理解请求但拒绝执行，通常是已认证但无权限', '需要重新登录，服务器未收到会话', '服务器内部错误，与权限无关'], answer: 1, explain: '403 是「禁止访问」：服务器知道请求合法，但拒绝授权。缺少或失效的会话通常是 401。' },
  { id: 'q-basics-02', topic: 'basics', difficulty: 1, stem: 'Cookie 设置为 HttpOnly 的主要作用是？', options: ['禁止 Cookie 通过 HTTPS 传输', '阻止前端 JavaScript 读取该 Cookie', '让 Cookie 在关闭浏览器后失效', '对 Cookie 内容加密'], answer: 1, explain: 'HttpOnly 使 document.cookie 无法读取该 Cookie，降低 XSS 窃取会话的风险，但不影响请求自动携带。' },
  { id: 'q-basics-03', topic: 'basics', difficulty: 1, stem: '在 API 测试中，响应返回 302 且 Location 指向 /login，通常说明？', options: ['API 正常工作并返回了数据', '当前请求缺少有效认证，被重定向到登录页', '接口存在开放重定向漏洞', '服务器发生崩溃'], answer: 1, explain: '302 到登录页是未认证请求的典型处理方式。开放重定向漏洞需要 Location 跟随用户可控的任意地址。' },
  { id: 'q-basics-04', topic: 'basics', difficulty: 1, stem: 'TCP 三次握手的正确顺序是？', options: ['SYN → SYN/ACK → ACK', 'ACK → SYN → SYN/ACK', 'SYN → ACK → SYN/ACK', 'SYN/ACK → SYN → ACK'], answer: 0, explain: '客户端发 SYN，服务端回 SYN/ACK，客户端再发 ACK，连接建立。' },
  { id: 'q-basics-05', topic: 'basics', difficulty: 2, stem: '关于 DNS 的 CNAME 记录，下列说法正确的是？', options: ['它直接返回 IPv4 地址', '它把一个域名指向另一个域名，便于变更真实记录', '它用于邮件服务器优先级', '它只能由根域名服务器配置'], answer: 1, explain: 'CNAME 是别名记录，解析时继续查询目标域名的 A/AAAA 记录。A 记录才直接返回 IP。' },
  { id: 'q-basics-06', topic: 'basics', difficulty: 2, stem: '浏览器同源策略中的「源」由哪些部分共同决定？', options: ['协议、域名、端口', '域名与路径', '协议与 Cookie', 'IP 地址与 MAC 地址'], answer: 0, explain: '同源要求协议、主机（域名）与端口三者一致。路径不参与同源判断。' },
  { id: 'q-basics-07', topic: 'basics', difficulty: 1, stem: 'HTTPS 能保证下列哪一项？', options: ['网站业务逻辑没有漏洞', '传输过程加密、内容完整性与服务器身份认证', '服务器不会遭受 SQL 注入', '用户上传的文件一定是安全的'], answer: 1, explain: 'HTTPS 保护传输层：加密、完整性、证书认证。应用层漏洞与传输安全是两回事。' },
  { id: 'q-basics-08', topic: 'basics', difficulty: 2, stem: '使用 curl -I 发送请求，实际使用的 HTTP 方法是？', options: ['GET', 'HEAD', 'OPTIONS', 'POST'], answer: 1, explain: '-I 等价于 --head，只请求响应头，不返回响应体。常用于快速确认服务与中间件指纹。' },

  // ---------- web ----------
  { id: 'q-web-01', topic: 'web', difficulty: 1, stem: 'SQL 注入的根本原因是？', options: ['数据库没有开启加密', '用户输入被当作 SQL 结构的一部分解析', '服务器没有部署 WAF', '前端表单缺少长度限制'], answer: 1, explain: '注入的本质是数据与代码未分离。参数化查询固定语句结构，使输入永远只能作为值。' },
  { id: 'q-web-02', topic: 'web', difficulty: 1, stem: '下列哪种修复方式能从根源上防止 SQL 注入？', options: ['过滤单引号', '使用参数化查询绑定输入', '把所有输入转成大写', '在 WAF 中加入黑名单'], answer: 1, explain: '参数化查询先编译语句结构再绑定值，不被输入改变语法。过滤与 WAF 只能增加绕过成本。' },
  { id: 'q-web-03', topic: 'web', difficulty: 1, stem: 'IDOR（不安全的直接对象引用）最典型的测试方式是？', options: ['用两个同权限账号互相访问对方对象 ID', '对登录接口暴力破解', '查看服务器 banner', '对数据库做压力测试'], answer: 0, explain: 'IDOR 是对象级授权缺失，用自己可控的账号访问他人对象编号，观察是否返回越权数据。' },
  { id: 'q-web-04', topic: 'web', difficulty: 2, stem: '页面没有回显、布尔条件也看不出差异时，盲注常用什么作为判断依据？', options: ['响应时间延迟', '服务器的 CPU 温度', '浏览器颜色', 'HTTP 版本号'], answer: 0, explain: '时间盲注通过构造 sleep 类条件，比较响应时长差异来推断数据。应控制延迟时长，避免影响业务。' },
  { id: 'q-web-05', topic: 'web', difficulty: 2, stem: '存储型 XSS 与反射型 XSS 的关键区别是？', options: ['存储型需要数据库保存恶意内容，所有访问者都可能触发', '反射型危害一定更大', '存储型只影响浏览器本地', '两者没有任何区别'], answer: 0, explain: '存储型 XSS 将恶意脚本持久化在服务端，任何查看该内容的用户都会执行；反射型只在一次性响应中回显。' },
  { id: 'q-web-06', topic: 'web', difficulty: 2, stem: 'Content-Security-Policy 主要缓解哪类问题？', options: ['SQL 注入', '跨站脚本（XSS）与恶意资源加载', '越权访问', '文件上传执行'], answer: 1, explain: 'CSP 通过限制脚本来源、内联执行与连接目标，降低 XSS 的利用面；对 SQL 注入等无直接作用。' },
  { id: 'q-web-07', topic: 'web', difficulty: 2, stem: '防御 CSRF 最核心的措施组合是？', options: ['对 Cookie 加密并频繁更换密钥', 'SameSite Cookie + 服务端校验 CSRF Token', '禁止所有跨域请求', '仅在 HTTPS 下运行'], answer: 1, explain: 'CSRF 利用浏览器自动携带凭证。SameSite 限制跨站携带，CSRF Token 让请求必须携带攻击者无法预知的值。' },
  { id: 'q-web-08', topic: 'web', difficulty: 2, stem: 'SSRF 漏洞允许攻击者做什么？', options: ['让服务器代替自己发起请求，访问内网或云元数据', '直接读取服务器磁盘文件', '绕过 HTTPS 证书校验', '在前端执行任意 JavaScript'], answer: 0, explain: 'SSRF 利用服务端请求能力探测内网、访问 169.254.169.254 元数据，或攻击只对服务器开放的服务。' },
  { id: 'q-web-09', topic: 'web', difficulty: 1, stem: '即使文件上传校验被绕过，哪种配置仍能阻止 WebShell 执行？', options: ['上传目录禁止脚本解析并置于独立存储', '重命名文件为 .jpg', '限制上传文件大小', '前端限制文件选择类型'], answer: 0, explain: '关键在存储与执行分离。上传目录不解析脚本、使用独立域名或对象存储，使恶意文件无法执行。' },
  { id: 'q-web-10', topic: 'web', difficulty: 2, stem: '下载接口收到 file=../../../etc/passwd 并成功返回文件，属于？', options: ['命令注入', '路径穿越（目录遍历）', '反序列化漏洞', '开放重定向'], answer: 1, explain: '通过 ../ 跳出预期目录读取任意文件，是路径穿越。修复需规范化路径并校验结果仍在允许目录内。' },
  { id: 'q-web-11', topic: 'web', difficulty: 2, stem: '结算时客户端提交 price 字段，服务端应如何处理？', options: ['校验 price 是否为数字即可', '忽略客户端金额，按 SKU 在服务端重新计算', '把 price 存入隐藏字段再提交', '对 price 做前端加密'], answer: 1, explain: '价格、折扣、运费必须由服务端依据数据库与规则计算。校验格式无法防止篡改，加密隐藏字段也同样可被重放。' },
  { id: 'q-web-12', topic: 'web', difficulty: 3, stem: 'JWT 校验代码只调用 jwt.decode() 不验证签名，会带来什么后果？', options: ['令牌无法过期', '攻击者可伪造任意 claims，例如把 role 改为 admin', '令牌体积变大', '服务端会自动拒绝所有请求'], answer: 1, explain: 'decode 只解码不验签。攻击者可修改载荷重新编码，服务端仍会信任其中的角色与用户标识。' },

  // ---------- crypto ----------
  { id: 'q-crypto-01', topic: 'crypto', difficulty: 1, stem: 'Base64 编码能提供下列哪一项？', options: ['机密性，只有持有密钥的人能还原', '把任意字节表示为文本，任何人都能还原', '完整性，内容被改动后无法通过校验', '不可否认性，发送者无法否认'], answer: 1, explain: 'Base64 是编码不是加密：没有密钥，任何人都能解码。它解决传输与表示问题，不提供机密性、完整性或不可否认性。' },
  { id: 'q-crypto-02', topic: 'crypto', difficulty: 2, stem: 'JWT 由 Header、Payload、Signature 三段组成。服务端只调用解码而不验签，后果是？', options: ['签名会自动过期', '攻击者可修改 Payload 中的 role 等字段并重新编码', '令牌长度会翻倍', 'Payload 会被自动加密'], answer: 1, explain: '不验签意味着签名形同虚设。攻击者改完 Payload 重新 Base64URL 编码即可，服务端仍会信任其中的身份与角色字段。' },
  { id: 'q-crypto-03', topic: 'crypto', difficulty: 2, stem: '存储用户口令时，最合适的做法是？', options: ['直接存 MD5，速度更快', '使用 bcrypt / Argon2 等加盐慢哈希', '用 Base64 编码后存储', '用 AES 加密并共享密钥'], answer: 1, explain: '口令要加盐并使用计算成本可调的慢哈希，抵抗彩虹表与离线爆破。MD5 太快，Base64 可逆，AES 的密钥管理反而引入新风险。' },
  { id: 'q-crypto-04', topic: 'crypto', difficulty: 1, stem: '下列关于对称与非对称加密的说法，正确的是？', options: ['对称加密速度慢，只适合签名', '非对称加密通常更慢，常用于密钥交换与签名', '两者都不能用于传输数据', '非对称加密不需要管理任何密钥'], answer: 1, explain: '对称加密快，适合批量数据；非对称加密解决密钥分发与签名问题，但计算更慢，通常组合使用。' },
  { id: 'q-crypto-05', topic: 'crypto', difficulty: 1, stem: 'ROT13 的典型特征是？', options: ['使用 128 位密钥的强加密', '固定位移换位，无密钥，只能算混淆', '一种哈希算法', '一种数字签名方案'], answer: 1, explain: 'ROT13 只是把字母位移 13 位，无需密钥，任何人可还原。它属于混淆，不提供安全性。' },
  { id: 'q-crypto-06', topic: 'crypto', difficulty: 2, stem: '下载大文件后计算 SHA-256 并与官方公布值比对，主要用于验证？', options: ['文件是否加密', '文件内容是否完整、未被篡改', '文件是否包含恶意代码', '传输速度是否达标'], answer: 1, explain: '哈希用于完整性校验：内容改变则摘要改变。它不能证明文件安全，也不能代替杀毒或代码审计。' },
  { id: 'q-crypto-07', topic: 'crypto', difficulty: 2, stem: 'HTTPS 抵御中间人攻击的关键环节是？', options: ['把请求体做 Base64 编码', '校验证书链与主机名，并完成密钥交换', '在 Cookie 中存放密码', '使用固定端口 443'], answer: 1, explain: 'HTTPS 的安全性来自 TLS 握手：校验证书证明服务端身份，协商会话密钥保证加密与完整性。仅使用 443 端口并不能防止中间人。' },

  // ---------- code ----------
  { id: 'q-code-01', topic: 'code', difficulty: 2, stem: 'Node.js 中防止命令注入，最合适的做法是？', options: ['用 exec 并把特殊字符替换为空', '使用 execFile / spawn 并以数组传参，避免 shell 解析', '给输入加引号拼接', '只在生产环境开启过滤'], answer: 1, explain: 'execFile/spawn 不经 shell，参数作为独立数组元素传递，注入的命令文本不会被当作语法执行。' },
  { id: 'q-code-02', topic: 'code', difficulty: 3, stem: 'Python 中 os.path.join("/srv/files", "/etc/passwd") 的结果是？', options: ['/srv/files/etc/passwd', '/etc/passwd', '/srv/files//etc/passwd', '抛出异常'], answer: 1, explain: 'join 遇到绝对路径会丢弃前面的部分，直接返回 /etc/passwd。处理用户路径时必须拒绝绝对路径并做 realpath 校验。' },
  { id: 'q-code-03', topic: 'code', difficulty: 2, stem: 'PHP 文件包含漏洞最可靠的修复方式是？', options: ['使用 include_once', '对参数做白名单映射，只允许固定页面', '过滤点号与斜杠', '关闭错误显示'], answer: 1, explain: '白名单把用户输入映射为固定的包含路径，从根本上消除路径控制。黑名单过滤常被编码绕过。' },
  { id: 'q-code-04', topic: 'code', difficulty: 3, stem: '反序列化漏洞（如 Python pickle）最危险的后果是？', options: ['数据体积膨胀', '攻击者可构造对象在反序列化时执行任意代码', '导致 JSON 解析失败', '只会造成内存泄漏'], answer: 1, explain: '反序列化会按数据构造对象并触发魔术方法，恶意载荷可以执行命令。不要反序列化不可信数据。' },
  { id: 'q-code-05', topic: 'code', difficulty: 1, stem: '代码仓库里出现硬编码的数据库密码，正确处置是？', options: ['把密码改成 base64 编码', '立即轮换凭据，改用密钥管理并清理提交历史', '仅删除当前分支中的文件', '添加 .gitignore 即可'], answer: 1, explain: '已泄露的凭据必须视为失效并轮换。密钥应放入密钥管理服务，同时清理 Git 历史并检查是否已被使用。' },
  { id: 'q-code-06', topic: 'code', difficulty: 3, stem: '使用 ORM 时仍可能出现 SQL 注入的场景是？', options: ['所有查询都使用模型方法', '在 raw/原生 SQL 接口中拼接用户输入', '使用事务', '设置连接池大小'], answer: 1, explain: 'ORM 的 raw 查询若直接拼接字符串，同样绕过参数化保护。任何执行原生 SQL 的地方都要使用绑定参数。' },

  // ---------- intranet ----------
  { id: 'q-intranet-01', topic: 'intranet', difficulty: 2, stem: 'Kerberoasting 攻击主要针对哪类账号？', options: ['注册了 SPN 的服务账号', '所有本地管理员', '域控的 DNS 记录', 'Exchange 邮件队列'], answer: 0, explain: '攻击者为 SPN 请求服务票据，离线破解票据中的加密部分。服务账号口令强度与加密类型决定风险。' },
  { id: 'q-intranet-02', topic: 'intranet', difficulty: 3, stem: 'NTLM Relay 能成功的关键条件之一是？', options: ['目标主机的 SMB 签名未强制启用', '目标开启了防火墙', '攻击者知道明文密码', '目标使用 Kerberos 认证'], answer: 0, explain: '未强制 SMB 签名时，攻击者可中继截获的 NTLM 认证到其他主机。启用签名与 EPA 能缓解。' },
  { id: 'q-intranet-03', topic: 'intranet', difficulty: 2, stem: 'Windows 安全日志中，4769 事件表示？', options: ['用户登录成功', '请求了 Kerberos 服务票据（TGS）', '账号被锁定', '服务启动失败'], answer: 1, explain: '4769 是 Kerberos 服务票据请求，大量异常请求或 RC4 加密可能是 Kerberoasting 的信号。' },
  { id: 'q-intranet-04', topic: 'intranet', difficulty: 1, stem: 'BloodHound 在红队评估中的主要用途是？', options: ['暴力破解密码', '可视化 AD 关系并寻找提权与横向路径', '拦截网络流量', '扫描开放端口'], answer: 1, explain: 'BloodHound 将用户、组、计算机、会话等关系图化，帮助发现最短攻击路径与 ACL 滥用。' },
  { id: 'q-intranet-05', topic: 'intranet', difficulty: 2, stem: 'LAPS 解决的核心问题是？', options: ['域用户密码过期提醒', '本地管理员口令在各机器上唯一并自动轮换', 'Kerberos 票据加密强度', 'DNS 记录污染'], answer: 1, explain: 'LAPS 为每台机器管理独立的本地管理员口令并定期轮换，降低横向传递风险。' },
  { id: 'q-intranet-06', topic: 'intranet', difficulty: 2, stem: 'Pass-the-Hash 攻击说明？', options: ['必须知道明文密码才能登录', '攻击者可利用 NTLM 哈希直接完成认证，无需明文', '哈希只能用于离线破解', '该攻击仅影响 Linux'], answer: 1, explain: 'NTLM 认证过程使用哈希响应挑战，持有哈希即可通过认证，因此凭据保护与哈希隔离很关键。' },

  // ---------- ops ----------
  { id: 'q-ops-01', topic: 'ops', difficulty: 1, stem: '主机确认被入侵后，应急响应的优先动作是？', options: ['立即格式化重装', '隔离受控主机并保全证据，再开展清除', '先删除可疑文件', '先发布对外公告'], answer: 1, explain: '遏制与取证优先。重启、删除、重装都会破坏证据与时间线，影响根因分析。' },
  { id: 'q-ops-02', topic: 'ops', difficulty: 2, stem: '排查 Webshell 时，最值得交叉对照的两类数据是？', options: ['Web 访问日志与目录中最近变动的脚本文件', '浏览器书签与历史记录', 'DHCP 租约与 ARP 表', '邮件队列与 DNS 缓存'], answer: 0, explain: '访问日志能定位可疑请求，文件变更时间与内容能定位落地脚本。两者时间线比对是排查的核心方法。' },
  { id: 'q-ops-03', topic: 'ops', difficulty: 2, stem: 'Windows 安全日志中，4624 且登录类型为 3 表示？', options: ['本地交互式登录', '网络登录（如 SMB 访问）', '服务账号启动', '远程桌面登录'], answer: 1, explain: '类型 3 是网络登录，常见于共享访问、凭据横向。类型 2 为交互式，10 为远程桌面。' },
  { id: 'q-ops-04', topic: 'ops', difficulty: 2, stem: '证据保全时计算哈希的主要目的是？', options: ['减小文件体积', '证明证据未被篡改', '加密敏感内容', '加快分析速度'], answer: 1, explain: '哈希用于完整性校验与保管链记录，确保取证副本与原始证据一致。' },
  { id: 'q-ops-05', topic: 'ops', difficulty: 3, stem: '同一账号在短时间内出现大量 4625 失败后紧跟一次 4624 成功，最应关注什么？', options: ['磁盘剩余空间', '暴力破解成功的可能，需核查来源与后续行为', '打印服务状态', 'DNS 解析延迟'], answer: 1, explain: '失败洪峰后成功登录是撞库/爆破得手的典型模式，应立即核查来源 IP、登录类型与后续操作。' },
  { id: 'q-ops-06', topic: 'ops', difficulty: 2, stem: '应急响应中「遏制」阶段的目标是？', options: ['找到攻击者的真实身份', '限制影响范围与攻击者活动，同时保留证据', '彻底重装所有系统', '完成最终报告'], answer: 1, explain: '遏制先止血：隔离主机、封禁出口、冻结账号，防止扩散，并为后续取证创造条件。' },

  // ---------- cloud ----------
  { id: 'q-cloud-01', topic: 'cloud', difficulty: 2, stem: '云主机元数据服务的常用地址是？', options: ['127.0.0.1:8080', '169.254.169.254', '10.0.0.1', '224.0.0.251'], answer: 1, explain: '169.254.169.254 是云厂商元数据服务地址，可返回实例信息与绑定的临时凭据，是 SSRF 的高价值目标。' },
  { id: 'q-cloud-02', topic: 'cloud', difficulty: 1, stem: '对象存储桶被设为公开，最直接的后果是？', options: ['存储费用增加', '任何人可列举或下载桶内对象', '云主机会自动关机', '数据库连接失败'], answer: 1, explain: '公开桶策略允许未认证访问，源码、备份、用户数据都可能被直接读取或列举。' },
  { id: 'q-cloud-03', topic: 'cloud', difficulty: 2, stem: '云 IAM 的最小权限原则要求？', options: ['所有服务共用管理员角色', '只授予完成任务所需的动作与资源范围', '关闭所有日志', '仅使用长期 AccessKey'], answer: 1, explain: '最小权限限制爆炸半径：按需授权、限定资源 ARN、优先临时凭据，降低凭据泄露后的影响。' },
  { id: 'q-cloud-04', topic: 'cloud', difficulty: 3, stem: '容器中挂载 /var/run/docker.sock 的主要风险是？', options: ['容器启动变慢', '容器内可直接控制宿主机 Docker 守护进程，等价宿主机权限', '网络带宽下降', '镜像体积变大'], answer: 1, explain: 'Docker 守护进程拥有宿主机 root 能力，挂载 socket 等于把宿主机控制权交给容器内的进程。' },
  { id: 'q-cloud-05', topic: 'cloud', difficulty: 2, stem: 'CloudTrail 类审计日志的核心价值是？', options: ['加速应用响应', '记录云 API 调用，支持溯源与异常行为检测', '自动修复漏洞', '压缩存储成本'], answer: 1, explain: '审计日志记录谁在何时调用了哪个 API、结果如何，是入侵溯源与权限滥用的关键证据。' },

  // ---------- compliance ----------
  { id: 'q-compliance-01', topic: 'compliance', difficulty: 1, stem: '开始主动扫描前，最重要的一步是？', options: ['准备好扫描器', '确认书面授权中的资产范围、时间窗与禁止动作', '先扫描再补授权', '通知所有员工'], answer: 1, explain: '主动测试必须有明确授权。范围、时间和禁止动作写清楚，既保护客户也保护测试者。' },
  { id: 'q-compliance-02', topic: 'compliance', difficulty: 2, stem: '在越权证据中发现了大量用户手机号，正确做法是？', options: ['完整导出作为附件', '只保留证明所需的最小样本并脱敏，报告注明数据未扩散', '发到群里讨论', '上传到公开网盘'], answer: 1, explain: '测试数据最小化是合规底线。越权证明用少量自有账号数据即可，不应扩散真实个人信息。' },
  { id: 'q-compliance-03', topic: 'compliance', difficulty: 2, stem: '一条合格的修复建议应当包含？', options: ['「加强安全意识」等原则性表述', '具体修改位置、方案与验证标准', '漏洞利用的完整工具链', '其他客户的同类案例'], answer: 1, explain: '修复建议要可执行：改哪一层、怎么改、修复后如何验证。空泛建议无法排期落地。' },
  { id: 'q-compliance-04', topic: 'compliance', difficulty: 3, stem: '两个漏洞 CVSS 分数相同，安排修复顺序时还应考虑？', options: ['漏洞名称长度', '业务影响、可利用性与受影响数据的敏感程度', '发现者的资历', '报告页数'], answer: 1, explain: '风险要结合业务语境。一个内部系统的高分漏洞与面向公众的越权，优先级可能完全不同。' },
  { id: 'q-compliance-05', topic: 'compliance', difficulty: 2, stem: '测试中发现一个明显超出授权范围的系统存在漏洞，应该？', options: ['立即深入验证', '停止操作，记录发现并第一时间报告授权联系人', '顺手把漏洞也修了', '在公开社区发布'], answer: 1, explain: '越界即停并报告。未经授权继续验证可能构成违法，也违背评估的职业边界。' }
];

export const questionMap = new Map(questions.map((q) => [q.id, q]));
