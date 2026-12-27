import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import {
  deleteSignatureByUrl,
  deleteEvidenceByUrl,
  uploadSignature,
  uploadEvidence,
} from '../../lib/storage';
import ConfirmModal from '../../components/ui/ConfirmModal';
import SignatureCell from '../../components/ui/SignatureCell';
import EvidenceUpload from '../../components/ui/EvidenceUpload';
import useToast from '../../components/ui/useToast';
import './HazardReportRecordViewPage.css';
import './HazardReportPrint.css';
import StoredImg from '../../components/ui/StoredImg';

const STATUS_LABELS = {
  open: 'Open',
  escalated: 'Escalated',
  awaiting: 'Awaiting verification',
  closed: 'Closed',
};

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'escalated', label: 'Escalated' },
  { value: 'awaiting', label: 'Awaiting verification' },
  { value: 'closed', label: 'Closed' },
];

const EMPTY_ACTION = (row_no) => ({
  row_no,
  action_required: '',
  responsible_person: '',
  due_date_time: '',
  evidence_date_checked: '',
});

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

  // status panel
  const [statusDraft, setStatusDraft] = useState('open');
  const [closureSignature, setClosureSignature] = useState('');
  const [closureSignatureFile, setClosureSignatureFile] = useState(null);
  const [closureDate, setClosureDate] = useState('');
  const [closureNameRole, setClosureNameRole] = useState('');
  const [closureEvidence, setClosureEvidence] = useState([]);
  const [savingStatus, setSavingStatus] = useState(false);

  // edit mode
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editActions, setEditActions] = useState([]);
  const [editSignatureFiles, setEditSignatureFiles] = useState({});
  const [editRelatedEvidence, setEditRelatedEvidence] = useState([]);
  const [editClosureEvidence, setEditClosureEvidence] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);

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
      setStatusDraft(repData.status || 'open');
      setClosureSignature(repData.closeout_signature || '');
      setClosureDate(repData.closeout_date || '');
      setClosureNameRole(repData.closeout_name_role || '');
      setClosureEvidence(repData.outstanding_closure_evidence || []);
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
        report.reported_by_signature_url,
        report.safety_review_signature_url,
        report.closeout_signature_url,
      ].filter(Boolean);

      const evUrls = [
        ...(report.related_report_evidence || []),
        ...(report.outstanding_closure_evidence || []),
      ].filter(Boolean);

      await Promise.all(sigUrls.map((u) => deleteSignatureByUrl(u)));
      await Promise.all(evUrls.map((u) => deleteEvidenceByUrl(u)));

      const { error: delError } = await supabase
        .from('hazard_reports')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      toast.success('Record deleted', 'The report, actions, signatures, and evidence were removed.');
      navigate('/hazard-report/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  async function handleSaveStatus() {
    setSavingStatus(true);
    try {
      let closeoutSigUrl = report.closeout_signature_url;

      if (closureSignatureFile) {
        closeoutSigUrl = await uploadSignature(closureSignatureFile);
      }

      const { error: updateError } = await supabase
        .from('hazard_reports')
        .update({
          status: statusDraft,
          closeout_signature: closureSignature,
          closeout_signature_url: closeoutSigUrl,
          closeout_date: closureDate || null,
          closeout_name_role: closureNameRole,
          outstanding_closure_evidence: closureEvidence,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (updateError) throw updateError;

      setReport((r) => ({
        ...r,
        status: statusDraft,
        closeout_signature: closureSignature,
        closeout_signature_url: closeoutSigUrl,
        closeout_date: closureDate || null,
        closeout_name_role: closureNameRole,
        outstanding_closure_evidence: closureEvidence,
      }));
      setClosureSignatureFile(null);

      toast.success('Status updated', `Record status set to ${STATUS_LABELS[statusDraft]}.`);
    } catch (err) {
      toast.error('Update failed', err.message || 'Please try again.');
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleAddClosureEvidence(files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setClosureEvidence((u) => [...u, ...uploaded]);
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  /* ---------- Edit mode ---------- */

  function startEdit() {
    setEditForm({
      record_no: report.record_no || '',
      date: report.date || '',
      work_area: report.work_area || '',
      report_hazard: !!report.report_hazard,
      report_near_miss: !!report.report_near_miss,
      report_unsafe_condition: !!report.report_unsafe_condition,
      report_other: !!report.report_other,
      report_other_text: report.report_other_text || '',
      exact_location_activity: report.exact_location_activity || '',
      time_seen: report.time_seen || '',
      person_notified_time: report.person_notified_time || '',
      what_happened: report.what_happened || '',
      immediate_response: report.immediate_response || '',
      status: report.status || 'open',
      related_report_ref: report.related_report_ref || '',
      outstanding_closure: report.outstanding_closure || '',
      sheet_of: report.sheet_of || '',
      reported_by_name_role: report.reported_by_name_role || '',
      reported_by_signature: report.reported_by_signature || '',
      reported_by_date: report.reported_by_date || '',
      safety_review_name_role: report.safety_review_name_role || '',
      safety_review_signature: report.safety_review_signature || '',
      safety_review_date: report.safety_review_date || '',
      closeout_name_role: report.closeout_name_role || '',
      closeout_signature: report.closeout_signature || '',
      closeout_date: report.closeout_date || '',
    });
    setEditActions(
      actions.length
        ? actions.map((a, i) => ({
            row_no: i + 1,
            action_required: a.action_required || '',
            responsible_person: a.responsible_person || '',
            due_date_time: a.due_date_time || '',
            evidence_date_checked: a.evidence_date_checked || '',
          }))
        : [EMPTY_ACTION(1)]
    );
    setEditSignatureFiles({});
    setEditRelatedEvidence(report.related_report_evidence || []);
    setEditClosureEvidence(report.outstanding_closure_evidence || []);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setEditForm(null);
    setEditActions([]);
    setEditSignatureFiles({});
    setEditRelatedEvidence([]);
    setEditClosureEvidence([]);
  }

  function editUpdate(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setEditForm((f) => ({ ...f, [field]: value }));
    };
  }

  function editActionChange(index, field, value) {
    setEditActions((rows) =>
      rows.map((r, i) => (i === index ? { ...r, [field]: value } : r))
    );
  }

  function addEditAction() {
    setEditActions((rows) => [...rows, EMPTY_ACTION(rows.length ? rows[rows.length - 1].row_no + 1 : 1)]);
  }

  function removeEditAction(index) {
    setEditActions((rows) =>
      rows.filter((_, i) => i !== index).map((r, i) => ({ ...r, row_no: i + 1 }))
    );
  }

  function handleEditSignature(key, { blob, typed }) {
    editUpdate(`${key}_signature`)({ target: { value: typed } });
    if (blob) {
      setEditSignatureFiles((s) => ({ ...s, [key]: blob }));
    } else {
      setEditSignatureFiles((s) => {
        const copy = { ...s };
        delete copy[key];
        return copy;
      });
    }
  }

  async function handleAddEditRelated(files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setEditRelatedEvidence((u) => [...u, ...uploaded]);
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  async function handleAddEditClosure(files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setEditClosureEvidence((u) => [...u, ...uploaded]);
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  async function saveEdit() {
    setSavingEdit(true);
    try {
      let reportedUrl = report.reported_by_signature_url;
      let safetyUrl = report.safety_review_signature_url;
      let closeoutUrl = report.closeout_signature_url;

      if (editSignatureFiles.reported_by) {
        reportedUrl = await uploadSignature(editSignatureFiles.reported_by);
      }
      if (editSignatureFiles.safety_review) {
        safetyUrl = await uploadSignature(editSignatureFiles.safety_review);
      }
      if (editSignatureFiles.closeout) {
        closeoutUrl = await uploadSignature(editSignatureFiles.closeout);
      }

      const payload = {
        ...editForm,
        reported_by_signature_url: reportedUrl,
        safety_review_signature_url: safetyUrl,
        closeout_signature_url: closeoutUrl,
        related_report_evidence: editRelatedEvidence,
        outstanding_closure_evidence: editClosureEvidence,
        updated_at: new Date().toISOString(),
      };

      const { error: upError } = await supabase
        .from('hazard_reports')
        .update(payload)
        .eq('id', id);
      if (upError) throw upError;

      // replace actions
      const { error: delActError } = await supabase
        .from('hazard_report_actions')
        .delete()
        .eq('report_id', id);
      if (delActError) throw delActError;

      const cleanActions = editActions
        .filter(
          (r) =>
            r.action_required ||
            r.responsible_person ||
            r.due_date_time ||
            r.evidence_date_checked
        )
        .map((r) => ({ ...r, report_id: id }));

      if (cleanActions.length) {
        const { error: insActError } = await supabase
          .from('hazard_report_actions')
          .insert(cleanActions);
        if (insActError) throw insActError;
      }

      // reload
      const { data: repData } = await supabase
        .from('hazard_reports')
        .select('*')
        .eq('id', id)
        .single();
      const { data: actData } = await supabase
        .from('hazard_report_actions')
        .select('*')
        .eq('report_id', id)
        .order('row_no', { ascending: true });

      setReport(repData);
      setActions(actData || []);
      setStatusDraft(repData.status || 'open');
      setClosureSignature(repData.closeout_signature || '');
      setClosureDate(repData.closeout_date || '');
      setClosureNameRole(repData.closeout_name_role || '');
      setClosureEvidence(repData.outstanding_closure_evidence || []);

      setEditing(false);
      setEditForm(null);
      toast.success('Record updated', 'Changes saved.');
    } catch (err) {
      toast.error('Update failed', err.message || 'Please try again.');
    } finally {
      setSavingEdit(false);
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

  const showClosureFields = statusDraft === 'awaiting' || statusDraft === 'closed';
  const form = editing ? editForm : null;

  return (
    <div className="f25v-page">
      <div className="f25v-actions no-print">
        <Link to="/hazard-report/records" className="f25v-back">← Back to records</Link>
        <div className="f25v-actions-right">
          {editing ? (
            <>
              <button className="f25v-btn f25v-btn-ghost" onClick={cancelEdit} disabled={savingEdit}>
                Cancel
              </button>
              <button className="f25v-btn f25v-btn-primary" onClick={saveEdit} disabled={savingEdit}>
                {savingEdit ? 'Saving…' : 'Save changes'}
              </button>
            </>
          ) : (
            <>
              <button className="f25v-btn f25v-btn-ghost" onClick={() => setConfirmOpen(true)}>
                Delete
              </button>
              <button className="f25v-btn f25v-btn-secondary" onClick={startEdit}>
                Edit
              </button>
              <button className="f25v-btn f25v-btn-primary" onClick={handlePrint}>
                Download PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Status update panel (only when not editing) */}
      {!editing && (
        <div className="f25v-status-panel no-print">
          <div className="f25v-status-row">
            <span className="f25v-status-label">Status</span>
            <div className="f25v-status-options">
              {STATUS_OPTIONS.map((opt) => (
                <label className="f25v-status-option" key={opt.value}>
                  <input
                    type="radio"
                    name="status"
                    checked={statusDraft === opt.value}
                    onChange={() => setStatusDraft(opt.value)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {showClosureFields && (
            <div className="f25v-closure">
              <div className="f25v-closure-col">
                <span className="f25v-closure-label">Closure verified by</span>
                <span className="f25v-closure-sub">Signature</span>
                <SignatureCell
                  typed={closureSignature}
                  imageBlob={closureSignatureFile}
                  imageUrl={report.closeout_signature_url || ''}
                  onApply={(payload) => {
                    setClosureSignature(payload.typed);
                    setClosureSignatureFile(payload.blob);
                  }}
                />
                <span className="f25v-closure-sub">Name / role</span>
                <input
                  className="f25v-closure-input"
                  value={closureNameRole}
                  onChange={(e) => setClosureNameRole(e.target.value)}
                />
                <span className="f25v-closure-sub">Date</span>
                <input
                  className="f25v-closure-input"
                  type="date"
                  value={closureDate || ''}
                  onChange={(e) => setClosureDate(e.target.value)}
                />
              </div>

              <div className="f25v-closure-col">
                <span className="f25v-closure-label">Closure evidence</span>
                <EvidenceUpload
                  urls={closureEvidence}
                  onAddFiles={handleAddClosureEvidence}
                  onRemoveUrl={(url) =>
                    setClosureEvidence((u) => u.filter((x) => x !== url))
                  }
                />
              </div>
            </div>
          )}

          <div className="f25v-status-actions">
            <button
              type="button"
              className="f25v-btn f25v-btn-primary"
              onClick={handleSaveStatus}
              disabled={savingStatus}
            >
              {savingStatus ? 'Saving…' : 'Save status'}
            </button>
          </div>
        </div>
      )}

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
            {editing ? (
              <div className="f25-record-line">
                <span>T3-F25-</span>
                <input
                  className="f25-input f25-input-inline"
                  value={form.record_no}
                  readOnly
                />
              </div>
            ) : (
              <div className="f25v-value f25v-value-strong">T3-F25-{report.record_no || ''}</div>
            )}
          </div>
          <div className="f25-box">
            <span className="f25-label">Date</span>
            {editing ? (
              <input className="f25-input" type="date" value={form.date} onChange={editUpdate('date')} />
            ) : (
              <div className="f25v-value">{report.date || ''}</div>
            )}
          </div>
          <div className="f25-box">
            <span className="f25-label">Work area / platform</span>
            {editing ? (
              <input className="f25-input" value={form.work_area} onChange={editUpdate('work_area')} />
            ) : (
              <div className="f25v-value">{report.work_area || ''}</div>
            )}
          </div>
        </div>

        {/* Report */}
        <div className="f25-scope-row">
          <span className="f25-scope-label">Report</span>
          {editing ? (
            <>
              <label className="f25-check">
                <input type="checkbox" checked={form.report_hazard} onChange={editUpdate('report_hazard')} />
                <span>Hazard</span>
              </label>
              <label className="f25-check">
                <input type="checkbox" checked={form.report_near_miss} onChange={editUpdate('report_near_miss')} />
                <span>Near miss</span>
              </label>
              <label className="f25-check">
                <input type="checkbox" checked={form.report_unsafe_condition} onChange={editUpdate('report_unsafe_condition')} />
                <span>Unsafe condition</span>
              </label>
              <label className="f25-check">
                <input type="checkbox" checked={form.report_other} onChange={editUpdate('report_other')} />
                <span>Other</span>
              </label>
              {form.report_other && (
                <input
                  className="f25-scope-other-input"
                  value={form.report_other_text}
                  onChange={editUpdate('report_other_text')}
                  placeholder="Specify other report"
                />
              )}
            </>
          ) : (
            <>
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
            </>
          )}
        </div>

        {/* Row 3 */}
        <div className="f25-grid f25-grid-3">
          <div className="f25-box">
            <span className="f25-label">Exact location / activity</span>
            {editing ? (
              <input className="f25-input" value={form.exact_location_activity} onChange={editUpdate('exact_location_activity')} />
            ) : (
              <div className="f25v-value">{report.exact_location_activity || ''}</div>
            )}
          </div>
          <div className="f25-box">
            <span className="f25-label">Time seen</span>
            {editing ? (
              <input className="f25-input" value={form.time_seen} onChange={editUpdate('time_seen')} />
            ) : (
              <div className="f25v-value">{report.time_seen || ''}</div>
            )}
          </div>
          <div className="f25-box">
            <span className="f25-label">Person notified and time</span>
            {editing ? (
              <input className="f25-input" value={form.person_notified_time} onChange={editUpdate('person_notified_time')} />
            ) : (
              <div className="f25v-value">{report.person_notified_time || ''}</div>
            )}
          </div>
        </div>

        {/* Row 4 */}
        <div className="f25-grid f25-grid-2">
          <div className="f25-box f25-box-tall">
            <span className="f25-label">What happened or could have happened</span>
            {editing ? (
              <textarea className="f25-textarea" rows={4} value={form.what_happened} onChange={editUpdate('what_happened')} />
            ) : (
              <div className="f25v-value f25v-multiline">{report.what_happened || ''}</div>
            )}
          </div>
          <div className="f25-box f25-box-tall">
            <span className="f25-label">Immediate response and remaining risk</span>
            {editing ? (
              <textarea className="f25-textarea" rows={4} value={form.immediate_response} onChange={editUpdate('immediate_response')} />
            ) : (
              <div className="f25v-value f25v-multiline">{report.immediate_response || ''}</div>
            )}
          </div>
        </div>

        {/* Actions */}
        <section className="f25-section">
          <h2 className="f25-section-title">Actions to prevent a recurrence</h2>
          {editing ? (
            <div className="f25-actions-wrap">
              <table className="f25-actions">
                <thead>
                  <tr>
                    <th className="f25-col-no">#</th>
                    <th className="f25-col-action">Action required</th>
                    <th className="f25-col-person">Responsible person</th>
                    <th className="f25-col-due">Due date / time</th>
                    <th className="f25-col-evidence">Evidence and date checked</th>
                    <th className="f25-col-tableaction no-print"></th>
                  </tr>
                </thead>
                <tbody>
                  {editActions.map((row, index) => (
                    <tr key={row.row_no}>
                      <td className="f25-col-no">{row.row_no}</td>
                      <td>
                        <textarea
                          className="f25-cell-area"
                          rows={2}
                          value={row.action_required}
                          onChange={(e) => editActionChange(index, 'action_required', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          className="f25-cell-input"
                          value={row.responsible_person}
                          onChange={(e) => editActionChange(index, 'responsible_person', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          className="f25-cell-input"
                          value={row.due_date_time}
                          onChange={(e) => editActionChange(index, 'due_date_time', e.target.value)}
                        />
                      </td>
                      <td>
                        <textarea
                          className="f25-cell-area"
                          rows={2}
                          value={row.evidence_date_checked}
                          onChange={(e) => editActionChange(index, 'evidence_date_checked', e.target.value)}
                        />
                      </td>
                      <td className="f25-col-tableaction no-print">
                        <button
                          type="button"
                          className="f25-row-remove"
                          onClick={() => removeEditAction(index)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="f25-actions-actions no-print">
                <button type="button" className="f25-add-action" onClick={addEditAction}>
                  + Add action
                </button>
              </div>
            </div>
          ) : (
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
          )}
        </section>

        {/* Status row */}
        <div className="f25-scope-row">
          <span className="f25-scope-label">Status</span>
          <span className="f25v-status-wrap">
            <span className={`f25-status f25-status-${editing ? form.status : report.status}`}>
              {STATUS_LABELS[editing ? form.status : report.status] || (editing ? form.status : report.status)}
            </span>
          </span>
        </div>

        {/* Row 6 */}
        <div className="f25-grid f25-grid-2">
          <div className="f25-box f25-box-tall">
            <span className="f25-label">Related report / photo ref.</span>
            {editing ? (
              <>
                <textarea className="f25-textarea" rows={3} value={form.related_report_ref} onChange={editUpdate('related_report_ref')} />
                <EvidenceUpload
                  urls={editRelatedEvidence}
                  onAddFiles={handleAddEditRelated}
                  onRemoveUrl={(url) => setEditRelatedEvidence((u) => u.filter((x) => x !== url))}
                />
              </>
            ) : (
              <>
                <div className="f25v-value f25v-multiline">{report.related_report_ref || ''}</div>
                {report.related_report_evidence?.length > 0 && (
                  <div className="f25v-evidence">
                    {report.related_report_evidence.map((url) => (
                      <StoredImg key={url} src={url} alt="Evidence" className="f25v-evidence-img" />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
          <div className="f25-box f25-box-tall">
            <span className="f25-label">Outstanding action or closure evidence</span>
            {editing ? (
              <>
                <textarea className="f25-textarea" rows={3} value={form.outstanding_closure} onChange={editUpdate('outstanding_closure')} />
                <EvidenceUpload
                  urls={editClosureEvidence}
                  onAddFiles={handleAddEditClosure}
                  onRemoveUrl={(url) => setEditClosureEvidence((u) => u.filter((x) => x !== url))}
                />
              </>
            ) : (
              <>
                <div className="f25v-value f25v-multiline">{report.outstanding_closure || ''}</div>
                {report.outstanding_closure_evidence?.length > 0 && (
                  <div className="f25v-evidence">
                    {report.outstanding_closure_evidence.map((url) => (
                      <StoredImg key={url} src={url} alt="Evidence" className="f25v-evidence-img" />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Sign-off */}
        <div className="f25-signoff">
          <div className="f25-signoff-col">
            <span className="f25-signoff-label">Reported by</span>
            <span className="f25-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.reported_by_signature}
                imageBlob={editSignatureFiles.reported_by || null}
                imageUrl={report.reported_by_signature_url || ''}
                onApply={(payload) => handleEditSignature('reported_by', payload)}
              />
            ) : report.reported_by_signature_url ? (
              <StoredImg src={report.reported_by_signature_url} alt="Signature" className="f25v-sig-img" />
            ) : (
              <span className="f25v-sig-typed">{report.reported_by_signature || ''}</span>
            )}
            <span className="f25-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f25-signoff-line" value={form.reported_by_name_role} onChange={editUpdate('reported_by_name_role')} />
            ) : (
              <div className="f25v-value">{report.reported_by_name_role || ''}</div>
            )}
            <span className="f25-signoff-sub">Date</span>
            {editing ? (
              <input className="f25-signoff-line" type="date" value={form.reported_by_date} onChange={editUpdate('reported_by_date')} />
            ) : (
              <div className="f25v-value">{report.reported_by_date || ''}</div>
            )}
          </div>

          <div className="f25-signoff-col">
            <span className="f25-signoff-label">Safety review</span>
            <span className="f25-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.safety_review_signature}
                imageBlob={editSignatureFiles.safety_review || null}
                imageUrl={report.safety_review_signature_url || ''}
                onApply={(payload) => handleEditSignature('safety_review', payload)}
              />
            ) : report.safety_review_signature_url ? (
              <StoredImg src={report.safety_review_signature_url} alt="Signature" className="f25v-sig-img" />
            ) : (
              <span className="f25v-sig-typed">{report.safety_review_signature || ''}</span>
            )}
            <span className="f25-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f25-signoff-line" value={form.safety_review_name_role} onChange={editUpdate('safety_review_name_role')} />
            ) : (
              <div className="f25v-value">{report.safety_review_name_role || ''}</div>
            )}
            <span className="f25-signoff-sub">Date</span>
            {editing ? (
              <input className="f25-signoff-line" type="date" value={form.safety_review_date} onChange={editUpdate('safety_review_date')} />
            ) : (
              <div className="f25v-value">{report.safety_review_date || ''}</div>
            )}
          </div>

          <div className="f25-signoff-col">
            <span className="f25-signoff-label">Closure verified by</span>
            <span className="f25-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.closeout_signature}
                imageBlob={editSignatureFiles.closeout || null}
                imageUrl={report.closeout_signature_url || ''}
                onApply={(payload) => handleEditSignature('closeout', payload)}
              />
            ) : report.closeout_signature_url ? (
              <StoredImg src={report.closeout_signature_url} alt="Signature" className="f25v-sig-img" />
            ) : (
              <span className="f25v-sig-typed">{report.closeout_signature || ''}</span>
            )}
            <span className="f25-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f25-signoff-line" value={form.closeout_name_role} onChange={editUpdate('closeout_name_role')} />
            ) : (
              <div className="f25v-value">{report.closeout_name_role || ''}</div>
            )}
            <span className="f25-signoff-sub">Date</span>
            {editing ? (
              <input className="f25-signoff-line" type="date" value={form.closeout_date} onChange={editUpdate('closeout_date')} />
            ) : (
              <div className="f25v-value">{report.closeout_date || ''}</div>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="f25-footer">
          <div className="f25-footer-left">DKC / T3 / Rev 02</div>
          <div className="f25-footer-mid">DD/MM/YYYY</div>
          <div className="f25-footer-mid">24-hour time</div>
          <div className="f25-footer-right">
            Sheet {editing ? form.sheet_of : report.sheet_of || ''} of
          </div>
        </footer>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this record?"
        message="This will permanently remove the hazard report, all actions, signatures, and evidence images. This action cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}