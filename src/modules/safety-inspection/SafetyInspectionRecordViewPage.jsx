import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { deleteSignatureByUrl, deleteEvidenceByUrl } from '../../lib/storage';
import ConfirmModal from '../../components/ui/ConfirmModal';
import useToast from '../../components/ui/useToast';
import './SafetyInspectionRecordViewPage.css';
import './SafetyInspectionPrint.css';

export default function SafetyInspectionRecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [inspection, setInspection] = useState(null);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: insData, error: insError } = await supabase
        .from('safety_inspections')
        .select('*')
        .eq('id', id)
        .single();

      if (insError) {
        setError(insError.message);
        setLoading(false);
        return;
      }

      const { data: fData } = await supabase
        .from('safety_inspection_findings')
        .select('*')
        .eq('inspection_id', id)
        .order('row_no', { ascending: true });

      setInspection(insData);
      setFindings(fData || []);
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
      const sigUrls = [
        inspection.inspected_by_signature_url,
        inspection.supervisor_signature_url,
        inspection.closeout_signature_url,
      ].filter(Boolean);

      const evUrls = [
        ...(inspection.closed_items_evidence || []),
        ...findings.flatMap((f) => f.evidence_urls || []),
      ].filter(Boolean);

      await Promise.all(sigUrls.map((u) => deleteSignatureByUrl(u)));
      await Promise.all(evUrls.map((u) => deleteEvidenceByUrl(u)));

      const { error: delError } = await supabase
        .from('safety_inspections')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      toast.success('Record deleted', 'The inspection, findings, signatures, and evidence were removed.');
      navigate('/safety-inspection/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <p className="f28v-state">Loading…</p>;

  if (error && !inspection) {
    return (
      <div className="f28v-state">
        <p className="f28v-error">{error}</p>
        <Link to="/safety-inspection/records" className="f28v-back">← Back to records</Link>
      </div>
    );
  }

  if (!inspection) return null;

  return (
    <div className="f28v-page">
      <div className="f28v-actions no-print">
        <Link to="/safety-inspection/records" className="f28v-back">← Back to records</Link>
        <div className="f28v-actions-right">
          <button className="f28v-btn f28v-btn-ghost" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
          <button className="f28v-btn f28v-btn-primary" onClick={handlePrint}>
            Download PDF
          </button>
        </div>
      </div>

      <div className="f28-document f28v-document">
        {/* Header */}
        <header className="f28-header">
          <div className="f28-header-left">
            <img src="/images/dk_logo.jpg" alt="Company logo" className="f28-logo-img" />
            <div className="f28-header-titles">
              <p className="f28-project-line">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
              <h1 className="f28-doc-title">Safety inspection and actions</h1>
            </div>
          </div>
          <div className="f28-form-code">F28</div>
        </header>

        <p className="f28-instruction">
          Record the inspection findings, assign each action and verify closure against the agreed requirement.
        </p>

        {/* Row 1 */}
        <div className="f28-grid f28-grid-3">
          <div className="f28-box">
            <span className="f28-label">Record no.</span>
            <div className="f28v-value f28v-value-strong">T3-F28-{inspection.record_no || ''}</div>
          </div>
          <div className="f28-box">
            <span className="f28-label">Date</span>
            <div className="f28v-value">{inspection.date || ''}</div>
          </div>
          <div className="f28-box">
            <span className="f28-label">Work area / platform</span>
            <div className="f28v-value">{inspection.work_area || ''}</div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="f28-grid f28-grid-3">
          <div className="f28-box">
            <span className="f28-label">Inspection type / time</span>
            <div className="f28v-value">{inspection.inspection_type_time || ''}</div>
          </div>
          <div className="f28-box">
            <span className="f28-label">Team or subcontractor</span>
            <div className="f28v-value">{inspection.team_subcontractor || ''}</div>
          </div>
          <div className="f28-box">
            <span className="f28-label">Inspection checklist ref.</span>
            <div className="f28v-value">{inspection.checklist_ref || ''}</div>
          </div>
        </div>

        {/* Scope */}
        <div className="f28-scope-row">
          <span className="f28-scope-label">Scope</span>
          <span className="f28v-check">
            <span className={`f28v-box-check${inspection.scope_work_area ? ' f28v-box-check-on' : ''}`} />
            Work area
          </span>
          <span className="f28v-check">
            <span className={`f28v-box-check${inspection.scope_plant_tools ? ' f28v-box-check-on' : ''}`} />
            Plant and tools
          </span>
          <span className="f28v-check">
            <span className={`f28v-box-check${inspection.scope_housekeeping ? ' f28v-box-check-on' : ''}`} />
            Housekeeping
          </span>
          <span className="f28v-check">
            <span className={`f28v-box-check${inspection.scope_access ? ' f28v-box-check-on' : ''}`} />
            Access
          </span>
          <span className="f28v-check">
            <span className={`f28v-box-check${inspection.scope_other ? ' f28v-box-check-on' : ''}`} />
            Other
          </span>
          {inspection.scope_other && inspection.scope_other_text && (
            <span className="f28v-scope-other">{inspection.scope_other_text}</span>
          )}
        </div>

        {/* Findings */}
        <section className="f28-section">
          <h2 className="f28-section-title">Findings and follow-up</h2>
          <table className="f28-findings">
            <thead>
              <tr>
                <th className="f28-col-no">#</th>
                <th className="f28-col-finding">Location / finding</th>
                <th className="f28-col-priority">Priority</th>
                <th className="f28-col-action">Immediate action / correction required</th>
                <th className="f28-col-owner">Owner and due date</th>
                <th className="f28-col-evidence">Evidence, date and verifier</th>
              </tr>
            </thead>
            <tbody>
              {findings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="f28v-empty-row">No findings recorded.</td>
                </tr>
              ) : (
                findings.map((row) => (
                  <tr key={row.id}>
                    <td className="f28-col-no">{row.row_no}</td>
                    <td className="f28v-cell f28v-cell-multiline">{row.location_finding || ''}</td>
                    <td className="f28v-cell">{row.priority || ''}</td>
                    <td className="f28v-cell f28v-cell-multiline">{row.immediate_action || ''}</td>
                    <td className="f28v-cell f28v-cell-multiline">{row.owner_due_date || ''}</td>
                    <td className="f28v-cell f28v-cell-multiline">
                      {row.evidence_date_verifier || ''}
                      {row.evidence_urls?.length > 0 && (
                        <div className="f28v-evidence">
                          {row.evidence_urls.map((url) => (
                            <img
                              key={url}
                              src={url}
                              alt="Evidence"
                              className="f28v-row-evidence-img"
                            />
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Row 4 */}
        <div className="f28-grid f28-grid-2">
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Issues escalated, to whom and when</span>
            <div className="f28v-value f28v-multiline">{inspection.issues_escalated || ''}</div>
          </div>
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Related F25 / F26 ref.</span>
            <div className="f28v-value f28v-multiline">{inspection.related_f25_f26_ref || ''}</div>
          </div>
        </div>

        {/* Row 5 */}
        <div className="f28-grid f28-grid-2">
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Outstanding items and next review date</span>
            <div className="f28v-value f28v-multiline">{inspection.outstanding_items || ''}</div>
          </div>
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Closed items / evidence ref.</span>
            <div className="f28v-value f28v-multiline">{inspection.closed_items || ''}</div>
            {inspection.closed_items_evidence?.length > 0 && (
              <div className="f28v-evidence">
                {inspection.closed_items_evidence.map((url) => (
                  <img key={url} src={url} alt="Evidence" className="f28v-evidence-img" />
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="f28-followup-note">
          Use the project inspection checklist for the task. Raise urgent matters immediately through the site process.
        </p>

        {/* Sign-off */}
        <div className="f28-signoff">
          <div className="f28-signoff-col">
            <span className="f28-signoff-label">Inspected by</span>
            <span className="f28-signoff-sub">Signature</span>
            {inspection.inspected_by_signature_url ? (
              <img src={inspection.inspected_by_signature_url} alt="Signature" className="f28v-sig-img" />
            ) : (
              <span className="f28v-sig-typed">{inspection.inspected_by_signature || ''}</span>
            )}
            <span className="f28-signoff-sub">Name / role</span>
            <div className="f28v-value">{inspection.inspected_by_name_role || ''}</div>
            <span className="f28-signoff-sub">Date</span>
            <div className="f28v-value">{inspection.inspected_by_date || ''}</div>
          </div>

          <div className="f28-signoff-col">
            <span className="f28-signoff-label">Responsible supervisor</span>
            <span className="f28-signoff-sub">Signature</span>
            {inspection.supervisor_signature_url ? (
              <img src={inspection.supervisor_signature_url} alt="Signature" className="f28v-sig-img" />
            ) : (
              <span className="f28v-sig-typed">{inspection.supervisor_signature || ''}</span>
            )}
            <span className="f28-signoff-sub">Name / role</span>
            <div className="f28v-value">{inspection.supervisor_name_role || ''}</div>
            <span className="f28-signoff-sub">Date</span>
            <div className="f28v-value">{inspection.supervisor_date || ''}</div>
          </div>

          <div className="f28-signoff-col">
            <span className="f28-signoff-label">Close-out verified by</span>
            <span className="f28-signoff-sub">Signature</span>
            {inspection.closeout_signature_url ? (
              <img src={inspection.closeout_signature_url} alt="Signature" className="f28v-sig-img" />
            ) : (
              <span className="f28v-sig-typed">{inspection.closeout_signature || ''}</span>
            )}
            <span className="f28-signoff-sub">Name / role</span>
            <div className="f28v-value">{inspection.closeout_name_role || ''}</div>
            <span className="f28-signoff-sub">Date</span>
            <div className="f28v-value">{inspection.closeout_date || ''}</div>
          </div>
        </div>

        {/* Footer */}
        <footer className="f28-footer">
          <div className="f28-footer-left">DKC / T3 / Rev 02</div>
          <div className="f28-footer-mid">DD/MM/YYYY</div>
          <div className="f28-footer-mid">24-hour time</div>
          <div className="f28-footer-right">Sheet {inspection.sheet_of || ''} of</div>
        </footer>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this record?"
        message="This will permanently remove the safety inspection, findings, signatures, and evidence images. This action cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}