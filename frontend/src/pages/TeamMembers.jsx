import { useEffect, useState } from "react";
import { UsersRound } from "lucide-react";
import api, { errorMessage } from "../services/api";

export default function TeamMembers() {
  const [members, setMembers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/team").then(({ data }) => setMembers(data.members)).catch((err) => setError(errorMessage(err)));
  }, []);

  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>Team Members</h1><p className="muted">People and roles across projects you can access.</p></div><span className="count-chip"><UsersRound size={16}/>{members.length} members</span></div>
    {error && <div className="alert error">{error}</div>}
    <section className="panel team-directory">
      <div className="directory-heading"><span>MEMBER</span><span>PROJECTS & ROLES</span><span>CONTACT</span></div>
      {members.map((member) => <div className="directory-row" key={member.id}>
        <div className="directory-person"><span className="avatar light-avatar">{member.name?.[0]?.toUpperCase()}</span><div><b>{member.name}</b><small>{member.projects.length} {member.projects.length === 1 ? "project" : "projects"}</small></div></div>
        <div className="project-role-list">{member.projects.map((project) => <span className="project-role-chip" key={project.id}><b>{project.name}</b><i className={`role-pill ${project.role}`}>{project.role}</i></span>)}</div>
        <a className="directory-email" href={`mailto:${member.email}`}>{member.email}</a>
      </div>)}
      {!members.length && !error && <div className="empty-state"><UsersRound size={26}/><b>No project teammates yet</b><span>Create a project and add registered teammates to build your roster.</span></div>}
    </section>
  </div>;
}
