import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { deleteSignatureByUrl } from '../../lib/storage';
import ConfirmModal from '../../components/ui/ConfirmModal';
import './RecordViewPage.css';
import './ToolboxTalkPrint.css';
import useToast from '../../components/ui/useToast';
import StoredImg from '../../components/ui/StoredImg';

export default function RecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [talk, setTalk] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: talkData, error: talkError } = await supabase
        .from('toolbox_talks')
        .select('*')
        .eq('id', id)
        .single();

      if (talkError) {
        setError(talkError.message);
        setLoading(false);
        return;
      }

      const { data: attData } = await supabase
        .from('toolbox_talk_attendance')
        .select('*')
        .eq('talk_id', id)
        .order('row_no', { ascending: true });

      setTalk(talkData);
      setAttendance(attData || []);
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
      // 1. collect all signature image URLs for this record
      const urls = [
        talk.led_by_signature_url,
        talk.supervisor_signature_url,
        ...attendance.map((a) => a.signature_url),
      ].filter(Boolean);

      // delete the talk row (attendance cascades)
      const { error: delError } = await supabase
        .from('toolbox_talks')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      // signatures are removed only once the record is gone
      await Promise.all(urls.map((u) => deleteSignatureByUrl(u)));

      // 4. feedback + redirect
      toast.success('Record deleted', 'The record, attendance, and signatures were removed.');
      navigate('/toolbox-talk/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  



  if (loading) {
    return <p className="rv-state">Loading…</p>;
  }

  if (error && !talk) {
    return (
      <div className="rv-state">
        <p className="rv-error">{error}</p>
        <Link to="/toolbox-talk/records" className="rv-back">← Back to records</Link>
      </div>
    );
  }

  if (!talk) return null;

  return (
    <div className="rv-page">
      <div className="rv-actions no-print">
        <Link to="/toolbox-talk/records" className="rv-back">← Back to records</Link>
        <div className="rv-actions-right">
          <button className="rv-btn rv-btn-ghost" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
          <button className="rv-btn rv-btn-primary" onClick={handlePrint}>
            Download PDF
          </button>
        </div>
      </div>

      <div className="tt-document rv-document">
        {/* Header */}
        <header className="tt-header">
          <div className="tt-header-left">
            <img src="/images/dk_logo.jpg" alt="Company logo" className="tt-logo-img" />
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
            <div className="rv-value rv-value-strong">T3-F22-{talk.record_no || ''}</div>
          </div>
          <div className="tt-box">
            <span className="tt-label">Date</span>
            <div className="rv-value">{talk.date || ''}</div>
          </div>
          <div className="tt-box">
            <span className="tt-label">Work area / platform</span>
            <div className="rv-value">{talk.work_area || ''}</div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="tt-grid tt-grid-3">
          <div className="tt-box">
            <span className="tt-label">Activity / topic</span>
            <div className="rv-value">{talk.activity_topic || ''}</div>
          </div>
          <div className="tt-box">
            <span className="tt-label">Time from / to</span>
            <div className="rv-value">
              {talk.time_from || ''} / {talk.time_to || ''}
            </div>
          </div>
          <div className="tt-box">
            <span className="tt-label">Language / interpreter</span>
            <div className="rv-value">{talk.language_interpreter || ''}</div>
          </div>
        </div>

        {/* Row 3 */}
        <div className="tt-grid tt-grid-2">
          <div className="tt-box tt-box-tall">
            <span className="tt-label">Main hazards raised</span>
            <div className="rv-value rv-multiline">{talk.main_hazards || ''}</div>
          </div>
          <div className="tt-box tt-box-tall">
            <span className="tt-label">Agreed controls and method / permit refs.</span>
            <div className="rv-value rv-multiline">{talk.agreed_controls || ''}</div>
          </div>
        </div>

        {/* Row 4 */}
        <div className="tt-grid tt-grid-2">
          <div className="tt-box tt-box-tall">
            <span className="tt-label">Crew questions / understanding check</span>
            <div className="rv-value rv-multiline">{talk.crew_questions || ''}</div>
          </div>
          <div className="tt-box tt-box-tall">
            <span className="tt-label">Outstanding action, owner and due time</span>
            <div className="rv-value rv-multiline">{talk.outstanding_action || ''}</div>
          </div>
        </div>

        {/* Attendance */}
        <section className="tt-section">
          <h2 className="tt-section-title">People present</h2>
          <table className="tt-attendance">
            <thead>
              <tr>
                <th className="tt-col-no">No.</th>
                <th>Name / ID</th>
                <th>Trade or company</th>
                <th>Signature or mark</th>
              </tr>
            </thead>
            <tbody>
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={4} className="rv-empty-row">No attendees recorded.</td>
                </tr>
              ) : (
                attendance.map((row) => (
                  <tr key={row.id}>
                    <td className="tt-col-no">{row.row_no}</td>
                    <td className="rv-cell">{row.name_id || ''}</td>
                    <td className="rv-cell">{row.trade_or_company || ''}</td>
                    <td className="rv-cell rv-cell-sig">
                      {row.signature_url ? (
                        <StoredImg src={row.signature_url} alt="Signature" className="rv-sig-img" />
                      ) : (
                        <span className="rv-sig-typed">{row.signature_text || ''}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <p className="tt-followup-note">
          Refer unresolved hazards through the site safety process. Record follow-up on F25 or F28.
        </p>

        {/* Sign-off */}
        <div className="tt-signoff">
          <div className="tt-signoff-col">
            <span className="tt-signoff-label">Talk led by</span>
            <span className="tt-signoff-sub">Signature</span>
            {talk.led_by_signature_url ? (
              <StoredImg src={talk.led_by_signature_url} alt="Signature" className="rv-sig-img" />
            ) : (
              <span className="rv-sig-typed">{talk.led_by_signature || ''}</span>
            )}
            <span className="tt-signoff-sub">Name / role</span>
            <div className="rv-value">{talk.led_by_name_role || ''}</div>
            <span className="tt-signoff-sub">Date</span>
            <div className="rv-value">{talk.led_by_date || ''}</div>
          </div>

          <div className="tt-signoff-col">
            <span className="tt-signoff-label">Supervisor / safety check</span>
            <span className="tt-signoff-sub">Signature</span>
            {talk.supervisor_signature_url ? (
              <StoredImg src={talk.supervisor_signature_url} alt="Signature" className="rv-sig-img" />
            ) : (
              <span className="rv-sig-typed">{talk.supervisor_signature || ''}</span>
            )}
            <span className="tt-signoff-sub">Name / role</span>
            <div className="rv-value">{talk.supervisor_name_role || ''}</div>
            <span className="tt-signoff-sub">Date</span>
            <div className="rv-value">{talk.supervisor_date || ''}</div>
          </div>
        </div>

        {/* Footer */}
        <footer className="tt-footer">
          <div className="tt-footer-left">DKC / T3 / Rev 02</div>
          <div className="tt-footer-mid">DD/MM/YYYY</div>
          <div className="tt-footer-mid">24-hour time</div>
          <div className="tt-footer-right">Sheet {talk.sheet_of || ''} of</div>
        </footer>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this record?"
        message="This will permanently remove the toolbox talk, all attendance rows, and all signature images. This action cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}