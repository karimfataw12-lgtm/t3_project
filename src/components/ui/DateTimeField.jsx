import './DateTimeField.css';

// stored as readable text: "14:30", "28/12/2026", "28/12/2026 14:30",
// or "some words / 14:30" when there is a text box too
const KINDS = {
  time: { input: 'time', pattern: '\\d{2}:\\d{2}', toInput: (v) => v, fromInput: (v) => v },
  date: {
    input: 'date',
    pattern: '\\d{2}/\\d{2}/\\d{4}',
    toInput: (v) => v.split('/').reverse().join('-'),
    fromInput: (v) => v.split('-').reverse().join('/'),
  },
  datetime: {
    input: 'datetime-local',
    pattern: '\\d{2}/\\d{2}/\\d{4} \\d{2}:\\d{2}',
    toInput: (v) => `${v.slice(0, 10).split('/').reverse().join('-')}T${v.slice(11)}`,
    fromInput: (v) => `${v.slice(0, 10).split('-').reverse().join('/')} ${v.slice(11, 16)}`,
  },
};

export default function DateTimeField({ kind, value, onChange, withText, multiline, label, placeholder, className = '' }) {
  const spec = KINDS[kind];
  const match = (value || '').match(new RegExp(`^(?:([\\s\\S]*?) / )?(${spec.pattern})$`));
  const text = match ? match[1] || '' : value || '';
  const picked = match ? match[2] : '';
  const join = (t, p) => [t, p].filter(Boolean).join(' / ');
  // older entries that were typed freely stay visible and editable
  const showText = withText || text !== '';

  return (
    <div className="dt-field">
      {showText && (() => {
        const Box = multiline ? 'textarea' : 'input';
        return (
          <Box className={className} rows={multiline ? 2 : undefined} aria-label={label} placeholder={placeholder}
            value={text} onChange={(e) => onChange(join(e.target.value, picked))} />
        );
      })()}
      <input type={spec.input} className={picked ? className : `${className} dt-empty`} aria-label={`${label} ${kind}`}
        value={picked ? spec.toInput(picked) : ''}
        onChange={(e) => onChange(join(text, e.target.value ? spec.fromInput(e.target.value) : ''))} />
    </div>
  );
}
