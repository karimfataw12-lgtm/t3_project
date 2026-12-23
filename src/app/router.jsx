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
import PpeIssuePage from '../modules/ppe-issue/PpeIssuePage';
import PpeIssueRecordsPage from '../modules/ppe-issue/PpeIssueRecordsPage';
import PpeIssueRecordViewPage from '../modules/ppe-issue/PpeIssueRecordViewPage';
import StorePage from '../modules/store/StorePage';
import StockTab from '../modules/store/StockTab';
import MovementsTab from '../modules/store/MovementsTab';
import StoreRecordsTab from '../modules/store/StoreRecordsTab';
import StoreRecordViewPage from '../modules/store/StoreRecordViewPage';
import ProtectedRoute from '../modules/auth/ProtectedRoute';
import SafetyInspectionPage from '../modules/safety-inspection/SafetyInspectionPage';

// Inspection
import SafetyInspectionRecordsPage from '../modules/safety-inspection/SafetyInspectionRecordsPage';
import SafetyInspectionRecordViewPage from '../modules/safety-inspection/SafetyInspectionRecordViewPage';

// Hazard
import HazardReportPage from '../modules/hazard-report/HazardReportPage';
import HazardReportRecordsPage from '../modules/hazard-report/HazardReportRecordsPage';
import HazardReportRecordViewPage from '../modules/hazard-report/HazardReportRecordViewPage';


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

      { path: 'ppe-issue', element: <PpeIssuePage /> },
      { path: 'ppe-issue/records', element: <PpeIssueRecordsPage /> },
      { path: 'ppe-issue/records/:id', element: <PpeIssueRecordViewPage /> },

      {
        path: 'store',
        element: <StorePage />,
        children: [
          { index: true, element: <StockTab /> },
          { path: 'movements', element: <MovementsTab /> },
          { path: 'records', element: <StoreRecordsTab /> },
          { path: 'records/:id', element: <StoreRecordViewPage /> },
        ],
      },

      // Inspections
      { path: 'safety-inspection', element: <SafetyInspectionPage /> },
      { path: 'safety-inspection', element: <SafetyInspectionPage /> },
      { path: 'safety-inspection/records', element: <SafetyInspectionRecordsPage /> },
      { path: 'safety-inspection/records/:id', element: <SafetyInspectionRecordViewPage /> },

      // Hazard
      { path: 'hazard-report', element: <HazardReportPage /> },
      { path: 'hazard-report', element: <HazardReportPage /> },
      { path: 'hazard-report/records', element: <HazardReportRecordsPage /> },
      { path: 'hazard-report/records/:id', element: <HazardReportRecordViewPage /> },


    ],
  },
]);