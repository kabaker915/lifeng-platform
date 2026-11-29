import type { NoteBlock } from '../lib/types';

export function NoteBlockView({ block }: { block: NoteBlock }) {
  if (block.type === 'p') return <p className="note-p">{block.text}</p>;
  if (block.type === 'h') return <h2 className="note-h2">{block.text}</h2>;
  if (block.type === 'ul') {
    return (
      <ul className="note-ul">
        {block.items?.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  if (block.type === 'ol') {
    return (
      <ol className="note-ol">
        {block.items?.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    );
  }
  if (block.type === 'code') {
    return (
      <div className="code-block">
        <span className="code-lang mono">{block.lang || 'text'}</span>
        <pre>
          <code>{block.text}</code>
        </pre>
      </div>
    );
  }
  if (block.type === 'callout') {
    return (
      <div className="note-callout">
        <span className="callout-label">注意</span>
        <p>{block.text}</p>
      </div>
    );
  }
  if (block.type === 'table') {
    return (
      <div className="note-table-wrap">
        <table className="note-table">
          <thead>
            <tr>{block.head?.map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {block.rows?.map((row) => (
              <tr key={row.join('-')}>
                {row.map((cell) => (
                  <td key={cell}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return null;
}
