import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import api, { errorMessage } from "../services/api";
import IssueForm from "../components/IssueForm";

export default function IssueDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [permissions, setPermissions] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    api.get(`/issues/${id}`)
      .then(({ data }) => {
        setIssue(data.issue);
        setPermissions(data.permissions);
        setStatus(data.issue.status);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  const remove = async () => {
    if (!window.confirm("Delete this issue permanently?")) return;
    try {
      await api.delete(`/issues/${id}`);
      navigate("/issues");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const updateStatus = async (event) => {
    event.preventDefault();
    setSavingStatus(true);
    setError("");
    try {
      const { data } = await api.put(`/issues/${id}`, { status });
      setIssue(data.issue);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingStatus(false);
    }
  };

  if (error && !issue) return <div className="page"><Link to="/issues" className="back-link"><ArrowLeft size={16}/> Back to issues</Link><div className="alert error">{error}</div></div>;
  if (!issue) return <div className="loading-screen">Loading issue…</div>;

  return <div className="page narrow-page">
    <Link to={issue.project ? `/projects/${issue.project._id}` : "/issues"} className="back-link"><ArrowLeft size={16}/> {issue.project?.name || "Back to issues"}</Link>
    <div className="page-heading">
      <div><div className="eyebrow">ISSUE #{issue._id.slice(-5).toUpperCase()}</div><h1>{editing ? "Edit issue" : issue.title}</h1></div>
      <div className="heading-actions">
        {!editing && permissions?.canEdit && <button className="button secondary" onClick={() => setEditing(true)}><Pencil size={16}/> Edit</button>}
        {!editing && permissions?.canDelete && <button className="button danger" onClick={remove}><Trash2 size={16}/> Delete</button>}
      </div>
    </div>
    {error && <div className="alert error">{error}</div>}
    {editing ? <IssueForm issue={issue}/> : <section className="panel detail-panel">
      <div className="detail-badges"><span className={`priority ${issue.priority.toLowerCase()}`}>{issue.priority} priority</span><span className={`status ${issue.status.toLowerCase().replace(" ","-")}`}>{issue.status}</span></div>
      <h3>Description</h3><p className="description-text">{issue.description}</p>
      <div className="issue-facts">
        <span><small>PROJECT</small><b>{issue.project?.name || "Personal"}</b></span>
        <span><small>ASSIGNEE</small><b>{issue.assignedTo?.name || "Unassigned"}</b></span>
      </div>
      {permissions?.canChangeStatus && !permissions?.canEdit && <form className="status-update" onSubmit={updateStatus}>
        <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>Open</option><option>In Progress</option><option>Resolved</option></select></label>
        <button className="button primary" disabled={savingStatus}>{savingStatus ? "Updating…" : "Update status"}</button>
      </form>}
      <div className="detail-meta"><span>Created {new Date(issue.createdAt).toLocaleString()}</span><span>Last updated {new Date(issue.updatedAt).toLocaleString()}</span></div>
    </section>}
  </div>;
}
