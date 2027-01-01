import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadSignature, uploadEvidence } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import ActionsTable from './ActionsTable';
import SignOffSection from './SignOffSection';
import './HazardReportForm.css';
import PhotoAttachments from '../../components/ui/PhotoAttachments';
import DateTimeField from '../../components/ui/DateTimeField';
import useHazardStatuses from '../../lib/useHazardStatuses';
import { useNavigate } from 'react-router-dom';
import RaisePrompt from '../capa/RaisePrompt';

const EMPTY_ROW = (row_no) => ({
  row_no,
  action_required: '',
  responsible_person: '',
  due_date_time: '',
  evidence_date_checked: '',
});

const EMPTY = {
  record_no: '',
  date: '',
  work_area: '',
  report_hazard: false,
  report_near_miss: false,
  report_unsafe_condition: false,
  report_other: false,
  report_other_text: '',
  exact_location_activity: '',
  time_seen: '',
  person_notified_time: '',
  what_happened: '',
  immediate_response: '',
  status: 'open',
  related_report_ref: '',
  outstanding_closure: '',
  sheet_of: '',
  reported_by_name_role: '',
  reported_by_signature: '',
  reported_by_signature_url: '',
  reported_by_date: '',
  safety_review_name_role: '',
  safety_review_signature: '',
  safety_review_signature_url: '',
  safety_review_date: '',
  closeout_name_role: '',
  closeout_signature: '',
  closeout_signature_url: '',
  closeout_date: '',
};

export default function HazardReportForm() {
  const { options: STATUS_OPTIONS } = useHazardStatuses();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [actions, setActions] = useState([EMPTY_ROW(1), EMPTY_ROW(2)]);
  const [signatureFiles, setSignatureFiles] = useState({});
  const [relatedEvidence, setRelatedEvidence] = useState([]);
  const [closureEvidence, setClosureEvidence] = useState([]);
  const [saving, setSaving] = useState(false);

  function update(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setForm((f) => ({ ...f, [field]: value }));
    };
  }

  function setStatus(value) {
    setForm((f) => ({ ...f, status: value }));
  }

  const [captions, setCaptions] = useState({});
  const navigate = useNavigate();
  const [saved, setSaved] = useState(null); // the report just saved, for the CAPA prompt

  async function handleSave() {
    setSaving(true);
    try {
      let reportedUrl = form.reported_by_signature_url;
      let safetyUrl = form.safety_review_signature_url;
      let closeoutUrl = form.closeout_signature_url;

      if (signatureFiles.reported_by) {
        reportedUrl = await uploadSignature(signatureFiles.reported_by);
      }
      if (signatureFiles.safety_review) {
        safetyUrl = await uploadSignature(signatureFiles.safety_review);
      }
      if (signatureFiles.closeout) {
        closeoutUrl = await uploadSignature(signatureFiles.closeout);
      }


      const filled = actions.filter(
        (r) => r.action_required || r.responsible_person || r.due_date_time || r.evidence_date_checked
      );

      // one call: the report and its actions save together or not at all
      const { data: report, error: saveError } = await supabase.rpc('save_hazard_report', {
        p_id: null,
        p_report: {
          ...form,
          reported_by_date: form.reported_by_date || null,
          safety_review_date: form.safety_review_date || null,
          closeout_date: form.closeout_date || null,
          reported_by_signature_url: reportedUrl,
          safety_review_signature_url: safetyUrl,
          closeout_signature_url: closeoutUrl,
          related_report_evidence: relatedEvidence,
          outstanding_closure_evidence: closureEvidence,
          photo_captions: captions,
        },
        p_actions: filled,
      });
      if (saveError) throw saveError;
      setSaved(report);

      toast.success('Report saved', `Saved as T3-F25-${report.record_no}.`);
      setForm(EMPTY);
      setActions([EMPTY_ROW(1), EMPTY_ROW(2)]);
      setSignatureFiles({});
      setRelatedEvidence([]);
      setClosureEvidence([]);
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddRelated(files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setRelatedEvidence((u) => [...u, ...uploaded]);
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  async function handleAddClosure(files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setClosureEvidence((u) => [...u, ...uploaded]);
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  return (
    <div className="f25-document">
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

      <div className="f25-grid f25-grid-3">
        <div className="f25-box">
          <span className="f25-label">Record no.</span>
          <div className="f25-record-line">
            <span>T3-F25-</span>
            <input
              className="f25-input f25-input-inline"
              value=''
              placeholder='Assigned on save'
              readOnly
            />
          </div>
        </div>
        <div className="f25-box">
          <span className="f25-label">Date</span>
          <input className="f25-input" type="date" value={form.date} onChange={update('date')} />
        </div>
        <div className="f25-box">
          <span className="f25-label">Work area / platform</span>
          <input className="f25-input" value={form.work_area} onChange={update('work_area')} />
        </div>
      </div>

      <div className="f25-scope-row">
        <span className="f25-scope-label">Report</span>
        <label className="f25-check">
          <input type="checkbox" checked={form.report_hazard} onChange={update('report_hazard')} />
          <span>Hazard</span>
        </label>
        <label className="f25-check">
          <input type="checkbox" checked={form.report_near_miss} onChange={update('report_near_miss')} />
          <span>Near miss</span>
        </label>
        <label className="f25-check">
          <input type="checkbox" checked={form.report_unsafe_condition} onChange={update('report_unsafe_condition')} />
          <span>Unsafe condition</span>
        </label>
        <label className="f25-check">
          <input type="checkbox" checked={form.report_other} onChange={update('report_other')} />
          <span>Other</span>
        </label>
        {form.report_other && (
          <input
            className="f25-scope-other-input"
            value={form.report_other_text}
            onChange={update('report_other_text')}
            placeholder="Specify other report"
          />
        )}
      </div>

      <div className="f25-grid f25-grid-3">
        <div className="f25-box">
          <span className="f25-label">Exact location / activity</span>
          <input className="f25-input" value={form.exact_location_activity} onChange={update('exact_location_activity')} />
        </div>
        <div className="f25-box">
          <span className="f25-label">Time seen</span>
          <DateTimeField kind="time" label="Time seen" className="f25-input"
                value={form.time_seen}
                onChange={(v) => setForm((f) => ({ ...f, time_seen: v }))} />
        </div>
        <div className="f25-box">
          <span className="f25-label">Person notified and time</span>
          <DateTimeField kind="time" label="Person notified" withText placeholder="Name" className="f25-input"
                value={form.person_notified_time}
                onChange={(v) => setForm((f) => ({ ...f, person_notified_time: v }))} />
        </div>
      </div>

      <div className="f25-grid f25-grid-2">
        <div className="f25-box f25-box-tall">
          <span className="f25-label">What happened or could have happened</span>
          <textarea className="f25-textarea" rows={4} value={form.what_happened} onChange={update('what_happened')} />
        </div>
        <div className="f25-box f25-box-tall">
          <span className="f25-label">Immediate response and remaining risk</span>
          <textarea className="f25-textarea" rows={4} value={form.immediate_response} onChange={update('immediate_response')} />
        </div>
      </div>

      <section className="f25-section">
        <h2 className="f25-section-title">Actions to prevent a recurrence</h2>
        <ActionsTable rows={actions} onChange={setActions} />
      </section>

      <div className="f25-scope-row">
        <span className="f25-scope-label">Status</span>
        {STATUS_OPTIONS.map((opt) => (
          <label className="f25-check" key={opt.value}>
            <input
              type="checkbox"
              checked={form.status === opt.value}
              onChange={() => setStatus(opt.value)}
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>

      <div className="f25-grid f25-grid-2">
        <div className="f25-box f25-box-tall">
          <span className="f25-label">Related report / photo ref.</span>
          <textarea className="f25-textarea" rows={3} value={form.related_report_ref} onChange={update('related_report_ref')} />
        </div>
        <div className="f25-box f25-box-tall">
          <span className="f25-label">Outstanding action or closure evidence</span>
          <textarea className="f25-textarea" rows={3} value={form.outstanding_closure} onChange={update('outstanding_closure')} />
        </div>
      </div>

      <SignOffSection
        form={form}
        update={update}
        signatureFiles={signatureFiles}
        setSignatureFiles={setSignatureFiles}
      />

      <footer className="f25-footer">
        <div className="f25-footer-left">DKC / T3 / Rev 02</div>
        <div className="f25-footer-mid">DD/MM/YYYY</div>
        <div className="f25-footer-mid">24-hour time</div>
        <div className="f25-footer-right">
          Sheet
          <input className="f25-input f25-input-sheet" value={form.sheet_of} onChange={update('sheet_of')} />
          of
        </div>
      </footer>

      <PhotoAttachments
        captions={captions}
        onCaption={(url, text) => setCaptions((c) => ({ ...c, [url]: text }))}
        groups={[
          { title: 'Report photos', urls: relatedEvidence, onAddFiles: handleAddRelated,
            onRemove: (url) => setRelatedEvidence((u) => u.filter((x) => x !== url)) },
          { title: 'Closure photos', urls: closureEvidence, onAddFiles: handleAddClosure,
            onRemove: (url) => setClosureEvidence((u) => u.filter((x) => x !== url)) },
        ]}
      />

      {saved && (
        <RaisePrompt title={`Report T3-F25-${saved.record_no} saved`} question="Raise a CAPA for it now?"
          onNo={() => setSaved(null)}
          onYes={() => navigate('/capa/new', { state: { source_type: 'hazard', source_id: saved.id,
            source_ref: `T3-F25-${saved.record_no}`, issue: saved.what_happened || '' } })} />
      )}

      <div className="f25-form-actions no-print">
        <button className="f25-btn f25-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save record'}
        </button>
      </div>
    </div>
  );
}