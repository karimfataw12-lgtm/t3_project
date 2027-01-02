import { NavLink } from 'react-router-dom';
import './Sidebar.css';

const links = [
  { to: '/dashboard', label: 'Dashboard', short: 'D' },
  { to: '/toolbox-talk', label: 'TBT', short: 'F22' },
  { to: '/site-induction', label: 'Site induction', short: 'F23' },
  { to: '/ppe-issue', label: 'PPE', short: 'F24' },
  { to: '/hazard-report', label: 'Hazard report', short: 'F25' },
  { to: '/incident-report', label: 'Incident report', short: 'F26' },
  { to: '/safety-inspection', label: 'Safety inspection', short: 'F28' },
  
  { to: '/risk-management', label: 'Risk management', short: 'RM' },
  { to: '/capa', label: 'CAPA tracker', short: 'CA' },
  { to: '/worker-register', label: 'Worker register', short: 'WR' },
  { to: '/manhours', label: 'Man-hours', short: 'MH' },

  { to: '/store', label: 'Store', short: 'ST' },
  { to: '/reports', label: 'Weekly report', short: 'WR' },
  { to: '/settings', label: 'Settings', short: 'SE' },
];

export default function Sidebar({ collapsed, drawerOpen, onCloseDrawer }) {
  return (
    <aside
      className={[
        'sidebar',
        collapsed ? 'sidebar-collapsed' : '',
        drawerOpen ? 'sidebar-drawer-open' : '',
      ].join(' ')}
    >
      <div className="sidebar-brand">
        <div className="sidebar-logo">DKC</div>
        <div className="sidebar-brand-text">
          <p className="sidebar-brand-name">T3 Project</p>
          <p className="sidebar-brand-sub">aboadze thermal plant, ghana</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={!['/store', '/toolbox-talk', '/risk-management', '/settings', '/capa'].includes(link.to)}
            className={({ isActive }) =>
              `sidebar-link${isActive ? ' sidebar-link-active' : ''}`
            }
            title={link.label}
            onClick={onCloseDrawer}
          >
            <span className="sidebar-link-short">{link.short}</span>
            <span className="sidebar-link-text">{link.label}</span>
          </NavLink>
        ))}
      </nav>

    </aside>
  );
}