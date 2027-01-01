import { useState } from 'react';
import './NameTags.css';

// several names kept in one text field, separated by commas
export default function NameTags({ value, onChange, label }) {
  const [text, setText] = useState('');
  const names = (value || '').split(',').map((n) => n.trim()).filter(Boolean);

  function add() {
    const next = text.split(',').map((n) => n.trim()).filter((n) => n && !names.includes(n));
    if (next.length) onChange([...names, ...next].join(', '));
    setText('');
  }

  return (
    <div className="name-tags">
      {names.map((name) => (
        <span className="name-tag" key={name}>
          {name}
          <button type="button" className="no-print" aria-label={`Remove ${name}`}
            onClick={() => onChange(names.filter((n) => n !== name).join(', '))}>✕</button>
        </span>
      ))}
      <input className="no-print" aria-label={label} placeholder="Type a name, press Enter"
        value={text} onChange={(e) => setText(e.target.value)} onBlur={add}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
    </div>
  );
}
