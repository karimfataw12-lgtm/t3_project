import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { deleteSignatureByUrl } from '../../lib/storage';
import ConfirmModal from '../../components/ui/ConfirmModal';
import useToast from '../../components/ui/useToast';
import './SiteInductionRecordViewPage.css';
import './SiteInductionPrint.css';
import StoredImg from '../../components/ui/StoredImg';

export default function SiteInductionRecordViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [induction, setInduction] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: inductionData, error: inductionError } = await supabase
        .from('site_inductions')
        .select('*')
        .eq('id', id)
        .single();

      if (inductionError) {
        setError(inductionError.message);
        setLoading(false);
        return;
      }

      const { data: attData } = await supabase
        .from('site_induction_attendees')
        .select('*')
        .eq('induction_id', id)
        .order('row_no', { ascending: true });

      setInduction(inductionData);
      setAttendees(attData || []);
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
      const urls = [
        induction.led_by_signature_url,
        induction.host_signature_url,
        ...attendees.map((a) => a.signature_url),
      ].filter(Boolean);

      const { error: delError } = await supabase
        .from('site_inductions')
        .delete()
        .eq('id', id);

      if (delError) throw delError;

      // signatures are removed only once the record is gone
      await Promise.all(urls.map((u) => deleteSignatureByUrl(u)));

      toast.success('Record deleted', 'The induction, attendees, and signatures were removed.');
      navigate('/site-induction/records');
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <p className="siv-state">Loading…</p>;

  if (error && !induction) {
    return (
      <div className="siv-state">
        <p className="siv-error">{error}</p>
        <Link to="/site-induction/records" className="siv-back">← Back to records</Link>
      </div>
    );
  }

  if (!induction) return null;

  return (
    <div className="siv-page">
      <div className="siv-actions no-print">
        <Link to="/site-induction/records" className="siv-back">← Back to records</Link>
        <div className="siv-actions-right">
          <button className="siv-btn siv-btn-ghost" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
          <button className="siv-btn siv-btn-primary" onClick={handlePrint}>
            Download PDF
          </button>
        </div>
      </div>

      <div className="si-document siv-document">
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
            <div className="siv-value siv-value-strong">T3-F23-{induction.record_no || ''}</div>
          </div>
          <div className="si-box">
            <span className="si-label">Date</span>
            <div className="siv-value">{induction.date || ''}</div>
          </div>
          <div className="si-box">
            <span className="si-label">Work area / platform</span>
            <div className="siv-value">{induction.work_area || ''}</div>
          </div>
        </div>

        {/* Row 2 — Group */}
        <div className="si-group-row">
          <span className="si-group-label">Group</span>
          <span className="siv-check">
            <span className={`siv-box-check${induction.group_new_starters ? ' siv-box-check-on' : ''}`} />
            New starters
          </span>
          <span className="siv-check">
            <span className={`siv-box-check${induction.group_visitors ? ' siv-box-check-on' : ''}`} />
            Visitors
          </span>
          <span className="siv-check">
            <span className={`siv-box-check${induction.group_refresher ? ' siv-box-check-on' : ''}`} />
            Refresher
          </span>
          <span className="siv-check">
            <span className={`siv-box-check${induction.group_transfer ? ' siv-box-check-on' : ''}`} />
            Transfer to another work area
          </span>
        </div>

        {/* Row 3 */}
        <div className="si-grid si-grid-3">
          <div className="si-box">
            <span className="si-label">Host / supervisor</span>
            <div className="siv-value">{induction.host_supervisor || ''}</div>
          </div>
          <div className="si-box">
            <span className="si-label">Induction ref. and time</span>
            <div className="siv-value">{induction.induction_ref_time || ''}</div>
          </div>
          <div className="si-box">
            <span className="si-label">Language / interpreter</span>
            <div className="siv-value">{induction.language_interpreter || ''}</div>
          </div>
        </div>

        {/* Row 4 */}
        <div className="si-grid si-grid-2">
          <div className="si-box si-box-tall">
            <span className="si-label">Topics and site rules covered</span>
            <div className="siv-value siv-multiline">{induction.topics_covered || ''}</div>
          </div>
          <div className="si-box si-box-tall">
            <span className="si-label">Questions and understanding check</span>
            <div className="siv-value siv-multiline">{induction.questions_check || ''}</div>
          </div>
        </div>

        {/* Attendees */}
        <section className="si-section">
          <h2 className="si-section-title">Attendees</h2>
          <table className="si-attendees">
            <thead>
              <tr>
                <th className="si-col-no">#</th>
                <th>Name / ID</th>
                <th>Company / role</th>
                <th>Plant induction or pass ref.</th>
                <th>Date / expiry if applicable</th>
                <th>Person&apos;s signature</th>
              </tr>
            </thead>
            <tbody>
              {attendees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="siv-empty-row">No attendees recorded.</td>
                </tr>
              ) : (
                attendees.map((row) => (
                  <tr key={row.id}>
                    <td className="si-col-no">{row.row_no}</td>
                    <td className="siv-cell">{row.name_id || ''}</td>
                    <td className="siv-cell">{row.company_role || ''}</td>
                    <td className="siv-cell">{row.plant_induction_ref || ''}</td>
                    <td className="siv-cell">{row.date_expiry || ''}</td>
                    <td className="siv-cell siv-cell-sig">
                      {row.signature_url ? (
                        <StoredImg src={row.signature_url} alt="Signature" className="siv-sig-img" />
                      ) : (
                        <span className="siv-sig-typed">{row.signature_text || ''}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Bottom row */}
        <div className="si-grid si-grid-2 siv-bottom-row">
          <div className="si-box si-box-tall">
            <span className="si-label">Access restrictions / items still required</span>
            <div className="siv-value siv-multiline">{induction.access_restrictions || ''}</div>
          </div>
          <div className="si-box si-box-tall">
            <span className="si-label">Escort or action owner and due date</span>
            <div className="siv-value siv-multiline">{induction.escort_action_due || ''}</div>
          </div>
        </div>

        <p className="si-followup-note">
          Attendance records the briefing only. Obtain any access clearance separately from the plant.
        </p>

        {/* Sign-off */}
        <div className="si-signoff">
          <div className="si-signoff-col">
            <span className="si-signoff-label">Induction led by</span>
            <span className="si-signoff-sub">Signature</span>
            {induction.led_by_signature_url ? (
              <StoredImg src={induction.led_by_signature_url} alt="Signature" className="siv-sig-img" />
            ) : (
              <span className="siv-sig-typed">{induction.led_by_signature || ''}</span>
            )}
            <span className="si-signoff-sub">Name / role</span>
            <div className="siv-value">{induction.led_by_name_role || ''}</div>
            <span className="si-signoff-sub">Date</span>
            <div className="siv-value">{induction.led_by_date || ''}</div>
          </div>

          <div className="si-signoff-col">
            <span className="si-signoff-label">Host / supervisor</span>
            <span className="si-signoff-sub">Signature</span>
            {induction.host_signature_url ? (
              <StoredImg src={induction.host_signature_url} alt="Signature" className="siv-sig-img" />
            ) : (
              <span className="siv-sig-typed">{induction.host_signature || ''}</span>
            )}
            <span className="si-signoff-sub">Name / role</span>
            <div className="siv-value">{induction.host_name_role || ''}</div>
            <span className="si-signoff-sub">Date</span>
            <div className="siv-value">{induction.host_date || ''}</div>
          </div>
        </div>

        {/* Footer */}
        <footer className="si-footer">
          <div className="si-footer-left">DKC / T3 / Rev 02</div>
          <div className="si-footer-mid">DD/MM/YYYY</div>
          <div className="si-footer-mid">24-hour time</div>
          <div className="si-footer-right">Sheet {induction.sheet_of || ''} of</div>
        </footer>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this record?"
        message="This will permanently remove the site induction, all attendees, and all signature images. This action cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}