import './AppFooter.css';

export default function AppFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer no-print">
      <span className="app-footer-left">© {year} DKC</span>
      <span className="app-footer-right">Developed by ThickteaDev</span>
    </footer>
  );
}