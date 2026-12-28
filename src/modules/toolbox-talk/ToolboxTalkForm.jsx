import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import AttendanceTable from './AttendanceTable';
import SignOffSection from './SignOffSection';
import './ToolboxTalkForm.css';
import { uploadSignature } from '../../lib/storage';
import useToast from '../../components/ui/useToast';

const EMPTY = {
  record_no: '',
  date: '',
  work_area: '',
  activity_topic: '',
  time_from: '',
  time_to: '',
  language_interpreter: '',
  main_hazards: '',
  agreed_controls: '',
  crew_questions: '',
  outstanding_action: '',
  sheet_of: '',
  led_by_name_role: '',
  led_by_signature: '',
  led_by_signature_url: '',
  led_by_date: '',
  supervisor_name_role: '',
  supervisor_signature: '',
  supervisor_signature_url: '',
  supervisor_date: '',
};

export default function ToolboxTalkForm() {
  const [form, setForm] = useState(EMPTY);

  const [attendance, setAttendance] = useState(
    Array.from({ length: 2 }, (_, i) => ({
      row_no: i + 1,
      name_id: '',
      trade_or_company: '',
      signature_text: '',
      signature_url: '',
    }))
  );


  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [signatureFiles, setSignatureFiles] = useState({});

  const toast = useToast();

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }


  async function handleSave() {
    setSaving(true);
    
    try {
      let ledByUrl = form.led_by_signature_url;
      let supervisorUrl = form.supervisor_signature_url;

      if (signatureFiles.led_by) {
        ledByUrl = await uploadSignature(signatureFiles.led_by);
      }
      if (signatureFiles.supervisor) {
        supervisorUrl = await uploadSignature(signatureFiles.supervisor);
      }

      const attendanceWithUrls = await Promise.all(
        attendance.map(async (a, i) => {
          const blob = signatureFiles[`row_${i}`];
          let url = a.signature_url;
          if (blob) url = await uploadSignature(blob);
          return { ...a, signature_url: url };
        })
      );

      const rows = attendanceWithUrls.filter((a) => a.name_id || a.trade_or_company || a.signature_text || a.signature_url);

      // one call: the record and its rows save together or not at all
      const { error: saveError } = await supabase.rpc('save_with_rows', {
        p_form: 'toolbox_talk',
        p_id: null,
        p_record: {
          ...form,
          led_by_signature_url: ledByUrl,
          supervisor_signature_url: supervisorUrl,
          status: 'submitted',
        },
        p_rows: rows,
      });
      if (saveError) throw saveError;

      toast.success('Record saved', 'The toolbox talk and attendance have been saved.');
      // clear the form, so pressing Save again can't create a duplicate
      setForm(EMPTY);
      setAttendance(
        Array.from({ length: 2 }, (_, i) => ({
          row_no: i + 1,
          name_id: '',
          trade_or_company: '',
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
    <div className="tt-document">
      {/* Header */}
      <header className="tt-header">
        <div className="tt-header-left">
          <img src="/images/dk_logo.jpg" alt="Company logo" className="tt-logo-img" 
          />
          <div className="tt-header-titles">
            <p className="tt-project-line">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
            <h1 className="tt-doc-title">Toolbox talk and attendance</h1>
          </div>
        </div>
        <div className="tt-form-code">F22</div>
      </header>

      <p className="tt-instruction">
        Record the discussion and the crew's questions. Number extra sheets under this reference.
      </p>

      {/* Row 1 */}
      <div className="tt-grid tt-grid-3">
        <div className="tt-box">
          <span className="tt-label">Record no.</span>
          <div className="tt-record-line">
            <span>T3-F22-</span>
            <input
              className="tt-input tt-input-inline"
              value=''
              placeholder='Assigned on save'
              readOnly
            />
          </div>
        </div>
        <div className="tt-box">
          <span className="tt-label">Date</span>
          <input className="tt-input" type="date" value={form.date} onChange={update('date')} />
        </div>
        <div className="tt-box">
          <span className="tt-label">Work area / platform</span>
          <input className="tt-input" value={form.work_area} onChange={update('work_area')} />
        </div>
      </div>

      {/* Row 2 */}
      <div className="tt-grid tt-grid-3">
        <div className="tt-box">
          <span className="tt-label">Activity / topic</span>
          <input className="tt-input" value={form.activity_topic} onChange={update('activity_topic')} />
        </div>
        <div className="tt-box">
          <span className="tt-label">Time from / to</span>
          <div className="tt-time-pair">
            <input className="tt-input" type="time" value={form.time_from} onChange={update('time_from')} />
            <span className="tt-time-sep">/</span>
            <input className="tt-input" type="time" value={form.time_to} onChange={update('time_to')} />
          </div>
        </div>
        <div className="tt-box">
          <span className="tt-label">Language / interpreter</span>
          <input className="tt-input" value={form.language_interpreter} onChange={update('language_interpreter')} />
        </div>
      </div>

      {/* Row 3 */}
      <div className="tt-grid tt-grid-2">
        <div className="tt-box tt-box-tall">
          <span className="tt-label">Main hazards raised</span>
          <textarea className="tt-textarea" rows={4} value={form.main_hazards} onChange={update('main_hazards')} />
        </div>
        <div className="tt-box tt-box-tall">
          <span className="tt-label">Agreed controls and method / permit refs.</span>
          <textarea className="tt-textarea" rows={4} value={form.agreed_controls} onChange={update('agreed_controls')} />
        </div>
      </div>

      {/* Row 4 */}
      <div className="tt-grid tt-grid-2">
        <div className="tt-box tt-box-tall">
          <span className="tt-label">Crew questions / understanding check</span>
          <textarea className="tt-textarea" rows={4} value={form.crew_questions} onChange={update('crew_questions')} />
        </div>
        <div className="tt-box tt-box-tall">
          <span className="tt-label">Outstanding action, owner and due time</span>
          <textarea className="tt-textarea" rows={4} value={form.outstanding_action} onChange={update('outstanding_action')} />
        </div>
      </div>

      {/* Attendance */}
      <section className="tt-section">
        <h2 className="tt-section-title"
        >
          People present
        </h2>

        <AttendanceTable
          rows={attendance}
          onChange={setAttendance}
          signatureFiles={signatureFiles}
          setSignatureFiles={setSignatureFiles}
        />


      </section>

      <p className="tt-followup-note">
        Refer unresolved hazards through the site safety process. Record follow-up on F25 or F28.
      </p>

      {/* Sign-off */}
      <SignOffSection
        form={form}
        update={update}
        signatureFiles={signatureFiles}
        setSignatureFiles={setSignatureFiles}
      />

      {/* Footer */}
      <footer className="tt-footer">
        <div className="tt-footer-left">DKC / T3 / Rev 02</div>
        <div className="tt-footer-mid">DD/MM/YYYY</div>
        <div className="tt-footer-mid">24-hour time</div>
        <div className="tt-footer-right">
          Sheet
          <input
            className="tt-input tt-input-sheet"
            value={form.sheet_of}
            onChange={update('sheet_of')}
          />
          of
        </div>
      </footer>

      {/* Actions */}
      <div className="tt-form-actions no-print">
        <button className="tt-btn tt-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save record'}
        </button>
        {message && <span className="tt-message">{message}</span>}
      </div>
    </div>
  );
}