export const labs = [
  {
    id: 'lab-sqli',
    name: '登录框下的引号',
    subtitle: 'SQL 注入 · 认证绕过',
    topic: '注入',
    difficulty: '入门',
    minutes: 25,
    xp: 120,
    host: 'mall.haitun-mall.test',
    summary: '海豚商城的登录接口把用户名直接拼进了查询。用一个引号，让服务端把密码判断当成注释。',
    brief: '你已获得对 mall.haitun-mall.test 的测试授权。目标：证明登录接口存在 SQL 注入，并进入管理员后台取得 flag。所有操作限制在本次沙箱环境内。',
    creds: '演示账号：alice / alice123（普通用户）。后台地址 /admin。',
    objectives: [
      { id: 'o1', text: '以普通账号登录，观察会话 Cookie' },
      { id: 'o2', text: '在登录请求中构造注入，绕过密码校验' },
      { id: 'o3', text: '进入管理后台并提交 flag' }
    ],
    hints: [
      '先在用户名处输入一个单引号，看看响应是否暴露数据库错误。',
      '试试用户名 admin\'-- ，注释掉后面的密码条件。注意 -- 后需要一个空格。',
      '成功后服务端会以管理员身份跳转 /admin，页面里包含 flag。终端里用 curl 也能看到。'
    ],
    flag: 'flag{sqli_bypass_admin_7c1f}',
    target: {
      kind: 'sqli',
      host: 'mall.haitun-mall.test',
      tech: ['nginx/1.22.1', 'Express 4.18.2', 'MySQL 8.0.33'],
      endpoints: [
        { path: '/', status: 200, note: '商城主页' },
        { path: '/login', status: 200, note: '登录页' },
        { path: '/admin', status: 302, note: '需要管理员会话' },
        { path: '/static/app.js', status: 200, note: '前端脚本' },
        { path: '/api/products', status: 200, note: '商品列表 API' }
      ]
    },
    debrief: {
      summary: '登录接口将 username 与 password 直接拼接进 SQL，输入 admin\'-- 后密码条件被注释，查询返回管理员记录，攻击者获得管理员会话。',
      rootCause: '字符串拼接 SQL：WHERE username = \'$u\' AND password = \'$p\'。',
      fix: '使用参数化查询（占位符绑定），并对登录失败统一返回模糊提示。示例：SELECT id FROM users WHERE username = ? AND password_hash = ?。',
      tip: '报告里只截取成功请求与后台页面顶部，不导出用户表数据。'
    }
  },
  {
    id: 'lab-idor',
    name: '订单接口的裂缝',
    subtitle: '越权 · 对象级授权缺失',
    topic: '鉴权',
    difficulty: '进阶',
    minutes: 30,
    xp: 140,
    host: 'shop.haitun-mall.test',
    summary: 'alice 登录后能查看自己的订单 1001。把编号换成 1002，会发生什么？',
    brief: '同一套商城系统，新部署了会员中心。你持有 alice 的测试账号。目标：证明订单接口存在水平越权，并取得他人订单中的 flag。',
    creds: '测试账号：alice / alice123。会员中心 /account，订单接口 /api/v1/orders/{id}。',
    objectives: [
      { id: 'o1', text: '登录会员中心，读取自己的订单 1001' },
      { id: 'o2', text: '保持 alice 会话，访问订单 1002' },
      { id: 'o3', text: '在他人订单中找到 flag 并提交' }
    ],
    hints: [
      '登录后先打开 /api/v1/orders/1001，确认接口返回 JSON。',
      '把路径最后的 1001 改成 1002，继续使用 alice 的 Cookie。',
      '终端中登录后会自动保留会话 Cookie，直接 curl http://shop.haitun-mall.test/api/v1/orders/1002 即可。'
    ],
    flag: 'flag{idor_leaked_order_1002}',
    target: {
      kind: 'idor',
      host: 'shop.haitun-mall.test',
      tech: ['nginx/1.24.0', 'Express 4.18.2', 'PostgreSQL 16'],
      endpoints: [
        { path: '/', status: 200, note: '会员中心首页' },
        { path: '/login', status: 200, note: '登录页' },
        { path: '/account', status: 302, note: '登录后可见' },
        { path: '/api/v1/orders/1001', status: 302, note: '订单 API' },
        { path: '/api/v1/orders/1002', status: 302, note: '订单 API' }
      ]
    },
    debrief: {
      summary: '订单接口只校验了「是否登录」，没有校验「订单是否属于当前用户」。alice 的会话请求 1002 时，服务端按编号查询并直接返回 bob 的收货信息。',
      rootCause: '对象级授权缺失：SELECT * FROM orders WHERE id = ? 未追加 user_id 条件。',
      fix: '将查询绑定会话用户：WHERE id = ? AND user_id = ?；对不存在与无权限统一返回 404，避免枚举。导出、批量、文件下载接口需要同样检查。',
      tip: '测试时用两个自己可控的账号互访，证据只保留证明所需的最小字段。'
    }
  },
  {
    id: 'lab-logic',
    name: '价格参数的谎言',
    subtitle: '业务逻辑 · 服务端重算缺失',
    topic: '业务逻辑',
    difficulty: '进阶',
    minutes: 25,
    xp: 130,
    host: 'buy.haitun-mall.test',
    summary: '结算页把商品金额放在隐藏字段里一起提交。如果服务端照单全收，一块钱就能买下机械键盘。',
    brief: '商城新上线了直接结算功能。目标：证明结算接口信任客户端提交的金额，以异常低价完成下单并取得 flag。授权范围内，不要重复下单。',
    creds: '无需登录即可结算。结算页 /checkout?sku=HX-27，接口 POST /api/v1/checkout。',
    objectives: [
      { id: 'o1', text: '打开结算页，找出客户端提交的金额字段' },
      { id: 'o2', text: '用终端构造异常金额的结算请求' },
      { id: 'o3', text: '在成功响应中取得 flag 并提交' }
    ],
    hints: [
      '在结算页按「查看源码」或直接 curl 页面，注意隐藏字段 price。',
      '接口接受 JSON：{"sku":"HX-27","qty":1,"price":0.01}。',
      '服务端会校验库存但不校价。金额低于 1 元即可获得 flag，不要重复刷单。'
    ],
    flag: 'flag{price_tampered_0_01}',
    target: {
      kind: 'logic',
      host: 'buy.haitun-mall.test',
      tech: ['Caddy 2.7', 'Express 4.18.2', 'Redis 7.2'],
      endpoints: [
        { path: '/', status: 200, note: '商城首页' },
        { path: '/checkout?sku=HX-27', status: 200, note: '结算页' },
        { path: '/api/v1/product/HX-27', status: 200, note: '商品信息' },
        { path: '/api/v1/checkout', status: 405, note: '仅接受 POST' }
      ]
    },
    debrief: {
      summary: '结算接口以客户端传来的 price 字段为准，服务端没有按 SKU 重新查询价格。修改请求后以 0.01 元完成下单，并触发了风控提示中的 flag。',
      rootCause: '业务参数信任客户端：total = req.body.price * qty。',
      fix: '价格、折扣、运费一律由服务端根据 SKU 与活动规则重新计算；订单金额做正数、范围与库存校验；支付回调验签，保证金额一致性。',
      tip: '逻辑漏洞报告要写清业务影响（资损）与复现的最小请求参数。'
    }
  },
  {
    id: 'lab-crypto',
    name: '被编码的凭证',
    subtitle: '密码学 · 编码不等于加密',
    topic: '密码学',
    difficulty: '入门',
    minutes: 20,
    xp: 110,
    host: 'vault.haitun-mall.test',
    summary: '财务报表接口用一个 Base64 字符串当权限令牌。它把「编码」当成了「加密」：解码、改动、再编码，门就开了。',
    brief: '你受海豚商城财务团队委托，检查报表导出接口的访问控制。前端把 user=alice&role=guest 编码成 Base64 作为 token 提交。目标：证明 token 可被篡改，导出管理员报表并取得 flag。',
    creds: '无需登录。入口 /vault，接口 POST /api/v1/export（JSON：{"token":"..."}）。',
    objectives: [
      { id: 'o1', text: '打开 /vault，复制页面生成的 token' },
      { id: 'o2', text: '在侧栏解码工具箱中还原 token 内容并修改 role' },
      { id: 'o3', text: '提交篡改后的 token，取得管理员导出结果中的 flag' }
    ],
    hints: [
      'token 只含 A-Z a-z 0-9 + / =，这是 Base64 的典型特征；用侧栏「解码工具箱」还原它。',
      '解码后应看到 user=alice&role=guest。把 role=guest 改成 role=admin，保持格式不变。',
      '把改好的内容重新做 Base64 编码，粘贴回 /vault 页面的 token 输入框后点「导出报表」。'
    ],
    flag: 'flag{base64_is_not_encryption}',
    target: {
      kind: 'crypto',
      host: 'vault.haitun-mall.test',
      tech: ['nginx/1.25.3', 'Express 4.18.2', 'Base64 token'],
      endpoints: [
        { path: '/', status: 302, note: '跳转 /vault' },
        { path: '/vault', status: 200, note: '报表导出台' },
        { path: '/api/v1/export', status: 405, note: '仅接受 POST' },
        { path: '/api/v1/health', status: 200, note: '健康检查' }
      ]
    },
    debrief: {
      summary: '导出接口把 Base64 编码的 token 直接当作授权凭证，解码后信任其中的 role 字段。攻击者只需解码、修改、重新编码，即可获得管理员导出权限。',
      rootCause: '编码被误当作加密：token = Base64("user=alice&role=guest")，服务端解码后直接使用 role。',
      fix: '不要在客户端生成或携带权限字段。使用服务端签名的会话或 JWT（校验签名与过期时间），并在服务端按数据库中的角色做授权判断；Base64 只能用于编码，不能提供任何机密性或完整性。',
      tip: '报告里写清「可篡改的权限字段」与「缺失的完整性校验」，这比只写「存在越权」更有说服力。'
    }
  }
];


export const labIds = new Set(labs.map((l) => l.id));
