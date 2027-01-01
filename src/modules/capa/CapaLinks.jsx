import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import './Capa.css';

// shown under a record: its actions, and buttons to raise new ones
// items: [{ ref, issue, label }]
export default function CapaLinks({ type, id, items }) {
  const navigate = useNavigate();
  const [actions, setActions] = useState([]);

  useEffect(() => {
    supabase.from('capa_actions').select('id, record_no, source_ref, action, due_date, status, owner')
      .eq('source_type', type).eq('source_id', id).order('created_at')
      .then(({ data, error }) => {
        if (error) console.error('Could not load actions', error.message);
        setActions(data || []);
      });
  }, [type, id]);

  return (
    <section className="capa capa-links no-print">
      <h3>Corrective and preventive actions</h3>
      {actions.length ? (
        <div className="capa-scroll">
          <table>
            <thead><tr>{['CAPA no.', 'Source / ref', 'Action required', 'Owner', 'Due date', 'Status'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a.id}>
                  <td><Link to={`/capa/${a.id}`}>CAPA-{a.record_no}</Link></td>
                  <td>{a.source_ref}</td>
                  <td>{a.action || '—'}</td>
                  <td>{a.owner || '—'}</td>
                  <td>{a.due_date || '—'}</td>
                  <td>{a.status || 'Open'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p>No actions raised yet.</p>}
      <div className="capa-filters">
        {items.map((item) => (
          <button type="button" className="capa-btn" key={item.ref}
            onClick={() => navigate('/capa/new', { state: { source_type: type, source_id: id, source_ref: item.ref, issue: item.issue || '' } })}>
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}
