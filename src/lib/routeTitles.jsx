const TITLES = [
  { prefix: '/dashboard', title: 'Dashboard' },
  { prefix: '/capa', title: 'CAPA tracker' },
  { prefix: '/settings', title: 'Settings' },
  { prefix: '/risk-management', title: 'Risk management' },
  { prefix: '/toolbox-talk', title: 'Toolbox Talk and Attendance' },
  { prefix: '/site-induction', title: 'Site induction' },
  { prefix: '/ppe-issue', title: 'PPE issue and replacement' },
  { prefix: '/store', title: 'Store' },
  { prefix: '/worker-register', title: 'Worker register' },
  { prefix: '/manhours', title: 'Man-hours' },
  { prefix: '/hazard-report', title: 'Hazard report' },
  { prefix: '/incident-report', title: 'Incident report' },
  { prefix: '/safety-inspection', title: 'Safety inspection and actions' },
];

export function titleForPath(pathname) {
  const match = TITLES.find((t) => pathname === t.prefix || pathname.startsWith(`${t.prefix}/`));
  return match ? match.title : 'T3 Project';
}

export function initialsFromName(name) {
  const clean = (name || '').trim();
  if (!clean) return 'AK';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}