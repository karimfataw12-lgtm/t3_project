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
import useToast from '../../components/ui/useToast';
import './SafetyInspectionRecordViewPage.css';
import './SafetyInspectionPrint.css';
import StoredImg from '../../components/ui/StoredImg';
import PhotoAttachments from '../../components/ui/PhotoAttachments';
import RowPhotoButton from '../../components/ui/RowPhotoButton';
import InspectionTypeTime from './InspectionTypeTime';
import DateTimeField from '../../components/ui/DateTimeField';
import ListSelect from '../../components/ui/ListSelect';
import NameTags from '../../components/ui/NameTags';
import CapaLinks from '../capa/CapaLinks';
import useCapaActions from '../capa/useCapaActions';

const EMPTY_FINDING = (row_no) => ({
  row_no,
  location_finding: '',
  priority: '',
  immediate_action: '',
  owner_due_date: '',
  evidence_date_verifier: '',
  evidence_urls: [],
});

export default function SafetyInspectionRecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [inspection, setInspection] = useState(null);
  const [findings, setFindings] = useState([]);
  const capa = useCapaActions('finding', id);
  const findingRef = (row) => `T3-F28-${inspection.record_no} – Finding ${row.row_no}`;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // edit mode
  const [editing, setEditing] = useState(false);
  const [editCaptions, setEditCaptions] = useState({});
  const [editForm, setEditForm] = useState(null);
  const [editFindings, setEditFindings] = useState([]);
  const [editSignatureFiles, setEditSignatureFiles] = useState({});
  const [editClosedEvidence, setEditClosedEvidence] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);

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

      const { error: delError } = await supabase
        .from('safety_inspections')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      await Promise.all(sigUrls.map((u) => deleteSignatureByUrl(u)));
      await Promise.all(evUrls.map((u) => deleteEvidenceByUrl(u)));

      toast.success('Record deleted', 'The inspection, findings, signatures, and evidence were removed.');
      navigate('/safety-inspection/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  /* ---------- Edit mode ---------- */

  function startEdit() {
    setEditForm({
      record_no: inspection.record_no || '',
      date: inspection.date || '',
      work_area: inspection.work_area || '',
      inspection_type_time: inspection.inspection_type_time || '',
      team_subcontractor: inspection.team_subcontractor || '',
      checklist_ref: inspection.checklist_ref || '',
      scope_work_area: !!inspection.scope_work_area,
      scope_plant_tools: !!inspection.scope_plant_tools,
      scope_housekeeping: !!inspection.scope_housekeeping,
      scope_access: !!inspection.scope_access,
      scope_other: !!inspection.scope_other,
      scope_other_text: inspection.scope_other_text || '',
      issues_escalated: inspection.issues_escalated || '',
      related_f25_f26_ref: inspection.related_f25_f26_ref || '',
      outstanding_items: inspection.outstanding_items || '',
      closed_items: inspection.closed_items || '',
      sheet_of: inspection.sheet_of || '',
      inspected_by_name_role: inspection.inspected_by_name_role || '',
      inspected_by_signature: inspection.inspected_by_signature || '',
      inspected_by_date: inspection.inspected_by_date || '',
      supervisor_name_role: inspection.supervisor_name_role || '',
      supervisor_signature: inspection.supervisor_signature || '',
      supervisor_date: inspection.supervisor_date || '',
      closeout_name_role: inspection.closeout_name_role || '',
      closeout_signature: inspection.closeout_signature || '',
      closeout_date: inspection.closeout_date || '',
    });

    setEditFindings(
      findings.length
        ? findings.map((f, i) => ({
            row_no: i + 1,
            location_finding: f.location_finding || '',
            priority: f.priority || '',
            status: f.status || '',
            status_counts: f.status_counts || '',
            immediate_action: f.immediate_action || '',
            owner_due_date: f.owner_due_date || '',
            evidence_date_verifier: f.evidence_date_verifier || '',
            evidence_urls: f.evidence_urls || [],
          }))
        : [EMPTY_FINDING(1)]
    );

    setEditSignatureFiles({});
    setEditClosedEvidence(inspection.closed_items_evidence || []);
    setEditCaptions(inspection.photo_captions || {});
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setEditForm(null);
    setEditFindings([]);
    setEditSignatureFiles({});
    setEditClosedEvidence([]);
  }

  function editUpdate(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setEditForm((f) => ({ ...f, [field]: value }));
    };
  }

  function editFindingChange(index, field, value) {
    setEditFindings((rows) =>
      rows.map((r, i) => (i === index ? { ...r, [field]: value } : r))
    );
  }

  function addEditFinding() {
    setEditFindings((rows) => [
      ...rows,
      EMPTY_FINDING(rows.length ? rows[rows.length - 1].row_no + 1 : 1),
    ]);
  }

  function removeEditFinding(index) {
    setEditFindings((rows) =>
      rows.filter((_, i) => i !== index).map((r, i) => ({ ...r, row_no: i + 1 }))
    );
  }

  async function addEditFindingEvidence(index, files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setEditFindings((rows) =>
        rows.map((r, i) =>
          i === index
            ? { ...r, evidence_urls: [...(r.evidence_urls || []), ...uploaded] }
            : r
        )
      );
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  function removeEditFindingEvidence(index, url) {
    setEditFindings((rows) =>
      rows.map((r, i) =>
        i === index
          ? { ...r, evidence_urls: (r.evidence_urls || []).filter((x) => x !== url) }
          : r
      )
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

  async function handleAddEditClosedEvidence(files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setEditClosedEvidence((u) => [...u, ...uploaded]);
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  async function saveEdit() {
    setSavingEdit(true);
    try {
      let inspectedUrl = inspection.inspected_by_signature_url;
      let supervisorUrl = inspection.supervisor_signature_url;
      let closeoutUrl = inspection.closeout_signature_url;

      if (editSignatureFiles.inspected_by) {
        inspectedUrl = await uploadSignature(editSignatureFiles.inspected_by);
      }
      if (editSignatureFiles.supervisor) {
        supervisorUrl = await uploadSignature(editSignatureFiles.supervisor);
      }
      if (editSignatureFiles.closeout) {
        closeoutUrl = await uploadSignature(editSignatureFiles.closeout);
      }

      const payload = {
        ...editForm,
        inspected_by_date: editForm.inspected_by_date || null,
        supervisor_date: editForm.supervisor_date || null,
        closeout_date: editForm.closeout_date || null,
        inspected_by_signature_url: inspectedUrl,
        supervisor_signature_url: supervisorUrl,
        closeout_signature_url: closeoutUrl,
        closed_items_evidence: editClosedEvidence,
        photo_captions: editCaptions,
        updated_at: new Date().toISOString(),
      };

      const filled = editFindings.filter((r) =>
            r.location_finding ||
            r.priority ||
            r.immediate_action ||
            r.owner_due_date ||
            r.evidence_date_verifier ||
            (r.evidence_urls && r.evidence_urls.length));

      // one call: all changes are saved, or none of them
      const { error: saveError } = await supabase.rpc('save_with_rows', {
        p_form: 'safety_inspection',
        p_id: id,
        p_record: payload,
        p_rows: filled,
      });
      if (saveError) throw saveError;

      // reload
      const { data: insData } = await supabase
        .from('safety_inspections')
        .select('*')
        .eq('id', id)
        .single();
      const { data: fData } = await supabase
        .from('safety_inspection_findings')
        .select('*')
        .eq('inspection_id', id)
        .order('row_no', { ascending: true });

      setInspection(insData);
      setFindings(fData || []);
      setEditing(false);
      setEditForm(null);
      toast.success('Record updated', 'Changes saved.');
    } catch (err) {
      toast.error('Update failed', err.message || 'Please try again.');
    } finally {
      setSavingEdit(false);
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

  const form = editing ? editForm : null;

  return (
    <div className="f28v-page">
      <div className="f28v-actions no-print">
        <Link to="/safety-inspection/records" className="f28v-back">← Back to records</Link>
        <div className="f28v-actions-right">
          {editing ? (
            <>
              <button className="f28v-btn f28v-btn-ghost" onClick={cancelEdit} disabled={savingEdit}>
                Cancel
              </button>
              <button className="f28v-btn f28v-btn-primary" onClick={saveEdit} disabled={savingEdit}>
                {savingEdit ? 'Saving…' : 'Save changes'}
              </button>
            </>
          ) : (
            <>
              <button className="f28v-btn f28v-btn-ghost" onClick={() => setConfirmOpen(true)}>
                Delete
              </button>
              <button className="f28v-btn f28v-btn-secondary" onClick={startEdit}>
                Edit
              </button>
              <button className="f28v-btn f28v-btn-primary" onClick={handlePrint}>
                Download PDF
              </button>
            </>
          )}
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
            {editing ? (
              <div className="f28-record-line">
                <span>T3-F28-</span>
                <input className="f28-input f28-input-inline" value={form.record_no} readOnly />
              </div>
            ) : (
              <div className="f28v-value f28v-value-strong">T3-F28-{inspection.record_no || ''}</div>
            )}
          </div>
          <div className="f28-box">
            <span className="f28-label">Date</span>
            {editing ? (
              <input className="f28-input" type="date" value={form.date} onChange={editUpdate('date')} />
            ) : (
              <div className="f28v-value">{inspection.date || ''}</div>
            )}
          </div>
          <div className="f28-box">
            <span className="f28-label">Work area / platform</span>
            {editing ? (
              <input className="f28-input" value={form.work_area} onChange={editUpdate('work_area')} />
            ) : (
              <div className="f28v-value">{inspection.work_area || ''}</div>
            )}
          </div>
        </div>

        {/* Row 2 */}
        <div className="f28-grid f28-grid-3">
          <div className="f28-box">
            <span className="f28-label">Inspection type / time</span>
            {editing ? (
              <InspectionTypeTime value={editForm.inspection_type_time || ''}
                onChange={(v) => setEditForm((f) => ({ ...f, inspection_type_time: v }))} />
            ) : (
              <div className="f28v-value">{inspection.inspection_type_time || ''}</div>
            )}
          </div>
          <div className="f28-box">
            <span className="f28-label">Team or subcontractor</span>
            {editing ? (
              <NameTags label="Team or subcontractor" value={editForm.team_subcontractor}
                onChange={(v) => setEditForm((f) => ({ ...f, team_subcontractor: v }))} />
            ) : (
              <div className="f28v-value">{inspection.team_subcontractor || ''}</div>
            )}
          </div>
          <div className="f28-box">
            <span className="f28-label">Inspection checklist ref.</span>
            {editing ? (
              <input className="f28-input" value={form.checklist_ref} onChange={editUpdate('checklist_ref')} />
            ) : (
              <div className="f28v-value">{inspection.checklist_ref || ''}</div>
            )}
          </div>
        </div>

        {/* Scope */}
        <div className="f28-scope-row">
          <span className="f28-scope-label">Scope</span>
          {editing ? (
            <>
              <label className="f28-check">
                <input type="checkbox" checked={form.scope_work_area} onChange={editUpdate('scope_work_area')} />
                <span>Work area</span>
              </label>
              <label className="f28-check">
                <input type="checkbox" checked={form.scope_plant_tools} onChange={editUpdate('scope_plant_tools')} />
                <span>Plant and tools</span>
              </label>
              <label className="f28-check">
                <input type="checkbox" checked={form.scope_housekeeping} onChange={editUpdate('scope_housekeeping')} />
                <span>Housekeeping</span>
              </label>
              <label className="f28-check">
                <input type="checkbox" checked={form.scope_access} onChange={editUpdate('scope_access')} />
                <span>Access</span>
              </label>
              <label className="f28-check">
                <input type="checkbox" checked={form.scope_other} onChange={editUpdate('scope_other')} />
                <span>Other</span>
              </label>
              {form.scope_other && (
                <input
                  className="f28-scope-other-input"
                  value={form.scope_other_text}
                  onChange={editUpdate('scope_other_text')}
                  placeholder="Specify other scope"
                />
              )}
            </>
          ) : (
            <>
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
            </>
          )}
        </div>

        {/* Findings */}
        <section className="f28-section">
          <h2 className="f28-section-title">Findings and follow-up</h2>

          {editing ? (
            <div className="f28-findings-wrap">
              <table className="f28-findings">
                <thead>
                  <tr>
                    <th className="f28-col-no">#</th>
                    <th className="f28-col-finding">Location / finding</th>
                    <th className="f28-col-priority">Priority / status</th>
                    <th className="f28-col-action">Immediate action / correction required</th>
                    <th className="f28-col-owner">Owner and due date</th>
                    <th className="f28-col-evidence">Evidence, date and verifier</th>
                    <th className="f28-col-tableaction no-print"></th>
                  </tr>
                </thead>
                <tbody>
                  {editFindings.map((row, index) => (
                    <tr key={row.row_no}>
                      <td className="f28-col-no">{row.row_no}</td>
                      <td>
                        <textarea
                          className="f28-cell-area"
                          rows={2}
                          value={row.location_finding}
                          onChange={(e) => editFindingChange(index, 'location_finding', e.target.value)}
                        />
                      </td>
                      <td>
                        <ListSelect listKey="finding_priority" label="Priority" className="f28-cell-input" value={row.priority}
                  onChange={(v) => editFindingChange(index, 'priority', v)} />
                        <ListSelect listKey="action_status" label="Finding status" className="f28-cell-input" value={row.status}
                          onChange={(v, counts) => { editFindingChange(index, 'status', v); editFindingChange(index, 'status_counts', counts); }} />
                      </td>
                      <td>
                        <textarea
                          className="f28-cell-area"
                          rows={2}
                          value={row.immediate_action}
                          onChange={(e) => editFindingChange(index, 'immediate_action', e.target.value)}
                        />
                      </td>
                      <td>
                        <DateTimeField kind="date" label="Owner and due date" withText multiline placeholder="Owner" className="f28-cell-area"
                value={row.owner_due_date}
                onChange={(v) => editFindingChange(index, 'owner_due_date', v)} />
                      </td>
                      <td>
                        <DateTimeField kind="date" label="Evidence and verifier" withText multiline placeholder="Evidence, verifier" className="f28-cell-area"
                value={row.evidence_date_verifier}
                onChange={(v) => editFindingChange(index, 'evidence_date_verifier', v)} />
                        <RowPhotoButton count={row.evidence_urls?.length} onAddFiles={(files) => addEditFindingEvidence(index, files)} />
                      </td>
                      <td className="f28-col-tableaction no-print">
                        <button
                          type="button"
                          className="f28-row-remove"
                          onClick={() => removeEditFinding(index)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="f28-findings-actions no-print">
                <button type="button" className="f28-add-finding" onClick={addEditFinding}>
                  + Add finding
                </button>
              </div>
            </div>
          ) : (
            <table className="f28-findings">
              <thead>
                <tr>
                  <th className="f28-col-no">#</th>
                  <th className="f28-col-finding">Location / finding</th>
                  <th className="f28-col-priority">Priority / status</th>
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
                      <td className="f28v-cell f28v-cell-multiline">
                        {row.location_finding || ''}
                        <div className="no-print capa-row">
                          {capa.filter((a) => a.source_ref === findingRef(row)).map((a) => (
                            <Link key={a.id} to={`/capa/${a.id}`}>CAPA-{a.record_no} · {a.status || 'Open'}</Link>
                          ))}
                          {!capa.some((a) => a.source_ref === findingRef(row)) && (
                            <button type="button" onClick={() => navigate('/capa/new', { state: { source_type: 'finding',
                              source_id: inspection.id, source_ref: findingRef(row), issue: row.location_finding || '' } })}>
                              + CAPA
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="f28v-cell">{row.priority || ''}{row.status ? <div>{row.status}</div> : null}</td>
                      <td className="f28v-cell f28v-cell-multiline">{row.immediate_action || ''}</td>
                      <td className="f28v-cell f28v-cell-multiline">{row.owner_due_date || ''}</td>
                      <td className="f28v-cell f28v-cell-multiline">
                        {row.evidence_date_verifier || ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </section>

        {/* Row 4 */}
        <div className="f28-grid f28-grid-2">
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Issues escalated, to whom and when</span>
            {editing ? (
              <textarea className="f28-textarea" rows={3} value={form.issues_escalated} onChange={editUpdate('issues_escalated')} />
            ) : (
              <div className="f28v-value f28v-multiline">{inspection.issues_escalated || ''}</div>
            )}
          </div>
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Related F25 / F26 ref.</span>
            {editing ? (
              <textarea className="f28-textarea" rows={3} value={form.related_f25_f26_ref} onChange={editUpdate('related_f25_f26_ref')} />
            ) : (
              <div className="f28v-value f28v-multiline">{inspection.related_f25_f26_ref || ''}</div>
            )}
          </div>
        </div>

        {/* Row 5 */}
        <div className="f28-grid f28-grid-2">
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Outstanding items and next review date</span>
            {editing ? (
              <DateTimeField kind="date" label="Outstanding items" withText multiline placeholder="Outstanding items" className="f28-textarea"
                value={editForm.outstanding_items || ''}
                onChange={(v) => setEditForm((f) => ({ ...f, outstanding_items: v }))} />
            ) : (
              <div className="f28v-value f28v-multiline">{inspection.outstanding_items || ''}</div>
            )}
          </div>
          <div className="f28-box f28-box-tall">
            <span className="f28-label">Closed items / evidence ref.</span>
            {editing ? (
              <>
                <textarea className="f28-textarea" rows={3} value={form.closed_items} onChange={editUpdate('closed_items')} />
              </>
            ) : (
              <>
                <div className="f28v-value f28v-multiline">{inspection.closed_items || ''}</div>
              </>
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
            {editing ? (
              <SignatureCell
                typed={form.inspected_by_signature}
                imageBlob={editSignatureFiles.inspected_by || null}
                imageUrl={inspection.inspected_by_signature_url || ''}
                onApply={(payload) => handleEditSignature('inspected_by', payload)}
              />
            ) : inspection.inspected_by_signature_url ? (
              <StoredImg src={inspection.inspected_by_signature_url} alt="Signature" className="f28v-sig-img" />
            ) : (
              <span className="f28v-sig-typed">{inspection.inspected_by_signature || ''}</span>
            )}
            <span className="f28-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f28-signoff-line" value={form.inspected_by_name_role} onChange={editUpdate('inspected_by_name_role')} />
            ) : (
              <div className="f28v-value">{inspection.inspected_by_name_role || ''}</div>
            )}
            <span className="f28-signoff-sub">Date</span>
            {editing ? (
              <input className="f28-signoff-line" type="date" value={form.inspected_by_date} onChange={editUpdate('inspected_by_date')} />
            ) : (
              <div className="f28v-value">{inspection.inspected_by_date || ''}</div>
            )}
          </div>

          <div className="f28-signoff-col">
            <span className="f28-signoff-label">Responsible supervisor</span>
            <span className="f28-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.supervisor_signature}
                imageBlob={editSignatureFiles.supervisor || null}
                imageUrl={inspection.supervisor_signature_url || ''}
                onApply={(payload) => handleEditSignature('supervisor', payload)}
              />
            ) : inspection.supervisor_signature_url ? (
              <StoredImg src={inspection.supervisor_signature_url} alt="Signature" className="f28v-sig-img" />
            ) : (
              <span className="f28v-sig-typed">{inspection.supervisor_signature || ''}</span>
            )}
            <span className="f28-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f28-signoff-line" value={form.supervisor_name_role} onChange={editUpdate('supervisor_name_role')} />
            ) : (
              <div className="f28v-value">{inspection.supervisor_name_role || ''}</div>
            )}
            <span className="f28-signoff-sub">Date</span>
            {editing ? (
              <input className="f28-signoff-line" type="date" value={form.supervisor_date} onChange={editUpdate('supervisor_date')} />
            ) : (
              <div className="f28v-value">{inspection.supervisor_date || ''}</div>
            )}
          </div>

          <div className="f28-signoff-col">
            <span className="f28-signoff-label">Close-out verified by</span>
            <span className="f28-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.closeout_signature}
                imageBlob={editSignatureFiles.closeout || null}
                imageUrl={inspection.closeout_signature_url || ''}
                onApply={(payload) => handleEditSignature('closeout', payload)}
              />
            ) : inspection.closeout_signature_url ? (
              <StoredImg src={inspection.closeout_signature_url} alt="Signature" className="f28v-sig-img" />
            ) : (
              <span className="f28v-sig-typed">{inspection.closeout_signature || ''}</span>
            )}
            <span className="f28-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f28-signoff-line" value={form.closeout_name_role} onChange={editUpdate('closeout_name_role')} />
            ) : (
              <div className="f28v-value">{inspection.closeout_name_role || ''}</div>
            )}
            <span className="f28-signoff-sub">Date</span>
            {editing ? (
              <input className="f28-signoff-line" type="date" value={form.closeout_date} onChange={editUpdate('closeout_date')} />
            ) : (
              <div className="f28v-value">{inspection.closeout_date || ''}</div>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="f28-footer">
          <div className="f28-footer-left">DKC / T3 / Rev 02</div>
          <div className="f28-footer-mid">DD/MM/YYYY</div>
          <div className="f28-footer-mid">24-hour time</div>
          <div className="f28-footer-right">
            Sheet {editing ? form.sheet_of : inspection.sheet_of || ''} of
          </div>
        </footer>
      </div>

      <PhotoAttachments
        captions={editing ? editCaptions : inspection.photo_captions || {}}
        onCaption={editing ? (url, text) => setEditCaptions((c) => ({ ...c, [url]: text })) : undefined}
        groups={[
          { title: 'Closed items evidence', urls: editing ? editClosedEvidence : inspection.closed_items_evidence || [], onAddFiles: editing ? handleAddEditClosedEvidence : undefined, onRemove: editing ? (url) => setEditClosedEvidence((u) => u.filter((x) => x !== url)) : undefined },
          ...(editing ? editFindings : findings)
            .filter((f) => f.evidence_urls?.length)
            .map((f) => ({ title: `Finding ${f.row_no}`, urls: f.evidence_urls, onRemove: editing ? (url) => setEditFindings((rows) => rows.map((r) => ({ ...r, evidence_urls: (r.evidence_urls || []).filter((x) => x !== url) }))) : undefined })),
        ]}
      />

      {!editing && (
        <CapaLinks type="finding" id={inspection.id}
          items={[]} />
      )}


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