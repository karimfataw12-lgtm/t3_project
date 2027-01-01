import { supabase } from '../../lib/supabase';

const ref = (form, no) => `T3-${form}-${no}`;
const join = (...parts) => parts.filter(Boolean).join(' – ');

// where an action can come from; every choice is read from your records
export const SOURCES = {
  hazard: {
    name: 'Hazard / near miss',
    load: async () => {
      const { data, error } = await supabase.from('hazard_reports')
        .select('id, record_no, what_happened, work_area').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data.map((r) => ({ id: r.id, ref: ref('F25', r.record_no), issue: r.what_happened || r.work_area || '' }));
    },
  },
  incident: {
    name: 'Incident',
    load: async () => {
      const { data, error } = await supabase.from('incident_reports')
        .select('id, record_no, factual_description, work_area').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data.map((r) => ({ id: r.id, ref: ref('F26', r.record_no), issue: r.factual_description || r.work_area || '' }));
    },
  },
  finding: {
    name: 'Inspection finding',
    load: async () => {
      const { data, error } = await supabase.from('safety_inspections')
        .select('id, record_no, safety_inspection_findings(row_no, location_finding)')
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      // linked to the inspection plus finding number: finding rows are re-created on each edit
      return data.flatMap((r) => r.safety_inspection_findings
        .filter((f) => f.location_finding)
        .sort((a, b) => a.row_no - b.row_no)
        .map((f) => ({ id: r.id, ref: join(ref('F28', r.record_no), `Finding ${f.row_no}`), issue: f.location_finding })));
    },
  },
  manual: { name: 'Other (typed in)' },
};

export const isOverdue = (a) => a.status_counts !== 'closed' && a.due_date
  && a.due_date < new Date().toLocaleDateString('en-CA');
