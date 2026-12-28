import { useState } from 'react';
import useOptions from '../../lib/useOptions';

export const timeNow = () => new Date().toTimeString().slice(0, 5);

// type and time are kept together in one field, e.g. "Weekly / 09:30"
const split = (value) => {
  const match = value.match(/^(?:(.*) \/ )?(\d{2}:\d{2})$/);
  return match ? [match[1] || '', match[2]] : [value, ''];
};
const join = (type, time) => [type, time].filter(Boolean).join(' / ');

export default function InspectionTypeTime({ value, onChange }) {
  const [type, time] = split(value || '');
  const [other, setOther] = useState(false);
  const list = useOptions('inspection_type');
  // until the list arrives, offer just the current value
  const types = list ?? (type && !other ? [type] : []);
  // text that isn't in the list (including older records) shows as "Other"
  const isOther = other || (type !== '' && !types.includes(type));

  function choose(e) {
    const next = e.target.value;
    setOther(next === 'Other');
    onChange(join(next === 'Other' ? '' : next, time));
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      <select className="f28-input" style={{ flex: '2 1 120px', width: 'auto' }} aria-label="Inspection type"
        value={isOther ? 'Other' : type} onChange={choose}>
        <option value="">Choose type…</option>
        {types.map((t) => <option key={t}>{t}</option>)}
        <option>Other</option>
      </select>
      <input type="time" className="f28-input" style={{ flex: '1 1 90px', width: 'auto' }} aria-label="Inspection time"
        value={time} onChange={(e) => onChange(join(type, e.target.value))} />
      {isOther && (
        <input className="f28-input" style={{ flex: '1 1 100%' }} placeholder="Type of inspection" aria-label="Other inspection type"
          value={type} onChange={(e) => onChange(join(e.target.value, time))} />
      )}
    </div>
  );
}
