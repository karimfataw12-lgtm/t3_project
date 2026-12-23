import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import './StoreRecordsTab.css';

let cachedMovements = null;

const TYPE_LABELS = {
  received: 'Received',
  issued: 'Issued',
  returned: 'Returned',
  damaged: 'Damaged',
  adjusted: 'Adjusted',
};

export default function StoreRecordsTab() {
  const [movements, setMovements] = useState(cachedMovements || []);
  const [loading, setLoading] = useState(!cachedMovements);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    async function load() {
      if (cachedMovements) setRefreshing(true);
      else setLoading(true);

      const { data, error: loadError } = await supabase
        .from('store_movements')
        .select('id, date, type, item_description, item_size, qty, reference, person, created_at')
        .order('created_at', { ascending: false });

      if (!mountedRef.current) return;

      if (loadError) {
        setError(loadError.message);
      } else {
        cachedMovements = data || [];
        setMovements(cachedMovements);
        setError('');
      }

      setLoading(false);
      setRefreshing(false);
    }

    load();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  return (
    <div className="stm-records">
      <div className="stm-records-head">
        <h2 className="stm-records-title">Movement history</h2>
        {refreshing && <span className="stm-records-refreshing">Refreshing…</span>}
      </div>

      {loading ? (
        <div className="stm-skeleton" aria-hidden="true">
          <div className="stm-skeleton-row stm-skeleton-head" />
          <div className="stm-skeleton-row" />
          <div className="stm-skeleton-row" />
        </div>
      ) : error ? (
        <p className="stm-error">{error}</p>
      ) : movements.length === 0 ? (
        <p className="stm-empty">No movements recorded yet.</p>
      ) : (
        <table className="stm-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Item</th>
              <th>Size</th>
              <th className="stm-col-num">Qty</th>
              <th>Reference</th>
              <th>Person</th>
              <th className="stm-col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((m) => (
              <tr key={m.id}>
                <td>{m.date || '—'}</td>
                <td>
                  <span className={`stm-type stm-type-${m.type}`}>
                    {TYPE_LABELS[m.type] || m.type}
                  </span>
                </td>
                <td>{m.item_description || '—'}</td>
                <td>{m.item_size || '—'}</td>
                <td className="stm-col-num">{m.qty ?? 0}</td>
                <td>{m.reference || '—'}</td>
                <td>{m.person || '—'}</td>
                <td className="stm-col-actions">
                  <Link to={`/store/records/${m.id}`} className="stm-action-link">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}