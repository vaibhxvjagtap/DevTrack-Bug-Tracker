import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bug } from "lucide-react";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const submit = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const { data } = await api.post(`/auth/${isRegister ? "register" : "login"}`, form);
      authenticate(data); navigate("/");
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };
  return <div className="auth-page"><div className="auth-card">
    <div className="auth-brand"><span className="brand-mark"><Bug size={22}/></span><b>devtrack</b></div>
    <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
    <p className="muted">{isRegister ? "Start organizing your development issues." : "Sign in to manage your issues."}</p>
    <form onSubmit={submit}>
      {isRegister && <label>Full name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your name" minLength="2" maxLength="60" required/></label>}
      <label>Email address<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com" required/></label>
      <label>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters" minLength="8" required/></label>
      {error && <div className="alert error">{error}</div>}
      <button className="button primary full" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}</button>
    </form>
    <p className="auth-switch">{isRegister ? "Already have an account?" : "New to DevTrack?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
  </div></div>;
}
