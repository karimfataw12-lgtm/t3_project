import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

// the actions already raised from one record
export default function useCapaActions(type, id) {
  const [actions, setActions] = useState([]);

  useEffect(() => {
    supabase.from('capa_actions').select('id, record_no, source_ref, status, owner')
      .eq('source_type', type).eq('source_id', id).order('created_at')
      .then(({ data, error }) => {
        if (error) console.error('Could not load actions', error.message);
        setActions(data || []);
      });
  }, [type, id]);

  return actions;
}
