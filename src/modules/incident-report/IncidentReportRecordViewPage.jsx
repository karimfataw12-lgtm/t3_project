import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import {
  deleteSignatureByUrl,
  uploadEvidence,
  deleteEvidenceByUrl,
  uploadSignature,
} from '../../lib/storage';
import ConfirmModal from '../../components/ui/ConfirmModal';
import SignatureCell from '../../components/ui/SignatureCell';
import useToast from '../../components/ui/useToast';
import './IncidentReportRecordViewPage.css';
import './IncidentReportPrint.css';
import StoredImg from '../../components/ui/StoredImg';
import DateTimeField from '../../components/ui/DateTimeField';
import ListSelect from '../../components/ui/ListSelect';
import PhotoAttachments from '../../components/ui/PhotoAttachments';
import CapaLinks from '../capa/CapaLinks';

const EMPTY_NOTIF = (row_no) => ({
  row_no,
  person_org_notified: '',
  notified_by: '',
  date_time: '',
  method_reference: '',
});

export default function IncidentReportRecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [report, setReport] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // edit mode
  const [editing, setEditing] = useState(false);
  const [editPhotos, setEditPhotos] = useState([]);
  const [editCaptions, setEditCaptions] = useState({});

  async function addPhotos(files) {
    try {
      const urls = await Promise.all(files.map((file) => uploadEvidence(file)));
      setEditPhotos((list) => [...list, ...urls]);
    } catch (err) {
      toast.error('Upload failed', err.message);
    }
  }
  const [editForm, setEditForm] = useState(null);
  const [editNotifications, setEditNotifications] = useState([]);
  const [editSignatureFiles, setEditSignatureFiles] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: repData, error: repError } = await supabase
        .from('incident_reports')
        .select('*')
        .eq('id', id)
        .single();

      if (repError) {
        setError(repError.message);
        setLoading(false);
        return;
      }

      const { data: notifData } = await supabase
        .from('incident_notifications')
        .select('*')
        .eq('report_id', id)
        .order('row_no', { ascending: true });

      setReport(repData);
      setNotifications(notifData || []);
      setLoading(false);
    }
    load();
  }, [id]);

  function handlePrint() {
    if (editing) {
      toast.info('Finish editing first', 'Save or cancel before downloading the PDF.');
      return;
    }
    window.print();
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const sigUrls = [
        report.reported_by_signature_url,
        report.safety_officer_signature_url,
        report.manager_signature_url,
      ].filter(Boolean);

      const { error: delError } = await supabase
        .from('incident_reports')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      await Promise.all(sigUrls.map((u) => deleteSignatureByUrl(u)));
      await Promise.all((report.attachments || []).map((u) => deleteEvidenceByUrl(u)));

      toast.success('Record deleted', 'The incident report, notifications, and signatures were removed.');
      navigate('/incident-report/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  /* ---------- Edit mode ---------- */

  function startEdit() {
    setEditForm({
      record_no: report.record_no || '',
      date: report.date || '',
      work_area: report.work_area || '',
      incident_datetime: report.incident_datetime || '',
      exact_location_activity: report.exact_location_activity || '',
      person_equipment_id: report.person_equipment_id || '',
      type_injury_illness: !!report.type_injury_illness,
      type_property_damage: !!report.type_property_damage,
      type_environmental: !!report.type_environmental,
      type_other: !!report.type_other,
      type_other_text: report.type_other_text || '',
      factual_description: report.factual_description || '',
      immediate_response: report.immediate_response || '',
      witnesses_refs: report.witnesses_refs || '',
      photo_evidence_refs: report.photo_evidence_refs || '',
      related_permit_ref: report.related_permit_ref || '',
      investigation_owner: report.investigation_owner || '',
      due_date: report.due_date || '',
      official_report_ref: report.official_report_ref || '',
      sheet_of: report.sheet_of || '',
      reported_by_name_role: report.reported_by_name_role || '',
      reported_by_signature: report.reported_by_signature || '',
      reported_by_date: report.reported_by_date || '',
      safety_officer_name_role: report.safety_officer_name_role || '',
      safety_officer_signature: report.safety_officer_signature || '',
      safety_officer_date: report.safety_officer_date || '',
      manager_name_role: report.manager_name_role || '',
      manager_signature: report.manager_signature || '',
      manager_date: report.manager_date || '',
    });

    setEditNotifications(
      notifications.length
        ? notifications.map((n, i) => ({
            row_no: i + 1,
            person_org_notified: n.person_org_notified || '',
            notified_by: n.notified_by || '',
            date_time: n.date_time || '',
            method_reference: n.method_reference || '',
          }))
        : [EMPTY_NOTIF(1), EMPTY_NOTIF(2), EMPTY_NOTIF(3), EMPTY_NOTIF(4)]
    );

    setEditSignatureFiles({});
    setEditPhotos(report.attachments || []);
    setEditCaptions(report.photo_captions || {});
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setEditForm(null);
    setEditNotifications([]);
    setEditSignatureFiles({});
  }

  function editUpdate(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setEditForm((f) => ({ ...f, [field]: value }));
    };
  }

  function editNotifChange(index, field, value) {
    setEditNotifications((rows) =>
      rows.map((r, i) => (i === index ? { ...r, [field]: value } : r))
    );
  }

  function addEditNotif() {
    setEditNotifications((rows) => [
      ...rows,
      EMPTY_NOTIF(rows.length ? rows[rows.length - 1].row_no + 1 : 1),
    ]);
  }

  function removeEditNotif(index) {
    setEditNotifications((rows) =>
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

  async function saveEdit() {
    setSavingEdit(true);
    try {
      let reportedUrl = report.reported_by_signature_url;
      let safetyUrl = report.safety_officer_signature_url;
      let managerUrl = report.manager_signature_url;

      if (editSignatureFiles.reported_by) {
        reportedUrl = await uploadSignature(editSignatureFiles.reported_by);
      }
      if (editSignatureFiles.safety_officer) {
        safetyUrl = await uploadSignature(editSignatureFiles.safety_officer);
      }
      if (editSignatureFiles.manager) {
        managerUrl = await uploadSignature(editSignatureFiles.manager);
      }

      const payload = {
        ...editForm,
        attachments: editPhotos,
        photo_captions: editCaptions,
        date: editForm.date || null,
        due_date: editForm.due_date || null,
        reported_by_date: editForm.reported_by_date || null,
        safety_officer_date: editForm.safety_officer_date || null,
        manager_date: editForm.manager_date || null,
        reported_by_signature_url: reportedUrl,
        safety_officer_signature_url: safetyUrl,
        manager_signature_url: managerUrl,
        updated_at: new Date().toISOString(),
      };

      const filled = editNotifications.filter((n) =>
            (n.person_org_notified || '').trim() ||
            (n.notified_by || '').trim() ||
            (n.date_time || '').trim() ||
            (n.method_reference || '').trim()).map((n, i) => ({
          report_id: id,
          row_no: i + 1,
          person_org_notified: n.person_org_notified || '',
          notified_by: n.notified_by || '',
          date_time: n.date_time || '',
          method_reference: n.method_reference || '',
        }));

      // one call: all changes are saved, or none of them
      const { error: saveError } = await supabase.rpc('save_with_rows', {
        p_form: 'incident_report',
        p_id: id,
        p_record: payload,
        p_rows: filled,
      });
      if (saveError) throw saveError;

      // reload
      const { data: repData } = await supabase
        .from('incident_reports')
        .select('*')
        .eq('id', id)
        .single();
      const { data: notifData } = await supabase
        .from('incident_notifications')
        .select('*')
        .eq('report_id', id)
        .order('row_no', { ascending: true });

      setReport(repData);
      setNotifications(notifData || []);
      setEditing(false);
      setEditForm(null);
      toast.success('Record updated', 'Changes saved.');
    } catch (err) {
      toast.error('Update failed', err.message || 'Please try again.');
    } finally {
      setSavingEdit(false);
    }
  }

  if (loading) return <p className="f26v-state">Loading…</p>;

  if (error && !report) {
    return (
      <div className="f26v-state">
        <p className="f26v-error">{error}</p>
        <Link to="/incident-report/records" className="f26v-back">← Back to records</Link>
      </div>
    );
  }

  if (!report) return null;

  const form = editing ? editForm : null;

  return (
    <div className="f26v-page">
      <div className="f26v-actions no-print">
        <Link to="/incident-report/records" className="f26v-back">← Back to records</Link>
        <div className="f26v-actions-right">
          {editing ? (
            <>
              <button className="f26v-btn f26v-btn-ghost" onClick={cancelEdit} disabled={savingEdit}>
                Cancel
              </button>
              <button className="f26v-btn f26v-btn-primary" onClick={saveEdit} disabled={savingEdit}>
                {savingEdit ? 'Saving…' : 'Save changes'}
              </button>
            </>
          ) : (
            <>
              <button className="f26v-btn f26v-btn-ghost" onClick={() => setConfirmOpen(true)}>
                Delete
              </button>
              <button className="f26v-btn f26v-btn-secondary" onClick={startEdit}>
                Edit
              </button>
              <button className="f26v-btn f26v-btn-primary" onClick={handlePrint}>
                Download PDF
              </button>
            </>
          )}
        </div>
      </div>

      <div className="f26-document f26v-document">
        {/* Header */}
        <header className="f26-header">
          <div className="f26-header-left">
            <img src="/images/dk_logo.jpg" alt="Company logo" className="f26-logo-img" />
            <div className="f26-header-titles">
              <p className="f26-project-line">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
              <h1 className="f26-doc-title">Confidential incident report</h1>
            </div>
          </div>
          <div className="f26-form-code">F26</div>
        </header>

        <p className="f26-instruction">
          Initial record only. Follow emergency and reporting procedures first. Restrict circulation to authorised staff.
        </p>

        {/* Row 1 */}
        <div className="f26-grid f26-grid-3">
          <div className="f26-box">
            <span className="f26-label">Record no.</span>
            {editing ? (
              <div className="f26-record-line">
                <span>T3-F26-</span>
                <input className="f26-input f26-input-inline" value={form.record_no} readOnly />
              </div>
            ) : (
              <div className="f26v-value f26v-value-strong">T3-F26-{report.record_no || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Date</span>
            {editing ? (
              <input className="f26-input" type="date" value={form.date} onChange={editUpdate('date')} />
            ) : (
              <div className="f26v-value">{report.date || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Work area / platform</span>
            {editing ? (
              <input className="f26-input" value={form.work_area} onChange={editUpdate('work_area')} />
            ) : (
              <div className="f26v-value">{report.work_area || ''}</div>
            )}
          </div>
        </div>

        {/* Row 2 */}
        {editing ? (
          <div className="f26-grid f26-grid-2">
            <div className="f26-box">
              <span className="f26-label">Classification</span>
              <ListSelect listKey="incident_classification" label="Classification" className="f26-input" value={editForm.classification ?? report.classification}
                onChange={(v, counts) => setEditForm((f) => ({ ...f, classification: v, classification_counts: counts }))} />
            </div>
            <div className="f26-box">
              <span className="f26-label">Status</span>
              <ListSelect listKey="action_status" label="Status" className="f26-input" value={editForm.status ?? report.status}
                onChange={(v, counts) => setEditForm((f) => ({ ...f, status: v, status_counts: counts }))} />
            </div>
          </div>
        ) : (
          <div className="f26-grid f26-grid-2">
            <div className="f26-box"><span className="f26-label">Classification</span><span>{report.classification}</span></div>
            <div className="f26-box"><span className="f26-label">Status</span><span>{report.status}</span></div>
          </div>
        )}
        <div className="f26-grid f26-grid-3">
          <div className="f26-box">
            <span className="f26-label">Incident date and time</span>
            {editing ? (
              <DateTimeField kind="datetime" label="Incident" className="f26-input"
                value={editForm.incident_datetime || ''}
                onChange={(v) => setEditForm((f) => ({ ...f, incident_datetime: v }))} />
            ) : (
              <div className="f26v-value">{report.incident_datetime || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Exact location / activity</span>
            {editing ? (
              <input className="f26-input" value={form.exact_location_activity} onChange={editUpdate('exact_location_activity')} />
            ) : (
              <div className="f26v-value">{report.exact_location_activity || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Person or equipment ID</span>
            {editing ? (
              <input className="f26-input" value={form.person_equipment_id} onChange={editUpdate('person_equipment_id')} />
            ) : (
              <div className="f26v-value">{report.person_equipment_id || ''}</div>
            )}
          </div>
        </div>

        {/* Type */}
        <div className="f26-scope-row">
          <span className="f26-scope-label">Type</span>
          {editing ? (
            <>
              <label className="f26-check">
                <input type="checkbox" checked={form.type_injury_illness} onChange={editUpdate('type_injury_illness')} />
                <span>Injury / illness</span>
              </label>
              <label className="f26-check">
                <input type="checkbox" checked={form.type_property_damage} onChange={editUpdate('type_property_damage')} />
                <span>Property damage</span>
              </label>
              <label className="f26-check">
                <input type="checkbox" checked={form.type_environmental} onChange={editUpdate('type_environmental')} />
                <span>Environmental</span>
              </label>
              <label className="f26-check">
                <input type="checkbox" checked={form.type_other} onChange={editUpdate('type_other')} />
                <span>Other</span>
              </label>
              {form.type_other && (
                <input
                  className="f26-scope-other-input"
                  value={form.type_other_text}
                  onChange={editUpdate('type_other_text')}
                  placeholder="Specify other type"
                />
              )}
            </>
          ) : (
            <>
              <span className="f26v-check">
                <span className={`f26v-box-check${report.type_injury_illness ? ' f26v-box-check-on' : ''}`} />
                Injury / illness
              </span>
              <span className="f26v-check">
                <span className={`f26v-box-check${report.type_property_damage ? ' f26v-box-check-on' : ''}`} />
                Property damage
              </span>
              <span className="f26v-check">
                <span className={`f26v-box-check${report.type_environmental ? ' f26v-box-check-on' : ''}`} />
                Environmental
              </span>
              <span className="f26v-check">
                <span className={`f26v-box-check${report.type_other ? ' f26v-box-check-on' : ''}`} />
                Other
              </span>
              {report.type_other && report.type_other_text && (
                <span className="f26v-scope-other">{report.type_other_text}</span>
              )}
            </>
          )}
        </div>

        {/* Row 4 */}
        <div className="f26-grid f26-grid-2">
          <div className="f26-box f26-box-tall">
            <span className="f26-label">Factual description of events and known impact</span>
            {editing ? (
              <textarea className="f26-textarea" rows={4} value={form.factual_description} onChange={editUpdate('factual_description')} />
            ) : (
              <div className="f26v-value f26v-multiline">{report.factual_description || ''}</div>
            )}
          </div>
          <div className="f26-box f26-box-tall">
            <span className="f26-label">Immediate response and assistance arranged</span>
            {editing ? (
              <textarea className="f26-textarea" rows={4} value={form.immediate_response} onChange={editUpdate('immediate_response')} />
            ) : (
              <div className="f26v-value f26v-multiline">{report.immediate_response || ''}</div>
            )}
          </div>
        </div>

        {/* Row 5 */}
        <div className="f26-grid f26-grid-3">
          <div className="f26-box">
            <span className="f26-label">Witnesses or secure statement refs.</span>
            {editing ? (
              <input className="f26-input" value={form.witnesses_refs} onChange={editUpdate('witnesses_refs')} />
            ) : (
              <div className="f26v-value">{report.witnesses_refs || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Photo or evidence refs.</span>
            {editing ? (
              <input className="f26-input" value={form.photo_evidence_refs} onChange={editUpdate('photo_evidence_refs')} />
            ) : (
              <div className="f26v-value">{report.photo_evidence_refs || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Related permit ref.</span>
            {editing ? (
              <input className="f26-input" value={form.related_permit_ref} onChange={editUpdate('related_permit_ref')} />
            ) : (
              <div className="f26v-value">{report.related_permit_ref || ''}</div>
            )}
          </div>
        </div>

        {/* Notifications */}
        <section className="f26-section">
          <h2 className="f26-section-title">Notifications and follow-up</h2>
          {editing ? (
            <div className="f26-notif-wrap">
              <table className="f26-notif">
                <thead>
                  <tr>
                    <th className="f26-col-no">#</th>
                    <th>Person / organisation notified</th>
                    <th>By whom</th>
                    <th>Date / time</th>
                    <th>Method / reference</th>
                    <th className="f26-col-action no-print"></th>
                  </tr>
                </thead>
                <tbody>
                  {editNotifications.map((row, index) => (
                    <tr key={row.row_no}>
                      <td className="f26-col-no">{row.row_no}</td>
                      <td>
                        <input className="f26-cell-input" value={row.person_org_notified} onChange={(e) => editNotifChange(index, 'person_org_notified', e.target.value)} />
                      </td>
                      <td>
                        <input className="f26-cell-input" value={row.notified_by} onChange={(e) => editNotifChange(index, 'notified_by', e.target.value)} />
                      </td>
                      <td>
                        <DateTimeField kind="datetime" label="Notified" className="f26-cell-input"
                value={row.date_time}
                onChange={(v) => editNotifChange(index, 'date_time', v)} />
                      </td>
                      <td>
                        <input className="f26-cell-input" value={row.method_reference} onChange={(e) => editNotifChange(index, 'method_reference', e.target.value)} />
                      </td>
                      <td className="f26-col-action no-print">
                        <button type="button" className="f26-row-remove" onClick={() => removeEditNotif(index)}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="f26-notif-actions no-print">
                <button type="button" className="f26-add-notif" onClick={addEditNotif}>+ Add notification</button>
              </div>
            </div>
          ) : (
            <table className="f26-notif">
              <thead>
                <tr>
                  <th className="f26-col-no">#</th>
                  <th>Person / organisation notified</th>
                  <th>By whom</th>
                  <th>Date / time</th>
                  <th>Method / reference</th>
                </tr>
              </thead>
              <tbody>
                {notifications.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="f26v-empty-row">No notifications recorded.</td>
                  </tr>
                ) : (
                  notifications.map((n) => (
                    <tr key={n.id}>
                      <td className="f26-col-no">{n.row_no}</td>
                      <td className="f26v-cell">{n.person_org_notified || ''}</td>
                      <td className="f26v-cell">{n.notified_by || ''}</td>
                      <td className="f26v-cell">{n.date_time || ''}</td>
                      <td className="f26v-cell">{n.method_reference || ''}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </section>

        {/* Row 6 */}
        <div className="f26-grid f26-grid-3">
          <div className="f26-box">
            <span className="f26-label">Investigation owner and next step</span>
            {editing ? (
              <input className="f26-input" value={form.investigation_owner} onChange={editUpdate('investigation_owner')} />
            ) : (
              <div className="f26v-value">{report.investigation_owner || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Due date</span>
            {editing ? (
              <input className="f26-input" type="date" value={form.due_date} onChange={editUpdate('due_date')} />
            ) : (
              <div className="f26v-value">{report.due_date || ''}</div>
            )}
          </div>
          <div className="f26-box">
            <span className="f26-label">Official report ref. if applicable</span>
            {editing ? (
              <input className="f26-input" value={form.official_report_ref} onChange={editUpdate('official_report_ref')} />
            ) : (
              <div className="f26v-value">{report.official_report_ref || ''}</div>
            )}
          </div>
        </div>

        <p className="f26-followup-note">
          Use the required plant and external reporting channels separately. Keep medical details in a restricted file.
        </p>

        {/* Sign-off */}
        <div className="f26-signoff">
          <div className="f26-signoff-col">
            <span className="f26-signoff-label">Reported by</span>
            <span className="f26-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.reported_by_signature}
                imageBlob={editSignatureFiles.reported_by || null}
                imageUrl={report.reported_by_signature_url || ''}
                onApply={(payload) => handleEditSignature('reported_by', payload)}
              />
            ) : report.reported_by_signature_url ? (
              <StoredImg src={report.reported_by_signature_url} alt="Signature" className="f26v-sig-img" />
            ) : (
              <span className="f26v-sig-typed">{report.reported_by_signature || ''}</span>
            )}
            <span className="f26-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f26-signoff-line" value={form.reported_by_name_role} onChange={editUpdate('reported_by_name_role')} />
            ) : (
              <div className="f26v-value">{report.reported_by_name_role || ''}</div>
            )}
            <span className="f26-signoff-sub">Date</span>
            {editing ? (
              <input className="f26-signoff-line" type="date" value={form.reported_by_date} onChange={editUpdate('reported_by_date')} />
            ) : (
              <div className="f26v-value">{report.reported_by_date || ''}</div>
            )}
          </div>

          <div className="f26-signoff-col">
            <span className="f26-signoff-label">Safety officer</span>
            <span className="f26-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.safety_officer_signature}
                imageBlob={editSignatureFiles.safety_officer || null}
                imageUrl={report.safety_officer_signature_url || ''}
                onApply={(payload) => handleEditSignature('safety_officer', payload)}
              />
            ) : report.safety_officer_signature_url ? (
              <StoredImg src={report.safety_officer_signature_url} alt="Signature" className="f26v-sig-img" />
            ) : (
              <span className="f26v-sig-typed">{report.safety_officer_signature || ''}</span>
            )}
            <span className="f26-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f26-signoff-line" value={form.safety_officer_name_role} onChange={editUpdate('safety_officer_name_role')} />
            ) : (
              <div className="f26v-value">{report.safety_officer_name_role || ''}</div>
            )}
            <span className="f26-signoff-sub">Date</span>
            {editing ? (
              <input className="f26-signoff-line" type="date" value={form.safety_officer_date} onChange={editUpdate('safety_officer_date')} />
            ) : (
              <div className="f26v-value">{report.safety_officer_date || ''}</div>
            )}
          </div>

          <div className="f26-signoff-col">
            <span className="f26-signoff-label">Manager notified</span>
            <span className="f26-signoff-sub">Signature</span>
            {editing ? (
              <SignatureCell
                typed={form.manager_signature}
                imageBlob={editSignatureFiles.manager || null}
                imageUrl={report.manager_signature_url || ''}
                onApply={(payload) => handleEditSignature('manager', payload)}
              />
            ) : report.manager_signature_url ? (
              <StoredImg src={report.manager_signature_url} alt="Signature" className="f26v-sig-img" />
            ) : (
              <span className="f26v-sig-typed">{report.manager_signature || ''}</span>
            )}
            <span className="f26-signoff-sub">Name / role</span>
            {editing ? (
              <input className="f26-signoff-line" value={form.manager_name_role} onChange={editUpdate('manager_name_role')} />
            ) : (
              <div className="f26v-value">{report.manager_name_role || ''}</div>
            )}
            <span className="f26-signoff-sub">Date</span>
            {editing ? (
              <input className="f26-signoff-line" type="date" value={form.manager_date} onChange={editUpdate('manager_date')} />
            ) : (
              <div className="f26v-value">{report.manager_date || ''}</div>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="f26-footer">
          <div className="f26-footer-left">DKC / T3 / Rev 02</div>
          <div className="f26-footer-mid">DD/MM/YYYY</div>
          <div className="f26-footer-mid">24-hour time</div>
          <div className="f26-footer-right">
            Sheet {editing ? form.sheet_of : report.sheet_of || ''} of
          </div>
        </footer>
      </div>

      <PhotoAttachments
        captions={editing ? editCaptions : report.photo_captions || {}}
        onCaption={editing ? (url, text) => setEditCaptions((c) => ({ ...c, [url]: text })) : undefined}
        groups={[{
          title: 'Photos and evidence',
          urls: editing ? editPhotos : report.attachments || [],
          onAddFiles: editing ? addPhotos : undefined,
          onRemove: editing ? (url) => setEditPhotos((list) => list.filter((x) => x !== url)) : undefined,
        }]}
      />

      {!editing && (
        <CapaLinks type="incident" id={report.id}
          items={[{ ref: `T3-F26-${report.record_no}`, issue: report.factual_description, label: 'Raise CAPA' }]} />
      )}


      <ConfirmModal
        open={confirmOpen}
        title="Delete this record?"
        message="This will permanently remove the incident report, notifications, and signature images. This action cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}