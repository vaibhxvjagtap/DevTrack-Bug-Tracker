import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function IssueForm({ issue }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: issue?.title || "",
    description: issue?.description || "",
    priority: issue?.priority || "Medium",
    status: issue?.status || "Open",
    projectId: issue?.project?._id || "",
    assignedTo: issue?.assignedTo?._id || ""
  });
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/projects")
      .then(({ data }) => setProjects(data.projects.filter((project) => !project.archived)))
      .catch((err) => setError(errorMessage(err)));
    if (issue?.project?._id) {
      api.get(`/projects/${issue.project._id}`)
        .then(({ data }) => setMembers([data.project.owner, ...data.project.members.map((member) => member.user)].filter(Boolean)))
        .catch((err) => setError(errorMessage(err)));
    }
  }, [issue?.project?._id]);

  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const changeProject = async (event) => {
    const projectId = event.target.value;
    setForm((current) => ({ ...current, projectId, assignedTo: "" }));
    setMembers([]);
    if (!projectId) return;
    try {
      const { data } = await api.get(`/projects/${projectId}`);
      setMembers([data.project.owner, ...data.project.members.map((member) => member.user)].filter(Boolean));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.title.trim().length < 3) return setError("Title must contain at least 3 characters.");
    if (form.description.trim().length < 5) return setError("Description must contain at least 5 characters.");
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        priority: form.priority,
        status: form.status,
        assignedTo: form.assignedTo || null
      };
      if (!issue && form.projectId) payload.projectId = form.projectId;
      if (issue) await api.put(`/issues/${issue._id}`, payload);
      else await api.post("/issues", payload);
      navigate("/issues");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return <form className="panel form-panel" onSubmit={submit}>
    {error && <div className="alert error">{error}</div>}
    <label>Issue title<input name="title" value={form.title} onChange={change} placeholder="e.g. Login button not responding" maxLength="120" required/></label>
    <label>Description<textarea name="description" value={form.description} onChange={change} placeholder="Describe what happened, what you expected, and how to reproduce it…" rows="6" maxLength="2000" required/></label>
    {!issue && <label>Project
      <select name="projectId" value={form.projectId} onChange={changeProject}>
        <option value="">Personal issue</option>
        {projects.map((project) => <option value={project._id} key={project._id}>{project.name}</option>)}
      </select>
    </label>}
    <div className="form-grid">
      <label>Priority<select name="priority" value={form.priority} onChange={change}><option>Low</option><option>Medium</option><option>High</option></select></label>
      <label>Status<select name="status" value={form.status} onChange={change}><option>Open</option><option>In Progress</option><option>Resolved</option></select></label>
    </div>
    <label>Assignee
      <select name="assignedTo" value={form.assignedTo} onChange={change}>
        <option value="">Unassigned</option>
        {!form.projectId && user?.id && <option value={user.id}>Assign to me</option>}
        {members.map((member) => <option value={member._id} key={member._id}>{member.name}{member._id === user?.id ? " (you)" : ""}</option>)}
      </select>
      {form.projectId && <span className="field-hint">Only members of this project can be assigned.</span>}
    </label>
    <div className="form-actions"><button type="button" className="button secondary" onClick={() => navigate(-1)}>Cancel</button><button className="button primary" disabled={saving}>{saving ? "Saving…" : issue ? "Save changes" : "Create issue"}</button></div>
  </form>;
}
