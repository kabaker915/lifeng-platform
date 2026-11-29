import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, Briefcase, CheckCircle2, Circle, Download, RotateCcw, ShieldCheck,
} from 'lucide-react';
import { api, formatDate } from '../lib/api';
import { useToast } from '../lib/store';
import type { CareerCaseSummary, CareerResponse, CareerRole } from '../lib/types';
import { Bar, ErrorState, Loading, PageHeader, SectionHead, Tag } from '../components/ui';
import { ScoreRing } from '../components/charts';

function roleTone(id: string): 'blue' | 'amber' {
  return id === 'blue' ? 'blue' : 'amber';
}

function deliverableNames(role: CareerRole, cases: CareerCaseSummary[]) {
  return cases.filter((item) => role.requiredCases.includes(item.id)).map((item) => item.title);
}

export function Career() {
  const [data, setData] = useState<CareerResponse | null>(null);
  const [error, setError] = useState('');
  const [selecting, setSelecting] = useState('');
  const [switching, setSwitching] = useState(false);
  const { push } = useToast();

  const load = useCallback(() => {
    setError('');
    api<CareerResponse>('/career')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const chooseRole = async (role: string) => {
    if (selecting) return;
    setSelecting(role);
    try {
      const res = await api<CareerResponse>('/career/role', { method: 'PUT', body: { role } });
      setData(res);
      setSwitching(false);
      push('岗位方向已更新，路线与验收会随之调整。', 'success');
    } catch (e) {
      push(e instanceof Error ? e.message : '岗位方向更新失败', 'error');
    } finally {
      setSelecting('');
    }
  };

  const exportPortfolio = () => {
    if (!data?.readiness) return;
    const readiness = data.readiness;
    const role = readiness.role;
    const lines = [
      '# 砺锋 · 岗位胜任力档案',
      '',
      `- 岗位方向：${role.name}`,
      `- 岗位就绪度：${readiness.readiness}%（${readiness.level}）`,
      `- 是否达到独立作业标准：${readiness.ready ? '是' : '尚未达到'}`,
      `- 生成时间：${new Date(readiness.generatedAt).toLocaleString('zh-CN')}`,
      '',
      '## 胜任力',
      '',
      '| 维度 | 得分 | 权重 |',
      '| --- | --- | --- |',
      ...readiness.competencies.map((item) => `| ${item.label} | ${item.value} | ${item.weight}% |`),
      '',
      '## 业务交付物',
      '',
      ...readiness.cases.map((item) => `- ${item.title}：${item.score} 分${item.delivered ? '（已交付）' : item.score ? '（未达标）' : '（未提交）'}`),
      '',
      '## 技术演练与训练量',
      '',
      `- 综合演练报告：${readiness.portfolio.technicalReport ?? '未提交'}`,
      `- 完成笔记：${readiness.portfolio.notesDone}`,
      `- 靶场通过：${readiness.portfolio.labsDone}`,
      `- 代码审计挑战：${readiness.portfolio.huntsDone}`,
      '',
      `## 岗位产出`,
      '',
      ...role.outcomes.map((item) => `- ${item}`),
      '',
      '> 本档案由砺锋 LIFENG 生成，所有资产、日志与交付物均为虚构演练数据。',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifeng-career-${role.id}-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    push('岗位胜任力档案已导出', 'success');
  };

  if (error) {
    return (
      <div>
        <PageHeader title="岗位实战" sub="载入岗位与交付物。" />
        <ErrorState message={error} />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeader title="岗位实战" sub="载入岗位与交付物。" />
        <Loading label="载入岗位模型" />
      </div>
    );
  }

  const readiness = data.readiness;
  const role = readiness?.role || null;
  const requiredCases = data.cases.filter((item) => readiness?.requiredCases.includes(item.id) || (!role && data.roles[0]?.requiredCases.includes(item.id)));
  const otherCases = data.cases.filter((item) => !requiredCases.includes(item));

  if (!role || !readiness) {
    return (
      <div className="career-page">
        <PageHeader
          title="岗位实战"
          sub="不是做完题就算学会。这里按真实岗位交付物验收：告警交接、应急复盘、检测规则、企业报告。先选一个目标岗位。"
          actions={<Tag tone="amber">蓝队 / 红队</Tag>}
        />
        <section className="career-role-intro panel">
          <div className="career-role-intro-head">
            <Briefcase size={18} />
            <div>
              <h2>先定方向，再定训练。</h2>
              <p>岗位方向决定就绪度的计算权重。业务案例可以随时回来补，之后也能切换方向。</p>
            </div>
          </div>
          <div className="career-role-grid">
            {data.roles.map((item) => (
              <article className={`career-role-card ${item.id === 'blue' ? 'is-blue' : 'is-red'}`} key={item.id}>
                <div className="career-role-card-head">
                  <span className="career-role-mark"><ShieldCheck size={16} /></span>
                  <Tag tone={roleTone(item.id)}>{item.shortName}</Tag>
                </div>
                <h3>{item.name}</h3>
                <p className="career-role-tagline">{item.tagline}</p>
                <p className="career-role-desc">{item.description}</p>
                <ul className="career-role-outcomes">
                  {item.outcomes.map((outcome) => <li key={outcome}><CheckCircle2 size={12} />{outcome}</li>)}
                </ul>
                <div className="career-role-required">
                  <span className="mono-label">验收交付物</span>
                  <div className="career-role-chips">
                    {deliverableNames(item, data.cases).map((name) => <span key={name}>{name}</span>)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => chooseRole(item.id)}
                  disabled={!!selecting}
                >
                  {selecting === item.id ? '正在建立方向…' : '选择这个方向'}
                  <ArrowRight size={14} />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="career-cases-preview">
          <SectionHead title="四个业务交付物" aside={<span className="mono-label">可先体验，不强制选岗</span>} />
          <ul>
            {data.cases.map((item) => (
              <li key={item.id}>
                <Link to={`/career/case/${item.id}`} className="career-case-preview-row">
                  <span className="career-case-preview-mark"><Circle size={12} /></span>
                  <span className="career-case-preview-main">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle} · {item.minutes} 分钟 · +{item.xp} XP</span>
                  </span>
                  <Tag tone={item.roleTags.length > 1 ? 'amber' : item.roleTags.includes('blue') ? 'blue' : 'amber'}>{item.roleTags.length > 1 ? '蓝/红通用' : item.roleTags.includes('blue') ? '蓝队' : '红队'}</Tag>
                  <ArrowRight size={14} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  const missionGate = role.missionRequired && !readiness.missionReady;
  const requiredDelivered = requiredCases.filter((item) => item.delivered).length;
  const next = readiness.nextActions[0];

  return (
    <div className="career-page">
      <PageHeader
        title="岗位实战"
        sub={readiness.ready
          ? '你的证据链已经达到独立作业标准。继续积累交付物，准备面试与作品集。'
          : '用真实业务交付物证明能力。岗位就绪度由训练记录与交付物共同计算，不以刷题数量代替。'}
        actions={
          <>
            <Tag tone={roleTone(role.id)}>{role.name}</Tag>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSwitching((v) => !v)}>
              <RotateCcw size={13} />
              切换方向
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportPortfolio}>
              <Download size={13} />
              导出胜任力档案
            </button>
          </>
        }
      />

      {switching && (
        <section className="career-switch panel">
          <div>
            <strong>切换岗位方向</strong>
            <p>已完成的业务案例会保留，就绪度按新方向重新计算。</p>
          </div>
          <div className="career-switch-actions">
            {data.roles.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`btn ${item.id === role.id ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                onClick={() => chooseRole(item.id)}
                disabled={!!selecting || item.id === role.id}
              >
                {item.id === role.id ? '当前：' : '切换到 '}{item.name}
              </button>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSwitching(false)}>取消</button>
          </div>
        </section>
      )}

      <section className="career-hero">
        <div className="career-hero-main">
          <span className="mono-label">岗位方向 · {role.shortName}</span>
          <h1>{role.name}</h1>
          <p className="career-hero-tagline">{role.tagline}</p>
          <p className="career-hero-desc">{role.description}</p>
          <div className="career-hero-tags">
            <Tag tone={readiness.ready ? 'green' : 'amber'}>{readiness.ready ? '达到独立作业标准' : `当前：${readiness.level}`}</Tag>
            <Tag>{requiredDelivered} / {requiredCases.length} 个必修交付物完成</Tag>
            {missionGate && <Tag tone="red">综合演练报告未达标</Tag>}
          </div>
          {next && (
            <Link className="btn btn-primary btn-sm career-next" to={next.href}>
              下一步：{next.label}
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
        <div className="career-score">
          <ScoreRing value={readiness.readiness} label="岗位就绪" size={136} />
          <div className="career-score-copy">
            <span className="mono-label">就绪度</span>
            <strong>{readiness.level}</strong>
            <p>{readiness.ready ? '可以独立承担岗位交付。' : '继续补齐交付物与能力短板。'}</p>
          </div>
        </div>
      </section>

      <div className="career-grid">
        <section className="panel career-comp">
          <SectionHead title="胜任力剖面" aside={<span className="mono-label">训练 + 交付物</span>} />
          <ul className="career-comp-list">
            {readiness.competencies.map((item) => (
              <li key={item.key}>
                <div className="career-comp-head">
                  <span>{item.label}</span>
                  <span className="mono">{item.value} · 权重 {item.weight}%</span>
                </div>
                <Bar value={item.value} tone={item.value >= 70 ? 'green' : 'amber'} />
              </li>
            ))}
          </ul>
          <p className="career-comp-note">
            就绪度不是平均刷题量。必修交付物未完成时，即使分数较高也不会标记为岗位就绪。
          </p>
        </section>

        <section className="panel career-gate">
          <SectionHead title="岗位产出" aside={<span className="mono-label">你可以交付什么</span>} />
          <ul className="career-outcomes">
            {role.outcomes.map((item) => <li key={item}><CheckCircle2 size={13} />{item}</li>)}
          </ul>
          {missionGate && (
            <div className="career-mission-gate">
              <span className="mono-label">还差一项岗位证据</span>
              <p>综合演练报告需要达到 70 分以上，才能证明你能独立完成授权评估并交付。</p>
              <Link className="btn btn-secondary btn-sm" to="/mission?view=report">去完成综合报告</Link>
            </div>
          )}
          <div className="career-gate-meta">
            <div><span className="mono-label">笔记</span><strong>{readiness.portfolio.notesDone}</strong></div>
            <div><span className="mono-label">靶场</span><strong>{readiness.portfolio.labsDone}</strong></div>
            <div><span className="mono-label">审计挑战</span><strong>{readiness.portfolio.huntsDone}</strong></div>
          </div>
        </section>

        <section className="panel career-deliverables">
          <SectionHead title="必修交付物" aside={<span className="mono-label">{requiredDelivered}/{requiredCases.length} 已交付</span>} />
          <ul className="career-case-list">
            {requiredCases.map((item) => (
              <li key={item.id}>
                <Link className={`career-case-row ${item.delivered ? 'is-delivered' : ''}`} to={`/career/case/${item.id}`}>
                  <span className="career-case-state">
                    {item.delivered ? <BadgeCheck size={16} /> : <Circle size={14} />}
                  </span>
                  <span className="career-case-main">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle} · {item.minutes} 分钟</span>
                  </span>
                  <span className="career-case-score mono">{item.score ? `${item.score} 分` : '未提交'}</span>
                  <ArrowRight size={14} />
                </Link>
              </li>
            ))}
          </ul>
          {otherCases.length > 0 && (
            <>
              <p className="career-subhead">跨岗加练</p>
              <ul className="career-case-list career-case-list-other">
                {otherCases.map((item) => (
                  <li key={item.id}>
                    <Link className="career-case-row" to={`/career/case/${item.id}`}>
                      <span className="career-case-state"><Circle size={13} /></span>
                      <span className="career-case-main"><strong>{item.title}</strong><span>{item.subtitle}</span></span>
                      <span className="career-case-score mono">{item.score ? `${item.score} 分` : '加练'}</span>
                      <ArrowRight size={13} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="panel career-portfolio">
          <SectionHead title="作品集" aside={<span className="mono-label">可导出给面试官或教练</span>} />
          <div className="portfolio-summary">
            <div><span className="mono-label">岗位就绪度</span><strong>{readiness.readiness}%</strong></div>
            <div><span className="mono-label">业务交付物</span><strong>{requiredDelivered}/{requiredCases.length}</strong></div>
            <div><span className="mono-label">技术报告</span><strong>{readiness.portfolio.technicalReport ? `${readiness.portfolio.technicalReport} 分` : '未提交'}</strong></div>
          </div>
          <ul className="portfolio-list">
            {readiness.cases.filter((item) => item.score > 0).map((item) => (
              <li key={item.id}>
                <span className={`portfolio-dot ${item.delivered ? 'ok' : ''}`} />
                <span>{item.title}</span>
                <span className="mono">{item.score} 分</span>
                <span className="mono-label">{formatDate(item.updatedAt || new Date().toISOString())}</span>
              </li>
            ))}
            {!readiness.cases.some((item) => item.score > 0) && <li className="portfolio-empty">还没有已提交的交付物。</li>}
          </ul>
          <div className="portfolio-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={exportPortfolio}>
              <Download size={14} />
              导出岗位胜任力档案
            </button>
            <span className="mono-label">导出后可直接附在简历或面试材料中</span>
          </div>
        </section>
      </div>
    </div>
  );
}
