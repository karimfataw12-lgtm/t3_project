import { useEffect, useState } from 'react';
import { supabase } from './supabase';

// the entries of one list from Settings; null while loading
export default function useOptions(listKey) {
  const [options, setOptions] = useState(null);

  useEffect(() => {
    let live = true;
    supabase.from('option_lists').select('label').eq('list_key', listKey).order('position')
      .then(({ data, error }) => {
        if (error) console.error('Could not load list', listKey, error.message);
        if (live) setOptions((data || []).map((row) => row.label));
      });
    return () => { live = false; };
  }, [listKey]);

  return options;
}