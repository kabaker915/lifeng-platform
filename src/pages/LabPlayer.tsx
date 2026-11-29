import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, RotateCcw, TerminalSquare } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { LabDetail, Stats } from '../lib/types';
import { LabEngine } from '../lib/labEngine';
import { TargetSite } from '../components/TargetSite';
import { Terminal } from '../components/Terminal';
import { ToolRail } from '../components/ToolRail';
import { ErrorState, Loading, Tag } from '../components/ui';

const RAIL_HINT: Record<string, string> = {
  sqli: '先在用户名里放一个单引号，再到抓包面板对比请求与响应；出现 SQL 报错说明输入进了语句。',
  idor: '保持 alice 的会话，把对象编号换成相邻值，对比返回的 owner 是否变化。',
  logic: '在抓包面板找到结算请求，用请求构造器把金额改成 0.01 再提交。',
  crypto: '把 token 粘进解码工具箱：先 Base64 解码，把 role 改成 admin，再编码回去。',
};

interface SubmitResponse {
  ok: boolean;
  message?: string;
  already?: boolean;
  debrief?: LabDetail['debrief'];
  xpEarned?: number;
  stats?: Stats;
}

export function LabPlayer() {
  const { id } = useParams();
  const { setStats } = useAuth();
  const { push } = useToast();
  const [lab, setLab] = useState<LabDetail | null>(null);
  const [error, setError] = useState('');
  const [engine, setEngine] = useState<LabEngine | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [tab, setTab] = useState<'site' | 'terminal'>('site');
  const [hintsOpen, setHintsOpen] = useState(0);
  const [flag, setFlag] = useState('');
  const [busy, setBusy] = useState(false);
  const [flagMsg, setFlagMsg] = useState('');
  const [flagOk, setFlagOk] = useState(false);

  useEffect(() => {
    let alive = true;
    setLab(null);
    setError('');
    api<LabDetail>(`/labs/${id}`)
      .then((d) => {
        if (!alive) return;
        setLab(d);
        setEngine(new LabEngine(d));
        setFlagOk(d.done);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  const resetSandbox = () => {
    if (!lab) return;
    setEngine(new LabEngine(lab));
    setResetKey((k) => k + 1);
    setTab('site');
    setFlagMsg('');
    setHintsOpen(0);
    push('沙箱已重置，Flag 与进度不受影响', 'info');
  };

  const submitFlag = async () => {
    if (!lab || busy) return;
    if (!flag.trim()) {
      setFlagMsg('先填入目标页面或响应中的 flag。');
      setFlagOk(false);
      return;
    }
    setBusy(true);
    setFlagMsg('');
    try {
      const res = await api<SubmitResponse>(`/labs/${lab.id}/submit`, { body: { flag: flag.trim() } });
      if (res.ok) {
        setFlagOk(true);
        setFlagMsg(res.already ? '这个 Flag 之前已经验证过。' : `验证通过 · +${res.xpEarned ?? 0} XP`);
        setLab({ ...lab, done: true, debrief: res.debrief });
        if (res.stats) setStats(res.stats);
        if (res.xpEarned) push(`靶场通关 · +${res.xpEarned} XP`, 'success');
      } else {
        setFlagOk(false);
        setFlagMsg(res.message || 'Flag 不正确，再回到目标站点确认。');
      }
    } catch (e) {
      setFlagOk(false);
      setFlagMsg(e instanceof Error ? e.message : '提交失败');
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div>
        <Link to="/labs" className="back-link"><ArrowLeft size={15} /> 靶场</Link>
        <ErrorState message={error} />
      </div>
    );
  }

  if (!lab || !engine) {
    return (
      <div>
        <Link to="/labs" className="back-link"><ArrowLeft size={15} /> 靶场</Link>
        <Loading label="初始化沙箱环境" />
      </div>
    );
  }

  return (
    <div className="lab-player">
      <Link to="/labs" className="back-link"><ArrowLeft size={15} /> 靶场</Link>

      <header className="page-head lab-head">
        <div className="page-head-main">
          <div className="lab-title-row">
            <h1 className="page-title">{lab.name}</h1>
            <Tag tone="amber">{lab.topic}</Tag>
            <Tag>{lab.difficulty}</Tag>
            {lab.done && <Tag tone="green"><Check size={11} /> 已通关</Tag>}
          </div>
          <p className="page-sub">{lab.subtitle} · {lab.host}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetSandbox}>
            <RotateCcw size={14} />
            重置沙箱
          </button>
        </div>
      </header>

      <div className="lab-layout">
        <aside className="lab-brief">
          <section className="brief-block">
            <span className="mono-label">任务简报</span>
            <p>{lab.brief}</p>
            <div className="brief-creds">
              <span className="mono-label">凭据与入口</span>
              <p className="mono">{lab.creds}</p>
            </div>
            <div className="brief-stack">
              {lab.target.tech.map((t) => <span className="tech-chip mono" key={t}>{t}</span>)}
            </div>
          </section>

          <section className="brief-objectives">
            <span className="mono-label">目标</span>
            <ol>
              {lab.objectives.map((o, i) => (
                <li key={o.id} className={flagOk ? 'is-done' : ''}>
                  <span className="obj-state">{flagOk ? <Check size={11} /> : i + 1}</span>
                  {o.text}
                </li>
              ))}
            </ol>
          </section>

          <section className="brief-hints">
            <div className="brief-hints-head">
              <span className="mono-label">提示</span>
              <span className="mono">{hintsOpen}/{lab.hints.length}</span>
            </div>
            {lab.hints.slice(0, hintsOpen).map((h, i) => (
              <div className="hint-item" key={h}>
                <span className="hint-no mono">H{i + 1}</span>
                <p>{h}</p>
              </div>
            ))}
            {hintsOpen < lab.hints.length && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setHintsOpen((n) => n + 1)}>
                {hintsOpen === 0 ? '先自己试，再看提示' : `显示提示 ${hintsOpen + 1}`}
              </button>
            )}
          </section>

          <section className="flag-submit">
            <label className="mono-label" htmlFor="flag-input">提交 FLAG</label>
            <div className="flag-row">
              <input
                id="flag-input"
                className="input mono"
                placeholder="flag{...}"
                value={flag}
                onChange={(e) => setFlag(e.target.value)}
                spellCheck={false}
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={submitFlag} disabled={busy}>
                {busy ? <Loader2 size={14} className="spin" /> : null}
                验证
              </button>
            </div>
            {flagMsg && <p className={`flag-msg ${flagOk ? 'ok' : 'bad'}`}>{flagMsg}</p>}
          </section>

          {lab.done && lab.debrief && (
            <section className="debrief">
              <div className="debrief-head">
                <span className="mono-label">复盘</span>
                <Tag tone="green">已通关</Tag>
              </div>
              <p>{lab.debrief.summary}</p>
              <div className="debrief-row">
                <span>根因</span>
                <code>{lab.debrief.rootCause}</code>
              </div>
              <div className="debrief-row">
                <span>修复</span>
                <p>{lab.debrief.fix}</p>
              </div>
              <p className="debrief-tip">{lab.debrief.tip}</p>
            </section>
          )}
        </aside>

        <section className="lab-workspace">
          <div className="lab-tabs" role="tablist" aria-label="实验工作区">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'site'}
              className={tab === 'site' ? 'is-active' : ''}
              onClick={() => setTab('site')}
            >
              目标站点
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'terminal'}
              className={tab === 'terminal' ? 'is-active' : ''}
              onClick={() => setTab('terminal')}
            >
              <TerminalSquare size={14} />
              终端
            </button>
            <span className="lab-share mono">共享会话 · 沙箱</span>
          </div>
          <div className="lab-canvas">
            <div className={`lab-pane ${tab === 'site' ? '' : 'is-hidden'}`}>
              <TargetSite key={`site-${resetKey}`} engine={engine} lab={lab} active={tab === 'site'} />
            </div>
            <div className={`lab-pane ${tab === 'terminal' ? '' : 'is-hidden'}`}>
              <Terminal key={`term-${resetKey}`} engine={engine} host={lab.host} active={tab === 'terminal'} />
            </div>
          </div>
        </section>

        <aside className="lab-tools">
          <ToolRail
            topic={lab.target.kind}
            engine={engine}
            hint={RAIL_HINT[lab.target.kind]}
            title={lab.topic}
          />
        </aside>
      </div>
    </div>
  );
}
