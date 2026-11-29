import { useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { Modal } from './ui';
import { THEMES, applyTheme, readTheme } from '../lib/theme';

export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(readTheme);

  const choose = (id: string) => {
    applyTheme(id);
    setActive(id);
  };

  return (
    <>
      <button
        type="button"
        className="theme-trigger"
        onClick={() => setOpen(true)}
        aria-label="切换配色"
        title="切换配色"
      >
        <Palette size={15} />
        <span>配色</span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="选择配色"
        footer={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
            完成
          </button>
        }
      >
        <div className="theme-grid" role="list" aria-label="配色方案">
          {THEMES.map((theme) => {
            const selected = active === theme.id;
            return (
              <button
                type="button"
                key={theme.id}
                className={`theme-card ${selected ? 'is-active' : ''}`}
                onClick={() => choose(theme.id)}
                aria-pressed={selected}
                role="listitem"
              >
                <span className="theme-swatches" aria-hidden="true">
                  {theme.colors.map((color) => (
                    <i key={color} style={{ background: color }} />
                  ))}
                </span>
                <span className="theme-card-main">
                  <strong>{theme.name}</strong>
                  <span>{theme.note}</span>
                </span>
                {selected && <Check size={14} className="theme-check" />}
              </button>
            );
          })}
        </div>
        <p className="theme-note">
          配色保存在当前浏览器。六个方案都保留深色底与文字对比度；赛博与莫兰迪的饱和度更高。
        </p>
      </Modal>
    </>
  );
}
