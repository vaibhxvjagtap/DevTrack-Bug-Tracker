import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FolderKanban, Plus, ArrowUpRight, UsersRound } from "lucide-react";
import api, { errorMessage } from "../services/api";

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const loadProjects = () => api.get("/projects")
    .then(({ data }) => setProjects(data.projects))
    .catch((err) => setError(errorMessage(err)));

  useEffect(() => { loadProjects(); }, []);

  const createProject = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/projects", form);
      navigate(`/projects/${data.project._id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return <div className="page">
    <div className="page-heading">
      <div><div className="eyebrow">WORKSPACE</div><h1>Projects</h1><p className="muted">Organize issues, bring teammates together, and keep delivery moving.</p></div>
      <button className="button primary" onClick={() => setCreating((value) => !value)}><Plus size={17}/> New project</button>
    </div>
    {error && <div className="alert error">{error}</div>}
    {creating && <form className="panel form-panel project-create-form" onSubmit={createProject}>
      <div className="section-heading"><div><h2>Create a project</h2><p className="muted">You will be the project owner. Add teammates after creation.</p></div></div>
      <label>Project name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength="2" maxLength="80" placeholder="e.g. Mobile app refresh" required/></label>
      <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength="1000" rows="3" placeholder="What is this project working on?"/></label>
      <div className="form-actions"><button type="button" className="button secondary" onClick={() => setCreating(false)}>Cancel</button><button className="button primary" disabled={saving}>{saving ? "Creating…" : "Create project"}</button></div>
    </form>}
    {projects.length ? <div className="project-grid">{projects.map((project) => <Link className={`project-card${project.archived ? " project-archived" : ""}`} to={`/projects/${project._id}`} key={project._id}>
      <div className="project-card-top"><span className="project-icon"><FolderKanban size={20}/></span><ArrowUpRight size={17} className="project-open-icon"/></div>
      <div className="project-card-title"><h2>{project.name}</h2>{project.archived && <span className="archive-pill">Archived</span>}</div>
      <p>{project.description || "No description yet."}</p>
      <div className="project-card-footer"><span><UsersRound size={15}/>{project.members.length + 1} members</span><span>Owner: {project.owner?.name || "you"}</span></div>
    </Link>)}</div> : <div className="panel empty-state"><FolderKanban size={28}/><b>No projects yet</b><span>Create your first project to collaborate with teammates.</span><button className="button primary" onClick={() => setCreating(true)}><Plus size={16}/> Create project</button></div>}
  </div>;
}
