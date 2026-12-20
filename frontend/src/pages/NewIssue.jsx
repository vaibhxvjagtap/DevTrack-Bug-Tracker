import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import IssueForm from "../components/IssueForm";
export default function NewIssue(){return <div className="page narrow-page"><Link to="/issues" className="back-link"><ArrowLeft size={16}/> Back to issues</Link><div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>Create an issue</h1><p className="muted">Report a bug or track a development task.</p></div></div><IssueForm/></div>}
