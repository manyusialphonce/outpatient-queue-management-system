import { useState } from "react";
import { Activity, CalendarDays, ChartNoAxesCombined, CircleHelp, ClipboardList, Clock3, LayoutDashboard, Menu, Monitor, Settings, ShieldCheck, Stethoscope, Users, X } from "lucide-react";

const roles = [
  { id: "super", name: "Super Admin", icon: ShieldCheck, color: "#6366F1", note: "Platform command centre", stats: [["Platform status", "Awaiting connection"], ["Active users", "—"], ["Failed sign-ins", "—"], ["Database", "Not checked"]], actions: ["Manage platform access", "Review security events", "Inspect system health"] },
  { id: "hospital", name: "Hospital Admin", icon: LayoutDashboard, color: "#0D9488", note: "Hospital operations", stats: [["Patients today", "—"], ["Waiting", "—"], ["Appointments", "—"], ["Departments", "—"]], actions: ["Manage departments", "Configure queue sessions", "Review operational reports"] },
  { id: "reception", name: "Receptionist", icon: Users, color: "#2563EB", note: "Patient registration and check-in", stats: [["Arrivals today", "—"], ["Checked in", "—"], ["Appointments due", "—"], ["Tickets issued", "—"]], actions: ["Register patient", "Confirm appointment arrival", "Issue queue ticket"] },
  { id: "doctor", name: "Doctor", icon: Stethoscope, color: "#0F766E", note: "Assigned clinical queue", stats: [["My waiting queue", "—"], ["Called", "—"], ["In progress", "—"], ["Completed", "—"]], actions: ["View assigned queue", "Call next patient", "Update consultation status"] },
  { id: "triage", name: "Triage Nurse", icon: Activity, color: "#115E59", note: "Clinical assessment — feature disabled by default", stats: [["Awaiting triage", "—"], ["Assessed", "—"], ["Priority reviews", "—"], ["Protocol", "Not enabled"]], actions: ["Triage feature is disabled", "Requires approved hospital protocol"] },
  { id: "display", name: "Public Display", icon: Monitor, color: "#38BDF8", note: "Read-only public queue screen", stats: [["Now serving", "—"], ["Next tickets", "—"], ["Room", "—"], ["Connection", "Not connected"]], actions: ["Public display requires device registration", "No patient names or phone numbers are shown"] }
];

export default function App() {
  const [active, setActive] = useState("hospital");
  const [open, setOpen] = useState(false);
  const selected = roles.find(role => role.id === active) || roles[1];
  const Icon = selected.icon;
  return <div className="shell">
    <aside className={open ? "sidebar sidebar-open" : "sidebar"}>
      <div className="brand"><div className="brand-mark">O</div><div><strong>OQMS</strong><small>OUTPATIENT OPERATIONS</small></div><button className="close-nav" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={19}/></button></div>
      <div className="nav-caption">WORKSPACES</div>
      <nav>{roles.map(role => { const ItemIcon = role.icon; return <button key={role.id} className={active === role.id ? "nav-item active" : "nav-item"} onClick={() => {setActive(role.id);setOpen(false);}}><ItemIcon size={18}/><span>{role.name}</span></button>; })}</nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span><b>Access controlled</b><small>Role-based workspace</small></span></div><small className="version">OQMS v1.0.0 · MES</small></div>
    </aside>
    {open && <button className="scrim" onClick={() => setOpen(false)} aria-label="Close navigation"/>}
    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu/></button><div className="crumb">Workspaces <span>/</span> <b>{selected.name}</b></div><div className="top-right"><span className="status"><i/> Development</span><button className="help" aria-label="Help"><CircleHelp size={19}/></button><div className="avatar">OA</div></div></header>
      <section className="content">
        <div className="page-heading"><div><div className="eyebrow">OUTPATIENT QUEUE MANAGEMENT</div><h1>{selected.name}</h1><p>{selected.note}</p></div><div className="date-chip"><CalendarDays size={17}/> {new Intl.DateTimeFormat("en-TZ",{dateStyle:"medium"}).format(new Date())}</div></div>
        <div className="notice"><div className="notice-icon"><Clock3 size={18}/></div><div><b>Live data connection not configured</b><p>Dashboard metrics will appear after the API and PostgreSQL database are configured. No sample figures are being presented as real hospital data.</p></div></div>
        <div className="section-title"><h2>Operational overview</h2><span>Awaiting verified data</span></div>
        <div className="stats">{selected.stats.map(([label,value],i)=><article className="stat-card" key={label}><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-foot"><span className="neutral-dot"/> No data source connected</div></article>)}</div>
        <div className="lower-grid"><article className="panel"><div className="panel-head"><div><h2>Workspace actions</h2><p>Actions available in this workspace scope</p></div><ClipboardList size={19}/></div><div className="action-list">{selected.actions.map((action,i)=><div className="action-row" key={action}><span className="action-number">0{i+1}</span><span>{action}</span><span className="action-state">Setup pending</span></div>)}</div></article><article className="panel system-panel"><div className="panel-head"><div><h2>System services</h2><p>Connection checks</p></div><Activity size={19}/></div>{["API service","PostgreSQL","Authentication","Real-time updates"].map(item=><div className="service-row" key={item}><span>{item}</span><span className="pending">Not verified</span></div>)}</article></div>
        <footer><span>© 2026 OQMS · MANYUSI TECHNOLOGIES</span><span>Build. Innovate. Grow.</span></footer>
      </section>
    </main>
  </div>;
}
