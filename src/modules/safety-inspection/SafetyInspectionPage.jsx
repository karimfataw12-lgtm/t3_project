import { useState } from 'react';
import SafetyInspectionForm from './SafetyInspectionForm';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './SafetyInspectionPage.css';
import './SafetyInspectionPrint.css';

const TABS = [
  { label: 'New inspection', to: '/safety-inspection', end: true },
  { label: 'Records', to: '/safety-inspection/records', end: true },
];

export default function SafetyInspectionPage() {
  const [printMode, setPrintMode] = useState(false);

  function handlePrint() {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 50);
  }

  return (
    <div className="f28-page">
      <ModuleTabs tabs={TABS} />

      <div className="f28-page-actions no-print">
        <h1 className="f28-page-title">Safety inspection and actions</h1>
        <button className="f28-btn f28-btn-primary" onClick={handlePrint}>
          Download PDF
        </button>
      </div>

      <div className={printMode ? 'f28-document-wrap f28-print-mode' : 'f28-document-wrap'}>
        <SafetyInspectionForm />
      </div>
    </div>
  );
}