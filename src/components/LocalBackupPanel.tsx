import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { api, formatDateTime } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import {
  clearLocalSnapshot, downloadSnapshot, readLocalSnapshot, readSnapshotFile, saveLocalSnapshot,
} from '../lib/backup';
import type { BackupRestoreResult, BackupSnapshot } from '../lib/types';
import { SectionHead, Tag } from './ui';

export function LocalBackupPanel() {
  const { user, setStats } = useAuth();
  const { push } = useToast();
  const [local, setLocal] = useState(() => readLocalSnapshot());
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onSaved = () => setLocal(readLocalSnapshot());
    window.addEventListener('lifeng:local-backup', onSaved);
    return () => window.removeEventListener('lifeng:local-backup', onSaved);
  }, []);

  const download = async () => {
    setBusy(true);
    try {
      const snapshot = await api<BackupSnapshot>('/backup');
      saveLocalSnapshot(snapshot);
      downloadSnapshot(snapshot);
      setLocal(readLocalSnapshot());
      push('本地备份已下载', 'success');
    } catch (e) {
      push(e instanceof Error ? e.message : '备份失败', 'error');
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!user?.isGuest) {
      push('请先退出登录，以游客身份导入本地档案', 'info');
      return;
    }
    setBusy(true);
    try {
      const snapshot = await readSnapshotFile(file);
      const result = await api<BackupRestoreResult>('/backup/restore', { body: snapshot });
      setStats(result.stats);
      saveLocalSnapshot(snapshot);
      setLocal(readLocalSnapshot());
      const total = Object.values(result.imported).reduce((sum, value) => sum + (Number(value) || 0), 0);
      push(`本地档案已导入 · 合并 ${total} 项`, 'success');
      window.setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      push(e instanceof Error ? e.message : '导入失败', 'error');
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    clearLocalSnapshot();
    setLocal(null);
    push('本地快照已清除', 'info');
  };

  return (
    <section className="panel profile-settings profile-backup">
      <SectionHead
        title="本地档案"
        aside={<span className="mono-label">{user?.isGuest ? '游客 · 本机快照' : '账号 · 可导出备份'}</span>}
      />

      <div className="backup-summary">
        <div>
          <span className="mono-label">最近快照</span>
          <strong>{local ? formatDateTime(new Date(local.savedAt).toISOString()) : '暂无本地快照'}</strong>
        </div>
        <div>
          <span className="mono-label">快照内容</span>
          <strong>
            {local
              ? `${local.snapshot.progress.length} 项进度 · ${local.snapshot.events.length} 条记录 · ${local.snapshot.attempts.length} 次作答`
              : '完成一次训练后自动生成'}
          </strong>
        </div>
      </div>

      <div className="settings-row">
        <div className="settings-copy">
          <strong>下载本地备份</strong>
          <p>把当前进度导出为 JSON。换浏览器或清缓存前，先下载一份。</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={download} disabled={busy}>
          <Download size={13} />
          下载备份
        </button>
      </div>

      <div className="settings-row">
        <div className="settings-copy">
          <strong>导入并恢复</strong>
          <p>
            {user?.isGuest
              ? '导入到当前游客档案，按最高成绩合并，不覆盖更高分。'
              : '账号数据由云端保存；如需恢复游客备份，请先退出登录，以游客身份导入，再登录合并。'}
          </p>
        </div>
        {user?.isGuest ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Upload size={13} />
            导入备份
          </button>
        ) : (
          <Tag tone="amber">需游客身份</Tag>
        )}
      </div>

      <div className="settings-row">
        <div className="settings-copy">
          <strong>清除本地快照</strong>
          <p>只删除本机快照，不影响当前游客会话或账号数据。</p>
        </div>
        <button type="button" className="btn btn-danger btn-sm" onClick={clear} disabled={!local}>
          <Trash2 size={13} />
          清除快照
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only-file"
        aria-label="导入本地备份文件"
        onChange={importFile}
      />
    </section>
  );
}
