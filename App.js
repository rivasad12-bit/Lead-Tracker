import { useState } from "react";

const STATUSES = ["Active", "Inactive", "Non-Active", "Completed"];
const LEAD_TYPES = ["Roofing", "Real Estate", "Trade"];
const ROOFING_SUBTYPES = ["Roof Completed", "Roof Not Completed"];
const REAL_ESTATE_ROLES = ["Buyer", "Seller", "Investor"];
const TRADES = ["Concrete", "Fence", "Gutters", "Siding", "Other"];

const STATUS_COLORS = {
  Active: { bg: "#d1fae5", text: "#065f46", dot: "#10b981" },
  Inactive: { bg: "#fef3c7", text: "#92400e", dot: "#f59e0b" },
  "Non-Active": { bg: "#fee2e2", text: "#991b1b", dot: "#ef4444" },
  Completed: { bg: "#ede9fe", text: "#5b21b6", dot: "#7c3aed" },
};

const TYPE_ICONS = { Roofing: "🏠", "Real Estate": "🏢", Trade: "🔧" };

const SAMPLE_LEADS = [
  { id: 1, name: "Johnson Family", status: "Active", types: ["Roofing"], roofingSubtype: "Roof Completed", trades: [], reRoles: [], notes: "Full replace done, referred neighbor", phone: "(555) 010-1010", address: "123 Oak St, Houston, TX" },
  { id: 2, name: "Martinez Property", status: "Active", types: ["Roofing", "Real Estate"], roofingSubtype: "Roof Not Completed", trades: [], reRoles: ["Seller"], notes: "Wants to sell after roof repair", phone: "(555) 010-2020", address: "456 Elm Ave, Dallas, TX" },
  { id: 3, name: "Davis Commercial", status: "Inactive", types: ["Real Estate"], roofingSubtype: null, trades: [], reRoles: ["Buyer", "Investor"], notes: "Paused — waiting on financing", phone: "(555) 010-3030", address: "789 Main Blvd, Austin, TX" },
  { id: 4, name: "Thompson Concrete", status: "Active", types: ["Trade"], roofingSubtype: null, trades: ["Concrete"], reRoles: [], notes: "Just wants driveway poured", phone: "(555) 010-4040", address: "321 Pine Rd, San Antonio, TX" },
  { id: 5, name: "Wilson Lot", status: "Non-Active", types: ["Real Estate"], roofingSubtype: null, trades: [], reRoles: ["Seller"], notes: "Went with another agent", phone: "(555) 010-5050", address: "654 Maple Dr, Fort Worth, TX" },
  { id: 6, name: "Garcia Home", status: "Active", types: ["Roofing", "Trade"], roofingSubtype: "Roof Not Completed", trades: ["Gutters", "Fence"], reRoles: [], notes: "Estimate sent, awaiting approval", phone: "(555) 010-6060", address: "987 Cedar Ln, Arlington, TX" },
];

let nextId = 7;

const defaultForm = {
  name: "", phone: "", address: "", status: "Active",
  types: [], roofingSubtype: "Roof Not Completed", trades: [], reRoles: [], notes: ""
};

function loadLeads() {
  try {
    const saved = localStorage.getItem("leads");
    return saved ? JSON.parse(saved) : SAMPLE_LEADS;
  } catch { return SAMPLE_LEADS; }
}

function saveLeads(leads) {
  localStorage.setItem("leads", JSON.stringify(leads));
}

function formatPhone(val) {
  const d = val.replace(/\D/g, "").slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0,3)}) ${d.slice(3)}`;
  return `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`;
}

function downloadICS(lead, appt) {
  const fmt = (dateStr, timeStr) => dateStr.replace(/-/g,"") + "T" + timeStr.replace(":","") + "00";
  const ics = [
    "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//LeadTracker//EN",
    "BEGIN:VEVENT",
    `DTSTART:${fmt(appt.date, appt.start)}`,
    `DTEND:${fmt(appt.date, appt.end)}`,
    `SUMMARY:${appt.title}`,
    `DESCRIPTION:${appt.notes}`,
    `LOCATION:${lead.address || ""}`,
    "END:VEVENT","END:VCALENDAR"
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "appointment.ics";
  a.click();
}

function tomorrow() {
  const d = new Date(); d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

// ── Checkbox pill components ──────────────────────────────────────────────────
function CheckItem({ label, icon, checked, onToggle }) {
  return (
    <div onClick={onToggle} style={{
      display:"flex", alignItems:"center", gap:10, padding:"10px 12px",
      borderRadius:8, border: checked ? "1px solid #3b82f6" : "1px solid #e5e7eb",
      background: checked ? "#eff6ff" : "#f9fafb", cursor:"pointer", userSelect:"none"
    }}>
      <div style={{
        width:18, height:18, borderRadius:4, flexShrink:0,
        border: checked ? "2px solid #3b82f6" : "2px solid #d1d5db",
        background: checked ? "#3b82f6" : "#fff",
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:11, fontWeight:700, color:"#fff"
      }}>{checked ? "✓" : ""}</div>
      <span style={{ fontSize:14, color:"#111827", fontWeight: checked ? 600 : 400 }}>{icon} {label}</span>
    </div>
  );
}

function Pill({ label, checked, onToggle }) {
  return (
    <div onClick={onToggle} style={{
      display:"flex", alignItems:"center", gap:6, padding:"7px 12px",
      borderRadius:20, border: checked ? "1px solid #3b82f6" : "1px solid #e5e7eb",
      background: checked ? "#eff6ff" : "#f9fafb", cursor:"pointer", userSelect:"none"
    }}>
      <div style={{
        width:14, height:14, borderRadius:3, flexShrink:0,
        border: checked ? "2px solid #3b82f6" : "2px solid #d1d5db",
        background: checked ? "#3b82f6" : "#fff",
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:9, fontWeight:700, color:"#fff"
      }}>{checked ? "✓" : ""}</div>
      <span style={{ fontSize:13, color:"#111827", fontWeight: checked ? 600 : 400 }}>{label}</span>
    </div>
  );
}

// ── Appointment Modal ─────────────────────────────────────────────────────────
function ApptModal({ lead, onClose }) {
  const [appt, setAppt] = useState({
    title: `Appointment – ${lead.name}`,
    date: tomorrow(),
    start: "09:00",
    end: "10:00",
    notes: lead.address || ""
  });

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <h2 style={{ fontSize:18, color:"#111827", marginBottom:4 }}>📅 Schedule Appointment</h2>
        <p style={{ fontSize:13, color:"#6b7280", marginBottom:18 }}>For: {lead.name}</p>
        {[
          ["Title", "title", "text"],
          ["Date", "date", "date"],
          ["Start Time", "start", "time"],
          ["End Time", "end", "time"],
        ].map(([label, key, type]) => (
          <div key={key} style={styles.field}>
            <label style={styles.label}>{label}</label>
            <input type={type} value={appt[key]} onChange={e => setAppt({...appt,[key]:e.target.value})} style={styles.input} />
          </div>
        ))}
        <div style={styles.field}>
          <label style={styles.label}>Notes</label>
          <textarea value={appt.notes} onChange={e => setAppt({...appt,notes:e.target.value})} rows={2} style={styles.input} />
        </div>
        <button onClick={() => { downloadICS(lead, appt); onClose(); }} style={{
          width:"100%", background:"#10b981", color:"#fff", border:"none",
          borderRadius:9, padding:13, fontSize:15, fontWeight:600, cursor:"pointer", marginBottom:10
        }}>📅 Add to Apple Calendar</button>
        <button onClick={onClose} style={{ width:"100%", background:"#f9fafb", color:"#6b7280", border:"1px solid #e5e7eb", borderRadius:9, padding:13, fontSize:15, cursor:"pointer" }}>Cancel</button>
      </div>
    </div>
  );
}

// ── Lead Form Modal ───────────────────────────────────────────────────────────
function LeadForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial);
  const showRoofing = form.types.includes("Roofing");
  const showRE = form.types.includes("Real Estate");
  const showTrade = form.types.includes("Trade");

  function toggle(arr, val) {
    return arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val];
  }

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <h2 style={{ fontSize:18, color:"#111827", marginBottom:18 }}>{initial.id ? "Edit Lead" : "New Lead"}</h2>

        {[["Name *","name","text","Full name or company"],["Phone","phone","tel","(555) 000-0000"],["Address","address","text","123 Main St, City, TX"]].map(([label,key,type,ph]) => (
          <div key={key} style={styles.field}>
            <label style={styles.label}>{label}</label>
            <input type={type} placeholder={ph} value={form[key]}
              onChange={e => setForm({...form, [key]: key==="phone" ? formatPhone(e.target.value) : e.target.value})}
              style={styles.input} />
          </div>
        ))}

        <div style={styles.field}>
          <label style={styles.label}>Status</label>
          <select value={form.status} onChange={e => setForm({...form,status:e.target.value})} style={styles.input}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Lead Type (select all that apply)</label>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {LEAD_TYPES.map(t => (
              <CheckItem key={t} label={t} icon={TYPE_ICONS[t]} checked={form.types.includes(t)}
                onToggle={() => setForm({...form, types: toggle(form.types, t)})} />
            ))}
          </div>
        </div>

        {showRoofing && (
          <div style={styles.field}>
            <label style={styles.label}>Roofing Status</label>
            <select value={form.roofingSubtype} onChange={e => setForm({...form,roofingSubtype:e.target.value})} style={styles.input}>
              {ROOFING_SUBTYPES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        )}

        {showRE && (
          <div style={styles.field}>
            <label style={styles.label}>Real Estate Role (select all that apply)</label>
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {REAL_ESTATE_ROLES.map(r => (
                <Pill key={r} label={r} checked={form.reRoles.includes(r)}
                  onToggle={() => setForm({...form, reRoles: toggle(form.reRoles, r)})} />
              ))}
            </div>
          </div>
        )}

        {showTrade && (
          <div style={styles.field}>
            <label style={styles.label}>Trades (select all that apply)</label>
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {TRADES.map(t => (
                <Pill key={t} label={t} checked={form.trades.includes(t)}
                  onToggle={() => setForm({...form, trades: toggle(form.trades, t)})} />
              ))}
            </div>
          </div>
        )}

        <div style={styles.field}>
          <label style={styles.label}>Notes</label>
          <textarea placeholder="Details, follow-ups, reminders..." value={form.notes}
            onChange={e => setForm({...form,notes:e.target.value})} rows={3} style={styles.input} />
        </div>

        <div style={{ display:"flex", gap:10, marginTop:4 }}>
          <button onClick={() => { if(!form.name.trim()) return alert("Name is required."); onSave(form); }}
            style={{ flex:1, background:"#3b82f6", color:"#fff", border:"none", borderRadius:9, padding:13, fontSize:15, fontWeight:600, cursor:"pointer" }}>
            {initial.id ? "Save Changes" : "Add Lead"}
          </button>
          <button onClick={onClose} style={{ flex:1, background:"#f9fafb", color:"#6b7280", border:"1px solid #e5e7eb", borderRadius:9, padding:13, fontSize:15, cursor:"pointer" }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [leads, setLeads] = useState(loadLeads);
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [formLead, setFormLead] = useState(null);
  const [apptLead, setApptLead] = useState(null);

  function update(next) { setLeads(next); saveLeads(next); }

  function saveLead(form) {
    if (form.id) {
      update(leads.map(l => l.id === form.id ? form : l));
    } else {
      update([...leads, { ...form, id: nextId++ }]);
    }
    setFormLead(null);
  }

  function deleteLead(id) {
    if (!window.confirm("Remove this lead?")) return;
    update(leads.filter(l => l.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  function cycleStatus(id) {
    update(leads.map(l => l.id === id
      ? { ...l, status: STATUSES[(STATUSES.indexOf(l.status) + 1) % STATUSES.length] }
      : l));
  }

  const counts = { All: leads.length };
  STATUSES.forEach(s => { counts[s] = leads.filter(l => l.status === s).length; });

  const filtered = leads.filter(l => {
    if (filterStatus !== "All" && l.status !== filterStatus) return false;
    if (filterType !== "All" && !(l.types || []).includes(filterType)) return false;
    if (search && !l.name.toLowerCase().includes(search.toLowerCase()) && !(l.notes||"").toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{ fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", background:"#f5f5f0", minHeight:"100vh", padding:"20px 16px 40px" }}>
      <div style={{ maxWidth:600, margin:"0 auto" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <div>
            <h1 style={{ fontSize:24, fontWeight:700, color:"#111827", letterSpacing:"-0.5px" }}>Lead Tracker</h1>
            <p style={{ fontSize:13, color:"#6b7280", marginTop:3 }}>Roofing & Real Estate</p>
          </div>
          <button onClick={() => setFormLead(defaultForm)} style={{ background:"#3b82f6", color:"#fff", border:"none", borderRadius:10, padding:"10px 16px", fontSize:14, fontWeight:600, cursor:"pointer" }}>
            + Add Lead
          </button>
        </div>

        {/* Stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:8, marginBottom:18 }}>
          {["All","Active","Inactive","Non-Active","Completed"].map(s => {
            const sc = STATUS_COLORS[s];
            return (
              <div key={s} onClick={() => setFilterStatus(s)} style={{
                background: filterStatus===s ? "#dbeafe" : "#fff",
                border: filterStatus===s ? "1px solid #3b82f6" : "1px solid #e5e7eb",
                borderRadius:12, padding:"10px 6px", textAlign:"center", cursor:"pointer"
              }}>
                {sc && <div style={{ width:8, height:8, borderRadius:"50%", background:sc.dot, margin:"0 auto 5px" }} />}
                <div style={{ fontSize:20, fontWeight:700, color:"#111827" }}>{counts[s]}</div>
                <div style={{ fontSize:10, color:"#6b7280", marginTop:2 }}>{s}</div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div style={{ display:"flex", gap:8, marginBottom:14 }}>
          <input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex:1, background:"#fff", border:"1px solid #d1d5db", borderRadius:8, padding:"9px 12px", fontSize:13, color:"#111827", outline:"none" }} />
          <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ background:"#fff", border:"1px solid #d1d5db", borderRadius:8, padding:"9px 10px", fontSize:13, color:"#111827", cursor:"pointer" }}>
            <option value="All">All Types</option>
            {LEAD_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>

        {/* Cards */}
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.length === 0 && <div style={{ textAlign:"center", color:"#9ca3af", padding:"40px 0", fontSize:14 }}>No leads found.</div>}
          {filtered.map(lead => {
            const sc = STATUS_COLORS[lead.status] || STATUS_COLORS.Active;
            const exp = expandedId === lead.id;
            const icons = (lead.types||[]).map(t => TYPE_ICONS[t]||"").join("");
            const sub = [
              (lead.types||[]).join(" · "),
              lead.roofingSubtype && (lead.types||[]).includes("Roofing") ? lead.roofingSubtype : null,
              (lead.reRoles||[]).length ? lead.reRoles.join(", ") : null,
              (lead.trades||[]).length ? lead.trades.join(", ") : null,
            ].filter(Boolean).join(" · ");

            return (
              <div key={lead.id} style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:14, overflow:"hidden" }}>
                <div onClick={() => setExpandedId(exp ? null : lead.id)} style={{ padding:"14px 16px", cursor:"pointer", display:"flex", alignItems:"center", gap:12 }}>
                  <span style={{ fontSize:20 }}>{icons || "📋"}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", alignItems:"center", flexWrap:"wrap", gap:6 }}>
                      <span style={{ fontWeight:600, fontSize:15, color:"#111827" }}>{lead.name}</span>
                      <span style={{ fontSize:11, padding:"2px 8px", borderRadius:20, background:sc.bg, color:sc.text, fontWeight:600 }}>{lead.status}</span>
                    </div>
                    <div style={{ fontSize:12, color:"#6b7280", marginTop:3 }}>{sub}</div>
                  </div>
                  <span style={{ color:"#9ca3af", fontSize:12 }}>{exp ? "▲" : "▼"}</span>
                </div>

                {exp && (
                  <div style={{ padding:"0 16px 14px", borderTop:"1px solid #f3f4f6" }}>
                    {lead.phone && <div style={{ fontSize:13, color:"#374151", marginTop:10 }}>📞 {lead.phone}</div>}
                    {lead.address && <div style={{ fontSize:13, color:"#374151", marginTop:6 }}>📍 {lead.address}</div>}
                    {(lead.reRoles||[]).length > 0 && <div style={{ fontSize:13, color:"#374151", marginTop:6 }}>🏡 {lead.reRoles.join(", ")}</div>}
                    {lead.notes && <div style={{ fontSize:13, color:"#6b7280", fontStyle:"italic", marginTop:6 }}>"{lead.notes}"</div>}
                    <div style={{ display:"flex", gap:8, marginTop:10, flexWrap:"wrap" }}>
                      <button onClick={() => setFormLead({...lead})} style={{ background:"#eff6ff", color:"#2563eb", border:"1px solid #bfdbfe", borderRadius:7, padding:"6px 12px", fontSize:12, cursor:"pointer", fontWeight:600 }}>Edit</button>
                      <button onClick={() => cycleStatus(lead.id)} style={{ background:"#f9fafb", color:"#374151", border:"1px solid #e5e7eb", borderRadius:7, padding:"6px 12px", fontSize:12, cursor:"pointer", fontWeight:600 }}>Status →</button>
                      <button onClick={() => setApptLead(lead)} style={{ background:"#f0fdf4", color:"#166534", border:"1px solid #bbf7d0", borderRadius:7, padding:"6px 12px", fontSize:12, cursor:"pointer", fontWeight:600 }}>📅 Schedule</button>
                      <button onClick={() => deleteLead(lead.id)} style={{ background:"#fef2f2", color:"#dc2626", border:"1px solid #fecaca", borderRadius:7, padding:"6px 12px", fontSize:12, cursor:"pointer", fontWeight:600 }}>Remove</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {formLead && <LeadForm initial={formLead} onSave={saveLead} onClose={() => setFormLead(null)} />}
      {apptLead && <ApptModal lead={apptLead} onClose={() => setApptLead(null)} />}
    </div>
  );
}

const styles = {
  overlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.65)", display:"flex", alignItems:"flex-end", justifyContent:"center", zIndex:100 },
  modal: { background:"#fff", borderRadius:"20px 20px 0 0", padding:"24px 20px 40px", width:"100%", maxHeight:"92vh", overflowY:"auto" },
  field: { marginBottom:14 },
  label: { display:"block", fontSize:12, color:"#6b7280", marginBottom:5, fontWeight:500 },
  input: { width:"100%", background:"#f9fafb", border:"1px solid #d1d5db", borderRadius:8, padding:"10px 12px", color:"#111827", fontSize:14, outline:"none", boxSizing:"border-box", fontFamily:"inherit" },
};
