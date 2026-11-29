import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Crosshair, Globe2, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { LabCard } from '../lib/types';
import { ErrorState, Loading, PageHeader, Tag } from '../components/ui';

export function Labs() {
  const [labs, setLabs] = useState<LabCard[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const { stats } = useAuth();
  const { push } = useToast();

  useEffect(() => {
    let alive = true;
    api<{ labs: LabCard[] }>('/labs')
      .then((d) => alive && setLabs(d.labs))
      .catch((e) => {
        if (!alive) return;
        setLoadError(e.message);
        push(e.message, 'error');
      });
    return () => {
      alive = false;
    };
  }, [push]);

  return (
    <div>
      <PageHeader
        title="靶场"
        sub="浏览器就是战场。目标站点与终端共享会话，所有实验在本地沙箱内运行，可随时重置。不需要安装虚拟机，也不接触真实目标。"
        actions={
          <Tag tone="amber">
            已通关 {stats?.labsDone ?? 0} / {stats?.counts.labs ?? 3}
          </Tag>
        }
      />

      {loadError ? (
        <ErrorState message={loadError} />
      ) : !labs ? (
        <Loading />
      ) : (
        <div className="lab-list">
          {labs.map((lab, i) => (
            <article className="lab-card" key={lab.id}>
              <div className="lab-target-wrap">
                <svg className={`lab-target ${lab.done ? 'is-done' : ''}`} viewBox="0 0 64 64" aria-hidden="true">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="var(--line)" strokeWidth="1" />
                  <circle cx="32" cy="32" r="16" fill="none" stroke="var(--line-soft)" strokeWidth="1" strokeDasharray="3 4" />
                  <circle cx="32" cy="32" r="4" fill="var(--amber)" />
                  <path d="M32 2 V12 M32 52 V62 M2 32 H12 M52 32 H62" stroke="var(--line)" strokeWidth="1" />
                </svg>
                <span className="mono lab-index">LAB {String(i + 1).padStart(2, '0')}</span>
              </div>

              <div className="lab-main">
                <div className="lab-title-row">
                  <h2>{lab.name}</h2>
                  <Tag tone="amber">{lab.topic}</Tag>
                  <Tag>{lab.difficulty}</Tag>
                  {lab.done && <Tag tone="green"><CheckCircle2 size={11} /> 已通关</Tag>}
                </div>
                <p className="lab-sum">{lab.summary}</p>
                <div className="lab-facts mono">
                  <span><Globe2 size={11} /> {lab.host}</span>
                  <span>{lab.minutes} min</span>
                  <span>+{lab.xp} XP</span>
                </div>
              </div>

              <div className="lab-actions">
                <span className={`lab-state ${lab.done ? 'done' : ''}`}>{lab.done ? '可复盘' : '未开始'}</span>
                <Link className={`btn ${lab.done ? 'btn-secondary' : 'btn-primary'} btn-sm`} to={`/labs/${lab.id}`}>
                  {lab.done ? '进入复盘' : '进入实验'}
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="lab-rules">
        <div className="lab-rule">
          <Crosshair size={16} />
          <div>
            <strong>目标全部虚构</strong>
            <p>域名使用 .test 保留域，账号与订单为教学数据，不连接任何真实系统。</p>
          </div>
        </div>
        <div className="lab-rule">
          <Layers size={16} />
          <div>
            <strong>会话共享</strong>
            <p>目标站点与终端共享 Cookie。在终端登录后，切换回站点可继续操作。</p>
          </div>
        </div>
        <div className="lab-rule">
          <CheckCircle2 size={16} />
          <div>
            <strong>验证即记录</strong>
            <p>提交 Flag 后由服务端校验并写入训练档案，复盘提供根因与修复方案。</p>
          </div>
        </div>
      </section>
    </div>
  );
}
