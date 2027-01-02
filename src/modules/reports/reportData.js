import { supabase } from '../../lib/supabase';
import { computeSummary } from '../../lib/manhourApi';

export const iso = (d) => d.toLocaleDateString('en-CA');
export const addDays = (day, n) => { const d = new Date(`${day}T00:00:00`); d.setDate(d.getDate() + n); return iso(d); };
export const mondayOf = (day) => addDays(day, -((new Date(`${day}T00:00:00`).getDay() + 6) % 7));
export const nice = (day) => (day ? new Date(`${day}T00:00:00`).toLocaleDateString('en-GB') : '');

const read = async (query) => { const { data, error } = await query; if (error) throw error; return data || []; };
const from = (table, columns = '*') => supabase.from(table).select(columns);

// reads the records once and works out the figures, draft summary and close-out rows
export async function buildReport(start) {
  const end = addDays(start, 6);
  const prev = addDays(start, -7);
  const dated = (table, columns) => read(from(table, columns).gte('date', prev).lte('date', end));
  const [hazards, incidents, inspections, talks, inductions, capas, manhours, settings, targetsRow] = await Promise.all([
    dated('hazard_reports'), dated('incident_reports'),
    dated('safety_inspections', '*, safety_inspection_findings(*)'), dated('toolbox_talks', 'date'),
    dated('site_inductions', 'date, site_induction_attendees(name_id)'),
    read(from('capa_actions')), read(from('manhour_entries', 'date, total_manhours').lte('date', end)),
    read(from('manhour_settings').limit(1)), read(from('app_settings').eq('key', 'report_targets')),
  ]);
  const t = targetsRow[0]?.value || {};

  const figures = (a, b) => {
    const within = (day) => day >= a && day <= b;
    const week = (list) => list.filter((r) => within(r.date));
    const classed = (key) => week(incidents).filter((r) => r.classification_counts === key).length;
    const hours = manhours.filter((m) => within(m.date)).reduce((n, m) => n + (Number(m.total_manhours) || 0), 0);
    const fatal = classed('fatality'); const lti = classed('lti'); const mti = classed('mti');
    return {
      hours, fatal, lti, mti,
      safe: computeSummary(manhours.filter((m) => m.date <= b), settings[0]).safe,
      trir: hours ? Math.round(((fatal + lti + mti) * (t.trir_base || 200000) * 10) / hours) / 10 : 0,
      near: week(hazards).filter((r) => r.report_near_miss).length + classed('near_miss'),
      hazards: week(hazards).filter((r) => !r.report_near_miss).length,
      inspections: week(inspections).length,
      talks: week(talks).length,
      inducted: week(inductions).reduce((n, r) => n + r.site_induction_attendees.filter((x) => x.name_id).length, 0),
      capa: capas.filter((c) => within(iso(new Date(c.created_at)))).length,
    };
  };
  const now = figures(start, end);
  const before = figures(prev, addDays(start, -1));

  const judge = (ok) => (ok ? t.on_target || 'On target' : t.off_target || 'Off target');
  const status = {
    fatal: judge(!now.fatal), lti: judge(!now.lti), mti: judge(!now.mti), trir: judge(now.trir <= (t.trir_max ?? 0)),
    inspections: judge(now.inspections >= (t.inspections || 0)), talks: judge(now.talks >= (t.toolbox_talks || 0)),
    inducted: t.inductions ? judge(now.inducted >= t.inductions) : '–',
  };
  const kpis = [['hours', 'Man-hours'], ['safe', 'Safe man-hours'], ['fatal', 'Fatalities'], ['lti', 'Lost-time injuries (LTI)'],
    ['mti', 'Medical treatment cases (MTI)'], ['trir', 'TRIR'], ['near', 'Near misses'], ['hazards', 'Hazards'],
    ['inspections', 'Inspections'], ['talks', 'Toolbox talks'], ['inducted', 'Workers inducted'], ['capa', 'CAPA']]
    .map(([key, label]) => ({
      key, label, now: now[key], prev: before[key],
      trend: now[key] > before[key] ? '▲' : now[key] < before[key] ? '▼' : '►',
      status: status[key] || '–',
    }));

  // close-out: this week's actions, older open ones, and issues with no CAPA yet
  const within = (day) => day >= start && day <= end;
  const row = (ref, issue, action, owner, due, state) => ({ ref, issue: issue || '', action: action || '', owner: owner || '', due: due || '', status: state || 'Open' });
  const rows = [];
  capas.forEach((c) => {
    const raised = iso(new Date(c.created_at));
    const carried = raised < start && c.status_counts !== 'closed';
    if (within(raised) || carried || (c.closed_date && within(c.closed_date))) {
      rows.push(row(`${c.source_ref || `CAPA-${c.record_no}`}${carried ? ' (carried over)' : ''}`, c.issue, c.action, c.owner, nice(c.due_date), c.status));
    }
  });
  const covered = (ref) => capas.some((c) => c.source_ref === ref);
  hazards.filter((r) => within(r.date) && !covered(`T3-F25-${r.record_no}`)).forEach((r) => rows.push(
    row(`T3-F25-${r.record_no}`, r.what_happened, r.immediate_response, '', '', r.status === 'closed' ? 'Closed' : 'Open')));
  incidents.filter((r) => within(r.date) && !covered(`T3-F26-${r.record_no}`)).forEach((r) => rows.push(
    row(`T3-F26-${r.record_no}`, r.factual_description, r.immediate_response, r.investigation_owner, nice(r.due_date), r.status)));
  inspections.filter((r) => within(r.date)).forEach((r) => r.safety_inspection_findings.forEach((f) => {
    const ref = `T3-F28-${r.record_no} – Finding ${f.row_no}`;
    if (f.location_finding && !covered(ref)) rows.push(row(ref, f.location_finding, f.immediate_action, f.owner_due_date, '', f.status));
  }));

  const s = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const injuries = now.fatal + now.lti + now.mti;
  const open = rows.filter((r) => r.status !== 'Closed').length;
  const summary = `During the week of ${nice(start)} to ${nice(end)}, ${now.hours.toLocaleString()} man-hours were worked, `
    + `${injuries ? `with ${s(now.fatal, 'fatality case')}, ${s(now.lti, 'lost-time injury case')} and ${s(now.mti, 'medical treatment case')}` : 'with no fatalities, lost-time injuries or medical treatment cases'}. `
    + `${s(now.hazards, 'hazard')} and ${s(now.near, 'near miss report')} were recorded.\n\n`
    + `The team completed ${s(now.inspections, 'inspection')} and ${s(now.talks, 'toolbox talk')}, and inducted ${s(now.inducted, 'worker')}. `
    + `${s(open, 'close-out item')} remain${open === 1 ? 's' : ''} open.`;

  return { kpis, rows, summary };
}
