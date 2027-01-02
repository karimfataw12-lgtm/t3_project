import { supabase } from '../../lib/supabase';
import { addDays, nice } from './reportData';

// the 8 weeks ending with the report week
export async function buildCharts(start) {
  const from = addDays(start, -49);
  const end = addDays(start, 6);
  const get = async (table, columns) => {
    const { data, error } = await supabase.from(table).select(columns).gte('date', from).lte('date', end);
    if (error) throw error;
    return data;
  };
  const [hazards, incidents, inspections, talks, inductions] = await Promise.all([
    get('hazard_reports', 'date, closeout_date, status, report_near_miss'), get('incident_reports', 'date, classification_counts'),
    get('safety_inspections', 'date'), get('toolbox_talks', 'date'), get('site_inductions', 'date, site_induction_attendees(name_id)'),
  ]);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(from, i * 7));
  const per = (list, keep = () => true, day = (r) => r.date, value = () => 1) => weeks.map((w) => list
    .filter((r) => keep(r) && day(r) >= w && day(r) <= addDays(w, 6)).reduce((n, r) => n + value(r), 0));
  const classed = (key) => per(incidents, (r) => r.classification_counts === key);
  const nearHazard = per(hazards, (r) => r.report_near_miss);
  return {
    labels: weeks.map((w) => nice(w).slice(0, 5)),
    safety: [['LTI', classed('lti')], ['MTI', classed('mti')], ['Near misses', classed('near_miss').map((n, i) => n + nearHazard[i])]],
    hazards: [['Reported', per(hazards)], ['Closed', per(hazards, (r) => r.status === 'closed', (r) => r.closeout_date || r.date)]],
    activity: [['Inspections', per(inspections)], ['Toolbox talks', per(talks)],
      ['Inducted', per(inductions, undefined, undefined, (r) => r.site_induction_attendees.filter((x) => x.name_id).length)]],
  };
}
