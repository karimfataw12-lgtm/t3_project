import { useState } from 'react';
import PpeIssueForm from './PpeIssueForm';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './PpeIssuePage.css';
import './PpeIssuePrint.css';

const TABS = [
  { label: 'New issue', to: '/ppe-issue', end: true },
  { label: 'Records', to: '/ppe-issue/records', end: true },
];

export default function PpeIssuePage() {
  const [printMode, setPrintMode] = useState(false);

  function handlePrint() {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 50);
  }

  return (
    <div className="ppe-page">
      <ModuleTabs tabs={TABS} />

      <div className="ppe-page-actions no-print">
        <h1 className="ppe-page-title">PPE issue and replacement</h1>
        <button className="ppe-btn ppe-btn-primary" onClick={handlePrint}>
          Download PDF
        </button>
      </div>

      <div className={printMode ? 'ppe-document-wrap ppe-print-mode' : 'ppe-document-wrap'}>
        <PpeIssueForm />
      </div>
    </div>
  );
}