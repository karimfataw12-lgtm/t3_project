import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import AppFooter from './AppFooter';
import ToastProvider from '../ui/ToastProvider';
import './AppLayout.css';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('sidebar-collapsed') === 'true';
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <ToastProvider>
      <div className={`app-shell${collapsed ? ' app-shell-collapsed' : ''}`}>
        <Sidebar
          collapsed={collapsed}
          drawerOpen={drawerOpen}
          onCloseDrawer={() => setDrawerOpen(false)}
        />

        {drawerOpen && (
          <div className="app-backdrop" onClick={() => setDrawerOpen(false)} />
        )}

        <div className="app-main">
          <Topbar
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
          <main className="app-content">
            <Outlet />
            <AppFooter />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}