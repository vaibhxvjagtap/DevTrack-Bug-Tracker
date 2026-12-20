import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Bug } from "lucide-react";
import api, { errorMessage } from "../services/api";

export default function Issues({ view = "all" }) {
  const [issues,setIssues] = useState([]);
  const [search,setSearch] = useState("");
  const [status,setStatus] = useState("");
  const [priority,setPriority] = useState("");
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true); setError("");
      api.get("/issues",{params:{search,status,priority,...(view !== "all" ? {scope:view} : {})}})
        .then(({data})=>setIssues(data.issues))
        .catch(e=>setError(errorMessage(e)))
        .finally(()=>setLoading(false));
    },250);
    return ()=>clearTimeout(timer);
  },[search,status,priority,view]);
  const heading = view === "mine" ? "My Issues" : view === "assigned" ? "Assigned to Me" : "All Issues";
  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>{heading}</h1><p className="muted">{view === "mine" ? "Issues you created across your workspace." : view === "assigned" ? "Issues teammates are counting on you to resolve." : "Track and manage all issues you can access."}</p></div><Link className="button primary" to="/issues/new"><Plus size={17}/> Create issue</Link></div>
    <div className="filters panel"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search issues…"/></div><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option>Open</option><option>In Progress</option><option>Resolved</option></select><select value={priority} onChange={e=>setPriority(e.target.value)}><option value="">All priorities</option><option>Low</option><option>Medium</option><option>High</option></select></div>
    {error && <div className="alert error">{error}</div>}
    <section className="panel table-panel"><div className="table-head"><span>ISSUE</span><span>PRIORITY</span><span>STATUS</span><span>UPDATED</span></div>
      {loading ? <div className="empty-state">Loading issues…</div> : issues.length ? issues.map(issue=><Link className="table-row" to={`/issues/${issue._id}`} key={issue._id}><span><small>#{issue._id.slice(-5).toUpperCase()}</small><b>{issue.title}</b><em>{issue.description}</em><small className="row-context">{issue.project?.name || "Personal"}{issue.assignedTo?.name ? ` · Assigned to ${issue.assignedTo.name}` : ""}</small></span><span><i className={`priority ${issue.priority.toLowerCase()}`}>{issue.priority}</i></span><span><i className={`status ${issue.status.toLowerCase().replace(" ","-")}`}>{issue.status}</i></span><span className="date-text">{new Date(issue.updatedAt).toLocaleDateString()}</span></Link>) : <div className="empty-state"><Bug size={25}/><b>No issues found</b><span>Try changing your filters or create a new issue.</span></div>}
    </section>
  </div>;
}
