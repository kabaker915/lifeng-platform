import { useEffect, useMemo, useRef, useState } from 'react';
import { Braces, Copy, KeyRound, ListTree, Radio, RefreshCw, Wrench } from 'lucide-react';
import type { LabEngine, TrafficEntry } from '../lib/labEngine';

export type RailTopic =
  | 'sqli' | 'idor' | 'logic' | 'crypto'
  | 'basics' | 'web' | 'code' | 'intranet' | 'ops' | 'cloud' | 'compliance';

const RAIL_TOPIC_SET = new Set<string>(['basics', 'web', 'crypto', 'code', 'intranet', 'ops', 'cloud', 'compliance']);

export const toRailTopic = (key: string): RailTopic =>
  (RAIL_TOPIC_SET.has(key) ? key as RailTopic : 'web');

interface ToolRailProps {
  topic: RailTopic;
  engine?: LabEngine;
  hint?: string;
  title?: string;
}

const REFERENCE: Record<RailTopic, { title: string; items: string[] }> = {
  sqli: {
    title: '注入速查',
    items: [
      '判断顺序：单引号报错 → 布尔条件差异 → 时间延迟。',
      '最小证明：读 version() 或当前库名即可，不导出业务数据。',
      "常见形态：admin'-- 、' OR '1'='1 、条件式 SLEEP(1)。",
      '根治只有参数化查询；过滤与 WAF 只能增加绕过成本。',
    ],
  },
  idor: {
    title: '越权速查',
    items: [
      '双账号对照：同权限账号互访对方对象编号。',
      '水平越权看对象归属，垂直越权看角色能力。',
      '修复要绑定会话用户：WHERE id = ? AND user_id = ?。',
      '证据只保留证明所需的最小字段，不导出真实个人信息。',
    ],
  },
  logic: {
    title: '逻辑漏洞速查',
    items: [
      '找客户端可控字段：价格、数量、折扣、运费、状态。',
      '服务端必须按 SKU 与规则重算，不能信任提交值。',
      '关注负数、零元、整数溢出、重复提交与并发。',
      '报告写清业务影响（资损/越权）与最小复现请求。',
    ],
  },
  crypto: {
    title: '密码学速查',
    items: [
      '编码 ≠ 加密：Base64/Hex/URL 编码任何人都能还原。',
      'Base64 特征：只含 A-Z a-z 0-9 + / =，长度常为 4 的倍数。',
      'JWT 三段用点分隔；只解码不验签 = 可任意伪造。',
      '哈希不可逆，用于完整性；口令要用加盐慢哈希存储。',
    ],
  },
  basics: {
    title: '基础速查',
    items: [
      '401 未认证；403 已认证但无权限；302 常用于登录跳转。',
      'HttpOnly 阻止脚本读取 Cookie，但不阻止请求携带。',
      '同源 = 协议 + 主机 + 端口，路径不参与判断。',
      'HTTPS 保护传输层，不修复应用层漏洞。',
    ],
  },
  web: {
    title: 'Web 漏洞速查',
    items: [
      '注入：数据被当成代码，参数化是唯一根治。',
      '越权：认证回答「你是谁」，授权回答「你能看什么」。',
      'XSS：CSP 与输出编码双管齐下，HttpOnly 降低会话风险。',
      'SSRF：服务端替攻击者发请求，重点盯内网与元数据地址。',
      '上传：存储与解析分离，上传目录禁止执行脚本。',
    ],
  },
  code: {
    title: '代码审计速查',
    items: [
      '盯 sink：eval / exec / system / pickle / include / raw SQL。',
      '再追 source：参数是否来自请求、文件、环境变量。',
      '路径处理：拒绝绝对路径，realpath 后再校验目录前缀。',
      'JWT 只 decode 不 verify、反序列化不可信数据，都是高危。',
    ],
  },
  intranet: {
    title: '内网日志速查',
    items: [
      '4624 登录成功；类型 2 交互、3 网络、10 远程桌面。',
      '4625 登录失败；失败洪峰后紧跟 4624 要重点核查。',
      '4768 请求 TGT；4769 请求 TGS，异常 RC4 可能是 Kerberoasting。',
      '4672 分配特殊权限；结合账号与来源主机判断。',
      '未强制 SMB 签名时，NTLM Relay 风险显著上升。',
    ],
  },
  ops: {
    title: '应急响应速查',
    items: [
      '顺序：准备 → 识别 → 遏制 → 清除 → 恢复 → 复盘。',
      '先隔离与保全证据，再删除、重启或重装。',
      'Webshell 排查：访问日志与文件变更时间线交叉比对。',
      '证据计算哈希并记录保管链，保证可复现。',
    ],
  },
  cloud: {
    title: '云与容器速查',
    items: [
      '元数据服务 169.254.169.254 常是 SSRF 的高价值目标。',
      '公开存储桶可被任意列举与下载，先查策略再查内容。',
      '最小权限：限定动作与资源 ARN，优先临时凭据。',
      '挂载 docker.sock 等价把宿主机控制权交给容器。',
      'CloudTrail 类日志记录谁在何时调用了哪个 API。',
    ],
  },
  compliance: {
    title: '合规交付速查',
    items: [
      '动手前确认：资产范围、时间窗、禁止动作、联系人。',
      '测试数据最小化，PII 只取最小样本并脱敏。',
      '修复建议要写：改哪层、怎么改、如何验证。',
      '发现越界系统漏洞：停止操作，记录并第一时间报告。',
    ],
  },
};

const fmtTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleTimeString('zh-CN', { hour12: false });
  } catch {
    return '';
  }
};

const escapeShell = (text: string) => text.replace(/'/g, "'\\''");

const curlOf = (entry: TrafficEntry) => {
  const headerArgs = Object.entries(entry.requestHeaders)
    .map(([k, v]) => `-H '${escapeShell(`${k}: ${v}`)}'`)
    .join(' ');
  const dataArg = entry.requestBody ? `--data '${escapeShell(entry.requestBody)}'` : '';
  return ['curl', '-i', '-X', entry.method, `'${entry.url}'`, headerArgs, dataArg].filter(Boolean).join(' ');
};

const rawRequest = (entry: TrafficEntry) => {
  let target = entry.url;
  let host = '';
  try {
    const u = new URL(entry.url);
    target = u.pathname + u.search;
    host = u.host;
  } catch {
    // keep raw url
  }
  const headers = [`Host: ${host}`, ...Object.entries(entry.requestHeaders).map(([k, v]) => `${k}: ${v}`)];
  return `${entry.method} ${target} HTTP/1.1\n${headers.join('\n')}\n\n${entry.requestBody}`;
};

const rawResponse = (entry: TrafficEntry) => {
  const headers = Object.entries(entry.responseHeaders).map(([k, v]) => `${k}: ${v}`);
  const body = entry.responseBody.length > 5000
    ? `${entry.responseBody.slice(0, 5000)}\n…（已截断，共 ${entry.responseBody.length} 字符）`
    : entry.responseBody;
  return `HTTP/1.1 ${entry.status} ${entry.statusText}\n${headers.join('\n')}\n\n${body}`;
};

function CopyButton({ text, label = '复制' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      window.setTimeout(() => setDone(false), 1500);
    } catch {
      setDone(false);
    }
  };
  return (
    <button type="button" className="tool-copy" onClick={copy}>
      <Copy size={11} />
      {done ? '已复制' : label}
    </button>
  );
}

function PacketPanel({ engine }: { engine: LabEngine }) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const signature = useRef('');
  const [, setVersion] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = `${engine.traffic.length}:${engine.traffic[engine.traffic.length - 1]?.id ?? 0}`;
      if (next !== signature.current) {
        signature.current = next;
        setVersion((v) => v + 1);
      }
    }, 600);
    return () => window.clearInterval(timer);
  }, [engine]);

  const entries = useMemo(() => [...engine.traffic].reverse(), [engine, engine.traffic.length, selectedId]);
  const selected = entries.find((e) => e.id === selectedId) ?? entries[0];

  return (
    <div className="tool-panel">
      <div className="tool-capture-list" role="list">
        {entries.length === 0 && <p className="tool-empty">在目标站点或终端发出请求后，这里会自动记录。</p>}
        {entries.slice(0, 24).map((entry) => (
          <button
            type="button"
            key={entry.id}
            role="listitem"
            className={`tool-capture-item ${selected?.id === entry.id ? 'is-active' : ''}`}
            onClick={() => setSelectedId(entry.id)}
          >
            <span className={`tool-method mono ${entry.method === 'GET' ? 'is-get' : 'is-send'}`}>{entry.method}</span>
            <span className="tool-capture-path mono">{entry.url.replace(/^https?:\/\/[^/]+/, '')}</span>
            <span className={`tool-status mono ${entry.status >= 400 ? 'is-bad' : entry.status >= 300 ? 'is-mid' : ''}`}>{entry.status}</span>
            <span className="tool-capture-time mono">{fmtTime(entry.at)}</span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="tool-detail">
          <div className="tool-detail-head">
            <span className="mono-label">{selected.source === 'terminal' ? '终端请求' : '站点请求'}</span>
            <div className="tool-detail-actions">
              <CopyButton text={rawRequest(selected)} label="请求" />
              <CopyButton text={curlOf(selected)} label="curl" />
            </div>
          </div>
          <div className="tool-detail-block">
            <span className="mono-label">请求</span>
            <pre>{rawRequest(selected)}</pre>
          </div>
          <div className="tool-detail-block">
            <span className="mono-label">响应 · {selected.status}</span>
            <pre>{rawResponse(selected)}</pre>
          </div>
        </div>
      )}

      <div className="tool-foot-row">
        <span className="mono-label">{engine.traffic.length} 条记录</span>
        <button
          type="button"
          className="tool-copy"
          onClick={() => {
            engine.clearTraffic();
            signature.current = '';
            setSelectedId(null);
            setVersion((v) => v + 1);
          }}
        >
          <RefreshCw size={11} />
          清空
        </button>
      </div>
    </div>
  );
}

const b64Encode = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
};

const b64Decode = (text: string) => {
  const normalized = text.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8').decode(bytes);
};

const rot13 = (text: string) =>
  text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });

const caesar = (text: string, shift: number, encode: boolean) => {
  const n = ((encode ? shift : -shift) % 26 + 26) % 26;
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + n) % 26) + base);
  });
};

const hexDecode = (text: string) => {
  const hex = text.replace(/[^0-9a-f]/gi, '');
  if (hex.length % 2 !== 0) throw new Error('十六进制字符数必须是偶数');
  const pairs = hex.match(/.{2}/g) || [];
  const bytes = Uint8Array.from(pairs.map((p) => parseInt(p, 16)));
  return new TextDecoder('utf-8').decode(bytes);
};

const jwtPayload = (text: string) => {
  const part = text.trim().split('.')[1];
  if (!part) throw new Error('这不像一个 JWT（需要三段，用点分隔）');
  const json = b64Decode(part);
  return JSON.stringify(JSON.parse(json), null, 2);
};

function DecodeTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [shift, setShift] = useState('3');

  const run = (fn: (text: string) => string) => {
    setError('');
    if (!input.trim()) {
      setOutput('');
      return;
    }
    try {
      setOutput(fn(input));
    } catch (e) {
      setOutput('');
      setError(e instanceof Error ? e.message : '解码失败');
    }
  };

  const ops: { label: string; action: () => void }[] = [
    { label: 'Base64 解码', action: () => run(b64Decode) },
    { label: 'Base64 编码', action: () => run(b64Encode) },
    { label: 'URL 解码', action: () => run((t) => decodeURIComponent(t.trim())) },
    { label: 'URL 编码', action: () => run((t) => encodeURIComponent(t)) },
    { label: 'Hex 解码', action: () => run(hexDecode) },
    { label: 'ROT13', action: () => run(rot13) },
    { label: 'JWT Payload', action: () => run(jwtPayload) },
  ];

  return (
    <div className="tool-panel">
      <textarea
        className="tool-textarea"
        rows={3}
        placeholder="粘贴 token、编码串或 JWT…"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        spellCheck={false}
      />
      <div className="tool-ops">
        {ops.map((op) => (
          <button type="button" key={op.label} className="tool-op" onClick={op.action}>
            {op.label}
          </button>
        ))}
        <button type="button" className="tool-op" onClick={() => run((t) => caesar(t, Number(shift) || 0, true))}>
          凯撒右移
        </button>
        <button type="button" className="tool-op" onClick={() => run((t) => caesar(t, Number(shift) || 0, false))}>
          凯撒左移
        </button>
        <label className="tool-shift">
          位移
          <input value={shift} onChange={(e) => setShift(e.target.value)} inputMode="numeric" />
        </label>
      </div>
      {error && <p className="tool-error">{error}</p>}
      {output && (
        <div className="tool-output">
          <div className="tool-output-head">
            <span className="mono-label">结果</span>
            <CopyButton text={output} />
          </div>
          <pre>{output}</pre>
        </div>
      )}
    </div>
  );
}

function IdorHelper() {
  const [base, setBase] = useState('1001');
  const start = Number(base) || 1001;
  const ids = [start, start + 1, start + 2, start + 3];
  return (
    <div className="tool-panel">
      <label className="tool-field">
        起始对象编号
        <input value={base} onChange={(e) => setBase(e.target.value)} inputMode="numeric" />
      </label>
      <ul className="tool-url-list">
        {ids.map((id) => {
          const url = `https://shop.haitun-mall.test/api/v1/orders/${id}`;
          return (
            <li key={id}>
              <span className="mono">/api/v1/orders/{id}</span>
              <CopyButton text={url} />
            </li>
          );
        })}
      </ul>
      <ul className="tool-list">
        <li>用 alice 登录后访问自己的订单 1001。</li>
        <li>保持同一会话，把编号换成 1002，观察返回的 owner。</li>
        <li>证明越权即可，不要批量枚举或导出。</li>
      </ul>
    </div>
  );
}

function LogicHelper({ engine }: { engine: LabEngine }) {
  const [sku, setSku] = useState('HX-27');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('0.01');
  const body = JSON.stringify({ sku, qty: Number(qty) || 0, price: Number(price) || 0 });
  const host = engine.lab.host;
  const curl = `curl -i -X POST 'https://${host}/api/v1/checkout' -H 'Content-Type: application/json' --data '${body}'`;
  return (
    <div className="tool-panel">
      <div className="tool-grid">
        <label className="tool-field">
          SKU
          <input value={sku} onChange={(e) => setSku(e.target.value)} />
        </label>
        <label className="tool-field">
          数量
          <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" />
        </label>
        <label className="tool-field">
          金额
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" />
        </label>
      </div>
      <div className="tool-output">
        <div className="tool-output-head">
          <span className="mono-label">请求体</span>
          <CopyButton text={body} />
        </div>
        <pre>{body}</pre>
      </div>
      <div className="tool-output">
        <div className="tool-output-head">
          <span className="mono-label">curl</span>
          <CopyButton text={curl} />
        </div>
        <pre>{curl}</pre>
      </div>
      <p className="tool-empty">服务端若按提交金额扣款并返回 flag，说明它信任了客户端。</p>
    </div>
  );
}

function Reference({ topic }: { topic: RailTopic }) {
  const ref = REFERENCE[topic];
  return (
    <ul className="tool-list">
      {ref.items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function ToolRail({ topic, engine, hint, title }: ToolRailProps) {
  const ref = REFERENCE[topic];
  const toolMeta = (() => {
    if (!engine) return null;
    if (topic === 'sqli') return { label: '抓包 · 实时请求', icon: Radio, body: <PacketPanel engine={engine} /> };
    if (topic === 'crypto') return { label: '抓包 + 解码', icon: KeyRound, body: <><PacketPanel engine={engine} /><DecodeTool /></> };
    if (topic === 'idor') return { label: '对象枚举', icon: ListTree, body: <IdorHelper /> };
    if (topic === 'logic') return { label: '请求构造器', icon: Braces, body: <LogicHelper engine={engine} /> };
    return null;
  })();

  return (
    <>
      {toolMeta && (
        <section className="panel tool-card">
          <div className="tool-card-head">
            <span className="mono-label">
              <toolMeta.icon size={12} />
              {toolMeta.label}
            </span>
            <span className="mono">{title || '工具'}</span>
          </div>
          {toolMeta.body}
        </section>
      )}
      <section className="panel tool-card">
        <div className="tool-card-head">
          <span className="mono-label">
            <Wrench size={12} />
            {toolMeta ? '速查' : '答题工具'}
          </span>
          <span className="mono">{ref.title}</span>
        </div>
        <Reference topic={topic} />
      </section>
      {hint && (
        <section className="panel tool-card tool-hint">
          <span className="mono-label">提示</span>
          <p>{hint}</p>
        </section>
      )}
    </>
  );
}
