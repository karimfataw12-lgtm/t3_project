import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { uploadEvidence, uploadSignature } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import SignatureCell from '../../components/ui/SignatureCell';
import PhotoAttachments from '../../components/ui/PhotoAttachments';
import ModuleTabs from '../../components/ui/ModuleTabs';
import DATA from './formData.js';
import ROWS from './rows.js';
import LOGO from './logo.png';
import RISK_KEY from './rating-key.png';
import { TABS } from './tabs';
import './RiskAssessment.css';
import StoredImg from '../../components/ui/StoredImg';

// signature boxes: team, approvals, attendance register, facilitator
const SIG = /^(ts\d+|a\ds|r\d+_[13]|fs)$/;
const EMPTY = { values: {}, signatures: {}, evidence: [], text: {}, logo: '' };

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

const uid = () => Math.random().toString(36).slice(2, 10);

// the activity table belongs to each assessment. Records saved before rows were
// editable are rebuilt from the original list plus whatever was typed.
const buildRows = (d) => d.rows || ROWS.map((row, i) => (typeof row === 'string'
  ? { id: uid(), group: d.text?.[`grp${i}`] ?? row }
  : { id: uid(), cells: row.map((c, j) => d.values?.[`x${i}_${j}`] ?? c) }));

// names, dates and signature lines never go into a template
const PERSONAL = /^(review|date|trdate|fdt|fn|a\dn|a\dd|tn\d+|tt\d+|r\d+_\d)$/;
const forTemplate = (d) => {
  const values = Object.fromEntries(Object.entries(d.values).filter(([k]) => !/^x\d+_/.test(k) && !PERSONAL.test(k)));
  ['date', 'a0n', 'a0d'].forEach((k) => { values[k] = ''; });
  return { values, text: d.text, logo: d.logo, rows: d.rows, team: d.team, attendance: d.attendance };
};

// every pre-filled box emptied, with one section to start from
const blankDoc = () => ({
  ...EMPTY,
  values: Object.fromEntries([...DATA.cover.rows, ...DATA.hira.rows, ...DATA.training.rows]
    .flat().filter((c) => c.k && c.d).map((c) => [c.k, ''])),
  rows: [{ id: uid(), group: 'New section' }, { id: uid(), cells: Array(13).fill('') }],
});

function Tools({ id, act }) {
  const b = (label, type, title) => <button type="button" className="ra-tool" title={title} onClick={() => act(type, id)}>{label}</button>;
  return (
    <div className="ra-tools no">
      {b('↑', 'up', 'Move up')}{b('↓', 'down', 'Move down')}{b('+ Row', 'row', 'Add a row below')}
      {b('+ Section', 'section', 'Add a section below')}{b('✕', 'delete', 'Delete')}
    </div>
  );
}

const Row = memo(function Row({ row, editing, setCell, act }) {
  const cell = (j) => (
    <td key={j} className={(j > 3 && j < 7) || (j > 7 && j < 11) ? 'n' : ''}>
      <Field k={`${row.id}_${j}`} value={row.cells[j]} set={(_, v) => setCell(row.id, j, v)} />
      {j === 0 && editing && <Tools id={row.id} act={act} />}
    </td>
  );
  const rr = (from) => { const [r, c] = rating(row.cells.slice(from, from + 3)); return <td className={'rr ' + c}>{r}</td>; };
  return <tr>{[0, 1, 2, 3, 4, 5, 6].map(cell)}{rr(4)}{[7, 8, 9, 10].map(cell)}{rr(8)}{[11, 12].map(cell)}</tr>;
});

// team and attendance rows can be added and removed; each row has its own number
const range = (n) => Array.from({ length: n }, (_, i) => i);
const LISTS = {
  team: { marker: /^tn\d+$/, first: range(5), add: '+ Add team member', key: (k, n) => k.replace(/\d+$/, n) },
  attendance: { marker: /^r\d+_0$/, first: range(13), add: '+ Add attendance row', key: (k, n) => k.replace(/^r\d+/, `r${n}`) },
};
const DEFAULTS = Object.fromEntries(
  [...DATA.cover.rows, ...DATA.training.rows].flat().filter((c) => c.k).map((c) => [c.k, c.d])
);

// swaps the fixed block of rows for one row per entry in the assessment's list
function expand(rows, list, ids) {
  const isRow = (r) => r.some((c) => c.k && list.marker.test(c.k));
  const start = rows.findIndex(isRow);
  if (start < 0) return rows;
  const made = ids.map((n) => Object.assign(
    rows[start].map((c) => {
      const k = list.key(c.k, n);
      return { ...c, k, d: DEFAULTS[k] ?? '' };
    }),
    { entry: n },
  ));
  return [...rows.slice(0, start), ...made, ...rows.slice(start).filter((r) => !isRow(r))];
}

function Sheet({ doc, name, t, logo, values, set, sigs, sign, entries, editing, addEntry, removeEntry }) {
  const listName = name === 'cover' ? 'team' : name === 'training' ? 'attendance' : null;
  const rows = listName ? expand(doc.rows, LISTS[listName], entries[listName]) : doc.rows;
  // labels keep their original number, however many rows come before them
  const labelRow = (r) => doc.rows.indexOf(r);
  return (
    <>
      <header>
        <h1>{t(`${name}.title`, doc.title)}</h1>
        <div className="brand"><StoredImg src={logo || LOGO} alt="Company logo" /><b>{t('company', 'DK Construction')}</b></div>
      </header>
      <div className="doc">{doc.meta.map((m, i) => <b key={i}>{t(`${name}.meta${i}`, m)}</b>)}</div>
      <table><tbody>
        {rows.map((r) => {
          const i = labelRow(r);
          return (
          <tr key={r.entry != null ? `e${r.entry}` : i}>{r.map((c, j) => {
            const Tag = c.h ? 'th' : 'td';
            return <Tag key={j} colSpan={c.n} className={c.b ? 'band' : undefined}>{!c.k ? t(`${name}.r${i}c${j}`, c.t) : SIG.test(c.k)
              ? <SignatureCell typed={sigs[c.k]?.typed} imageUrl={sigs[c.k]?.url} onApply={(s) => sign(c.k, s)} />
              : <Field k={c.k} value={values[c.k] ?? c.d} set={set} />}
              {j === 0 && editing && r.entry != null && (
                <button type="button" className="ra-tool no" onClick={() => removeEntry(listName, r.entry)}>✕ Remove row</button>
              )}</Tag>;
          })}</tr>
          );
        })}
      </tbody></table>
      {listName && <button type="button" className="ra-tool no" onClick={() => addEntry(listName)}>{LISTS[listName].add}</button>}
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
  const [doc, setDoc] = useState(() => (id ? EMPTY : { ...EMPTY, rows: buildRows(EMPTY) }));
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!id) return;
    supabase.from('risk_assessments').select('data').eq('id', id).single().then(({ data, error: e }) => {
      if (e) setError(e.message);
      else {
        const saved = { ...EMPTY, ...data.data };
        setDoc({ ...saved, rows: buildRows(saved) });
      }
      setLoading(false);
    });
  }, [id]);

  const set = useCallback((k, v) => setDoc((d) => ({ ...d, values: { ...d.values, [k]: v } })), []);

  const setText = useCallback((k, v) => setDoc((d) => ({ ...d, text: { ...d.text, [k]: v } })), []);
  const setCell = useCallback((rowId, j, v) => setDoc((d) => ({
    ...d,
    rows: d.rows.map((r) => (r.id === rowId ? { ...r, cells: r.cells.map((c, n) => (n === j ? v : c)) } : r)),
  })), []);

  const act = useCallback((type, rowId) => {
    if (type === 'delete' && !window.confirm('Delete this from the table?')) return;
    setDoc((d) => {
      const rows = [...d.rows];
      const i = rows.findIndex((r) => r.id === rowId);
      if (type === 'delete') rows.splice(i, 1);
      if (type === 'row') rows.splice(i + 1, 0, { id: uid(), cells: Array(13).fill('') });
      if (type === 'section') rows.splice(i + 1, 0, { id: uid(), group: 'New section' });
      const to = type === 'up' ? i - 1 : type === 'down' ? i + 1 : -1;
      if (to >= 0 && to < rows.length) [rows[i], rows[to]] = [rows[to], rows[i]];
      return { ...d, rows };
    });
  }, []);

  const setGroup = (rowId, v) => setDoc((d) => ({ ...d, rows: d.rows.map((r) => (r.id === rowId ? { ...r, group: v } : r)) }));

  const [templates, setTemplates] = useState([]);
  const [source, setSource] = useState('dk');

  useEffect(() => {
    if (id) return;
    supabase.from('risk_templates').select('id, name, data').order('name').then(({ data, error: e }) => {
      if (e) toast.error('Templates not loaded', e.message);
      else setTemplates(data);
    });
  }, [id, toast]);

  function startFrom(key) {
    if (!window.confirm('Start again from this? Anything typed here will be replaced.')) return;
    const chosen = templates.find((x) => x.id === key);
    const next = chosen ? { ...EMPTY, ...chosen.data }
      : key === 'blank' ? blankDoc() : { ...EMPTY, rows: buildRows(EMPTY) };
    setDoc(next);
    setSource(key);
  }

  async function saveTemplate() {
    const name = window.prompt('Name for this template')?.trim();
    if (!name) return;
    const { error: e } = await supabase.from('risk_templates').insert([{ name, data: forTemplate(doc) }]);
    if (e) toast.error('Template not saved', e.message);
    else toast.success('Template saved', 'Find it under Settings.');
  }

  const entries = {
    team: doc.team || LISTS.team.first,
    attendance: doc.attendance || LISTS.attendance.first,
  };

  const addEntry = (list) => setDoc((d) => {
    const ids = d[list] || LISTS[list].first;
    return { ...d, [list]: [...ids, Math.max(99, ...ids) + 1] };
  });

  function removeEntry(list, n) {
    if (!window.confirm('Remove this row and what is typed in it?')) return;
    const gone = new RegExp(list === 'team' ? `^t[ndst]${n}$` : `^r${n}_`);
    const keep = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !gone.test(k)));
    setDoc((d) => ({
      ...d,
      [list]: (d[list] || LISTS[list].first).filter((x) => x !== n),
      values: keep(d.values),
      signatures: keep(d.signatures),
    }));
    toast.success('Row removed', 'Click Save to keep this change.');
  }

  // a heading or label: an input while editing, plain text otherwise
  const t = (k, fallback) => {
    const value = doc.text[k] ?? fallback;
    return editing ? <Field k={k} value={value} set={setText} /> : <span className="label">{value}</span>;
  };

  async function changeLogo(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await uploadEvidence(file, 'logos');
      setDoc((d) => ({ ...d, logo: url }));
    } catch (err) {
      toast.error('Logo not uploaded', err.message);
    }
  }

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
  const sheet = { values: doc.values, set, sigs: doc.signatures, sign, t, logo: doc.logo, entries, editing, addEntry, removeEntry };

  if (loading) return <div>Loading…</div>;
  if (error) return <div><ModuleTabs tabs={TABS} /><p>Could not open this assessment: {error}</p></div>;

  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className={editing ? 'ra001 editing' : 'ra001'}>
        <div className="ra-bar no">
          {[['cover', 'Cover page'], ['hira', 'HIRA'], ['training', 'Training']].map(([k, label]) => <span key={k}>{btn(label, () => setTab(k), tab === k)}</span>)}
          {!id && (
            <label className="ra-start">Start from{' '}
              <select value={source} onChange={(e) => startFrom(e.target.value)}>
                <option value="dk">DK demolition (original)</option>
                <option value="blank">Blank form</option>
                {templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          )}
          <span className="sp" />
          {btn('Save as template', saveTemplate)}
          {btn(editing ? 'Done editing' : 'Edit layout', () => setEditing((v) => !v), editing)}
          {editing && <label className="ra-btn">Change logo<input type="file" accept="image/*" hidden onChange={changeLogo} /></label>}
          {btn(saving ? 'Saving…' : 'Save', saving ? undefined : save)}
          {btn('Print / PDF', () => window.print())}
        </div>
      {(tab === 'cover' || tab === 'training') && <section key={tab}><Sheet doc={DATA[tab]} name={tab} {...sheet} /></section>}

      {tab === 'hira' && (
        <section id="hira">
          <Sheet doc={DATA.hira} name="hira" {...sheet} />
          {DATA.notes.map(([c, note], i) => <p key={i} className={'note ' + c}>{t(`note${i}`, note)}</p>)}
          <img className="key" src={RISK_KEY} alt="Risk rating key: 1 to 6 low, 7 to 12 medium, 13 to 27 high" />
          <div className="bar no">{btn('◀ Left', () => scroll(-1))}{btn('Right ▶', () => scroll(1))}</div>
          <div className="wrap" ref={wrap} tabIndex={0}>
            <table id="risk">
              <colgroup>{W.map((w, i) => <col key={i} style={{ width: w + '%' }} />)}</colgroup>
              <thead>
                <tr>{heads.map((h, i) => <th key={i} rowSpan={2}>{t(`head${i}`, h)}</th>)}<th colSpan={4}>{t('head4', 'Initial risk rating')}</th><th rowSpan={2}>{t('head5', 'Risk control measures')}</th><th colSpan={4}>{t('head6', 'Residual risk rating')}</th><th rowSpan={2}>{t('head7', 'Legal / project reference')}</th><th rowSpan={2}>{t('head8', 'Remarks')}</th></tr>
                <tr>{[...'FPS', 'RR', ...'FPS', 'RR'].map((h, i) => <th key={i}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {(doc.rows || []).map((row) => (row.cells
                  ? <Row key={row.id} row={row} editing={editing} setCell={setCell} act={act} />
                  : (
                    <tr key={row.id}>
                      <td className="grp" colSpan={15}>
                        {editing
                          ? <><Field k={`grp_${row.id}`} value={row.group} set={(_, v) => setGroup(row.id, v)} /><Tools id={row.id} act={act} /></>
                          : <span className="label">{row.group}</span>}
                      </td>
                    </tr>
                  )))}
                {!doc.rows?.length && editing && (
                  <tr><td colSpan={15}>{btn('+ Add first section', () => setDoc((d) => ({ ...d, rows: [{ id: uid(), group: 'New section' }] })))}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'hira' && (
        <PhotoAttachments
          captions={doc.captions || {}}
          onCaption={(url, text) => setDoc((d) => ({ ...d, captions: { ...d.captions, [url]: text } }))}
          groups={[{
            title: doc.text.photos || 'Evidence photos',
            urls: doc.evidence,
            onAddFiles: addEvidence,
            onRemove: (url) => setDoc((d) => ({ ...d, evidence: d.evidence.filter((u) => u !== url) })),
          }]}
        />
      )}
      </div>
    </div>
  );
}