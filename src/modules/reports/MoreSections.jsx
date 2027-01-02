import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadEvidence, uploadSignature } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import StoredImg from '../../components/ui/StoredImg';
import SignatureCell from '../../components/ui/SignatureCell';
import ROWS from '../risk-management/rows.js';
import { addDays } from './reportData';

const COLORS = ['#0f2a3d', '#d4a017', '#7d8c99'];
const CHARTS = [['safety', 'LTI, MTI and near misses', 'line'], ['hazards', 'Hazards reported and closed', 'bar'], ['activity', 'Weekly activity', 'bar'], ['status', 'Close-out status', 'donut']];

function Chart({ type, labels, series }) {
  const max = Math.max(4, ...series.flatMap((s) => s[1]));
  const y = (v) => 110 - (v / max) * 100;
  const x = (i) => 30 + i * 36;
  return (
    <>
      <svg viewBox="0 0 310 128">
        {[0, 0.5, 1].map((f) => <g key={f}><line x1="22" x2="305" y1={y(max * f)} y2={y(max * f)} stroke="#dde4ea" /><text x="18" y={y(max * f) + 3} textAnchor="end">{Math.round(max * f)}</text></g>)}
        {labels.map((l, i) => <text key={l} x={x(i)} y="124" textAnchor="middle">{l}</text>)}
        {series.map(([name, values], s) => (type === 'line' ? (
          <g key={name}>
            <polyline fill="none" stroke={COLORS[s]} strokeWidth="2" strokeDasharray={['', '6 3', '2 3'][s]} points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
            {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="2.5" fill={COLORS[s]} />)}
          </g>
        ) : values.map((v, i) => <rect key={`${name}${i}`} x={x(i) - 13 + s * (26 / series.length)} y={y(v)} width={24 / series.length} height={110 - y(v)} fill={COLORS[s]} />)))}
      </svg>
      <ul>{series.map(([name], s) => <li key={name}><i style={{ background: COLORS[s] }} />{name}</li>)}</ul>
    </>
  );
}

function Donut({ rows }) {
  const parts = ['Open', 'In progress', 'Closed'].map((name) => [name, rows.filter((r) => r.status === name).length]);
  parts.push(['Other', rows.length - parts.reduce((n, p) => n + p[1], 0)]);
  const colors = [COLORS[1], COLORS[2], COLORS[0], '#cbd5dd'];
  let used = 0;
  const stops = parts.map(([, n], i) => { const a = used; used += (n / (rows.length || 1)) * 100; return `${colors[i]} ${a}% ${used}%`; });
  return (
    <div className="wr-donut">
      <div style={{ background: `conic-gradient(${stops.join(', ')})` }}><span>{rows.length}</span></div>
      <ul>{parts.filter((p) => p[1]).map(([name, n]) => <li key={name}><i style={{ background: colors[['Open', 'In progress', 'Closed', 'Other'].indexOf(name)] }} />{name}: {n}</li>)}</ul>
    </div>
  );
}

// an editable table kept in the report
function Table({ cols, rows, onChange, preview }) {
  return (
    <>
      <div className="wr-scroll">
        <table>
          <thead><tr>{cols.map(([k, n]) => <th key={k}>{n}</th>)}{!preview && <th className="no-print" aria-label="Remove" />}</tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i}>
              {cols.map(([k, n]) => <td key={k}>{preview ? <span className="wr-text">{r[k]}</span>
                : <textarea aria-label={n} rows={2} value={r[k] || ''} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />}</td>)}
              {!preview && <td className="no-print"><button type="button" aria-label="Remove row" onClick={() => onChange(rows.filter((_, j) => j !== i))}>✕</button></td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {!preview && <button type="button" className="no-print" onClick={() => onChange([...rows, {}])}>+ Add row</button>}
    </>
  );
}

const rating = (c) => { const n = c[8] * c[9] * c[10]; return !n ? '' : n > 12 ? 'High' : n > 6 ? 'Medium' : 'Low'; };

export default function MoreSections({ data, set, preview, week, on }) {
  const toast = useToast();
  const [assessments, setAssessments] = useState([]);
  const [chosen, setChosen] = useState('');
  const [found, setFound] = useState([]);

  useEffect(() => {
    supabase.from('risk_assessments').select('id, title, data').order('updated_at', { ascending: false })
      .then(({ data: d }) => setAssessments(d || []));
  }, []);

  // photos attached to this week's records
  useEffect(() => {
    const end = addDays(week, 6);
    const get = (table, columns) => supabase.from(table).select(columns).gte('date', week).lte('date', end).then((r) => r.data || []);
    Promise.all([
      get('hazard_reports', 'record_no, related_report_evidence, outstanding_closure_evidence'),
      get('safety_inspections', 'record_no, closed_items_evidence, safety_inspection_findings(row_no, evidence_urls)'),
      get('incident_reports', 'record_no, attachments'),
      supabase.from('capa_actions').select('record_no, attachments').gte('updated_at', `${week}T00:00:00`).lte('updated_at', `${end}T23:59:59`).then((r) => r.data || []),
    ]).then(([h, s, i, c]) => {
      const list = [];
      const add = (urls, caption) => (urls || []).forEach((url) => list.push({ url, caption }));
      h.forEach((r) => { add(r.related_report_evidence, `T3-F25-${r.record_no}`); add(r.outstanding_closure_evidence, `T3-F25-${r.record_no}, closure`); });
      s.forEach((r) => { add(r.closed_items_evidence, `T3-F28-${r.record_no}, closed items`); r.safety_inspection_findings.forEach((f) => add(f.evidence_urls, `T3-F28-${r.record_no}, Finding ${f.row_no}`)); });
      i.forEach((r) => add(r.attachments, `T3-F26-${r.record_no}`));
      c.forEach((r) => add(r.attachments, `CAPA-${r.record_no}`));
      setFound(list);
    });
  }, [week]);

  const photos = data.photos || [];
  const risks = data.risks || [];
  const recs = data.recs || [];
  const approval = data.approval || {};
  const chartsOn = data.chartsOn || {};
  const source = assessments.find((a) => a.id === chosen);
  const activities = source ? (source.data.rows?.map((r) => r.cells).filter(Boolean) || ROWS.filter(Array.isArray)) : [];
  const approve = (patch) => set({ approval: { ...approval, ...patch } });

  async function sign({ blob, typed }) {
    try {
      approve(blob ? { url: await uploadSignature(blob), typed } : { typed });
    } catch (err) { toast.error('Signature not uploaded', err.message); }
  }
  async function upload(e) {
    const files = Array.from(e.target.files);
    e.target.value = '';
    try {
      const urls = await Promise.all(files.map((f) => uploadEvidence(f)));
      set({ photos: [...photos, ...urls.map((url) => ({ url, caption: '' }))] });
    } catch (err) { toast.error('Upload failed', err.message); }
  }

  const shownCharts = data.charts ? CHARTS.filter(([k]) => chartsOn[k] !== false) : [];

  return (
    <>
      {on('charts') && (shownCharts.length > 0 || !preview) && (
        <section><h2>Trend charts</h2>
          {!preview && <p className="no-print wr-picks">{CHARTS.map(([k, n]) => <label key={k}><input type="checkbox" checked={chartsOn[k] !== false} onChange={(e) => set({ chartsOn: { ...chartsOn, [k]: e.target.checked } })} /> {n}</label>)}</p>}
          <div className="wr-charts">{shownCharts.map(([k, n, type]) => (
            <figure key={k}><figcaption>{n}</figcaption>{type === 'donut' ? <Donut rows={data.rows} /> : <Chart type={type} labels={data.charts.labels} series={data.charts[k]} />}</figure>
          ))}</div>
        </section>
      )}
      {on('risks') && (risks.length > 0 || !preview) && (
        <section><h2>High-risk activities</h2>
          {!preview && (
            <div className="no-print wr-picks">
              <select aria-label="Risk assessment" value={chosen} onChange={(e) => setChosen(e.target.value)}>
                <option value="">Take from a risk assessment…</option>
                {assessments.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
              </select>
              {source && (
                <select aria-label="Activity" value="" onChange={(e) => {
                  const c = activities[e.target.value];
                  set({ risks: [...risks, { activity: c[0], location: source.data.values?.site || '', risk: c[1], controls: c[7], rating: rating(c) }] });
                }}>
                  <option value="">Add an activity…</option>
                  {activities.map((c, i) => <option key={i} value={i}>{String(c[0]).slice(0, 60)}</option>)}
                </select>
              )}
            </div>
          )}
          <Table preview={preview} rows={risks} onChange={(v) => set({ risks: v })}
            cols={[['activity', 'Activity'], ['location', 'Location'], ['risk', 'Main risk'], ['controls', 'Controls'], ['rating', 'Risk rating']]} />
        </section>
      )}
      {on('recs') && (data.observations?.trim() || recs.length > 0 || !preview) && (
        <section><h2>Key summary and recommendations</h2>
          {preview ? <p className="wr-text">{data.observations}</p>
            : <textarea aria-label="Key observations" rows={4} placeholder="Key observations, one per line" value={data.observations || ''} onChange={(e) => set({ observations: e.target.value })} />}
          <Table preview={preview} rows={recs} onChange={(v) => set({ recs: v })} cols={[['text', 'Recommendation'], ['owner', 'Owner'], ['target', 'Target date']]} />
        </section>
      )}
      {on('photos') && (photos.length > 0 || !preview) && (
        <section><h2>Attachments</h2>
          {!preview && (
            <div className="no-print">
              <p>Tick photos from this week’s records{found.length ? '' : ' (none found)'}, or <label className="wr-link">upload new ones<input type="file" accept="image/*" multiple hidden onChange={upload} /></label>.</p>
              <div className="wr-pick">{found.map((p) => (
                <label key={p.url}>
                  <input type="checkbox" checked={photos.some((x) => x.url === p.url)}
                    onChange={(e) => set({ photos: e.target.checked ? [...photos, p] : photos.filter((x) => x.url !== p.url) })} />
                  <StoredImg src={p.url} alt={p.caption} />
                </label>
              ))}</div>
            </div>
          )}
          <div className="wr-photos">{photos.map((p, i) => (
            <figure key={p.url}><StoredImg src={p.url} alt={p.caption} />
              {preview ? <figcaption>{p.caption}</figcaption> : (
                <>
                  <textarea aria-label="Caption" rows={1} value={p.caption} onChange={(e) => set({ photos: photos.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)) })} />
                  <button type="button" className="no-print" onClick={() => set({ photos: photos.filter((_, j) => j !== i) })}>Remove</button>
                </>
              )}
            </figure>
          ))}</div>
        </section>
      )}
      {on('approval') && (
        <section className="wr-approval"><h2>Approved by</h2>
          <table><tbody>
            {[['name', 'Name'], ['role', 'Role'], ['date', 'Date']].map(([k, n]) => (
              <tr key={k}><th>{n}</th><td>{preview ? approval[k] : <input aria-label={n} type={k === 'date' ? 'date' : 'text'} value={approval[k] || ''} onChange={(e) => approve({ [k]: e.target.value })} />}</td></tr>
            ))}
            <tr><th>Signature</th><td><SignatureCell typed={approval.typed} imageUrl={approval.url} onApply={sign} /></td></tr>
          </tbody></table>
        </section>
      )}
    </>
  );
}
