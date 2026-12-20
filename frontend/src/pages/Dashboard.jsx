import { useEffect, useState } from "react";
import { Activity, AlertCircle, CheckCircle2, CircleDot, Plus, ArrowRight, Flag } from "lucide-react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";

const tiles = [
  { key: "total", label: "Total issues", icon: Activity, tone: "blue" },
  { key: "open", label: "Open", icon: CircleDot, tone: "orange" },
  { key: "inProgress", label: "In progress", icon: AlertCircle, tone: "purple" },
  { key: "resolved", label: "Resolved", icon: CheckCircle2, tone: "green" },
  { key: "highPriority", label: "High priority", icon: Flag, tone: "red" }
];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [issues, setIssues] = useState([]);
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/issues/stats/summary"), api.get("/issues"), api.get("/activity", { params: { limit: 6 } })])
      .then(([summary, issueList, recentActivity]) => {
        setStats(summary.data);
        setIssues(issueList.data.issues.slice(0, 5));
        setActivity(recentActivity.data.activities);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return <div className="page">
    <div className="page-heading">
      <div><div className="eyebrow">WORKSPACE OVERVIEW</div><h1>Dashboard</h1><p className="muted">A clear view of your team's work and what's moving.</p></div>
      <Link className="button primary" to="/issues/new"><Plus size={17}/> New issue</Link>
    </div>
    {error && <div className="alert error">{error}</div>}
    <div className="stats-grid">{tiles.map(({ key, label, icon: Icon, tone }) => <div className="stat-card" key={key}>
      <div className={`stat-icon ${tone}`}><Icon size={19}/></div><span>{label}</span><strong>{stats ? stats[key] : "—"}</strong>
    </div>)}</div>
    <div className="dashboard-columns">
      <section className="panel recent-panel">
        <div className="section-heading"><div><h2>Recent issues</h2><p className="muted">Latest activity across your projects</p></div><Link to="/issues" className="text-link">View all <ArrowRight size={15}/></Link></div>
        {issues.length ? <div className="issue-list">{issues.map((issue) => <Link className="issue-row" to={`/issues/${issue._id}`} key={issue._id}>
          <span className="issue-dot">#{issue._id.slice(-5).toUpperCase()}</span><span className="issue-title">{issue.title}</span>
          <span className={`priority ${issue.priority.toLowerCase()}`}>{issue.priority}</span><span className={`status ${issue.status.toLowerCase().replace(" ","-")}`}>{issue.status}</span>
        </Link>)}</div> : <div className="empty-state">{stats ? "No issues yet. Create the first one to get started." : "Loading issues…"}</div>}
      </section>
      <section className="panel recent-activity-panel">
        <div className="section-heading"><div><h2>Recent activity</h2><p className="muted">What's happening right now</p></div><Link to="/activity" className="text-link">See all <ArrowRight size={15}/></Link></div>
        {activity.length ? <div className="activity-feed">{activity.map((item) => <div className="activity-item" key={item._id}>
          <span className="activity-avatar">{item.actor?.name?.[0]?.toUpperCase() || "D"}</span>
          <div><p><b>{item.actor?.name || "A teammate"}</b> {item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>
        </div>)}</div> : <div className="empty-state">Activity will appear here as your team works.</div>}
      </section>
    </div>
  </div>;
}
