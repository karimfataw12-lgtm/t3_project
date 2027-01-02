import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import useToast from '../../components/ui/useToast';
import logo from '../risk-management/logo.png';
import { addDays, buildReport, iso, mondayOf, nice } from './reportData';
import { buildCharts } from './charts';
import MoreSections from './MoreSections';
import './Reports.css';

const SECTIONS = [['summary', 'Executive summary'], ['kpis', 'Key performance indicators'], ['closeout', 'Close-out'], ['charts', 'Trend charts'], ['risks', 'High-risk activities'],
  ['recs', 'Summary and recommendations'], ['photos', 'Attachments'], ['approval', 'Approval']];
const COLS = [['ref', 'Source / ref'], ['issue', 'Key issue'], ['action', 'Action required'], ['owner', 'Action owner'], ['due', 'Due date'], ['status', 'Status']];
const HEAD = [['company', 'Company'], ['title', 'Report title'], ['project', 'Project'], ['site', 'Site'], ['issued', 'Date issued'], ['by', 'Prepared by']];

export default function ReportsPage() {
  const toast = useToast();
  const [week, setWeek] = useState(() => mondayOf(iso(new Date())));
  const [report, setReport] = useState(null); // { id, record_no, data }
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    setReport(null);
    setPreview(false);
    const load = async () => {
      const found = await supabase.from('weekly_reports').select('*').eq('week_start', week).maybeSingle();
      if (found.error) throw found.error;
      if (found.data) {
        // reports saved before charts existed get them now
        if (!found.data.data.charts) found.data.data.charts = await buildCharts(week);
        return found.data;
      }
      // a new report: header wording comes from the last report, else the project
      const [built, charts, last, project] = await Promise.all([
        buildReport(week), buildCharts(week),
        supabase.from('weekly_reports').select('data').order('week_start', { ascending: false }).limit(1),
        supabase.from('projects').select('name, site_name, logo_url').limit(1),
      ]);
      const p = project.data?.[0] || {};
      const old = last.data?.[0]?.data;
      // unfinished recommendations carry forward; remove any that are done
      return { data: { ...built, charts, recs: old?.recs || [], on: old?.on || {},
        header: { company: '', title: 'Weekly HSE Report', project: p.name || '', site: p.site_name || '', by: '', logo: p.logo_url || '', ...old?.header, issued: nice(iso(new Date())) } } };
    };
    load().then((r) => live && setReport(r)).catch((err) => toast.error('Could not load the report', err.message));
    return () => { live = false; };
  }, [week, toast]);

  const data = report?.data;
  const set = (patch) => setReport((r) => ({ ...r, data: { ...r.data, ...patch } }));
  const on = (key) => data.on[key] !== false;

  async function save() {
    setBusy(true);
    const values = { week_start: week, data, updated_at: new Date().toISOString() };
    const query = report.id ? supabase.from('weekly_reports').update(values).eq('id', report.id) : supabase.from('weekly_reports').insert([values]);
    const { data: saved, error } = await query.select('id, record_no').single();
    setBusy(false);
    if (error) return toast.error('Save failed', error.message);
    setReport((r) => ({ ...r, ...saved }));
    toast.success('Report saved', `WR-${saved.record_no}`);
  }

  async function regenerate() {
    if (!window.confirm('Read the records again? Your edits to the summary, figures and close-out table will be replaced.')) return;
    try {
      const [built, charts] = await Promise.all([buildReport(week), buildCharts(week)]);
      set({ ...built, charts });
    } catch (err) {
      toast.error('Could not refresh', err.message);
    }
  }

  const box = (value, onChange, label, rows = 1) => (preview ? <span className="wr-text">{value}</span>
    : <textarea aria-label={label} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />);
  const head = (key) => box(data.header[key], (v) => set({ header: { ...data.header, [key]: v } }), key);
  const editRow = (i, key, v) => set({ rows: data.rows.map((r, n) => (n === i ? { ...r, [key]: v } : r)) });

  return (
    <div className="wr">
      <div className="wr-bar no-print">
        <label>Week of <input type="date" value={week} onChange={(e) => e.target.value && setWeek(mondayOf(e.target.value))} /></label>
        {data && (
          <>
            <button type="button" onClick={() => setPreview((p) => !p)}>{preview ? 'Back to editing' : 'Preview'}</button>
            {!preview && <button type="button" onClick={regenerate}>Regenerate</button>}
            <button type="button" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            {preview && <button type="button" onClick={() => window.print()}>Print / Save as PDF</button>}
          </>
        )}
      </div>
      {data && !preview && (
        <div className="wr-bar no-print">
          {SECTIONS.map(([key, name]) => (
            <label key={key}><input type="checkbox" checked={on(key)} onChange={(e) => set({ on: { ...data.on, [key]: e.target.checked } })} /> {name}</label>
          ))}
        </div>
      )}
      {!data ? <p>Loading…</p> : (
        <article className="wr-doc">
          <header>
            <img src={data.header.logo || logo} alt="Company logo" />
            <div>{['company', 'title', 'project', 'site'].map((k) => <p key={k} className={`wr-${k}`}>{head(k)}</p>)}</div>
            <dl>
              <dt>Report no.</dt><dd>{report.record_no ? `WR-${report.record_no}` : 'On save'}</dd>
              <dt>Period</dt><dd>{nice(week)} – {nice(addDays(week, 6))}</dd>
              {HEAD.slice(4).map(([k, n]) => [<dt key={`t${k}`}>{n}</dt>, <dd key={k}>{head(k)}</dd>])}
            </dl>
          </header>
          {on('summary') && data.summary.trim() && (
            <section><h2>Executive summary</h2>{box(data.summary, (v) => set({ summary: v }), 'Executive summary', 7)}</section>
          )}
          {on('kpis') && (
            <section><h2>Key performance indicators</h2>
              <table>
                <thead><tr><th>Indicator</th><th>This week</th><th>Previous week</th><th>Trend</th><th>Status</th></tr></thead>
                <tbody>{data.kpis.map((k) => <tr key={k.key}><td>{k.label}</td><td>{k.now.toLocaleString()}</td><td>{k.prev.toLocaleString()}</td><td>{k.trend}</td><td>{k.status}</td></tr>)}</tbody>
              </table>
            </section>
          )}
          {on('closeout') && (data.rows.length > 0 || !preview) && (
            <section><h2>Close-out</h2>
              <div className="wr-scroll">
                <table>
                  <thead><tr>{COLS.map(([k, n]) => <th key={k}>{n}</th>)}{!preview && <th className="no-print" aria-label="Remove" />}</tr></thead>
                  <tbody>{data.rows.map((r, i) => (
                    <tr key={i}>
                      {COLS.map(([k, n]) => <td key={k}>{box(r[k], (v) => editRow(i, k, v), n, 2)}</td>)}
                      {!preview && <td className="no-print"><button type="button" aria-label="Remove row" onClick={() => set({ rows: data.rows.filter((_, n) => n !== i) })}>✕</button></td>}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              {!preview && <button type="button" className="no-print" onClick={() => set({ rows: [...data.rows, Object.fromEntries(COLS.map(([k]) => [k, '']))] })}>+ Add row</button>}
            </section>
          )}
          <MoreSections key={week} data={data} set={set} preview={preview} week={week} on={on} />
        </article>
      )}
    </div>
  );
}
