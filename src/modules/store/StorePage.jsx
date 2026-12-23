import { NavLink, Outlet } from 'react-router-dom';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './StorePage.css';

const TABS = [
  { label: 'Stock', to: '/store', end: true },
  { label: 'Movements', to: '/store/movements', end: true },
  { label: 'Records', to: '/store/records', end: true },
];

export default function StorePage() {
  return (
    <div className="st-page">
      <ModuleTabs tabs={TABS} />
      <div className="st-page-title-row">
        <h1 className="st-page-title">Store</h1>
      </div>
      <Outlet />
    </div>
  );
}