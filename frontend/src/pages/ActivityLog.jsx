import { useEffect, useState } from "react";
import { Activity, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";

export default function ActivityLog() {
  const [activities, setActivities] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/activity", { params: { limit: 100 } }).then(({ data }) => setActivities(data.activities)).catch((err) => setError(errorMessage(err)));
  }, []);

  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>Activity Log</h1><p className="muted">A shared record of issue and project updates.</p></div><span className="count-chip"><Activity size={16}/>{activities.length} recent events</span></div>
    {error && <div className="alert error">{error}</div>}
    <section className="panel activity-log-panel">
      {activities.map((item) => <div className="activity-log-row" key={item._id}>
        <span className="activity-avatar">{item.actor?.name?.[0]?.toUpperCase() || "D"}</span>
        <div className="activity-log-copy"><p><b>{item.actor?.name || "A teammate"}</b> {item.message}</p><small>{item.project?.name || "Personal workspace"} · {new Date(item.createdAt).toLocaleString()}</small></div>
        {item.issue?._id && <Link className="activity-open" to={`/issues/${item.issue._id}`} aria-label="Open related issue"><ArrowUpRight size={16}/></Link>}
      </div>)}
      {!activities.length && !error && <div className="empty-state"><Activity size={26}/><b>No activity yet</b><span>Updates across your projects will appear here.</span></div>}
    </section>
  </div>;
}
