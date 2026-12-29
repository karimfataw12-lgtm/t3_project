import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadSignature } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import AttendeesTable from './AttendeesTable';
import SignOffSection from './SignOffSection';
import './SiteInductionForm.css';
import DateTimeField from '../../components/ui/DateTimeField';

const EMPTY = {
  record_no: '',
  date: '',
  work_area: '',
  group_new_starters: false,
  group_visitors: false,
  group_refresher: false,
  group_transfer: false,
  host_supervisor: '',
  induction_ref_time: '',
  language_interpreter: '',
  topics_covered: '',
  questions_check: '',
  access_restrictions: '',
  escort_action_due: '',
  sheet_of: '',
  led_by_name_role: '',
  led_by_signature: '',
  led_by_signature_url: '',
  led_by_date: '',
  host_name_role: '',
  host_signature: '',
  host_signature_url: '',
  host_date: '',
};

export default function SiteInductionForm() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [attendees, setAttendees] = useState(
    Array.from({ length: 2 }, (_, i) => ({
      row_no: i + 1,
      name_id: '',
      company_role: '',
      plant_induction_ref: '',
      date_expiry: '',
      signature_text: '',
      signature_url: '',
    }))
  );
  const [signatureFiles, setSignatureFiles] = useState({});
  const [saving, setSaving] = useState(false);

  function update(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setForm((f) => ({ ...f, [field]: value }));
    };
  }

  async function handleSave() {
    setSaving(true);
    try {
      let ledByUrl = form.led_by_signature_url;
      let hostUrl = form.host_signature_url;

      if (signatureFiles.led_by) {
        ledByUrl = await uploadSignature(signatureFiles.led_by);
      }
      if (signatureFiles.host) {
        hostUrl = await uploadSignature(signatureFiles.host);
      }

      const attendeesWithUrls = await Promise.all(
        attendees.map(async (a, i) => {
          const blob = signatureFiles[`row_${i}`];
          let url = a.signature_url;
          if (blob) url = await uploadSignature(blob);
          return { ...a, signature_url: url };
        })
      );

      const rows = attendeesWithUrls.filter((a) =>
            a.name_id ||
            a.company_role ||
            a.plant_induction_ref ||
            a.date_expiry ||
            a.signature_text ||
            a.signature_url);

      // one call: the record and its rows save together or not at all
      const { error: saveError } = await supabase.rpc('save_with_rows', {
        p_form: 'site_induction',
        p_id: null,
        p_record: {
          ...form,
          led_by_signature_url: ledByUrl,
          host_signature_url: hostUrl,
          status: 'submitted',
        },
        p_rows: rows,
      });
      if (saveError) throw saveError;

      toast.success('Induction saved', 'The site induction record has been saved.');
      setForm(EMPTY);
      setAttendees(
        Array.from({ length: 2 }, (_, i) => ({
          row_no: i + 1,
          name_id: '',
          company_role: '',
          plant_induction_ref: '',
          date_expiry: '',
          signature_text: '',
          signature_url: '',
        }))
      );
      setSignatureFiles({});
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="si-document">
      {/* Header */}
      <header className="si-header">
        <div className="si-header-left">
          <img src="/images/dk_logo.jpg" alt="Company logo" className="si-logo-img" />
          <div className="si-header-titles">
            <p className="si-project-line">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
            <h1 className="si-doc-title">Site induction record</h1>
          </div>
        </div>
        <div className="si-form-code">F23</div>
      </header>

      <p className="si-instruction">
        Record one briefing. List only people who attended and refer to the plant&apos;s own induction requirements.
      </p>

      {/* Row 1 */}
      <div className="si-grid si-grid-3">
        <div className="si-box">
          <span className="si-label">Record no.</span>
          <div className="si-record-line">
            <span>T3-F23-</span>
            <input
              className="si-input si-input-inline"
              value=''
              placeholder='Assigned on save'
              readOnly
            />
          </div>
        </div>
        <div className="si-box">
          <span className="si-label">Date</span>
          <input className="si-input" type="date" value={form.date} onChange={update('date')} />
        </div>
        <div className="si-box">
          <span className="si-label">Work area / platform</span>
          <input className="si-input" value={form.work_area} onChange={update('work_area')} />
        </div>
      </div>

      {/* Row 2 — Group multi-select */}
      <div className="si-group-row">
        <span className="si-group-label">Group</span>
        <label className="si-check">
          <input
            type="checkbox"
            checked={form.group_new_starters}
            onChange={update('group_new_starters')}
          />
          <span>New starters</span>
        </label>
        <label className="si-check">
          <input
            type="checkbox"
            checked={form.group_visitors}
            onChange={update('group_visitors')}
          />
          <span>Visitors</span>
        </label>
        <label className="si-check">
          <input
            type="checkbox"
            checked={form.group_refresher}
            onChange={update('group_refresher')}
          />
          <span>Refresher</span>
        </label>
        <label className="si-check">
          <input
            type="checkbox"
            checked={form.group_transfer}
            onChange={update('group_transfer')}
          />
          <span>Transfer to another work area</span>
        </label>
      </div>

      {/* Row 3 */}
      <div className="si-grid si-grid-3">
        <div className="si-box">
          <span className="si-label">Host / supervisor</span>
          <input className="si-input" value={form.host_supervisor} onChange={update('host_supervisor')} />
        </div>
        <div className="si-box">
          <span className="si-label">Induction ref. and time</span>
          <DateTimeField kind="time" label="Induction ref" withText placeholder="Induction ref." className="si-input"
                value={form.induction_ref_time}
                onChange={(v) => setForm((f) => ({ ...f, induction_ref_time: v }))} />
        </div>
        <div className="si-box">
          <span className="si-label">Language / interpreter</span>
          <input className="si-input" value={form.language_interpreter} onChange={update('language_interpreter')} />
        </div>
      </div>

      {/* Row 4 */}
      <div className="si-grid si-grid-2">
        <div className="si-box si-box-tall">
          <span className="si-label">Topics and site rules covered</span>
          <textarea className="si-textarea" rows={4} value={form.topics_covered} onChange={update('topics_covered')} />
        </div>
        <div className="si-box si-box-tall">
          <span className="si-label">Questions and understanding check</span>
          <textarea className="si-textarea" rows={4} value={form.questions_check} onChange={update('questions_check')} />
        </div>
      </div>

      {/* Attendees */}
      <section className="si-section">
        <h2 className="si-section-title">Attendees</h2>
        <AttendeesTable
          rows={attendees}
          onChange={setAttendees}
          signatureFiles={signatureFiles}
          setSignatureFiles={setSignatureFiles}
        />
      </section>

      {/* Bottom row */}
      <div className="si-grid si-grid-2">
        <div className="si-box si-box-tall">
          <span className="si-label">Access restrictions / items still required</span>
          <textarea className="si-textarea" rows={3} value={form.access_restrictions} onChange={update('access_restrictions')} />
        </div>
        <div className="si-box si-box-tall">
          <span className="si-label">Escort or action owner and due date</span>
          <DateTimeField kind="date" label="Escort or action owner" withText multiline placeholder="Escort or action owner" className="si-textarea"
                value={form.escort_action_due}
                onChange={(v) => setForm((f) => ({ ...f, escort_action_due: v }))} />
        </div>
      </div>

      <p className="si-followup-note">
        Attendance records the briefing only. Obtain any access clearance separately from the plant.
      </p>

      {/* Sign-off */}
      <SignOffSection
        form={form}
        update={update}
        signatureFiles={signatureFiles}
        setSignatureFiles={setSignatureFiles}
      />

      {/* Footer */}
      <footer className="si-footer">
        <div className="si-footer-left">DKC / T3 / Rev 02</div>
        <div className="si-footer-mid">DD/MM/YYYY</div>
        <div className="si-footer-mid">24-hour time</div>
        <div className="si-footer-right">
          Sheet
          <input className="si-input si-input-sheet" value={form.sheet_of} onChange={update('sheet_of')} />
          of
        </div>
      </footer>

      <div className="si-form-actions no-print">
        <button className="si-btn si-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save record'}
        </button>
      </div>
    </div>
  );
}