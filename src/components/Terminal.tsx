import { useEffect, useRef, useState } from 'react';
import type { LabEngine } from '../lib/labEngine';

type LineKind = 'cmd' | 'out' | 'sys';

interface TermLine {
  id: number;
  kind: LineKind;
  text: string;
}

export function Terminal({ engine, host, active }: { engine: LabEngine; host: string; active: boolean }) {
  const [lines, setLines] = useState<TermLine[]>(() => [
    { id: -2, kind: 'sys', text: `LIFENG SANDBOX · ${host}` },
    { id: -1, kind: 'sys', text: '终端与「目标站点」共享会话。输入 help 查看可用命令。' },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const counter = useRef(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  const nextId = () => {
    counter.current += 1;
    return counter.current;
  };

  const run = (raw: string) => {
    const cmdline = raw.trim();
    if (!cmdline) return;
    setHistory((h) => [...h, cmdline]);
    setHIndex(-1);
    setInput('');

    const [cmd] = cmdline.split(/\s+/);
    if (cmd.toLowerCase() === 'clear') {
      setLines([]);
      return;
    }

    let output = '';
    switch (cmd.toLowerCase()) {
      case 'help':
        output = engine.help();
        break;
      case 'nmap':
        output = engine.nmap();
        break;
      case 'dirsearch':
        output = engine.dirsearch();
        break;
      case 'curl':
        output = engine.curl(cmdline.replace(/^curl\s*/i, ''));
        break;
      case 'whoami':
        output = engine.whoami();
        break;
      case 'clear':
        setLines([]);
        return;
      default:
        output = `sh: 1: ${cmd}: not found（输入 help 查看可用命令）`;
    }

    setLines((prev) => [
      ...prev,
      { id: nextId(), kind: 'cmd', text: cmdline },
      { id: nextId(), kind: 'out', text: output },
    ]);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!history.length) return;
      const idx = hIndex === -1 ? history.length - 1 : Math.max(0, hIndex - 1);
      setHIndex(idx);
      setInput(history[idx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (hIndex === -1) return;
      const idx = hIndex + 1;
      if (idx >= history.length) {
        setHIndex(-1);
        setInput('');
      } else {
        setHIndex(idx);
        setInput(history[idx]);
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div className="terminal">
      <div className="terminal-head">
        <span className="term-dot" aria-hidden="true" />
        <span className="mono">analyst@lifeng: sandbox shell</span>
        <span className="term-host mono">{host}</span>
      </div>
      <div
        className="terminal-body"
        ref={bodyRef}
        onClick={() => inputRef.current?.focus()}
        aria-live="polite"
      >
        {lines.map((l) => (
          <div className={`term-line term-${l.kind}`} key={l.id}>
            {l.kind === 'cmd' && <span className="term-prompt">analyst@lifeng:~$</span>}
            <span className="term-text">{l.text}</span>
          </div>
        ))}
        {lines.length === 0 && <div className="term-empty">屏幕已清空。输入 help 继续。</div>}
        <form
          className="terminal-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(input);
          }}
        >
          <span className="term-prompt">analyst@lifeng:~$</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label="终端命令输入"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            placeholder="输入命令，如 help"
          />
        </form>
      </div>
      <div className="terminal-foot mono">
        ↑↓ 历史 · Ctrl+L 清屏 · 会话共享
      </div>
    </div>
  );
}
