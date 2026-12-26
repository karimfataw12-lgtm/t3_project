import { useState } from 'react';
import HazardReportForm from './HazardReportForm';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './HazardReportPage.css';
import './HazardReportPrint.css';

const TABS = [
  { label: 'New report', to: '/hazard-report', end: true },
  { label: 'Records', to: '/hazard-report/records', end: true },
];

export default function HazardReportPage() {
  const [printMode, setPrintMode] = useState(false);

  function handlePrint() {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 50);
  }

  return (
    <div className="f25-page">
      <ModuleTabs tabs={TABS} />

      <div className="f25-page-actions no-print">
        <h1 className="f25-page-title">Hazard or near-miss report</h1>
        <button className="f25-btn f25-btn-primary" onClick={handlePrint}>
          Download PDF
        </button>
      </div>

      <div className={printMode ? 'f25-document-wrap f25-print-mode' : 'f25-document-wrap'}>
        <HazardReportForm />
      </div>
    </div>
  );
}