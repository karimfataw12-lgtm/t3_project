import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { reverseMovementFromVariant } from '../../lib/storeApi';
import ConfirmModal from '../../components/ui/ConfirmModal';
import useToast from '../../components/ui/useToast';
import './StoreRecordViewPage.css';

const TYPE_LABELS = {
  received: 'Received',
  issued: 'Issued',
  returned: 'Returned',
  damaged: 'Damaged',
  adjusted: 'Adjusted',
};

export default function StoreRecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [movement, setMovement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error: loadError } = await supabase
        .from('store_movements')
        .select('*')
        .eq('id', id)
        .single();

      if (loadError) {
        setError(loadError.message);
        setLoading(false);
        return;
      }

      setMovement(data);
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      // 1. reverse the stock effect of this movement
      await reverseMovementFromVariant(movement);

      // 2. delete the movement row
      const { error: delError } = await supabase
        .from('store_movements')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      toast.success('Movement deleted', 'The stock quantity was reversed.');
      navigate('/store/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <p className="strv-state">Loading…</p>;

  if (error && !movement) {
    return (
      <div className="strv-state">
        <p className="strv-error">{error}</p>
        <Link to="/store/records" className="strv-back">← Back to records</Link>
      </div>
    );
  }

  if (!movement) return null;

  return (
    <div className="strv-page">
      <div className="strv-actions no-print">
        <Link to="/store/records" className="strv-back">← Back to records</Link>
        <button className="strv-btn strv-btn-ghost" onClick={() => setConfirmOpen(true)}>
          Delete
        </button>
      </div>

      <div className="strv-card">
        <h1 className="strv-title">Stock movement</h1>

        <div className="strv-grid">
          <div className="strv-field">
            <span className="strv-label">Date</span>
            <div className="strv-value">{movement.date || '—'}</div>
          </div>
          <div className="strv-field">
            <span className="strv-label">Type</span>
            <div className="strv-value">
              <span className={`stm-type stm-type-${movement.type}`}>
                {TYPE_LABELS[movement.type] || movement.type}
              </span>
            </div>
          </div>
          <div className="strv-field">
            <span className="strv-label">Item</span>
            <div className="strv-value">{movement.item_description || '—'}</div>
          </div>
          <div className="strv-field">
            <span className="strv-label">Size</span>
            <div className="strv-value">{movement.item_size || '—'}</div>
          </div>
          <div className="strv-field">
            <span className="strv-label">Qty</span>
            <div className="strv-value strv-value-strong">{movement.qty ?? 0}</div>
          </div>
          <div className="strv-field">
            <span className="strv-label">Reference</span>
            <div className="strv-value">{movement.reference || '—'}</div>
          </div>
          <div className="strv-field">
            <span className="strv-label">Person</span>
            <div className="strv-value">{movement.person || '—'}</div>
          </div>
          <div className="strv-field">
            <span className="strv-label">Recorded by (name / role)</span>
            <div className="strv-value">{movement.recorded_by_name_role || '—'}</div>
          </div>
          <div className="strv-field strv-field-wide">
            <span className="strv-label">Note</span>
            <div className="strv-value strv-value-multiline">{movement.note || '—'}</div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this movement?"
        message="This will delete the movement record and reverse its effect on the stock quantity."
        confirmLabel="Delete movement"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}