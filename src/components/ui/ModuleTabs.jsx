import { NavLink } from 'react-router-dom';
import './ModuleTabs.css';

export default function ModuleTabs({ tabs }) {
  return (
    <nav className="module-tabs">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            `module-tab${isActive ? ' module-tab-active' : ''}`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}