import { useEffect, useState } from "react";
import { BarChart3, CircleDot, CheckCircle2, Flag } from "lucide-react";
import api, { errorMessage } from "../services/api";

function BarList({ title, description, values, colors }) {
  const max = Math.max(1, ...Object.values(values));
  return <section className="panel chart-panel">
    <div className="section-heading"><div><h2>{title}</h2><p className="muted">{description}</p></div></div>
    <div className="bar-list">{Object.entries(values).map(([label, count], index) => <div className="bar-row" key={label}>
      <div className="bar-label"><span>{label}</span><b>{count}</b></div><div className="bar-track"><span className={`bar-fill ${colors[index]}`} style={{ width: `${count ? Math.max(5, count / max * 100) : 0}%` }}/></div>
    </div>)}</div>
  </section>;
}

export default function Reports() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/reports").then(({ data }) => setReport(data)).catch((err) => setError(errorMessage(err)));
  }, []);

  const maxMonthly = Math.max(1, ...(report?.monthly || []).map((month) => month.count));
  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">INSIGHTS</div><h1>Reports & Analytics</h1><p className="muted">Understand issue health and spot delivery trends.</p></div><span className="count-chip"><BarChart3 size={16}/>Live workspace data</span></div>
    {error && <div className="alert error">{error}</div>}
    <div className="report-summary">
      <div className="stat-card"><div className="stat-icon blue"><BarChart3 size={18}/></div><span>Issues tracked</span><strong>{report?.total ?? "—"}</strong></div>
      <div className="stat-card"><div className="stat-icon orange"><CircleDot size={18}/></div><span>Open</span><strong>{report?.statuses?.Open ?? "—"}</strong></div>
      <div className="stat-card"><div className="stat-icon green"><CheckCircle2 size={18}/></div><span>Resolved</span><strong>{report?.statuses?.Resolved ?? "—"}</strong></div>
      <div className="stat-card"><div className="stat-icon red"><Flag size={18}/></div><span>High priority</span><strong>{report?.priorities?.High ?? "—"}</strong></div>
    </div>
    {report && <div className="report-grid">
      <BarList title="Issue status" description="Current workflow distribution" values={report.statuses} colors={["blue", "purple", "green"]}/>
      <BarList title="Priority distribution" description="Where the team should focus" values={report.priorities} colors={["green", "orange", "red"]}/>
      <section className="panel chart-panel trend-panel">
        <div className="section-heading"><div><h2>Monthly bug trend</h2><p className="muted">Issues created over the last six months</p></div></div>
        <div className="monthly-chart" role="img" aria-label="Monthly issues created bar chart">
          {report.monthly.map((month) => <div className="month-column" key={month.month}>
            <b>{month.count}</b><span className="month-bar-track"><i style={{ height: `${month.count ? Math.max(6, month.count / maxMonthly * 100) : 2}%` }}/></span><small>{month.label}</small>
          </div>)}
        </div>
      </section>
    </div>}
  </div>;
}
