import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { deleteSignatureByUrl } from '../../lib/storage';
import ConfirmModal from '../../components/ui/ConfirmModal';
import useToast from '../../components/ui/useToast';
import './HazardReportRecordViewPage.css';
import './HazardReportPrint.css';

const STATUS_LABELS = {
  open: 'Open',
  escalated: 'Escalated',
  awaiting: 'Awaiting verification',
  closed: 'Closed',
};

export default function HazardReportRecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [report, setReport] = useState(null);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: repData, error: repError } = await supabase
        .from('hazard_reports')
        .select('*')
        .eq('id', id)
        .single();

      if (repError) {
        setError(repError.message);
        setLoading(false);
        return;
      }

      const { data: actData } = await supabase
        .from('hazard_report_actions')
        .select('*')
        .eq('report_id', id)
        .order('row_no', { ascending: true });

      setReport(repData);
      setActions(actData || []);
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
        report.reported_by_signature_url,
        report.safety_review_signature_url,
        report.closeout_signature_url,
      ].filter(Boolean);

      await Promise.all(urls.map((u) => deleteSignatureByUrl(u)));

      const { error: delError } = await supabase
        .from('hazard_reports')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      toast.success('Record deleted', 'The report, actions, and signatures were removed.');
      navigate('/hazard-report/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <p className="f25v-state">Loading…</p>;

  if (error && !report) {
    return (
      <div className="f25v-state">
        <p className="f25v-error">{error}</p>
        <Link to="/hazard-report/records" className="f25v-back">← Back to records</Link>
      </div>
    );
  }

  if (!report) return null;

  return (
    <div className="f25v-page">
      <div className="f25v-actions no-print">
        <Link to="/hazard-report/records" className="f25v-back">← Back to records</Link>
        <div className="f25v-actions-right">
          <button className="f25v-btn f25v-btn-ghost" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
          <button className="f25v-btn f25v-btn-primary" onClick={handlePrint}>
            Download PDF
          </button>
        </div>
      </div>

      <div className="f25-document f25v-document">
        {/* Header */}
        <header className="f25-header">
          <div className="f25-header-left">
            <img src="/images/dk_logo.jpg" alt="Company logo" className="f25-logo-img" />
            <div className="f25-header-titles">
              <p className="f25-project-line">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
              <h1 className="f25-doc-title">Hazard or near-miss report</h1>
            </div>
          </div>
          <div className="f25-form-code">F25</div>
        </header>

        <p className="f25-instruction">
          Alert the site team first. Record what was observed and who will check the corrective action.
        </p>

        {/* Row 1 */}
        <div className="f25-grid f25-grid-3">
          <div className="f25-box">
            <span className="f25-label">Record no.</span>
            <div className="f25v-value f25v-value-strong">T3-F25-{report.record_no || ''}</div>
          </div>
          <div className="f25-box">
            <span className="f25-label">Date</span>
            <div className="f25v-value">{report.date || ''}</div>
          </div>
          <div className="f25-box">
            <span className="f25-label">Work area / platform</span>
            <div className="f25v-value">{report.work_area || ''}</div>
          </div>
        </div>

        {/* Report checkboxes */}
        <div className="f25-scope-row">
          <span className="f25-scope-label">Report</span>
          <span className="f25v-check">
            <span className={`f25v-box-check${report.report_hazard ? ' f25v-box-check-on' : ''}`} />
            Hazard
          </span>
          <span className="f25v-check">
            <span className={`f25v-box-check${report.report_near_miss ? ' f25v-box-check-on' : ''}`} />
            Near miss
          </span>
          <span className="f25v-check">
            <span className={`f25v-box-check${report.report_unsafe_condition ? ' f25v-box-check-on' : ''}`} />
            Unsafe condition
          </span>
          <span className="f25v-check">
            <span className={`f25v-box-check${report.report_other ? ' f25v-box-check-on' : ''}`} />
            Other
          </span>
          {report.report_other && report.report_other_text && (
            <span className="f25v-scope-other">{report.report_other_text}</span>
          )}
        </div>

        {/* Row 3 */}
        <div className="f25-grid f25-grid-3">
          <div className="f25-box">
            <span className="f25-label">Exact location / activity</span>
            <div className="f25v-value">{report.exact_location_activity || ''}</div>
          </div>
          <div className="f25-box">
            <span className="f25-label">Time seen</span>
            <div className="f25v-value">{report.time_seen || ''}</div>
          </div>
          <div className="f25-box">
            <span className="f25-label">Person notified and time</span>
            <div className="f25v-value">{report.person_notified_time || ''}</div>
          </div>
        </div>

        {/* Row 4 */}
        <div className="f25-grid f25-grid-2">
          <div className="f25-box f25-box-tall">
            <span className="f25-label">What happened or could have happened</span>
            <div className="f25v-value f25v-multiline">{report.what_happened || ''}</div>
          </div>
          <div className="f25-box f25-box-tall">
            <span className="f25-label">Immediate response and remaining risk</span>
            <div className="f25v-value f25v-multiline">{report.immediate_response || ''}</div>
          </div>
        </div>

        {/* Actions table */}
        <section className="f25-section">
          <h2 className="f25-section-title">Actions to prevent a recurrence</h2>
          <table className="f25-actions">
            <thead>
              <tr>
                <th className="f25-col-no">#</th>
                <th className="f25-col-action">Action required</th>
                <th className="f25-col-person">Responsible person</th>
                <th className="f25-col-due">Due date / time</th>
                <th className="f25-col-evidence">Evidence and date checked</th>
              </tr>
            </thead>
            <tbody>
              {actions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="f25v-empty-row">No actions recorded.</td>
                </tr>
              ) : (
                actions.map((row) => (
                  <tr key={row.id}>
                    <td className="f25-col-no">{row.row_no}</td>
                    <td className="f25v-cell f25v-cell-multiline">{row.action_required || ''}</td>
                    <td className="f25v-cell">{row.responsible_person || ''}</td>
                    <td className="f25v-cell">{row.due_date_time || ''}</td>
                    <td className="f25v-cell f25v-cell-multiline">{row.evidence_date_checked || ''}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Status */}
        <div className="f25-scope-row">
          <span className="f25-scope-label">Status</span>
          <span className="f25v-status-wrap">
            <span className={`f25-status f25-status-${report.status}`}>
              {STATUS_LABELS[report.status] || report.status}
            </span>
          </span>
        </div>

        {/* Row 6 */}
        <div className="f25-grid f25-grid-2">
          <div className="f25-box f25-box-tall">
            <span className="f25-label">Related report / photo ref.</span>
            <div className="f25v-value f25v-multiline">{report.related_report_ref || ''}</div>
          </div>
          <div className="f25-box f25-box-tall">
            <span className="f25-label">Outstanding action or closure evidence</span>
            <div className="f25v-value f25v-multiline">{report.outstanding_closure || ''}</div>
          </div>
        </div>

        {/* Sign-off */}
        <div className="f25-signoff">
          <div className="f25-signoff-col">
            <span className="f25-signoff-label">Reported by</span>
            <span className="f25-signoff-sub">Signature</span>
            {report.reported_by_signature_url ? (
              <img src={report.reported_by_signature_url} alt="Signature" className="f25v-sig-img" />
            ) : (
              <span className="f25v-sig-typed">{report.reported_by_signature || ''}</span>
            )}
            <span className="f25-signoff-sub">Name / role</span>
            <div className="f25v-value">{report.reported_by_name_role || ''}</div>
            <span className="f25-signoff-sub">Date</span>
            <div className="f25v-value">{report.reported_by_date || ''}</div>
          </div>

          <div className="f25-signoff-col">
            <span className="f25-signoff-label">Safety review</span>
            <span className="f25-signoff-sub">Signature</span>
            {report.safety_review_signature_url ? (
              <img src={report.safety_review_signature_url} alt="Signature" className="f25v-sig-img" />
            ) : (
              <span className="f25v-sig-typed">{report.safety_review_signature || ''}</span>
            )}
            <span className="f25-signoff-sub">Name / role</span>
            <div className="f25v-value">{report.safety_review_name_role || ''}</div>
            <span className="f25-signoff-sub">Date</span>
            <div className="f25v-value">{report.safety_review_date || ''}</div>
          </div>

          <div className="f25-signoff-col">
            <span className="f25-signoff-label">Closure verified by</span>
            <span className="f25-signoff-sub">Signature</span>
            {report.closeout_signature_url ? (
              <img src={report.closeout_signature_url} alt="Signature" className="f25v-sig-img" />
            ) : (
              <span className="f25v-sig-typed">{report.closeout_signature || ''}</span>
            )}
            <span className="f25-signoff-sub">Name / role</span>
            <div className="f25v-value">{report.closeout_name_role || ''}</div>
            <span className="f25-signoff-sub">Date</span>
            <div className="f25v-value">{report.closeout_date || ''}</div>
          </div>
        </div>

        {/* Footer */}
        <footer className="f25-footer">
          <div className="f25-footer-left">DKC / T3 / Rev 02</div>
          <div className="f25-footer-mid">DD/MM/YYYY</div>
          <div className="f25-footer-mid">24-hour time</div>
          <div className="f25-footer-right">Sheet {report.sheet_of || ''} of</div>
        </footer>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this record?"
        message="This will permanently remove the hazard report, all actions, and all signature images. This action cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}