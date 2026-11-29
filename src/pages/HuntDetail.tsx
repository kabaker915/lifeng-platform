import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lightbulb, Loader2, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { HuntDetail as HuntDetailType, Stats } from '../lib/types';
import { ToolRail } from '../components/ToolRail';
import { ErrorState, Loading, Tag } from '../components/ui';

interface HuntResult {
  lineOk: boolean;
  vectorOk: boolean;
  fixOk: boolean;
  all: boolean;
  xpEarned: number;
  already: boolean;
  reveal: HuntDetailType['reveal'] | null;
  stats?: Stats;
}

const NEXT: Record<string, string> = {
  'h-sqli-line': 'h-traversal',
  'h-traversal': 'h-lfi',
  'h-lfi': 'h-ssrf',
  'h-ssrf': 'h-cmdi',
  'h-cmdi': 'h-jwt-decode',
  'h-jwt-decode': 'h-sqli-line',
};

export function HuntDetail() {
  const { id } = useParams();
  const { setStats } = useAuth();
  const { push } = useToast();
  const [hunt, setHunt] = useState<HuntDetailType | null>(null);
  const [error, setError] = useState('');
  const [lines, setLines] = useState<number[]>([]);
  const [vector, setVector] = useState('');
  const [fix, setFix] = useState('');
  const [result, setResult] = useState<HuntResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    setHunt(null);
    setError('');
    setLines([]);
    setVector('');
    setFix('');
    setResult(null);
    setHintOpen(false);
    api<HuntDetailType>(`/hunts/${id}`)
      .then((d) => {
        if (!alive) return;
        setHunt(d);
        if (d.done && d.reveal) {
          setLines(d.reveal.vulnLines);
          setResult({
            lineOk: true, vectorOk: true, fixOk: true, all: true,
            xpEarned: 0, already: true, reveal: d.reveal,
          });
        }
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  const toggleLine = (line: number) => {
    if (result?.all) return;
    setLines((prev) => (prev.includes(line) ? prev.filter((n) => n !== line) : [...prev, line].sort((a, b) => a - b)));
    setResult(null);
  };

  const submit = async () => {
    if (!hunt || busy) return;
    if (!lines.length || !vector || !fix) {
      push('定位行、利用路径与修复方案都需要选择', 'info');
      return;
    }
    setBusy(true);
    try {
      const res = await api<HuntResult>(`/hunts/${hunt.id}/submit`, { body: { lines, vector, fix } });
      setResult(res);
      if (res.stats) setStats(res.stats);
      if (res.all) {
        setHunt({
          ...hunt,
          done: true,
          reveal: res.reveal || undefined,
        });
        push(res.already ? '已通过，本挑战之前已完成' : `判定全部正确 · +${res.xpEarned} XP`, 'success');
      } else {
        push('还有判断不正确，按提示再试一次', 'error');
      }
    } catch (e) {
      push(e instanceof Error ? e.message : '提交失败', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div>
        <Link to="/hunt" className="back-link"><ArrowLeft size={15} /> 漏洞猎场</Link>
        <ErrorState message={error} />
      </div>
    );
  }

  if (!hunt) {
    return (
      <div>
        <Link to="/hunt" className="back-link"><ArrowLeft size={15} /> 漏洞猎场</Link>
        <Loading label="载入挑战" />
      </div>
    );
  }

  const reveal = result?.reveal || hunt.reveal;
  const solved = result?.all || hunt.done;

  return (
    <div className="hunt-detail">
      <Link to="/hunt" className="back-link"><ArrowLeft size={15} /> 漏洞猎场</Link>

      <header className="page-head hunt-head">
        <div className="page-head-main">
          <div className="lab-title-row">
            <h1 className="page-title">{hunt.title}</h1>
            <Tag tone="amber">{hunt.lang}</Tag>
            {solved && <Tag tone="green"><CheckCircle2 size={11} /> 已通过</Tag>}
          </div>
          <p className="page-sub">{hunt.cwe} · {hunt.difficulty} · {hunt.minutes} 分钟 · 完成 +{hunt.xp} XP</p>
        </div>
        <div className="page-actions">
          <span className="mono hunt-file">{hunt.file}</span>
        </div>
      </header>

      <p className="hunt-detail-intro">{hunt.intro}</p>

      <div className="hunt-layout">
        <div className="hunt-code-col">
          <div className="code-viewer">
            <div className="code-viewer-head">
              <span className="mono">{hunt.file}</span>
              <span className="mono">点击行号选择 · 已选 {lines.length} 行</span>
            </div>
            <div className="code-lines">
              {hunt.code.map((code, i) => {
                const lineNo = i + 1;
                const selected = lines.includes(lineNo);
                const isVuln = !!reveal && reveal.vulnLines.includes(lineNo);
                return (
                  <button
                    type="button"
                    key={lineNo}
                    className={`code-line ${selected ? 'is-selected' : ''} ${isVuln ? 'is-vuln' : ''}`}
                    onClick={() => toggleLine(lineNo)}
                    aria-pressed={selected}
                    aria-label={`第 ${lineNo} 行${selected ? '，已选择' : ''}`}
                  >
                    <span className="code-line-no mono">{lineNo}</span>
                    <span className="code-line-text">{code || ' '}</span>
                    {isVuln && <span className="code-vuln-badge">漏洞行</span>}
                    {selected && !isVuln && <Check size={12} className="code-line-check" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hunt-hint-box">
            <button type="button" className="hunt-hint-toggle" onClick={() => setHintOpen((v) => !v)}>
              <Lightbulb size={14} />
              {hintOpen ? '收起提示' : '看一条提示'}
            </button>
            {hintOpen && <p>{hunt.hint}</p>}
          </div>

          <div className="hunt-audit-rail">
            <ToolRail topic="code" hint="先找 sink（危险函数），再追 source（输入来源），最后判断攻击者能否从外部到达。" />
          </div>

          {reveal && (
            <section className="hunt-reveal">
              <div className="hunt-reveal-head">
                <span className="mono-label">复盘</span>
                <Tag tone="green">判定完成</Tag>
              </div>
              <div className="hunt-reveal-block">
                <h3>根因</h3>
                <p>{reveal.explain.root}</p>
              </div>
              <div className="hunt-reveal-block">
                <h3>利用</h3>
                <p>{reveal.explain.exploit}</p>
              </div>
              <div className="hunt-reveal-block">
                <h3>修复</h3>
                <p>{reveal.explain.fix}</p>
              </div>
              <div className="hunt-safe">
                <span className="mono-label">安全写法</span>
                <pre>{reveal.safeSnippet}</pre>
              </div>
              <div className="hunt-reveal-actions">
                <Link className="btn btn-secondary btn-sm" to="/hunt">返回猎场</Link>
                <Link className="btn btn-primary btn-sm" to={`/hunt/${NEXT[hunt.id]}`}>
                  下一个挑战
                  <ArrowRight size={14} />
                </Link>
              </div>
            </section>
          )}
        </div>

        <aside className="hunt-panel">
          {solved ? (
            <div className="hunt-solved">
              <CheckCircle2 size={26} />
              <h2>挑战已通过</h2>
              <p>定位、利用路径与修复三项均判定正确。复盘内容已展开在左侧。</p>
              <div className="hunt-solved-checks">
                <span><Check size={12} /> 定位正确</span>
                <span><Check size={12} /> 路径正确</span>
                <span><Check size={12} /> 修复正确</span>
              </div>
              <Link className="btn btn-secondary btn-sm" to={`/hunt/${NEXT[hunt.id]}`}>
                下一题
                <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <>
              <div className={`hunt-step ${result?.lineOk ? 'is-ok' : result ? 'is-bad' : ''}`}>
                <div className="hunt-step-head">
                  <span className="hunt-step-no mono">01</span>
                  <h3>定位漏洞行</h3>
                  {result && (result.lineOk ? <CheckCircle2 size={14} className="ok" /> : <XCircle size={14} className="bad" />)}
                </div>
                <p className="hunt-step-copy">选择真正让漏洞成立的那一行，可多选。</p>
                <div className="hunt-selected">
                  已选 {lines.length} 行
                  {lines.length > 0 && (
                    <button type="button" onClick={() => { setLines([]); setResult(null); }}>清除</button>
                  )}
                </div>
              </div>

              <div className={`hunt-step ${result?.vectorOk ? 'is-ok' : result ? 'is-bad' : ''}`}>
                <div className="hunt-step-head">
                  <span className="hunt-step-no mono">02</span>
                  <h3>利用路径</h3>
                  {result && (result.vectorOk ? <CheckCircle2 size={14} className="ok" /> : <XCircle size={14} className="bad" />)}
                </div>
                <div className="hunt-options">
                  {hunt.vectors.map((v) => (
                    <label key={v.id} className={`hunt-radio ${vector === v.id ? 'is-active' : ''}`}>
                      <input
                        type="radio"
                        name="vector"
                        value={v.id}
                        checked={vector === v.id}
                        onChange={() => { setVector(v.id); setResult(null); }}
                      />
                      <span className="radio-dot" />
                      <span>{v.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className={`hunt-step ${result?.fixOk ? 'is-ok' : result ? 'is-bad' : ''}`}>
                <div className="hunt-step-head">
                  <span className="hunt-step-no mono">03</span>
                  <h3>修复方案</h3>
                  {result && (result.fixOk ? <CheckCircle2 size={14} className="ok" /> : <XCircle size={14} className="bad" />)}
                </div>
                <div className="hunt-options">
                  {hunt.fixes.map((f) => (
                    <label key={f.id} className={`hunt-radio ${fix === f.id ? 'is-active' : ''}`}>
                      <input
                        type="radio"
                        name="fix"
                        value={f.id}
                        checked={fix === f.id}
                        onChange={() => { setFix(f.id); setResult(null); }}
                      />
                      <span className="radio-dot" />
                      <span>{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {result && !result.all && (
                <p className="hunt-partial">
                  还有 {[!result.lineOk && '定位', !result.vectorOk && '路径', !result.fixOk && '修复'].filter(Boolean).join('、')} 不正确，调整后再提交。
                </p>
              )}

              <p className={`hunt-requirements ${lines.length && vector && fix ? 'is-ready' : ''}`}>
                {lines.length && vector && fix
                  ? '三项已齐全，可以提交。'
                  : `还需选择：${[!lines.length && '漏洞行', !vector && '利用路径', !fix && '修复方案'].filter(Boolean).join('、')}`}
              </p>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={submit}
                disabled={busy || !lines.length || !vector || !fix}
              >
                {busy ? <Loader2 size={14} className="spin" /> : null}
                提交判定
              </button>
              <p className="hunt-panel-note">三项全部正确才算通过，服务端记录最高成绩。</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
