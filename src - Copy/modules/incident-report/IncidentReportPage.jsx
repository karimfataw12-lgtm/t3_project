import { useState } from 'react';
import IncidentReportForm from './IncidentReportForm';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './IncidentReportPage.css';
import './IncidentReportPrint.css';

const TABS = [
  { label: 'New report', to: '/incident-report', end: true },
  { label: 'Records', to: '/incident-report/records', end: true },
];

export default function IncidentReportPage() {
  const [printMode, setPrintMode] = useState(false);

  function handlePrint() {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 50);
  }

  return (
    <div className="f26-page">
      <ModuleTabs tabs={TABS} />

      <div className="f26-page-actions no-print">
        <h1 className="f26-page-title">Confidential incident report</h1>
        <button className="f26-btn f26-btn-primary" onClick={handlePrint}>
          Download PDF
        </button>
      </div>

      <div className={printMode ? 'f26-document-wrap f26-print-mode' : 'f26-document-wrap'}>
        <IncidentReportForm />
      </div>
    </div>
  );
}