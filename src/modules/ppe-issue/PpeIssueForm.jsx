import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadSignature } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import ItemsIssuedTable from './ItemsIssuedTable';
import { fetchStoreItemsWithVariants } from '../../lib/storeApi';
import SignOffSection from './SignOffSection';
import './PpeIssueForm.css';

const EMPTY_ITEM = (row_no) => ({
  row_no,
  worker_name_id: '',
  item_and_size: '',
  qty: '',
  lines: [],
  new_or_replacement: '',
  reason_old_item_returned: '',
  worker_initials: '',
});

const EMPTY = {
  record_no: '',
  date: '',
  work_area: '',
  crew_subcontractor: '',
  store_stock_card_ref: '',
  requisition_ref: '',
  damaged_action: '',
  stock_balance: '',
  outstanding_ppe: '',
  person_following_up: '',
  sheet_of: '',
  issued_by_name_role: '',
  issued_by_signature: '',
  issued_by_signature_url: '',
  issued_by_date: '',
  supervisor_name_role: '',
  supervisor_signature: '',
  supervisor_signature_url: '',
  supervisor_date: '',
};

export default function PpeIssueForm() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [items, setItems] = useState([EMPTY_ITEM(1), EMPTY_ITEM(2)]);
  const [signatureFiles, setSignatureFiles] = useState({});
  const [saving, setSaving] = useState(false);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  const [stock, setStock] = useState([]);

  const loadStock = () =>
    fetchStoreItemsWithVariants()
      .then(setStock)
      .catch((err) => toast.error('Could not load store items', err.message));

  useEffect(() => {
    loadStock();
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      let issuedByUrl = form.issued_by_signature_url;
      let supervisorUrl = form.supervisor_signature_url;

      if (signatureFiles.issued_by) {
        issuedByUrl = await uploadSignature(signatureFiles.issued_by);
      }
      if (signatureFiles.supervisor) {
        supervisorUrl = await uploadSignature(signatureFiles.supervisor);
      }

      const rows = items
        .map((it) => ({ ...it, lines: (it.lines || []).filter((l) => l.item_id) }))
        .filter(
          (it) =>
            it.worker_name_id ||
            it.lines.length ||
            it.new_or_replacement ||
            it.reason_old_item_returned ||
            it.worker_initials
        );

      // one call: record, rows, movements and stock change together or not at all
      const { error: saveError } = await supabase.rpc('save_ppe_issue', {
        p_record: {
          ...form,
          date: form.date || null,
          issued_by_date: form.issued_by_date || null,
          supervisor_date: form.supervisor_date || null,
          issued_by_signature_url: issuedByUrl,
          supervisor_signature_url: supervisorUrl,
          status: 'submitted',
        },
        p_rows: rows,
      });
      if (saveError) throw saveError;
      loadStock();

      toast.success('PPE issue saved', 'The PPE issue and replacement record has been saved.');
      setForm(EMPTY);
      setItems([EMPTY_ITEM(1), EMPTY_ITEM(2)]);
      setSignatureFiles({});
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ppe-document">
      {/* Header */}
      <header className="ppe-header">
        <div className="ppe-header-left">
          <img src="/images/dk_logo.jpg" alt="Company logo" className="ppe-logo-img" />
          <div className="ppe-header-titles">
            <p className="ppe-project-line">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
            <h1 className="ppe-doc-title">PPE issue and replacement</h1>
          </div>
        </div>
        <div className="ppe-form-code">F24</div>
      </header>

      <p className="ppe-instruction">
        Record personal protective equipment issued to each worker. Obtain the worker&apos;s initials on collection.
      </p>

      {/* Row 1 */}
      <div className="ppe-grid ppe-grid-3">
        <div className="ppe-box">
          <span className="ppe-label">Record no.</span>
          <div className="ppe-record-line">
            <span>T3-F24-</span>
            <input
              className="ppe-input ppe-input-inline"
              value=''
              placeholder='Assigned on save'
              readOnly
            />
          </div>
        </div>
        <div className="ppe-box">
          <span className="ppe-label">Date</span>
          <input className="ppe-input" type="date" value={form.date} onChange={update('date')} />
        </div>
        <div className="ppe-box">
          <span className="ppe-label">Work area / platform</span>
          <input className="ppe-input" value={form.work_area} onChange={update('work_area')} />
        </div>
      </div>

      {/* Row 2 */}
      <div className="ppe-grid ppe-grid-3">
        <div className="ppe-box">
          <span className="ppe-label">Crew / subcontractor</span>
          <input className="ppe-input" value={form.crew_subcontractor} onChange={update('crew_subcontractor')} />
        </div>
        <div className="ppe-box">
          <span className="ppe-label">Store / stock card ref.</span>
          <input className="ppe-input" value={form.store_stock_card_ref} onChange={update('store_stock_card_ref')} />
        </div>
        <div className="ppe-box">
          <span className="ppe-label">Requisition ref. (F01)</span>
          <input className="ppe-input" value={form.requisition_ref} onChange={update('requisition_ref')} />
        </div>
      </div>

      {/* Items issued */}
      <section className="ppe-section">
        <h2 className="ppe-section-title">Items issued</h2>
        <ItemsIssuedTable rows={items} stock={stock} onChange={setItems} />
      </section>

      {/* Row 3 */}
      <div className="ppe-grid ppe-grid-2">
        <div className="ppe-box ppe-box-tall">
          <span className="ppe-label">Damaged or unreturned items and action</span>
          <textarea className="ppe-textarea" rows={3} value={form.damaged_action} onChange={update('damaged_action')} />
        </div>
        <div className="ppe-box ppe-box-tall">
          <span className="ppe-label">Stock balance / reorder needed</span>
          <textarea className="ppe-textarea" rows={3} value={form.stock_balance} onChange={update('stock_balance')} />
        </div>
      </div>

      {/* Row 4 */}
      <div className="ppe-grid ppe-grid-2">
        <div className="ppe-box ppe-box-tall">
          <span className="ppe-label">Outstanding PPE, worker and due date</span>
          <textarea className="ppe-textarea" rows={3} value={form.outstanding_ppe} onChange={update('outstanding_ppe')} />
        </div>
        <div className="ppe-box ppe-box-tall">
          <span className="ppe-label">Person following up</span>
          <textarea className="ppe-textarea" rows={3} value={form.person_following_up} onChange={update('person_following_up')} />
        </div>
      </div>

      {/* Sign-off */}
      <SignOffSection
        form={form}
        update={update}
        signatureFiles={signatureFiles}
        setSignatureFiles={setSignatureFiles}
      />

      {/* Footer */}
      <footer className="ppe-footer">
        <div className="ppe-footer-left">DKC / T3 / Rev 02</div>
        <div className="ppe-footer-mid">DD/MM/YYYY</div>
        <div className="ppe-footer-mid">24-hour time</div>
        <div className="ppe-footer-right">
          Sheet
          <input className="ppe-input ppe-input-sheet" value={form.sheet_of} onChange={update('sheet_of')} />
          of
        </div>
      </footer>

      <div className="ppe-form-actions no-print">
        <button className="ppe-btn ppe-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save record'}
        </button>
      </div>
    </div>
  );
}