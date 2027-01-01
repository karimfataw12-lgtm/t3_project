import { useEffect, useState } from 'react';
import { supabase } from './supabase';

// the four stages are fixed (the form's workflow uses them); Settings can reword them
const DEFAULTS = [
  { value: 'open', label: 'Open' },
  { value: 'escalated', label: 'Escalated' },
  { value: 'awaiting', label: 'Awaiting verification' },
  { value: 'closed', label: 'Closed' },
];

export default function useHazardStatuses() {
  const [options, setOptions] = useState(DEFAULTS);

  useEffect(() => {
    supabase.from('option_lists').select('label, counts_as').eq('list_key', 'hazard_status')
      .then(({ data }) => {
        if (data) {
          setOptions(DEFAULTS.map((d) => ({
            ...d,
            label: data.find((r) => r.counts_as === d.value)?.label || d.label,
          })));
        }
      });
  }, []);

  const labels = Object.fromEntries(options.map((o) => [o.value, o.label]));
  return { options, labels };
}