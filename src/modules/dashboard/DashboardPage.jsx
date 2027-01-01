import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { computeSummary } from '../../lib/manhourApi';
import { fetchStoreItemsWithVariants, itemStatus, itemTotal } from '../../lib/storeApi';
import './DashboardPage.css';
import SafetyTriangle from './SafetyTriangle';
import CapaCards from '../capa/CapaCards';
import CapaClosureChart from '../capa/CapaClosureChart';
import IncidentCharts from './IncidentCharts';

const STATUS_LABELS = {
  open: 'Open',
  escalated: 'Escalated',
  awaiting: 'Awaiting verification',
  closed: 'Closed',
};

function countBy(rows, field) {
  const out = {};
  rows.forEach((r) => {
    const k = r[field] || 'unknown';
    out[k] = (out[k] || 0) + 1;
  });
  return out;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [hazards, setHazards] = useState([]);
  const [incidentsCount, setIncidentsCount] = useState(0);
  const [inspectionsCount, setInspectionsCount] = useState(0);
  const [tbtCount, setTbtCount] = useState(0);
  const [inductionsCount, setInductionsCount] = useState(0);
  const [ppeCount, setPpeCount] = useState(0);
  const [activeWorkers, setActiveWorkers] = useState(0);
  const [manhourEntries, setManhourEntries] = useState([]);
  const [manhourSettings, setManhourSettings] = useState(null);
  const [storeItems, setStoreItems] = useState([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [
          hazardsRes,
          incidentsRes,
          inspectionsRes,
          tbtRes,
          workersRes,
          manhoursRes,
          settingsRes,
          storeRes,
          inductionsRes,
          ppeRes,
        ] = await Promise.all([
          supabase.from('hazard_reports').select('id, status'),
          supabase.from('incident_reports').select('id', { count: 'exact', head: true }),
          supabase.from('safety_inspections').select('id', { count: 'exact', head: true }),
          supabase.from('toolbox_talks').select('id', { count: 'exact', head: true }),
          supabase.from('workers').select('id', { count: 'exact', head: true }).eq('status', 'active'),
          supabase.from('manhour_entries').select('date, total_manhours'),
          supabase.from('manhour_settings').select('*').limit(1),
          fetchStoreItemsWithVariants(),
          supabase.from('site_inductions').select('id', { count: 'exact', head: true }),
          supabase.from('ppe_issues').select('id', { count: 'exact', head: true }),
        ]);

        if (hazardsRes.error) throw hazardsRes.error;
        if (incidentsRes.error) throw incidentsRes.error;
        if (inspectionsRes.error) throw inspectionsRes.error;
        if (tbtRes.error) throw tbtRes.error;
        if (workersRes.error) throw workersRes.error;
        if (manhoursRes.error) throw manhoursRes.error;

        if (inductionsRes.error) throw inductionsRes.error;
        if (ppeRes.error) throw ppeRes.error;

        setInductionsCount(inductionsRes.count || 0);
        setPpeCount(ppeRes.count || 0);
        setHazards(hazardsRes.data || []);
        setIncidentsCount(incidentsRes.count || 0);
        setInspectionsCount(inspectionsRes.count || 0);
        setTbtCount(tbtRes.count || 0);
        setActiveWorkers(workersRes.count || 0);
        setManhourEntries(manhoursRes.data || []);
        setManhourSettings(settingsRes.data?.[0] || null);
        setStoreItems(storeRes || []);
      } catch (err) {
        setError(err.message || 'Could not load dashboard data.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const manhourSummary = useMemo(
    () => computeSummary(manhourEntries, manhourSettings),
    [manhourEntries, manhourSettings]
  );

  const hazardStatus = useMemo(() => countBy(hazards, 'status'), [hazards]);
  const openHazards = (hazardStatus.open || 0) + (hazardStatus.escalated || 0) + (hazardStatus.awaiting || 0);

  const stockStatus = useMemo(() => {
    const counts = { in: 0, low: 0, out: 0 };
    storeItems.forEach((it) => {
      counts[itemStatus(it)] += 1;
    });
    return counts;
  }, [storeItems]);

  const lowStockItems = useMemo(
    () =>
      storeItems
        .filter((it) => itemStatus(it) !== 'in')
        .sort((a, b) => itemTotal(a) - itemTotal(b))
        .slice(0, 6),
    [storeItems]
  );

  const totalHazardCount = hazards.length;

  // Chart helpers (CSS conic-gradient)
  const hazardChart = useMemo(() => {
    const total = totalHazardCount || 1;
    const segs = [
      { key: 'open', label: 'Open', color: '#1f5fa8', value: hazardStatus.open || 0 },
      { key: 'escalated', label: 'Escalated', color: '#b42318', value: hazardStatus.escalated || 0 },
      { key: 'awaiting', label: 'Awaiting', color: '#d4a017', value: hazardStatus.awaiting || 0 },
      { key: 'closed', label: 'Closed', color: '#1f7a4d', value: hazardStatus.closed || 0 },
    ];
    let acc = 0;
    const stops = segs.map((s) => {
      const start = (acc / total) * 360;
      acc += s.value;
      const end = (acc / total) * 360;
      return `${s.color} ${start}deg ${end}deg`;
    });
    return { segs, conic: `conic-gradient(${stops.join(', ')})` };
  }, [hazardStatus, totalHazardCount]);

  const stockChart = useMemo(() => {
    const total = storeItems.length || 1;
    const segs = [
      { key: 'in', label: 'In stock', color: '#1f7a4d', value: stockStatus.in },
      { key: 'low', label: 'Low', color: '#d4a017', value: stockStatus.low },
      { key: 'out', label: 'Out', color: '#b42318', value: stockStatus.out },
    ];
    let acc = 0;
    const stops = segs.map((s) => {
      const start = (acc / total) * 360;
      acc += s.value;
      const end = (acc / total) * 360;
      return `${s.color} ${start}deg ${end}deg`;
    });
    return { segs, conic: `conic-gradient(${stops.join(', ')})` };
  }, [stockStatus, storeItems.length]);

  if (loading) {
    return (
      <div className="dash">
        <p className="dash-loading">Loading dashboard…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dash">
        <p className="dash-error">{error}</p>
      </div>
    );
  }

  return (
    <div className="dash">
      <div className="dash-head">
        <h1 className="dash-title">Dashboard</h1>
        <p className="dash-sub">T3 PROJECT / ABOADZE THERMAL PLANT, GHANA</p>
      </div>

      {/* KPI row */}
      <div className="dash-kpis">
        <div className="dash-kpi">
          <span className="dash-kpi-label">Total man-hours</span>
          <span className="dash-kpi-value">{manhourSummary.total.toLocaleString()}</span>
        </div>
        <div className="dash-kpi dash-kpi-safe">
          <span className="dash-kpi-label">Safe man-hours</span>
          <span className="dash-kpi-value">{manhourSummary.safe.toLocaleString()}</span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-label">Days since last LTI</span>
          <span className="dash-kpi-value">
            {manhourSummary.daysSinceLti === null ? '—' : manhourSummary.daysSinceLti}
          </span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-label">Active workers</span>
          <span className="dash-kpi-value">{activeWorkers}</span>
        </div>
      </div>

      {/* Module cards */}
      <div className="dash-cards">
        <Link to="/hazard-report/records" className="dash-card">
          <span className="dash-card-title">Hazard reports</span>
          <span className="dash-card-value">{totalHazardCount}</span>
          {openHazards > 0 && (
            <span className="dash-card-chip dash-chip-danger">{openHazards} open</span>
          )}
        </Link>
        <Link to="/incident-report/records" className="dash-card">
          <span className="dash-card-title">Incident reports</span>
          <span className="dash-card-value">{incidentsCount}</span>
        </Link>
        <Link to="/safety-inspection/records" className="dash-card">
          <span className="dash-card-title">Safety inspections</span>
          <span className="dash-card-value">{inspectionsCount}</span>
        </Link>
        <Link to="/toolbox-talk/records" className="dash-card">
          <span className="dash-card-title">Toolbox talks</span>
          <span className="dash-card-value">{tbtCount}</span>
        </Link>
        <Link to="/site-induction/records" className="dash-card">
          <span className="dash-card-title">Site inductions</span>
          <span className="dash-card-value">{inductionsCount}</span>
        </Link>
        <Link to="/ppe-issue/records" className="dash-card">
          <span className="dash-card-title">PPE issues</span>
          <span className="dash-card-value">{ppeCount}</span>
        </Link>
        <CapaCards />
      </div>

      {/* Charts row */}
      <div className="dash-charts">
        <div className="dash-chart-card">
          <h2 className="dash-chart-title">Hazard reports by status</h2>
          {totalHazardCount === 0 ? (
            <p className="dash-chart-empty">No hazard reports yet.</p>
          ) : (
            <div className="dash-chart-body">
              <div className="dash-donut" style={{ background: hazardChart.conic }}>
                <div className="dash-donut-hole">
                  <span className="dash-donut-total">{totalHazardCount}</span>
                  <span className="dash-donut-label">total</span>
                </div>
              </div>
              <ul className="dash-legend">
                {hazardChart.segs.map((s) => (
                  <li key={s.key}>
                    <span className="dash-dot" style={{ background: s.color }} />
                    <span className="dash-legend-label">{s.label}</span>
                    <span className="dash-legend-value">{s.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="dash-chart-card">
          <h2 className="dash-chart-title">Store stock status</h2>
          {storeItems.length === 0 ? (
            <p className="dash-chart-empty">No stock items yet.</p>
          ) : (
            <div className="dash-chart-body">
              <div className="dash-donut" style={{ background: stockChart.conic }}>
                <div className="dash-donut-hole">
                  <span className="dash-donut-total">{storeItems.length}</span>
                  <span className="dash-donut-label">items</span>
                </div>
              </div>
              <ul className="dash-legend">
                {stockChart.segs.map((s) => (
                  <li key={s.key}>
                    <span className="dash-dot" style={{ background: s.color }} />
                    <span className="dash-legend-label">{s.label}</span>
                    <span className="dash-legend-value">{s.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <CapaClosureChart />
      </div>

      <IncidentCharts />

      <SafetyTriangle />

      {/* Low stock list */}
      <div className="dash-lowstock">
        <div className="dash-lowstock-head">
          <h2 className="dash-chart-title">Low / out of stock</h2>
          <Link to="/store" className="dash-link">Open store →</Link>
        </div>
        {lowStockItems.length === 0 ? (
          <p className="dash-chart-empty">All items are above minimum level.</p>
        ) : (
          <table className="dash-lowstock-table">
            <thead>
              <tr>
                <th>Item</th>
                <th className="dash-col-num">Total qty</th>
                <th className="dash-col-num">Min</th>
                <th className="dash-col-status">Status</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.map((it) => {
                const st = itemStatus(it);
                return (
                  <tr key={it.id}>
                    <td>{it.description}</td>
                    <td className="dash-col-num">{itemTotal(it)}</td>
                    <td className="dash-col-num">{it.min_level ?? 0}</td>
                    <td className="dash-col-status">
                      <span className={`dash-status dash-status-${st}`}>
                        {st === 'low' ? 'Low' : 'Out'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}