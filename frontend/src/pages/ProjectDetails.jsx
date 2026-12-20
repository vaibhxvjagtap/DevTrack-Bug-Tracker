import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Archive, Plus, UsersRound } from "lucide-react";
import api, { errorMessage } from "../services/api";

export default function ProjectDetails() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [role, setRole] = useState("");
  const [issues, setIssues] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [memberForm, setMemberForm] = useState({ email: "", role: "member" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => Promise.all([
    api.get(`/projects/${id}`),
    api.get("/issues", { params: { projectId: id } })
  ]).then(([projectResponse, issuesResponse]) => {
    setProject(projectResponse.data.project);
    setRole(projectResponse.data.role);
    setForm({ name: projectResponse.data.project.name, description: projectResponse.data.project.description || "" });
    setIssues(issuesResponse.data.issues);
  }).catch((err) => setError(errorMessage(err)));

  useEffect(() => { load(); }, [id]);

  const updateProject = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.put(`/projects/${id}`, form);
      setProject(data.project);
      setNotice("Project details saved.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const addMember = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post(`/projects/${id}/members`, memberForm);
      setMemberForm({ email: "", role: "member" });
      await load();
      setNotice("Teammate added to the project.");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const changeRole = async (userId, nextRole) => {
    try {
      await api.patch(`/projects/${id}/members/${userId}`, { role: nextRole });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const removeMember = async (member) => {
    if (!window.confirm(`Remove ${member.user.name} from this project? Their open assignments will be cleared.`)) return;
    try {
      await api.delete(`/projects/${id}/members/${member.user._id}`);
      await load();
      setNotice(`${member.user.name} was removed from the project.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const toggleArchive = async () => {
    try {
      const { data } = await api.patch(`/projects/${id}/archive`, { archived: !project.archived });
      setProject(data.project);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (error && !project) return <div className="page"><Link to="/projects" className="back-link"><ArrowLeft size={16}/> Back to projects</Link><div className="alert error">{error}</div></div>;
  if (!project) return <div className="loading-screen">Loading project…</div>;
  const canManage = role === "owner" || role === "admin";

  return <div className="page">
    <Link to="/projects" className="back-link"><ArrowLeft size={16}/> All projects</Link>
    <div className="page-heading">
      <div><div className="eyebrow">PROJECT · {role.toUpperCase()}</div><h1>{project.name}</h1><p className="muted">{project.description || "No project description yet."}</p></div>
      <div className="heading-actions"><Link className="button primary" to="/issues/new"><Plus size={16}/> New issue</Link>{role === "owner" && <button className="button secondary" onClick={toggleArchive}><Archive size={16}/>{project.archived ? "Restore project" : "Archive project"}</button>}</div>
    </div>
    {error && <div className="alert error">{error}</div>}
    {notice && <div className="alert success">{notice}</div>}
    {project.archived && <div className="archive-banner">This project is archived. Restore it to create new issues.</div>}
    <div className="project-detail-grid">
      <section className="panel project-settings-panel">
        <div className="section-heading"><div><h2>Project details</h2><p className="muted">Keep your project information up to date.</p></div></div>
        {canManage ? <form className="form-panel-inline" onSubmit={updateProject}>
          <label>Project name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength="2" maxLength="80" required/></label>
          <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength="1000" rows="4"/></label>
          <button className="button primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
        </form> : <p className="project-readonly">{project.description || "This project has no description yet."}</p>}
      </section>
      <section className="panel team-panel">
        <div className="section-heading"><div><h2><UsersRound size={17}/> Team</h2><p className="muted">{project.members.length + 1} people on this project</p></div></div>
        {canManage && <form className="add-member-form" onSubmit={addMember}>
          <label>Invite registered teammate by email<input type="email" value={memberForm.email} onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })} placeholder="teammate@example.com" required/></label>
          {role === "owner" && <label>Role<select value={memberForm.role} onChange={(event) => setMemberForm({ ...memberForm, role: event.target.value })}><option value="member">Member</option><option value="admin">Admin</option></select></label>}
          <button className="button secondary"><Plus size={15}/> Add member</button>
        </form>}
        <div className="member-list">
          <div className="member-row"><span className="avatar">{project.owner?.name?.[0]?.toUpperCase() || "O"}</span><div className="member-identity"><b>{project.owner?.name || "Project owner"}</b><small>{project.owner?.email}</small></div><span className="role-pill owner">Owner</span></div>
          {project.members.map((member) => <div className="member-row" key={member.user._id}>
            <span className="avatar">{member.user.name?.[0]?.toUpperCase() || "M"}</span><div className="member-identity"><b>{member.user.name}</b><small>{member.user.email}</small></div>
            {role === "owner" ? <select aria-label={`Role for ${member.user.name}`} className="role-select" value={member.role} onChange={(event) => changeRole(member.user._id, event.target.value)}><option value="member">Member</option><option value="admin">Admin</option></select> : <span className="role-pill">{member.role}</span>}
            {canManage && <button className="icon-button light" title={`Remove ${member.user.name}`} onClick={() => removeMember(member)}><span aria-hidden="true">×</span></button>}
          </div>)}
        </div>
      </section>
    </div>
    <section className="panel project-issues-panel">
      <div className="section-heading"><div><h2>Project issues</h2><p className="muted">{issues.length} most recently updated</p></div><Link className="text-link" to="/issues">All issues <ArrowLeft size={14} className="rotate-icon"/></Link></div>
      {issues.length ? <div className="project-issue-list">{issues.map((issue) => <Link to={`/issues/${issue._id}`} key={issue._id} className="project-issue-row">
        <span className="issue-title">{issue.title}</span><span className={`priority ${issue.priority.toLowerCase()}`}>{issue.priority}</span><span className={`status ${issue.status.toLowerCase().replace(" ","-")}`}>{issue.status}</span><small>{issue.assignedTo?.name ? `Assigned to ${issue.assignedTo.name}` : "Unassigned"}</small>
      </Link>)}</div> : <div className="empty-state">No issues in this project yet.</div>}
    </section>
  </div>;
}
