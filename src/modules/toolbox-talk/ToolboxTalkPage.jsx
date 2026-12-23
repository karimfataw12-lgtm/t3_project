import { useState } from 'react';
import ToolboxTalkForm from './ToolboxTalkForm';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './ToolboxTalkPage.css';
import './ToolboxTalkPrint.css';

const TABS = [
  { label: 'New talk', to: '/toolbox-talk', end: true },
  { label: 'Records', to: '/toolbox-talk/records', end: true },
];

export default function ToolboxTalkPage() {
  const [printMode, setPrintMode] = useState(false);

  function handlePrint() {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 50);
  }

  return (
    <div className="tt-page">
      <ModuleTabs tabs={TABS} />

      <div className="tt-page-actions no-print">
        <h1 className="tt-page-title">Toolbox Talk and Attendance</h1>
        <button className="tt-btn tt-btn-primary" onClick={handlePrint}>
          Download PDF
        </button>
      </div>

      <div className={printMode ? 'tt-document-wrap tt-print-mode' : 'tt-document-wrap'}>
        <ToolboxTalkForm />
      </div>
    </div>
  );
}