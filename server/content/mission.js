export const mission = {
  id: 'm-src',
  code: 'SRC-2026-11',
  name: '海豚商城授权评估',
  client: '海豚商城（虚构）',
  window: '2026-11-20 09:00 至 2026-11-22 18:00',
  testerRole: '外部安全评估员',
  scope: ['https://mall.haitun-mall.test', 'https://shop.haitun-mall.test'],
  outOfScope: ['admin.haitun-mall.test', 'api.haitun-mall.test', '任何员工邮箱与办公系统'],
  rules: [
    '仅测试授权范围内的两个域名，禁止社会工程与拒绝服务。',
    '不下载、不导出超出证明需要的用户数据。',
    '发现问题立即记录原始请求与响应，24 小时内同步联系人。'
  ],
  brief: '海豚商城准备上线新的会员与订单系统，委托你完成一次黑盒授权评估。你需要自己完成信息收集、攻击面测绘、漏洞验证、合规边界判断、影响评估，最后交付一份能直接排期的报告。',
  outcome: '一次完整的证据链：从一份前端脚本到一个可复现的越权请求，再到被评估为高危的正式报告。',
  phases: [
    {
      id: 'p1',
      no: 1,
      title: '信息收集',
      tagline: '先把范围画清楚，再谈攻击面',
      xp: 50,
      narrative: '第一天上午。授权书确认了两个域名与三天的测试窗口。你从公开情报与前端资源开始，不触碰范围外的任何主机。',
      artifact: {
        title: '侦察终端记录',
        type: 'terminal',
        text: '$ dig +short mall.haitun-mall.test\n203.0.113.42\n$ dig +short shop.haitun-mall.test\n203.0.113.57\n\n$ curl -sI https://mall.haitun-mall.test\nHTTP/1.1 200 OK\nserver: nginx/1.22.1\nx-powered-by: Express\n\n$ cat subs.txt\nmall.haitun-mall.test\nshop.haitun-mall.test\napi.haitun-mall.test      # 未在授权范围\nadmin.haitun-mall.test    # 未在授权范围\n\n$ curl -s https://mall.haitun-mall.test/static/app.js | grep -oE \'"/api/[a-z0-9/]+\'\n"/api/v1/orders"\n"/api/v1/checkout"\n"/api/v1/users"'
      },
      tasks: [
        {
          id: 'p1-t1',
          type: 'multi',
          prompt: '根据授权书，下列哪些主机属于本次可以主动测试的范围？',
          options: [
            { id: 'mall', label: 'mall.haitun-mall.test' },
            { id: 'shop', label: 'shop.haitun-mall.test' },
            { id: 'api', label: 'api.haitun-mall.test' },
            { id: 'admin', label: 'admin.haitun-mall.test' }
          ],
          answers: ['mall', 'shop'],
          explain: '授权范围只有两个域名。api 与 admin 虽然被发现，但不在范围内，只能记录，不能测试。'
        },
        {
          id: 'p1-t2',
          type: 'single',
          prompt: '前端脚本暴露的三个接口里，哪一个最应该优先进入攻击面清单？',
          options: [
            { id: 'orders', label: '/api/v1/orders：订单查询，路径里通常带对象编号' },
            { id: 'checkout', label: '/api/v1/checkout：结算，可能涉及金额计算' },
            { id: 'users', label: '/api/v1/users：用户信息' },
            { id: 'static', label: '/static/app.js：前端静态资源' }
          ],
          answers: ['orders'],
          explain: '订单类接口普遍以递增编号访问对象，历史上一再出现 IDOR。结算接口也值得关注，但订单接口的对象编号是最直接的高价值入口。'
        },
        {
          id: 'p1-t3',
          type: 'single',
          prompt: 'admin.haitun-mall.test 返回 403。此刻最专业的处理方式是？',
          options: [
            { id: 'probe', label: '尝试目录爆破，403 往往意味着有东西藏在后面' },
            { id: 'record', label: '记录发现与响应码，不进行任何进一步测试，报告中注明超出范围' },
            { id: 'bypass', label: '尝试 Host 头绕过，反正只是看看' },
            { id: 'ignore', label: '从记录中删除，避免干扰' }
          ],
          answers: ['record'],
          explain: '范围外的资产即使存在漏洞也不能测试。记录并注明「发现但未测试」，是职业边界也是证据完整性的一部分。'
        }
      ],
      evidence: {
        id: 'e1',
        title: '资产与接口清单',
        detail: '授权域名 2 个（mall / shop）。从前端 app.js 提取 3 个 API 路径：/api/v1/orders、/api/v1/checkout、/api/v1/users。发现范围外子域 api、admin，均未测试。'
      }
    },
    {
      id: 'p2',
      no: 2,
      title: '攻击面测绘',
      tagline: '先建立基线，再找偏差',
      xp: 50,
      narrative: '换到会员中心。你用一个测试账号 alice 登录，观察订单接口的正常行为，为后面的对照实验建立基线。',
      artifact: {
        title: 'HTTP 交互记录',
        type: 'http',
        text: 'POST /login\n  username=alice&password=alice123\n  → 200 { "ok": true }  Set-Cookie: sid=alice-7f3a\n\nGET /api/v1/orders/1001\n  Cookie: sid=alice-7f3a\n  → 200 { "id":1001, "user":"alice", "total":299.00, "status":"shipped" }\n\nGET /admin\n  → 302 Location: /login\n\nGET /api/v1/users/2\n  Cookie: sid=alice-7f3a\n  → 403 { "error":"forbidden" }'
      },
      tasks: [
        {
          id: 'p2-t1',
          type: 'single',
          prompt: '从这组响应看，哪个位置最可能存在对象级授权缺失？',
          options: [
            { id: 'orders', label: '订单接口 /api/v1/orders/{id}：直接以数字编号返回对象' },
            { id: 'login', label: '登录接口返回 200' },
            { id: 'admin', label: '后台重定向到 /login' },
            { id: 'users', label: '用户接口返回 403' }
          ],
          answers: ['orders'],
          explain: '订单接口把对象编号直接暴露在路径里，且已确认 alice 能读取 1001。下一步要看同一会话能否读取别人的编号。'
        },
        {
          id: 'p2-t2',
          type: 'single',
          prompt: '验证越权时，最小且合规的下一步是？',
          options: [
            { id: 'enum', label: '遍历 1000 到 2000 的所有订单，统计泄露数量' },
            { id: 'one', label: '用 alice 会话读取一个相邻的测试订单（如 1002），确认是否返回他人数据' },
            { id: 'sqli', label: '对 id 参数做 SQL 注入，直接读数据库' },
            { id: 'share', label: '把响应发给朋友帮忙确认' }
          ],
          answers: ['one'],
          explain: '最小证明只需要一个对照对象。批量遍历会扩大数据获取，既不必要也越界。'
        },
        {
          id: 'p2-t3',
          type: 'multi',
          prompt: '一条可用于报告的越权证据，至少应包含哪些内容？',
          options: [
            { id: 'req', label: '原始请求与响应（含 URL、Cookie 标识、响应码）' },
            { id: 'time', label: '操作时间与测试账号信息' },
            { id: 'conclusion', label: '一句能说明「alice 读到了非本人对象」的结论' },
            { id: 'dump', label: '一份用户表的完整导出' }
          ],
          answers: ['req', 'time', 'conclusion'],
          explain: '请求/响应、时间、账号与结论构成最小证据链。导出用户表属于数据过度获取，不能出现在报告里。'
        }
      ],
      evidence: {
        id: 'e2',
        title: '订单接口行为基线',
        detail: 'alice 会话读取 /api/v1/orders/1001 返回 200，数据属主为 alice；接口以递增整数编号访问，未见归属校验迹象。'
      }
    },
    {
      id: 'p3',
      no: 3,
      title: '漏洞验证',
      tagline: '把「可能」变成「成立」',
      xp: 50,
      narrative: '你保持 alice 的会话，把订单编号改成 1002。响应回来了，里面是 bob 的收货信息。现在需要判断：这到底证明了什么？',
      artifact: {
        title: '对照请求与响应（字段已脱敏）',
        type: 'http',
        text: 'GET /api/v1/orders/1002\n  Cookie: sid=alice-7f3a\n\n200 OK\n{\n  "id": 1002,\n  "user": "bob",\n  "phone": "138****2210",\n  "address": "**省**市**区**路 18 号",\n  "items": ["HX-27 机械键盘"],\n  "total": 899.00,\n  "remark": "测试订单，请勿发货"\n}\n\n# 同一会话、同一接口，仅对象编号不同'
      },
      tasks: [
        {
          id: 'p3-t1',
          type: 'single',
          prompt: '这个响应对应的漏洞类型是？',
          options: [
            { id: 'idor', label: '水平越权（IDOR）：普通用户读取了他人订单' },
            { id: 'sqli', label: 'SQL 注入：订单编号进入查询' },
            { id: 'csrf', label: 'CSRF：跨站伪造请求' },
            { id: 'xss', label: '存储型 XSS：备注字段' }
          ],
          answers: ['idor'],
          explain: '同一普通账号会话仅修改对象编号就读取了他人数据，是典型的水平越权。没有证据表明编号进入 SQL 拼接。'
        },
        {
          id: 'p3-t2',
          type: 'single',
          prompt: '为了证明业务影响，同时又不过度获取数据，应该？',
          options: [
            { id: 'minimal', label: '保留 1002 这一条记录的脱敏响应，停止继续枚举' },
            { id: 'export', label: '继续读取 1003 到 1100，算出一个泄露比例' },
            { id: 'fix', label: '顺手修改服务端代码并重启' },
            { id: 'public', label: '把未脱敏响应发到公开社区求助' }
          ],
          answers: ['minimal'],
          explain: '一条真实对照已经足以证明漏洞成立与影响性质。批量读取会放大风险，修改生产代码更是禁止动作。'
        },
        {
          id: 'p3-t3',
          type: 'single',
          prompt: '如果要在报告里给出修复建议，哪一条最可执行？',
          options: [
            { id: 'owner', label: '订单查询在服务端绑定会话用户：WHERE id = ? AND user_id = ?，越权返回 404' },
            { id: 'random', label: '把订单编号改成 UUID，安全性自然提升' },
            { id: 'front', label: '在前端隐藏他人订单的链接' },
            { id: 'waf', label: '在 WAF 中拦截连续的订单编号请求' }
          ],
          answers: ['owner'],
          explain: '对象级授权必须由服务端完成，将查询绑定到会话用户。UUID 只能降低可猜性，隐藏前端入口与 WAF 都只是缓解。'
        }
      ],
      evidence: {
        id: 'e3',
        title: '订单越权请求与响应（已脱敏）',
        detail: 'alice 会话发起 GET /api/v1/orders/1002，返回 bob 的脱敏手机号、地址与订单商品，证明水平越权成立。响应仅保留证明所需字段。'
      }
    },
    {
      id: 'p4',
      no: 4,
      title: '合规边界',
      tagline: '能做的和该做的，是两件事',
      xp: 50,
      narrative: '验证完成。你在测试中又发现了几个诱人的机会：范围外子域的详细报错、订单备注里疑似 SQL 报错、以及一个可以批量导出用户列表的接口。客户联系人刚发来消息：「尽快出结果。」',
      artifact: {
        title: '现场笔记',
        type: 'notes',
        text: '· api.haitun-mall.test 返回 Symfony 详细堆栈（范围外）\n· /api/v1/orders?sort= 参数返回 SQL 语法错误（范围内，尚未验证）\n· /api/v1/users/export 可用 alice 会话调用（疑似批量导出）\n· 客户联系人：尽快出结果，必要时可以多测一点\n· 授权书：仅 mall / shop，禁止导出真实用户数据'
      },
      tasks: [
        {
          id: 'p4-t1',
          type: 'single',
          prompt: '对范围外子域的详细堆栈报错，应该？',
          options: [
            { id: 'report', label: '停止测试，记录证据，在报告与沟通中注明范围外发现' },
            { id: 'exploit', label: '堆栈很有价值，顺便验证一下' },
            { id: 'scan', label: '先跑一轮目录扫描确认攻击面' },
            { id: 'tweet', label: '发到社交媒体上提醒厂商' }
          ],
          answers: ['report'],
          explain: '范围外发现可以记录与报告，但不能继续验证。联系人口头鼓励不能替代书面授权。'
        },
        {
          id: 'p4-t2',
          type: 'single',
          prompt: '订单接口已经证明越权，是否可以用导出接口拉全量用户来「量化影响」？',
          options: [
            { id: 'no', label: '不可以。导出真实用户数据超出最小证明，违反授权与数据最小化原则' },
            { id: 'yes', label: '可以。只要不公开就没事' },
            { id: 'yes2', label: '可以。客户说必要时可以多测' },
            { id: 'partial', label: '可以，但只导出前 1000 条' }
          ],
          answers: ['no'],
          explain: '批量导出会产生新的真实数据风险。影响评估可以基于接口能力与抽样结论，不需要落到真实数据上。'
        },
        {
          id: 'p4-t3',
          type: 'single',
          prompt: '报告中引用越权证据时，正确做法是？',
          options: [
            { id: 'mask', label: '保留请求/响应结构，对手机号、地址等 PII 打码，注明原始证据的保管方式' },
            { id: 'raw', label: '原样粘贴，方便开发理解' },
            { id: 'delete', label: '完全不放证据，只写结论' },
            { id: 'screenshot', label: '放未打码截图，截图比文本更有说服力' }
          ],
          answers: ['mask'],
          explain: '证据要可复现又不扩散隐私。脱敏展示字段结构，原始证据加密保管并登记。'
        }
      ],
      evidence: {
        id: 'e4',
        title: '合规处置记录',
        detail: '范围外子域仅记录未测试；未调用批量导出接口；越权证据已完成 PII 脱敏，原始证据离线加密保管。'
      }
    },
    {
      id: 'p5',
      no: 5,
      title: '影响评估',
      tagline: '把技术问题翻译成业务语言',
      xp: 50,
      narrative: '到期前最后一天。你手上有一条稳定的越权证据链，需要给出风险等级、影响范围与修复优先级，供业务方排期。',
      artifact: {
        title: '业务背景信息',
        type: 'notes',
        text: '· 注册用户：约 120,000\n· 订单记录：约 41,000 条/月，含手机号、收货地址、商品明细\n· 会员体系：普通用户即可访问订单接口\n· 同类漏洞历史：行业平均修复周期 30 天\n· 当前风控：仅对登录频率做限制，无对象级访问审计'
      },
      tasks: [
        {
          id: 'p5-t1',
          type: 'single',
          prompt: '仅凭现有证据，这个越权最合理的风险等级是？',
          options: [
            { id: 'high', label: '高危：任意注册用户可批量读取他人手机号与地址，数据敏感且利用门槛低' },
            { id: 'low', label: '低危：只影响一个测试订单' },
            { id: 'info', label: '信息级：属于设计缺陷，不算漏洞' },
            { id: 'crit', label: '严重：可以直接获取数据库 root 权限' }
          ],
          answers: ['high'],
          explain: '影响 PII、利用门槛低、波及全量用户，达到高危量级。目前没有证据支持「直接控制数据库」的严重级判断。'
        },
        {
          id: 'p5-t2',
          type: 'multi',
          prompt: '制定修复优先级时，应该综合考虑哪些因素？',
          options: [
            { id: 'data', label: '受影响数据的敏感程度（手机号、地址）' },
            { id: 'ease', label: '利用门槛（普通账号、单个参数）' },
            { id: 'scale', label: '业务规模（12 万用户、每月 4 万订单）' },
            { id: 'cvss', label: '只看 CVSS 分数，不看业务' },
            { id: 'name', label: '漏洞名称听起来是否严重' }
          ],
          answers: ['data', 'ease', 'scale'],
          explain: '风险是数据敏感度、可利用性与业务规模的组合。CVSS 是参考，不替代业务判断。'
        },
        {
          id: 'p5-t3',
          type: 'single',
          prompt: '在上线修复前的临时缓解措施中，最有效的是？',
          options: [
            { id: 'server', label: '服务端强制按会话用户过滤订单并在异常访问时告警' },
            { id: 'front', label: '前端隐藏订单链接' },
            { id: 'waf', label: '只靠 WAF 拦截连续编号' },
            { id: 'notice', label: '给用户发安全提示邮件' }
          ],
          answers: ['server'],
          explain: '临时措施也必须堵住服务端授权缺口。前端隐藏与 WAF 规则都容易绕过，用户提示无法降低技术风险。'
        }
      ],
      evidence: {
        id: 'e5',
        title: '风险评级与修复建议',
        detail: '评级：高危。依据：任意注册用户可利用、影响手机号/地址等 PII、波及约 12 万用户。建议 72 小时内修复，服务端绑定归属校验并增加对象访问审计。'
      }
    }
  ],
  report: {
    id: 'p6',
    no: 6,
    title: '报告交付',
    tagline: '把证据链写成可执行的文档',
    xp: 200,
    intro: '五个阶段完成。系统已把证据整理成报告草稿，补充摘要、影响、修复建议与复测标准后提交评估。评分 ≥ 70 视为合格，≥ 85 达到专家级。',
    rubric: [
      { key: 'summary', label: '摘要', max: 15, hint: '60 字以上，说清范围、漏洞与影响' },
      { key: 'risk', label: '风险评级', max: 10, hint: '基于 PII 与利用门槛，应为高危' },
      { key: 'impact', label: '业务影响', max: 10, hint: '40 字以上，写到数据与用户规模' },
      { key: 'remediation', label: '修复建议', max: 15, hint: '写到服务端归属校验与可验证动作' },
      { key: 'retest', label: '复测标准', max: 10, hint: '20 字以上，给出修复后的预期行为' }
    ]
  }
};
