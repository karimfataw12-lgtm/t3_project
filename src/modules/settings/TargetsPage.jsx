import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import useToast from '../../components/ui/useToast';
import ModuleTabs from '../../components/ui/ModuleTabs';
import { TABS } from './tabs';
import '../toolbox-talk/RecordsPage.css';
import '../risk-management/RiskRecordsPage.css';

const FIELDS = [
  ['inspections', 'Safety inspections per week (at least)', 'number'],
  ['toolbox_talks', 'Toolbox talks per week (at least)', 'number'],
  ['inductions', 'Workers inducted per week (at least)', 'number'],
  ['trir_max', 'TRIR (no higher than)', 'number'],
  ['trir_base', 'TRIR hours base (check your client’s figure)', 'number'],
  ['on_target', 'Wording when a target is met', 'text'],
  ['off_target', 'Wording when a target is missed', 'text'],
];

export default function TargetsPage() {
  const toast = useToast();
  const [values, setValues] = useState(null);

  useEffect(() => {
    supabase.from('app_settings').select('value').eq('key', 'report_targets').maybeSingle()
      .then(({ data, error }) => {
        if (error) toast.error('Could not load targets', error.message);
        else setValues(data?.value || {});
      });
  }, [toast]);

  async function save(e) {
    e.preventDefault();
    const value = Object.fromEntries(FIELDS.map(([key, , type]) =>
      [key, type === 'number' ? Number(values[key]) || 0 : (values[key] || '').trim()]));
    const { error } = await supabase.from('app_settings').upsert({ key: 'report_targets', value });
    if (error) toast.error('Not saved', error.message);
    else toast.success('Targets saved', 'Reports will use these.');
  }

  return (
    <div className="records rm-records">
      <ModuleTabs tabs={TABS} />
      <div className="records-head"><h1 className="records-title">Weekly targets</h1></div>
      <p>Fatalities, lost-time injuries and medical treatment cases always have a target of zero.</p>
      {!values ? <p className="records-empty">Loading…</p> : (
        <form onSubmit={save}>
          {FIELDS.map(([key, label, type]) => (
            <label key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', maxWidth: 360 }}>
              {label}
              <input type={type} min="0" step="any" value={values[key] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
            </label>
          ))}
          <div style={{ width: '100%' }}><button type="submit" className="rm-btn">Save targets</button></div>
        </form>
      )}
    </div>
  );
}
