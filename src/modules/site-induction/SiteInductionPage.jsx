import { useState } from 'react';
import SiteInductionForm from './SiteInductionForm';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './SiteInductionPage.css';
import './SiteInductionPrint.css';

const TABS = [
  { label: 'New induction', to: '/site-induction', end: true },
  { label: 'Records', to: '/site-induction/records', end: true },
];

export default function SiteInductionPage() {
  const [printMode, setPrintMode] = useState(false);

  function handlePrint() {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 50);
  }

  return (
    <div className="si-page">
      <ModuleTabs tabs={TABS} />

      <div className="si-page-actions no-print">
        <h1 className="si-page-title">Site induction record</h1>
        <button className="si-btn si-btn-primary" onClick={handlePrint}>
          Download PDF
        </button>
      </div>

      <div className={printMode ? 'si-document-wrap si-print-mode' : 'si-document-wrap'}>
        <SiteInductionForm />
      </div>
    </div>
  );
}