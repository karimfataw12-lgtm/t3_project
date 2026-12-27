import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { deleteSignatureByUrl } from '../../lib/storage';
import ConfirmModal from '../../components/ui/ConfirmModal';
import useToast from '../../components/ui/useToast';
import './PpeIssueRecordViewPage.css';
import './PpeIssuePrint.css';
import StoredImg from '../../components/ui/StoredImg';

export default function PpeIssueRecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [issue, setIssue] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: issueData, error: issueError } = await supabase
        .from('ppe_issues')
        .select('*')
        .eq('id', id)
        .single();

      if (issueError) {
        setError(issueError.message);
        setLoading(false);
        return;
      }

      const { data: itemData } = await supabase
        .from('ppe_issue_items')
        .select('*')
        .eq('issue_id', id)
        .order('row_no', { ascending: true });

      setIssue(issueData);
      setItems(itemData || []);
      setLoading(false);
    }
    load();
  }, [id]);

  function handlePrint() {
    window.print();
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const urls = [
        issue.issued_by_signature_url,
        issue.supervisor_signature_url,
      ].filter(Boolean);

      // returns the stock, then deletes the record, in one step
      const { error: delError } = await supabase.rpc('delete_ppe_issue', { p_id: id });
      if (delError) throw delError;

      await Promise.all(urls.map((u) => deleteSignatureByUrl(u)));

      toast.success('Record deleted', 'Record removed and its stock returned to the store.');
      navigate('/ppe-issue/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <p className="ppev-state">Loading…</p>;

  if (error && !issue) {
    return (
      <div className="ppev-state">
        <p className="ppev-error">{error}</p>
        <Link to="/ppe-issue/records" className="ppev-back">← Back to records</Link>
      </div>
    );
  }

  if (!issue) return null;

  return (
    <div className="ppev-page">
      <div className="ppev-actions no-print">
        <Link to="/ppe-issue/records" className="ppev-back">← Back to records</Link>
        <div className="ppev-actions-right">
          <button className="ppev-btn ppev-btn-ghost" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
          <button className="ppev-btn ppev-btn-primary" onClick={handlePrint}>
            Download PDF
          </button>
        </div>
      </div>

      <div className="ppe-document ppev-document">
        {/* Header */}
        <header className="ppe-header">
          <div className="ppe-header-left">
            <img src="/images/dk_logo.jpg" alt="Company logo" className="ppe-logo-img" />
            <div className="ppe-header-titles">
              <p className="ppe-project-line">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
              <h1 className="ppe-doc-title">PPE issue and replacement</h1>
            </div>
          </div>
          <div className="ppe-form-code">F24</div>
        </header>

        <p className="ppe-instruction">
          Record personal protective equipment issued to each worker. Obtain the worker&apos;s initials on collection.
        </p>

        {/* Row 1 */}
        <div className="ppe-grid ppe-grid-3">
          <div className="ppe-box">
            <span className="ppe-label">Record no.</span>
            <div className="ppev-value ppev-value-strong">T3-F24-{issue.record_no || ''}</div>
          </div>
          <div className="ppe-box">
            <span className="ppe-label">Date</span>
            <div className="ppev-value">{issue.date || ''}</div>
          </div>
          <div className="ppe-box">
            <span className="ppe-label">Work area / platform</span>
            <div className="ppev-value">{issue.work_area || ''}</div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="ppe-grid ppe-grid-3">
          <div className="ppe-box">
            <span className="ppe-label">Crew / subcontractor</span>
            <div className="ppev-value">{issue.crew_subcontractor || ''}</div>
          </div>
          <div className="ppe-box">
            <span className="ppe-label">Store / stock card ref.</span>
            <div className="ppev-value">{issue.store_stock_card_ref || ''}</div>
          </div>
          <div className="ppe-box">
            <span className="ppe-label">Requisition ref. (F01)</span>
            <div className="ppev-value">{issue.requisition_ref || ''}</div>
          </div>
        </div>

        {/* Items issued */}
        <section className="ppe-section">
          <h2 className="ppe-section-title">Items issued</h2>
          <table className="ppe-items">
            <thead>
              <tr>
                <th className="ppe-col-no">#</th>
                <th className="ppe-col-worker">Worker name / ID</th>
                <th className="ppe-col-item">Item and size</th>
                <th className="ppe-col-qty">Qty</th>
                <th className="ppe-col-new">New or replacement</th>
                <th className="ppe-col-reason">Reason / old item qty returned</th>
                <th className="ppe-col-initials">Worker initials</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="ppev-empty-row">No items recorded.</td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id}>
                    <td className="ppe-col-no">{row.row_no}</td>
                    <td className="ppev-cell">{row.worker_name_id || ''}</td>
                    <td className="ppev-cell ppev-cell-multiline">{row.item_and_size || ''}</td>
                    <td className="ppev-cell">{row.qty || ''}</td>
                    <td className="ppev-cell">{row.new_or_replacement || ''}</td>
                    <td className="ppev-cell">{row.reason_old_item_returned || ''}</td>
                    <td className="ppev-cell">{row.worker_initials || ''}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Row 3 */}
        <div className="ppe-grid ppe-grid-2">
          <div className="ppe-box ppe-box-tall">
            <span className="ppe-label">Damaged or unreturned items and action</span>
            <div className="ppev-value ppev-multiline">{issue.damaged_action || ''}</div>
          </div>
          <div className="ppe-box ppe-box-tall">
            <span className="ppe-label">Stock balance / reorder needed</span>
            <div className="ppev-value ppev-multiline">{issue.stock_balance || ''}</div>
          </div>
        </div>

        {/* Row 4 */}
        <div className="ppe-grid ppe-grid-2">
          <div className="ppe-box ppe-box-tall">
            <span className="ppe-label">Outstanding PPE, worker and due date</span>
            <div className="ppev-value ppev-multiline">{issue.outstanding_ppe || ''}</div>
          </div>
          <div className="ppe-box ppe-box-tall">
            <span className="ppe-label">Person following up</span>
            <div className="ppev-value ppev-multiline">{issue.person_following_up || ''}</div>
          </div>
        </div>

        {/* Sign-off */}
        <div className="ppe-signoff">
          <div className="ppe-signoff-col">
            <span className="ppe-signoff-label">Issued by</span>
            <span className="ppe-signoff-sub">Signature</span>
            {issue.issued_by_signature_url ? (
              <StoredImg src={issue.issued_by_signature_url} alt="Signature" className="ppev-sig-img" />
            ) : (
              <span className="ppev-sig-typed">{issue.issued_by_signature || ''}</span>
            )}
            <span className="ppe-signoff-sub">Name / role</span>
            <div className="ppev-value">{issue.issued_by_name_role || ''}</div>
            <span className="ppe-signoff-sub">Date</span>
            <div className="ppev-value">{issue.issued_by_date || ''}</div>
          </div>

          <div className="ppe-signoff-col">
            <span className="ppe-signoff-label">Supervisor / safety check</span>
            <span className="ppe-signoff-sub">Signature</span>
            {issue.supervisor_signature_url ? (
              <StoredImg src={issue.supervisor_signature_url} alt="Signature" className="ppev-sig-img" />
            ) : (
              <span className="ppev-sig-typed">{issue.supervisor_signature || ''}</span>
            )}
            <span className="ppe-signoff-sub">Name / role</span>
            <div className="ppev-value">{issue.supervisor_name_role || ''}</div>
            <span className="ppe-signoff-sub">Date</span>
            <div className="ppev-value">{issue.supervisor_date || ''}</div>
          </div>
        </div>

        {/* Footer */}
        <footer className="ppe-footer">
          <div className="ppe-footer-left">DKC / T3 / Rev 02</div>
          <div className="ppe-footer-mid">DD/MM/YYYY</div>
          <div className="ppe-footer-mid">24-hour time</div>
          <div className="ppe-footer-right">Sheet {issue.sheet_of || ''} of</div>
        </footer>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this record?"
        message="This will permanently remove the PPE issue, all items, and all signature images. This action cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}