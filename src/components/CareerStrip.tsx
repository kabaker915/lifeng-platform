import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../lib/store';
import type { CareerResponse } from '../lib/types';
import { Tag } from './ui';

export function CareerStrip() {
  const [data, setData] = useState<CareerResponse | null>(null);
  const [busy, setBusy] = useState('');
  const { push } = useToast();

  useEffect(() => {
    api<CareerResponse>('/career').then(setData).catch(() => undefined);
  }, []);

  const choose = async (role: string) => {
    if (busy) return;
    setBusy(role);
    try {
      const res = await api<CareerResponse>('/career/role', { method: 'PUT', body: { role } });
      setData(res);
      push('岗位方向已建立，岗位实战页可以开始交付了。', 'success');
    } catch (e) {
      push(e instanceof Error ? e.message : '岗位方向更新失败', 'error');
    } finally {
      setBusy('');
    }
  };

  if (!data) return null;
  const readiness = data.readiness;
  if (!readiness) {
    return (
      <section className="career-strip">
        <div className="career-strip-main">
          <span className="mono-label">岗位实战</span>
          <h2>用真实业务交付物验收，而不是只做题。</h2>
          <p>选一个方向，平台会用告警交接、应急复盘、检测规则和企业报告计算岗位就绪度。</p>
        </div>
        <div className="career-strip-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => choose('blue')} disabled={!!busy}>
            {busy === 'blue' ? '建立中…' : '蓝队 · 安全运营'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => choose('red')} disabled={!!busy}>
            {busy === 'red' ? '建立中…' : '红队 · 授权渗透'}
          </button>
          <Link className="text-link" to="/career">查看岗位详情</Link>
        </div>
      </section>
    );
  }

  const next = readiness.nextActions[0];
  const requiredDone = readiness.cases.filter((item) => item.required && item.delivered).length;
  const requiredTotal = readiness.cases.filter((item) => item.required).length;
  return (
    <section className="career-strip is-active">
      <div className="career-strip-main">
        <div className="career-strip-role">
          <Tag tone={readiness.role.id === 'blue' ? 'blue' : 'amber'}>{readiness.role.name}</Tag>
          <span className="mono-label">必修交付 {requiredDone}/{requiredTotal}</span>
        </div>
        <h2>{readiness.level} · {next ? next.label : '继续保持交付节奏'}</h2>
        <p>岗位就绪度由训练记录与真实业务交付物共同计算。完成必修交付后，才标记为岗位就绪。</p>
      </div>
      <div className="career-strip-actions">
        <strong className="career-strip-score mono">{readiness.readiness}%</strong>
        <Link className="btn btn-primary btn-sm" to="/career">
          继续岗位实战
          <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}
