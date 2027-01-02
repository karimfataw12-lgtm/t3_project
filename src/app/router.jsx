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
import HazardReportPage from '../modules/hazard-report/HazardReportPage';
import HazardReportRecordsPage from '../modules/hazard-report/HazardReportRecordsPage';
import HazardReportRecordViewPage from '../modules/hazard-report/HazardReportRecordViewPage';
import IncidentReportPage from '../modules/incident-report/IncidentReportPage';
import IncidentReportRecordsPage from '../modules/incident-report/IncidentReportRecordsPage';
import IncidentReportRecordViewPage from '../modules/incident-report/IncidentReportRecordViewPage';
import SafetyInspectionPage from '../modules/safety-inspection/SafetyInspectionPage';
import SafetyInspectionRecordsPage from '../modules/safety-inspection/SafetyInspectionRecordsPage';
import SafetyInspectionRecordViewPage from '../modules/safety-inspection/SafetyInspectionRecordViewPage';
import StorePage from '../modules/store/StorePage';
import StockTab from '../modules/store/StockTab';
import MovementsTab from '../modules/store/MovementsTab';
import WorkerRegisterPage from '../modules/worker-register/WorkerRegisterPage';
import ManhoursPage from '../modules/manhours/ManhoursPage';
import RiskAssessmentPage from '../modules/risk-management/RiskAssessmentPage';
import RiskRecordsPage from '../modules/risk-management/RiskRecordsPage';
import TemplatesPage from '../modules/settings/TemplatesPage';
import ListsPage from '../modules/settings/ListsPage';
import TargetsPage from '../modules/settings/TargetsPage';
import CapaRegister from '../modules/capa/CapaRegister';
import CapaPage from '../modules/capa/CapaForm';
import ReportsPage from '../modules/reports/ReportsPage';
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

      { path: 'ppe-issue', element: <PpeIssuePage /> },
      { path: 'ppe-issue/records', element: <PpeIssueRecordsPage /> },
      { path: 'ppe-issue/records/:id', element: <PpeIssueRecordViewPage /> },

      { path: 'hazard-report', element: <HazardReportPage /> },
      { path: 'hazard-report/records', element: <HazardReportRecordsPage /> },
      { path: 'hazard-report/records/:id', element: <HazardReportRecordViewPage /> },

      { path: 'incident-report', element: <IncidentReportPage /> },
      { path: 'incident-report/records', element: <IncidentReportRecordsPage /> },
      { path: 'incident-report/records/:id', element: <IncidentReportRecordViewPage /> },

      { path: 'safety-inspection', element: <SafetyInspectionPage /> },
      { path: 'safety-inspection/records', element: <SafetyInspectionRecordsPage /> },
      { path: 'safety-inspection/records/:id', element: <SafetyInspectionRecordViewPage /> },

      {
        path: 'store',
        element: <StorePage />,
        children: [
          { index: true, element: <StockTab /> },
          { path: 'movements', element: <MovementsTab /> },
          { path: 'records', element: <Navigate to="movements" replace /> },
          { path: 'records/:id', element: <Navigate to="movements" replace /> },
        ],
      },

      { path: 'risk-management', element: <RiskAssessmentPage /> },
      { path: 'risk-management/records', element: <RiskRecordsPage /> },
      { path: 'risk-management/records/:id', element: <RiskAssessmentPage /> },

      { path: 'settings', element: <TemplatesPage /> },
      { path: 'settings/lists', element: <ListsPage /> },
      { path: 'settings/targets', element: <TargetsPage /> },

      { path: 'reports', element: <ReportsPage /> },
      { path: 'capa', element: <CapaRegister /> },
      { path: 'capa/:id', element: <CapaPage /> },

      { path: 'worker-register', element: <WorkerRegisterPage /> },
      { path: 'manhours', element: <ManhoursPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);