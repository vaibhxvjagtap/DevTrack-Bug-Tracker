import { useEffect, useState } from "react";
import { Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage } from "../services/api";

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", notificationsEnabled: true, compactMode: false });
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setForm({
      name: user.name || "",
      email: user.email || "",
      notificationsEnabled: user.preferences?.notificationsEnabled !== false,
      compactMode: user.preferences?.compactMode === true
    });
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch("/auth/me", {
        name: form.name,
        email: form.email,
        preferences: { notificationsEnabled: form.notificationsEnabled, compactMode: form.compactMode }
      });
      updateUser(data.user);
      setNotice("Profile and preferences saved.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.patch("/auth/me", password);
      setPassword({ currentPassword: "", newPassword: "" });
      setNotice("Password updated successfully.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">PREFERENCES</div><h1>Settings</h1><p className="muted">Manage your profile, security, and workspace preferences.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    {notice && <div className="alert success">{notice}</div>}
    <div className="settings-grid">
      <section className="panel settings-panel">
        <div className="settings-section-title"><span className="settings-icon"><UserRound size={18}/></span><div><h2>Profile</h2><p className="muted">Update the details associated with your account.</p></div></div>
        <form className="settings-form" onSubmit={saveProfile}>
          <label>Full name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength="2" maxLength="60" required/></label>
          <label>Email address<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required/></label>
          <div className="preference-options">
            <label className="toggle-row"><span><b>In-app notifications</b><small>Show assignment and issue status updates.</small></span><input type="checkbox" checked={form.notificationsEnabled} onChange={(event) => setForm({ ...form, notificationsEnabled: event.target.checked })}/></label>
            <label className="toggle-row"><span><b>Compact layout</b><small>Use tighter spacing across issue lists.</small></span><input type="checkbox" checked={form.compactMode} onChange={(event) => setForm({ ...form, compactMode: event.target.checked })}/></label>
          </div>
          <button className="button primary" disabled={saving}><Save size={15}/>{saving ? "Saving…" : "Save profile"}</button>
        </form>
      </section>
      <section className="panel settings-panel">
        <div className="settings-section-title"><span className="settings-icon"><ShieldCheck size={18}/></span><div><h2>Account security</h2><p className="muted">Change your password using your current credentials.</p></div></div>
        <form className="settings-form" onSubmit={changePassword}>
          <label>Current password<input type="password" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} autoComplete="current-password" required/></label>
          <label>New password<input type="password" value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} minLength="8" autoComplete="new-password" required/></label>
          <button className="button secondary" disabled={saving}>Update password</button>
        </form>
      </section>
    </div>
  </div>;
}
