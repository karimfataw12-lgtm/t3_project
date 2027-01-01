import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

// dashboard cards; the counts come straight from the register
export default function CapaCards() {
  const [counts, setCounts] = useState({ open: '…', overdue: '…' });

  useEffect(() => {
    const unclosed = () => supabase.from('capa_actions').select('id', { count: 'exact', head: true }).neq('status_counts', 'closed');
    const today = new Date().toLocaleDateString('en-CA');
    Promise.all([unclosed(), unclosed().lt('due_date', today)]).then(([open, overdue]) => {
      setCounts({ open: open.error ? '—' : open.count, overdue: overdue.error ? '—' : overdue.count });
    });
  }, []);

  return (
    <>
      <Link to="/capa" className="dash-card">
        <span className="dash-card-title">Open actions</span>
        <span className="dash-card-value">{counts.open}</span>
      </Link>
      <Link to="/capa?status=overdue" className="dash-card">
        <span className="dash-card-title">Overdue actions</span>
        <span className="dash-card-value">{counts.overdue}</span>
      </Link>
    </>
  );
}
