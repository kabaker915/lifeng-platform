import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Code2, Crosshair, Wrench } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { HuntCard } from '../lib/types';
import { ErrorState, Loading, PageHeader, Tag } from '../components/ui';

const SNIPPETS: Record<string, string> = {
  'h-sqli-line': 'const sql = "SELECT ... WHERE name = \'" + name + "\'"',
  'h-traversal': 'path = os.path.join(base, name)',
  'h-lfi': "include(__DIR__ . '/pages/' . $page . '.php');",
  'h-cmdi': 'exec(`ping -c 2 ${host}`)',
  'h-jwt-decode': 'const claims = jwt.decode(token);',
  'h-ssrf': 'const resp = await fetch(url);',
};

export function Hunt() {
  const [hunts, setHunts] = useState<HuntCard[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const { stats } = useAuth();
  const { push } = useToast();

  useEffect(() => {
    let alive = true;
    api<{ hunts: HuntCard[] }>('/hunts')
      .then((d) => alive && setHunts(d.hunts))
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
        title="漏洞猎场"
        sub="代码审计训练。每个挑战给出一段真实形态的代码，你需要同时完成三件事：定位引入漏洞的行、判断利用路径、选出能落地的修复方案。全部由服务端判定。"
        actions={<Tag tone="green">已通过 {stats?.huntsDone ?? 0} / {stats?.counts.hunts ?? 6}</Tag>}
      />

      {loadError ? (
        <ErrorState message={loadError} />
      ) : !hunts ? (
        <Loading />
      ) : (
        <div className="hunt-grid">
          {hunts.map((h) => (
            <Link to={`/hunt/${h.id}`} className={`hunt-card ${h.done ? 'is-done' : ''}`} key={h.id}>
              <div className="hunt-card-head">
                <span className="mono hunt-lang">{h.lang}</span>
                <span className="hunt-cwe mono">{h.cwe}</span>
              </div>
              <div className="hunt-card-title">
                <h2>{h.title}</h2>
                <Tag tone={h.difficulty === '困难' ? 'red' : h.difficulty === '进阶' ? 'amber' : 'green'}>{h.difficulty}</Tag>
              </div>
              <p className="hunt-intro">{h.intro}</p>
              <div className="hunt-snippet mono" aria-hidden="true">
                <span className="hunt-snippet-dot" />
                <span>{SNIPPETS[h.id] || '// 打开挑战查看完整代码'}</span>
              </div>
              <div className="hunt-card-foot">
                <span className={`hunt-state ${h.done ? 'ok' : ''}`}>
                  {h.done ? <><CheckCircle2 size={12} /> 已通过</> : h.best > 0 ? `最高 ${h.best}%` : '未尝试'}
                </span>
                <span className="hunt-meta mono">{h.minutes} min · +{h.xp} XP</span>
                <span className="hunt-go">进入挑战 <ArrowRight size={13} /></span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <section className="hunt-method">
        <div className="hunt-method-item">
          <Crosshair size={16} />
          <div>
            <strong>定位数据流</strong>
            <p>从入口参数找到危险函数，只选真正让它成立的那一行。</p>
          </div>
        </div>
        <div className="hunt-method-item">
          <Code2 size={16} />
          <div>
            <strong>判断利用路径</strong>
            <p>注入、穿越、反序列化还是鉴权缺失，选最贴近代码事实的答案。</p>
          </div>
        </div>
        <div className="hunt-method-item">
          <Wrench size={16} />
          <div>
            <strong>给出修复</strong>
            <p>过滤、转义还是参数化，选择能从根源阻断问题的那一个。</p>
          </div>
        </div>
      </section>
    </div>
  );
}
