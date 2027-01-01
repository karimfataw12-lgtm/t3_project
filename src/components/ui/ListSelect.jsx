import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

// dropdown filled from Settings. onChange gives the wording and what it counts as
export default function ListSelect({ listKey, value, onChange, className, label }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    supabase.from('option_lists').select('label, counts_as').eq('list_key', listKey).order('position')
      .then(({ data, error }) => {
        if (error) console.error('Could not load list', listKey, error.message);
        setItems(data || []);
      });
  }, [listKey]);

  // wording saved earlier stays selectable even if it has since been renamed
  const missing = value && !items.some((i) => i.label === value);

  return (
    <select className={className} aria-label={label} value={value || ''}
      onChange={(e) => onChange(e.target.value, items.find((i) => i.label === e.target.value)?.counts_as || '')}>
      <option value="">Choose…</option>
      {missing && <option>{value}</option>}
      {items.map((i) => <option key={i.label}>{i.label}</option>)}
    </select>
  );
}
