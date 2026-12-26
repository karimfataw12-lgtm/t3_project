import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { uploadEvidence, uploadSignature } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import SignatureCell from '../../components/ui/SignatureCell';
import EvidenceUpload from '../../components/ui/EvidenceUpload';
import ModuleTabs from '../../components/ui/ModuleTabs';
import DATA from './formData.js';
import ROWS from './rows.js';
import LOGO from './logo.png';
import RISK_KEY from './rating-key.png';
import { TABS } from './tabs';
import './RiskAssessment.css';

// signature boxes: team, approvals, attendance register, facilitator
const SIG = /^(ts\d|a\ds|r\d+_[13]|fs)$/;
const EMPTY = { values: {}, signatures: {}, evidence: [] };

const Field = memo(function Field({ k, value, set }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (window.CSS?.supports('field-sizing', 'content')) return;
    const el = ref.current;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }, [value]);
  return <textarea ref={ref} rows={1} aria-label={k} value={value} onChange={(e) => set(k, e.target.value)} />;
});

const rating = (n) => {
  if (!n.every((x) => ['1', '2', '3'].includes(x.trim()))) return ['', ''];
  const r = n[0] * n[1] * n[2];
  return [r, r <= 6 ? 'L' : r <= 12 ? 'M' : 'H'];
};

const Row = memo(function Row({ row, i, values, set }) {
  const val = (j) => values[`x${i}_${j}`] ?? row[j];
  const cell = (j) => <td key={j} className={(j > 3 && j < 7) || (j > 7 && j < 11) ? 'n' : ''}><Field k={`x${i}_${j}`} value={val(j)} set={set} /></td>;
  const rr = (from) => { const [r, c] = rating([val(from), val(from + 1), val(from + 2)]); return <td className={'rr ' + c}>{r}</td>; };
  return <tr>{[0, 1, 2, 3, 4, 5, 6].map(cell)}{rr(4)}{[7, 8, 9, 10].map(cell)}{rr(8)}{[11, 12].map(cell)}</tr>;
}, (a, b) => a.row.every((_, j) => a.values[`x${a.i}_${j}`] === b.values[`x${b.i}_${j}`]));

function Sheet({ doc, values, set, sigs, sign }) {
  return (
    <>
      <header><h1>{doc.title}</h1><img src={LOGO} alt="DK Construction" /></header>
      <div className="doc">{doc.meta.map((m) => <b key={m}>{m}</b>)}</div>
      <table><tbody>
        {doc.rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => {
            const Tag = c.h ? 'th' : 'td';
            return <Tag key={j} colSpan={c.n} className={c.b ? 'band' : undefined}>{!c.k ? c.t : SIG.test(c.k)
              ? <SignatureCell typed={sigs[c.k]?.typed} imageUrl={sigs[c.k]?.url} onApply={(s) => sign(c.k, s)} />
              : <Field k={c.k} value={values[c.k] ?? c.d} set={set} />}</Tag>;
          })}</tr>
        ))}
      </tbody></table>
    </>
  );
}

export default function RiskAssessmentPage() {
  const { id } = useParams();
  return <RiskAssessmentForm key={id || 'new'} id={id} />;
}

function RiskAssessmentForm({ id }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState('cover');
  const [doc, setDoc] = useState(EMPTY);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!id) return;
    supabase.from('risk_assessments').select('data').eq('id', id).single().then(({ data, error: e }) => {
      if (e) setError(e.message);
      else setDoc({ ...EMPTY, ...data.data });
      setLoading(false);
    });
  }, [id]);

  const set = useCallback((k, v) => setDoc((d) => ({ ...d, values: { ...d.values, [k]: v } })), []);

  async function sign(k, { blob, typed }) {
    try {
      const url = blob ? await uploadSignature(blob) : null;
      setDoc((d) => {
        const prev = d.signatures[k] || { url: '', typed: '' };
        const next = url ? { url, typed } : typed !== prev.typed ? { url: '', typed } : prev;
        return { ...d, signatures: { ...d.signatures, [k]: next } };
      });
    } catch (err) {
      toast.error('Signature not uploaded', err.message);
    }
  }

  async function addEvidence(files) {
    try {
      for (const file of files) {
        const url = await uploadEvidence(file);
        setDoc((d) => ({ ...d, evidence: [...d.evidence, url] }));
      }
    } catch (err) {
      toast.error('Upload failed', err.message);
    }
  }

  async function save() {
    setSaving(true);
    const field = (k) => doc.values[k] ?? DATA.cover.rows.flat().find((c) => c.k === k)?.d;
    const row = { assessment_no: field('no'), title: field('title'), data: doc, updated_at: new Date().toISOString() };
    const query = id
      ? supabase.from('risk_assessments').update(row).eq('id', id)
      : supabase.from('risk_assessments').insert([row]);
    const { data, error: e } = await query.select('id').single();
    setSaving(false);
    if (e) return toast.error('Save failed', e.message);
    toast.success('Assessment saved', 'It is listed under Records.');
    if (!id) navigate(`/risk-management/records/${data.id}`);
  }

  const scroll = (d) => wrap.current.scrollBy({ left: d * 500, behavior: 'smooth' });
  const btn = (label, onClick, on) => <button type="button" className={on ? 'ra-btn on' : 'ra-btn'} onClick={onClick}>{label}</button>;
  const W = [11, 10, 11, 4, 2.5, 2.5, 2.5, 3, 28, 2.5, 2.5, 2.5, 3, 8, 9];
  const heads = ['Task / operational step', 'Hazard description / potential', 'Potential risk outcome', 'Loss type S/H/E/Q/P'];
  const sheet = { values: doc.values, set, sigs: doc.signatures, sign };

  if (loading) return <div>Loading…</div>;
  if (error) return <div><ModuleTabs tabs={TABS} /><p>Could not open this assessment: {error}</p></div>;

  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="ra001">
        <div className="ra-bar no">
          {[['cover', 'Cover page'], ['hira', 'HIRA'], ['training', 'Training']].map(([k, label]) => <span key={k}>{btn(label, () => setTab(k), tab === k)}</span>)}
          <span className="sp" />
          {btn(saving ? 'Saving…' : 'Save', saving ? undefined : save)}
          {btn('Print / PDF', () => window.print())}
        </div>
      {(tab === 'cover' || tab === 'training') && <section key={tab}><Sheet doc={DATA[tab]} {...sheet} /></section>}

      {tab === 'hira' && (
        <section id="hira">
          <Sheet doc={DATA.hira} {...sheet} />
          {DATA.notes.map(([c, t]) => <p key={t} className={'note ' + c}>{t}</p>)}
          <img className="key" src={RISK_KEY} alt="Risk rating key: 1 to 6 low, 7 to 12 medium, 13 to 27 high" />
          <div className="bar no">{btn('◀ Left', () => scroll(-1))}{btn('Right ▶', () => scroll(1))}</div>
          <div className="wrap" ref={wrap} tabIndex={0}>
            <table id="risk">
              <colgroup>{W.map((w, i) => <col key={i} style={{ width: w + '%' }} />)}</colgroup>
              <thead>
                <tr>{heads.map((h) => <th key={h} rowSpan={2}>{h}</th>)}<th colSpan={4}>Initial risk rating</th><th rowSpan={2}>Risk control measures</th><th colSpan={4}>Residual risk rating</th><th rowSpan={2}>Legal / project reference</th><th rowSpan={2}>Remarks</th></tr>
                <tr>{[...'FPS', 'RR', ...'FPS', 'RR'].map((h, i) => <th key={i}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {ROWS.map((row, i) => typeof row === 'string'
                  ? <tr key={i}><td className="grp" colSpan={15}>{row}</td></tr>
                  : <Row key={i} row={row} i={i} values={doc.values} set={set} />)}
              </tbody>
            </table>
          </div>
          <h2>Evidence photos</h2>
          <EvidenceUpload urls={doc.evidence} onAddFiles={addEvidence} onRemoveUrl={(url) => setDoc((d) => ({ ...d, evidence: d.evidence.filter((u) => u !== url) }))} />
        </section>
      )}
      </div>
    </div>
  );
}
