import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadSignature, uploadEvidence } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import NotificationsTable from './NotificationsTable';
import SignOffSection from './SignOffSection';
import './IncidentReportForm.css';
import DateTimeField from '../../components/ui/DateTimeField';
import ListSelect from '../../components/ui/ListSelect';
import PhotoAttachments from '../../components/ui/PhotoAttachments';
import { useNavigate } from 'react-router-dom';
import RaisePrompt from '../capa/RaisePrompt';

const EMPTY_NOTIF = (row_no) => ({
  row_no,
  person_org_notified: '',
  notified_by: '',
  date_time: '',
  method_reference: '',
});

const EMPTY = {
  record_no: '',
  date: '',
  work_area: '',
  incident_datetime: '',
  exact_location_activity: '',
  person_equipment_id: '',
  type_injury_illness: false,
  type_property_damage: false,
  type_environmental: false,
  type_other: false,
  type_other_text: '',
  factual_description: '',
  immediate_response: '',
  witnesses_refs: '',
  photo_evidence_refs: '',
  related_permit_ref: '',
  investigation_owner: '',
  due_date: '',
  official_report_ref: '',
  sheet_of: '',
  reported_by_name_role: '',
  reported_by_signature: '',
  reported_by_signature_url: '',
  reported_by_date: '',
  safety_officer_name_role: '',
  safety_officer_signature: '',
  safety_officer_signature_url: '',
  safety_officer_date: '',
  manager_name_role: '',
  manager_signature: '',
  manager_signature_url: '',
  manager_date: '',
};

export default function IncidentReportForm() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [notifications, setNotifications] = useState([
    EMPTY_NOTIF(1),
    EMPTY_NOTIF(2),
    EMPTY_NOTIF(3),
    EMPTY_NOTIF(4),
  ]);
  const [signatureFiles, setSignatureFiles] = useState({});
  const [saving, setSaving] = useState(false);

  function update(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setForm((f) => ({ ...f, [field]: value }));
    };
  }

  const [photos, setPhotos] = useState([]);
  const [captions, setCaptions] = useState({});
  const navigate = useNavigate();
  const [saved, setSaved] = useState(null); // the report just saved, for the CAPA prompt

  async function addPhotos(files) {
    try {
      const urls = await Promise.all(files.map((file) => uploadEvidence(file)));
      setPhotos((list) => [...list, ...urls]);
    } catch (err) {
      toast.error('Upload failed', err.message);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      let reportedUrl = form.reported_by_signature_url;
      let safetyUrl = form.safety_officer_signature_url;
      let managerUrl = form.manager_signature_url;

      if (signatureFiles.reported_by) {
        reportedUrl = await uploadSignature(signatureFiles.reported_by);
      }
      if (signatureFiles.safety_officer) {
        safetyUrl = await uploadSignature(signatureFiles.safety_officer);
      }
      if (signatureFiles.manager) {
        managerUrl = await uploadSignature(signatureFiles.manager);
      }

      const filled = notifications.filter((n) =>
            n.person_org_notified ||
            n.notified_by ||
            n.date_time ||
            n.method_reference);

      // one call: the record and its rows save together or not at all
      const { data: record, error: saveError } = await supabase.rpc('save_with_rows', {
        p_form: 'incident_report',
        p_id: null,
        p_record: {
          attachments: photos,
          photo_captions: captions,
          ...form,
          date: form.date || null,
          due_date: form.due_date || null,
          reported_by_date: form.reported_by_date || null,
          safety_officer_date: form.safety_officer_date || null,
          manager_date: form.manager_date || null,
          reported_by_signature_url: reportedUrl,
          safety_officer_signature_url: safetyUrl,
          manager_signature_url: managerUrl,
        },
        p_rows: filled,
      });
      if (saveError) throw saveError;
      setSaved(record);

      toast.success('Incident report saved', 'The confidential incident report has been saved.');
      setForm(EMPTY);
      setPhotos([]);
      setCaptions({});
      setNotifications([EMPTY_NOTIF(1), EMPTY_NOTIF(2), EMPTY_NOTIF(3), EMPTY_NOTIF(4)]);
      setSignatureFiles({});
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="f26-document">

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
          <div className="f26-record-line">
            <span>T3-F26-</span>
            <input
              className="f26-input f26-input-inline"
              value=''
              placeholder='Assigned on save'
              readOnly
            />
          </div>
        </div>
        <div className="f26-box">
          <span className="f26-label">Date</span>
          <input className="f26-input" type="date" value={form.date} onChange={update('date')} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Work area / platform</span>
          <input className="f26-input" value={form.work_area} onChange={update('work_area')} />
        </div>
      </div>

      {/* Row 2 */}
      <div className="f26-grid f26-grid-3">
        <div className="f26-box">
          <span className="f26-label">Incident date and time</span>
          <DateTimeField kind="datetime" label="Incident" className="f26-input"
                value={form.incident_datetime}
                onChange={(v) => setForm((f) => ({ ...f, incident_datetime: v }))} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Exact location / activity</span>
          <input className="f26-input" value={form.exact_location_activity} onChange={update('exact_location_activity')} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Person or equipment ID</span>
          <input className="f26-input" value={form.person_equipment_id} onChange={update('person_equipment_id')} />
        </div>
      </div>
      <div className="f26-grid f26-grid-2">
        <div className="f26-box">
          <span className="f26-label">Classification</span>
          <ListSelect listKey="incident_classification" label="Classification" className="f26-input" value={form.classification}
            onChange={(v, counts) => setForm((f) => ({ ...f, classification: v, classification_counts: counts }))} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Status</span>
          <ListSelect listKey="action_status" label="Status" className="f26-input" value={form.status}
            onChange={(v, counts) => setForm((f) => ({ ...f, status: v, status_counts: counts }))} />
        </div>
      </div>

      {/* Type */}
      <div className="f26-scope-row">
        <span className="f26-scope-label">Type</span>
        <label className="f26-check">
          <input type="checkbox" checked={form.type_injury_illness} onChange={update('type_injury_illness')} />
          <span>Injury / illness</span>
        </label>
        <label className="f26-check">
          <input type="checkbox" checked={form.type_property_damage} onChange={update('type_property_damage')} />
          <span>Property damage</span>
        </label>
        <label className="f26-check">
          <input type="checkbox" checked={form.type_environmental} onChange={update('type_environmental')} />
          <span>Environmental</span>
        </label>
        <label className="f26-check">
          <input type="checkbox" checked={form.type_other} onChange={update('type_other')} />
          <span>Other</span>
        </label>
        {form.type_other && (
          <input
            className="f26-scope-other-input"
            value={form.type_other_text}
            onChange={update('type_other_text')}
            placeholder="Specify other type"
          />
        )}
      </div>

      {/* Row 4 */}
      <div className="f26-grid f26-grid-2">
        <div className="f26-box f26-box-tall">
          <span className="f26-label">Factual description of events and known impact</span>
          <textarea className="f26-textarea" rows={4} value={form.factual_description} onChange={update('factual_description')} />
        </div>
        <div className="f26-box f26-box-tall">
          <span className="f26-label">Immediate response and assistance arranged</span>
          <textarea className="f26-textarea" rows={4} value={form.immediate_response} onChange={update('immediate_response')} />
        </div>
      </div>

      {/* Row 5 */}
      <div className="f26-grid f26-grid-3">
        <div className="f26-box">
          <span className="f26-label">Witnesses or secure statement refs.</span>
          <input className="f26-input" value={form.witnesses_refs} onChange={update('witnesses_refs')} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Photo or evidence refs.</span>
          <input className="f26-input" value={form.photo_evidence_refs} onChange={update('photo_evidence_refs')} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Related permit ref.</span>
          <input className="f26-input" value={form.related_permit_ref} onChange={update('related_permit_ref')} />
        </div>
      </div>

      {/* Notifications */}
      <section className="f26-section">
        <h2 className="f26-section-title">Notifications and follow-up</h2>
        <NotificationsTable rows={notifications} onChange={setNotifications} />
      </section>

      {/* Row 6 */}
      <div className="f26-grid f26-grid-3">
        <div className="f26-box">
          <span className="f26-label">Investigation owner and next step</span>
          <input className="f26-input" value={form.investigation_owner} onChange={update('investigation_owner')} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Due date</span>
          <input className="f26-input" type="date" value={form.due_date} onChange={update('due_date')} />
        </div>
        <div className="f26-box">
          <span className="f26-label">Official report ref. if applicable</span>
          <input className="f26-input" value={form.official_report_ref} onChange={update('official_report_ref')} />
        </div>
      </div>

      <p className="f26-followup-note">
        Use the required plant and external reporting channels separately. Keep medical details in a restricted file.
      </p>

      <SignOffSection
        form={form}
        update={update}
        signatureFiles={signatureFiles}
        setSignatureFiles={setSignatureFiles}
      />

      <footer className="f26-footer">
        <div className="f26-footer-left">DKC / T3 / Rev 02</div>
        <div className="f26-footer-mid">DD/MM/YYYY</div>
        <div className="f26-footer-mid">24-hour time</div>
        <div className="f26-footer-right">
          Sheet
          <input className="f26-input f26-input-sheet" value={form.sheet_of} onChange={update('sheet_of')} />
          of
        </div>
      </footer>

      <PhotoAttachments
        captions={captions}
        onCaption={(url, text) => setCaptions((c) => ({ ...c, [url]: text }))}
        groups={[{ title: 'Photos and evidence', urls: photos, onAddFiles: addPhotos,
          onRemove: (url) => setPhotos((list) => list.filter((x) => x !== url)) }]}
      />

      {saved && (
        <RaisePrompt title={`Report T3-F26-${saved.record_no} saved`} question="Raise a CAPA for it now?"
          onNo={() => setSaved(null)}
          onYes={() => navigate('/capa/new', { state: { source_type: 'incident', source_id: saved.id,
            source_ref: `T3-F26-${saved.record_no}`, issue: saved.factual_description || '' } })} />
      )}

      <div className="f26-form-actions no-print">
        <button className="f26-btn f26-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save record'}
        </button>
      </div>
    </div>
  );
}