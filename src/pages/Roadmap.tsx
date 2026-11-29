import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, Check, CheckCircle2, Code2, FlaskConical, ListChecks, Lock, Target, Trophy,
} from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../lib/store';
import type { RoadmapModule, RoadmapStage } from '../lib/types';
import { Bar, ErrorState, Loading, PageHeader, Tag } from '../components/ui';

const TYPE_META: Record<string, { label: string; tone: 'amber' | 'green' | 'blue' | 'muted'; icon: typeof BookOpen; route: (m: RoadmapModule) => string }> = {
  note: { label: '笔记', tone: 'blue', icon: BookOpen, route: (m) => `/roadmap/note/${m.ref}` },
  lab: { label: '靶场', tone: 'amber', icon: FlaskConical, route: (m) => `/labs/${m.ref}` },
  hunt: { label: '猎场', tone: 'green', icon: Code2, route: (m) => `/hunt/${m.ref}` },
  bank: { label: '题库', tone: 'muted', icon: ListChecks, route: (m) => `/bank?topic=${m.ref}` },
  mission: { label: '演练', tone: 'amber', icon: Target, route: () => '/mission' },
  capstone: { label: '验收', tone: 'green', icon: Trophy, route: (m) => (m.ref === 'report' ? '/mission?view=report' : '/hunt') },
};

export function Roadmap() {
  const [stages, setStages] = useState<RoadmapStage[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const { push } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    api<{ stages: RoadmapStage[] }>('/roadmap')
      .then((d) => alive && setStages(d.stages))
      .catch((e) => {
        if (!alive) return;
        setLoadError(e.message);
        push(e.message, 'error');
      });
    return () => {
      alive = false;
    };
  }, [push]);

  if (loadError) {
    return (
      <div>
        <PageHeader title="进阶路线" sub="载入阶段与模块。" />
        <ErrorState message={loadError} />
      </div>
    );
  }

  if (!stages) {
    return (
      <div>
        <PageHeader title="进阶路线" sub="载入阶段与模块。" />
        <Loading />
      </div>
    );
  }

  const doneModules = stages.reduce((sum, s) => sum + s.doneCount, 0);
  const totalModules = stages.reduce((sum, s) => sum + s.total, 0);
  const current = stages.find((s) => s.unlocked && !s.done);
  const nextModule = current?.modules.find((m) => !m.done);

  const openModule = (stage: RoadmapStage, module: RoadmapModule) => {
    if (!stage.unlocked) {
      const prev = stages[stage.no - 2];
      push(`阶段 ${String(stage.no).padStart(2, '0')} 需要先完成「${prev?.title}」一半的模块才能解锁。`, 'info');
      return;
    }
    navigate(TYPE_META[module.type].route(module));
  };

  return (
    <div className="roadmap-page">
      <PageHeader
        title="进阶路线"
        sub="五个阶段，从协议与命令行开始，到能独立完成授权评估并交付报告。阶段按上一阶段完成度解锁，不跳级也能看到全貌。"
        actions={<Tag tone="amber">{current ? `当前阶段 ${String(current.no).padStart(2, '0')}` : '路线已完成'}</Tag>}
      />

      <section className="roadmap-summary">
        <div className="roadmap-summary-main">
          <div className="roadmap-summary-top">
            <span className="mono-label">整体进度</span>
            <span className="roadmap-count mono">{doneModules} / {totalModules} 模块</span>
          </div>
          <Bar value={(doneModules / totalModules) * 100} />
          <p className="roadmap-rule">完成上一阶段 50% 的模块，即解锁下一阶段。笔记、靶场、题库、演练与报告全部计入进度。</p>
        </div>
        <div className="roadmap-next">
          <span className="mono-label">下一目标</span>
          <strong>{nextModule?.title || '全部模块已完成'}</strong>
          <span>{nextModule ? `${nextModule.minutes} 分钟 · ${nextModule.detail}` : '可以回到任意阶段复训'}</span>
          {nextModule && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openModule(current!, nextModule)}>
              去完成
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </section>

      <div className="stage-list">
        {stages.map((stage) => {
          const meta = TYPE_META;
          const isCurrent = current?.id === stage.id;
          return (
            <section className={`stage ${stage.done ? 'is-done' : ''} ${stage.unlocked ? '' : 'is-locked'} ${isCurrent ? 'is-current' : ''}`} key={stage.id}>
              <div className="stage-rail" aria-hidden="true">
                <span className="stage-no mono">{String(stage.no).padStart(2, '0')}</span>
                <span className="stage-line" />
              </div>
              <div className="stage-body">
                <header className="stage-head">
                  <div className="stage-head-main">
                    <div className="stage-title-row">
                      <h2>{stage.title}</h2>
                      {stage.done && <Tag tone="green"><Check size={11} /> 完成</Tag>}
                      {isCurrent && <Tag tone="amber">进行中</Tag>}
                      {!stage.unlocked && <Tag><Lock size={11} /> 未解锁</Tag>}
                    </div>
                    <p className="stage-tagline">{stage.tagline}</p>
                    <p className="stage-intro">{stage.intro}</p>
                    <p className="stage-output">{stage.output}</p>
                  </div>
                  <div className="stage-progress">
                    <span className="mono">{stage.doneCount}/{stage.total}</span>
                    <Bar value={stage.ratio * 100} tone={stage.done ? 'green' : 'amber'} />
                  </div>
                </header>

                <ul className="module-list">
                  {stage.modules.map((m) => {
                    const t = meta[m.type];
                    const Icon = t.icon;
                    return (
                      <li key={m.id}>
                        <button
                          type="button"
                          className={`module-row ${m.done ? 'done' : ''} ${stage.unlocked ? '' : 'locked'}`}
                          onClick={() => openModule(stage, m)}
                        >
                          <span className="module-state">
                            {m.done ? <CheckCircle2 size={14} /> : stage.unlocked ? <Icon size={13} /> : <Lock size={12} />}
                          </span>
                          <span className="module-main">
                            <span className="module-title">{m.title}</span>
                            <span className="module-desc">{m.desc}</span>
                          </span>
                          <span className="module-side">
                            <Tag tone={t.tone}>{t.label}</Tag>
                            <span className="module-meta mono">{m.done ? '已完成' : stage.unlocked ? `${m.minutes} min` : '锁定'}</span>
                          </span>
                          <ArrowRight size={14} className="module-arrow" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {!stage.unlocked && (
                  <p className="stage-lock-note">
                    <Lock size={12} />
                    需要先完成「{stages[stage.no - 2]?.title}」至少 50% 的模块。
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <Link to="/profile" className="roadmap-foot-link">
        查看完整训练档案
        <ArrowRight size={14} />
      </Link>
    </div>
  );
}
