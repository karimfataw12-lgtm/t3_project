import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadSignature, uploadEvidence } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import FindingsTable from './FindingsTable';
import SignOffSection from './SignOffSection';
import './SafetyInspectionForm.css';
import PhotoAttachments from '../../components/ui/PhotoAttachments';
import InspectionTypeTime, { timeNow } from './InspectionTypeTime';
import DateTimeField from '../../components/ui/DateTimeField';
import NameTags from '../../components/ui/NameTags';
import { useNavigate } from 'react-router-dom';
import RaisePrompt from '../capa/RaisePrompt';

const EMPTY_ROW = (row_no) => ({
  row_no,
  location_finding: '',
  priority: '',
  immediate_action: '',
  owner_due_date: '',
  evidence_date_verifier: '',
  evidence_urls: [],
});

const EMPTY = {
  record_no: '',
  date: '',
  work_area: '',
  inspection_type_time: '',
  team_subcontractor: '',
  checklist_ref: '',
  scope_work_area: false,
  scope_plant_tools: false,
  scope_housekeeping: false,
  scope_access: false,
  scope_other: false,
  scope_other_text: '',
  issues_escalated: '',
  related_f25_f26_ref: '',
  outstanding_items: '',
  closed_items: '',
  sheet_of: '',
  inspected_by_name_role: '',
  inspected_by_signature: '',
  inspected_by_signature_url: '',
  inspected_by_date: '',
  supervisor_name_role: '',
  supervisor_signature: '',
  supervisor_signature_url: '',
  supervisor_date: '',
  closeout_name_role: '',
  closeout_signature: '',
  closeout_signature_url: '',
  closeout_date: '',
};

export default function SafetyInspectionForm() {
  const toast = useToast();
  const [form, setForm] = useState(() => ({ ...EMPTY, inspection_type_time: timeNow() }));
  const [findings, setFindings] = useState([EMPTY_ROW(1), EMPTY_ROW(2)]);
  const [signatureFiles, setSignatureFiles] = useState({});
  const [closedEvidence, setClosedEvidence] = useState([]);
  const [saving, setSaving] = useState(false);

  function update(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setForm((f) => ({ ...f, [field]: value }));
    };
  }

  const [captions, setCaptions] = useState({});

  const navigate = useNavigate();
  const [raiseFor, setRaiseFor] = useState(null);

  async function handleSave() {
    setSaving(true);
    try {
      let inspectedUrl = form.inspected_by_signature_url;
      let supervisorUrl = form.supervisor_signature_url;
      let closeoutUrl = form.closeout_signature_url;

      if (signatureFiles.inspected_by) {
        inspectedUrl = await uploadSignature(signatureFiles.inspected_by);
      }
      if (signatureFiles.supervisor) {
        supervisorUrl = await uploadSignature(signatureFiles.supervisor);
      }
      if (signatureFiles.closeout) {
        closeoutUrl = await uploadSignature(signatureFiles.closeout);
      }

    const filled = findings.filter((r) =>
            r.location_finding ||
            r.priority ||
            r.immediate_action ||
            r.owner_due_date ||
            r.evidence_date_verifier ||
            (r.evidence_urls && r.evidence_urls.length));

      // one call: the record and its rows save together or not at all
      const { data: saved, error: saveError } = await supabase.rpc('save_with_rows', {
        p_form: 'safety_inspection',
        p_id: null,
        p_record: {
        ...form,
        inspected_by_date: form.inspected_by_date || null,
        supervisor_date: form.supervisor_date || null,
        closeout_date: form.closeout_date || null,
        inspected_by_signature_url: inspectedUrl,
        supervisor_signature_url: supervisorUrl,
        closeout_signature_url: closeoutUrl,
        closed_items_evidence: closedEvidence,
          photo_captions: captions,
        status: 'submitted',
      },
        p_rows: filled,
      });
      if (saveError) throw saveError;

      toast.success('Inspection saved', 'The safety inspection and actions have been saved.');
      setForm({ ...EMPTY, inspection_type_time: timeNow() });
      setFindings([EMPTY_ROW(1), EMPTY_ROW(2)]);
      setSignatureFiles({});
      setClosedEvidence([]);
      setCaptions({});
      // the saved record has a CAPA link under each finding
      if (filled.some((r) => r.location_finding)) setRaiseFor(saved.id);
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddClosedEvidence(files) {
    try {
      const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
      setClosedEvidence((u) => [...u, ...uploaded]);
    } catch (err) {
      toast.error('Upload failed', err.message || 'Could not upload evidence.');
    }
  }

  return (
    <div className="f28-document">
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
          <div className="f28-record-line">
            <span>T3-F28-</span>
            <input
              className="f28-input f28-input-inline"
              value=''
              placeholder='Assigned on save'
              readOnly
            />
          </div>
        </div>
        <div className="f28-box">
          <span className="f28-label">Date</span>
          <input className="f28-input" type="date" value={form.date} onChange={update('date')} />
        </div>
        <div className="f28-box">
          <span className="f28-label">Work area / platform</span>
          <input className="f28-input" value={form.work_area} onChange={update('work_area')} />
        </div>
      </div>

      {/* Row 2 */}
      <div className="f28-grid f28-grid-3">
        <div className="f28-box">
          <span className="f28-label">Inspection type / time</span>
          <InspectionTypeTime value={form.inspection_type_time}
            onChange={(v) => setForm((f) => ({ ...f, inspection_type_time: v }))} />
        </div>
        <div className="f28-box">
          <span className="f28-label">Team or subcontractor</span>
          <NameTags label="Team or subcontractor" value={form.team_subcontractor}
            onChange={(v) => setForm((f) => ({ ...f, team_subcontractor: v }))} />
        </div>
        <div className="f28-box">
          <span className="f28-label">Inspection checklist ref.</span>
          <input className="f28-input" value={form.checklist_ref} onChange={update('checklist_ref')} />
        </div>
      </div>

      {/* Scope */}
      <div className="f28-scope-row">
        <span className="f28-scope-label">Scope</span>
        <label className="f28-check">
          <input type="checkbox" checked={form.scope_work_area} onChange={update('scope_work_area')} />
          <span>Work area</span>
        </label>
        <label className="f28-check">
          <input type="checkbox" checked={form.scope_plant_tools} onChange={update('scope_plant_tools')} />
          <span>Plant and tools</span>
        </label>
        <label className="f28-check">
          <input type="checkbox" checked={form.scope_housekeeping} onChange={update('scope_housekeeping')} />
          <span>Housekeeping</span>
        </label>
        <label className="f28-check">
          <input type="checkbox" checked={form.scope_access} onChange={update('scope_access')} />
          <span>Access</span>
        </label>
        <label className="f28-check">
          <input type="checkbox" checked={form.scope_other} onChange={update('scope_other')} />
          <span>Other</span>
        </label>
        {form.scope_other && (
          <input
            className="f28-scope-other-input"
            value={form.scope_other_text}
            onChange={update('scope_other_text')}
            placeholder="Specify other scope"
          />
        )}
      </div>

      {/* Findings */}
      <section className="f28-section">
        <h2 className="f28-section-title">Findings and follow-up</h2>
        <FindingsTable rows={findings} onChange={setFindings} />
      </section>

      {/* Row 4 */}
      <div className="f28-grid f28-grid-2">
        <div className="f28-box f28-box-tall">
          <span className="f28-label">Issues escalated, to whom and when</span>
          <textarea className="f28-textarea" rows={3} value={form.issues_escalated} onChange={update('issues_escalated')} />
        </div>
        <div className="f28-box f28-box-tall">
          <span className="f28-label">Related F25 / F26 ref.</span>
          <textarea className="f28-textarea" rows={3} value={form.related_f25_f26_ref} onChange={update('related_f25_f26_ref')} />
        </div>
      </div>

      {/* Row 5 */}
      <div className="f28-grid f28-grid-2">
        <div className="f28-box f28-box-tall">
          <span className="f28-label">Outstanding items and next review date</span>
          <DateTimeField kind="date" label="Outstanding items" withText multiline placeholder="Outstanding items" className="f28-textarea"
                value={form.outstanding_items}
                onChange={(v) => setForm((f) => ({ ...f, outstanding_items: v }))} />
        </div>
        <div className="f28-box f28-box-tall">
          <span className="f28-label">Closed items / evidence ref.</span>
          <textarea className="f28-textarea" rows={3} value={form.closed_items} onChange={update('closed_items')} />
        </div>
      </div>

      <p className="f28-followup-note">
        Use the project inspection checklist for the task. Raise urgent matters immediately through the site process.
      </p>

      {/* Sign-off */}
      <SignOffSection
        form={form}
        update={update}
        signatureFiles={signatureFiles}
        setSignatureFiles={setSignatureFiles}
      />

      {/* Footer */}
      <footer className="f28-footer">
        <div className="f28-footer-left">DKC / T3 / Rev 02</div>
        <div className="f28-footer-mid">DD/MM/YYYY</div>
        <div className="f28-footer-mid">24-hour time</div>
        <div className="f28-footer-right">
          Sheet
          <input className="f28-input f28-input-sheet" value={form.sheet_of} onChange={update('sheet_of')} />
          of
        </div>
      </footer>

      <PhotoAttachments
        captions={captions}
        onCaption={(url, text) => setCaptions((c) => ({ ...c, [url]: text }))}
        groups={[
          { title: 'Closed items evidence', urls: closedEvidence, onAddFiles: handleAddClosedEvidence, onRemove: (url) => setClosedEvidence((u) => u.filter((x) => x !== url)) },
          ...findings
            .filter((f) => f.evidence_urls?.length)
            .map((f) => ({ title: `Finding ${f.row_no}`, urls: f.evidence_urls, onRemove: (url) => setFindings((rows) => rows.map((r) => ({ ...r, evidence_urls: (r.evidence_urls || []).filter((x) => x !== url) }))) })),
        ]}
      />

      {raiseFor && (
        <RaisePrompt onNo={() => setRaiseFor(null)} onYes={() => navigate(`/safety-inspection/records/${raiseFor}`)} />
      )}

      <div className="f28-form-actions no-print">
        <button className="f28-btn f28-btn-primary" onClick={() => handleSave()} disabled={saving}>
          {saving ? 'Saving…' : 'Save record'}
        </button>
      </div>
    </div>
  );
}