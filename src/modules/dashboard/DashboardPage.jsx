import { Link } from 'react-router-dom';
import './DashboardPage.css';

export default function DashboardPage() {
  return (
    <div className="dashboard">
      <h1 className="dashboard-title">Dashboard</h1>
      <p className="dashboard-sub">
        Site safety forms for T3 PROJECT / ABOADZE THERMAL PLANT, GHANA
      </p>

      <div className="dashboard-cards">
        <Link className="dashboard-card" to="/toolbox-talk">
          <h2 className="dashboard-card-title">Toolbox Talk and Attendance</h2>
          <p className="dashboard-card-code">(F22)</p>
          <p className="dashboard-card-desc">
            Record discussion, crew questions, attendance and sign-off.
          </p>
        </Link>

        <Link className="dashboard-card" to="/toolbox-talk/records">
          <h2 className="dashboard-card-title">Saved Records</h2>
          <p className="dashboard-card-code">(F22)</p>
          <p className="dashboard-card-desc">
            View, open and download previously saved toolbox talks.
          </p>
        </Link>
      </div>
    </div>
  );
}