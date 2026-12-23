import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import LoginPage from '../modules/auth/LoginPage';
import DashboardPage from '../modules/dashboard/DashboardPage';
import ToolboxTalkPage from '../modules/toolbox-talk/ToolboxTalkPage';
import RecordsPage from '../modules/toolbox-talk/RecordsPage';
import RecordViewPage from '../modules/toolbox-talk/RecordViewPage';
import SiteInductionPage from '../modules/site-induction/SiteInductionPage';
import SiteInductionRecordsPage from '../modules/site-induction/SiteInductionRecordsPage';
import SiteInductionRecordViewPage from '../modules/site-induction/SiteInductionRecordViewPage';
import ProtectedRoute from '../modules/auth/ProtectedRoute';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'toolbox-talk', element: <ToolboxTalkPage /> },
      { path: 'toolbox-talk/records', element: <RecordsPage /> },
      { path: 'toolbox-talk/records/:id', element: <RecordViewPage /> },
      { path: 'site-induction', element: <SiteInductionPage /> },
      { path: 'site-induction/records', element: <SiteInductionRecordsPage /> },
      { path: 'site-induction/records/:id', element: <SiteInductionRecordViewPage /> },
    ],
  },
]);