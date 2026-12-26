import { NavLink } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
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
  { to: '/worker-register', label: 'Worker register', short: 'WR' },
  { to: '/manhours', label: 'Man-hours', short: 'MH' },

  { to: '/store', label: 'Store', short: 'ST' },
];

export default function Sidebar({ collapsed, drawerOpen, onCloseDrawer }) {
  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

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
            end={!['/store', '/toolbox-talk', '/risk-management'].includes(link.to)}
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

      <div className="sidebar-footer">
        <button className="sidebar-logout" onClick={handleLogout} title="Sign out">
          <span className="sidebar-logout-icon">⏻</span>
          <span className="sidebar-logout-text">Sign out</span>
        </button>
      </div>
    </aside>
  );
}