import { useCallback, useEffect, useMemo, useState } from "react"
import "./App.css"

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000"
const TK = "scholar_jwt"
const RK = "scholar_role"

const routeForRole = r => r === "teacher" ? "teacher" : r === "student" ? "student" : "not-allowed"
const getAuth = () => ({ token: localStorage.getItem(TK) || "", role: localStorage.getItem(RK) || "" })
const persistAuth = a => { if (a?.token) localStorage.setItem(TK, a.token); if (a?.role) localStorage.setItem(RK, a.role) }
const clearAuth = () => { localStorage.removeItem(TK); localStorage.removeItem(RK) }
const navigate = p => { window.location.hash = `#/${p}` }
const parseRoute = h => h.replace(/^#\/?/, "") || "login"

const msg = d => {
  if (!d) return "Unknown error"
  if (typeof d.message === "string") return d.message
  if (typeof d.error === "string") return d.error
  return "Request failed"
}

const request = async (path, { method = "GET", body, auth = true, multipart = false } = {}) => {
  const headers = {}
  const token = localStorage.getItem(TK)
  if (!multipart) headers["Content-Type"] = "application/json"
  if (auth && token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API}${path}`, {
    method, headers,
    body: body ? (multipart ? body : JSON.stringify(body)) : undefined,
  })
  const ct = res.headers.get("content-type") || ""
  const data = ct.includes("application/json") ? await res.json() : null
  if (!res.ok) { const e = new Error(msg(data)); e.status = res.status; throw e }
  return data
}

const readAuthPayload = d => ({
  token: d?.token || d?.accessToken || d?.jwt || "",
  role: d?.role || d?.user?.role || d?.data?.role || "",
})

const normalizeClassroom = c => ({
  ...c,
  _id: c?._id || c?.id,
  title: c?.title || "Untitled",
  description: c?.description || "",
  teacher: c?.teacher?.name || c?.teacher || "Teacher",
  studentsCount: c?.studentsCount ?? c?.students?.length ?? 0,
  classCode: c?.classCode || c?.code || "",
})

const normalizeAssignment = a => ({
  ...a,
  _id: a?._id || a?.id,
  title: a?.title || "Untitled",
  description: a?.description || "",
  dueDate: a?.dueDate || "",
  attachmentUrl: a?.attachment?.url || a?.attachmentUrl || "",
})

// ── SHARED UI ──

const Spinner = () => (
  <div className="spinner-wrap">
    <span className="spinner" />
    <span>Loading</span>
  </div>
)

const Banner = ({ type = "error", children, onClose }) => (
  <div className={`banner banner-${type}`} role="alert">
    <span>{children}</span>
    {onClose && <button className="btn-icon" onClick={onClose} aria-label="Dismiss">×</button>}
  </div>
)

const EmptyState = ({ title, description, actionLabel, onAction }) => (
  <div className="empty-state">
    <h3>{title}</h3>
    <p>{description}</p>
    {actionLabel && onAction && <button className="btn btn-primary" onClick={onAction}>{actionLabel}</button>}
  </div>
)

const Modal = ({ title, open, onClose, children }) => {
  useEffect(() => {
    if (!open) return
    const h = e => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-panel" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="btn-icon" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

// ── AUTH PAGES ──

const LoginPage = ({ onSuccess }) => {
  const [form, setForm] = useState({ email: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const submit = async e => {
    e.preventDefault(); setLoading(true); setError("")
    try { onSuccess(await request("/api/auth/login", { method: "POST", auth: false, body: form })) }
    catch (err) { setError(err.message || "Login failed") }
    finally { setLoading(false) }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="auth-brand-content">
          <div className="auth-brand-title">Scholar<span>.</span><br />AI</div>
          <div className="auth-brand-sub">Intelligent classroom platform</div>
        </div>
        <div className="auth-brand-footer">© 2026 Scholar AI</div>
      </div>
      <div className="auth-form-side">
        <div className="auth-form-inner">
          <div className="auth-eyebrow">01 — Authentication</div>
          <h2 className="auth-title">Sign In</h2>
          {error && <Banner onClose={() => setError("")}>{error}</Banner>}
          <form className="form-grid" onSubmit={submit} style={{ marginTop: 32 }}>
            <div className="field">
              <label className="field-label">Email</label>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Password</label>
              <input required type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign In"}</button>
              <button className="btn btn-ghost" type="button" onClick={() => navigate("register")}>Create Account</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

const RegisterPage = ({ onSuccess }) => {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const submit = async e => {
    e.preventDefault(); setLoading(true); setError("")
    try { onSuccess(await request("/api/auth/register", { method: "POST", auth: false, body: form })) }
    catch (err) { setError(err.message || "Registration failed") }
    finally { setLoading(false) }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="auth-brand-content">
          <div className="auth-brand-title">Scholar<span>.</span><br />AI</div>
          <div className="auth-brand-sub">Intelligent classroom platform</div>
        </div>
        <div className="auth-brand-footer">© 2026 Scholar AI</div>
      </div>
      <div className="auth-form-side">
        <div className="auth-form-inner">
          <div className="auth-eyebrow">02 — Registration</div>
          <h2 className="auth-title">Create Account</h2>
          {error && <Banner onClose={() => setError("")}>{error}</Banner>}
          <form className="form-grid" onSubmit={submit} style={{ marginTop: 32 }}>
            <div className="field">
              <label className="field-label">Full Name</label>
              <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Email</label>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Password</label>
              <input required type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Role</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Creating…" : "Register"}</button>
              <button className="btn btn-ghost" type="button" onClick={() => navigate("login")}>Back to Login</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

const NotAllowedPage = ({ onBack, message }) => (
  <div className="dash-page">
    <div className="dash-header">
      <div>
        <div className="dash-eyebrow">Error</div>
        <h1 className="dash-title">Access Denied</h1>
        <p className="dash-desc">{message || "You do not have permission to view this page."}</p>
      </div>
    </div>
    <button className="btn btn-primary" onClick={onBack}>Go Back</button>
  </div>
)


// ── STUDENT DASHBOARD ──
const StudentDashboard = ({ onUnauthorized, onForbidden }) => {
  const [classrooms, setClassrooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [joinOpen, setJoinOpen] = useState(false)
  const [joinCode, setJoinCode] = useState("")
  const [joinLoading, setJoinLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const d = await request("/api/classrooms/my")
      const items = Array.isArray(d) ? d : d?.classrooms || []
      setClassrooms(items.map(normalizeClassroom))
    } catch (err) {
      if (err.status === 401) return onUnauthorized(err.message)
      setError(err.message || "Failed to load classrooms")
    } finally { setLoading(false) }
  }, [onUnauthorized, onForbidden])

  useEffect(() => { void load() }, [load])

  const joinClassroom = async e => {
    e.preventDefault(); setJoinLoading(true)
    try {
      await request("/api/classrooms/join", { method: "POST", body: { classCode: joinCode } })
      setJoinOpen(false); setJoinCode(""); await load()
    } catch (err) { setError(err.message || "Failed to join") }
    finally { setJoinLoading(false) }
  }

  return (
    <div className="dash-page">
      <div className="dash-header">
        <div>
          <div className="dash-eyebrow">01 — Student</div>
          <h1 className="dash-title">Your Classrooms</h1>
          <p className="dash-desc">View assignments, submit answers, and receive AI-powered feedback from your teachers.</p>
        </div>
        <div className="dash-actions">
          <button className="btn btn-ghost" onClick={() => navigate("classrooms")}>Browse All</button>
          <button className="btn btn-primary" onClick={() => setJoinOpen(true)}>+ Join Classroom</button>
        </div>
      </div>
      {error && <Banner onClose={() => setError("")}>{error}</Banner>}
      {loading ? <Spinner /> : classrooms.length === 0
        ? <EmptyState title="No Classrooms Yet" description="Join a classroom using your class code." actionLabel="Join Classroom" onAction={() => setJoinOpen(true)} />
        : (
          <div className="card-grid">
            {classrooms.map(c => (
              <article key={c._id} className="s-card">
                <div className="card-eyebrow">Classroom</div>
                <div className="card-title">{c.title}</div>
                <div className="card-desc">{c.description || "No description."}</div>
                <div className="card-sub">Teacher: {c.teacher} · {c.studentsCount} students</div>
                <div className="card-footer">
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate(`student/classrooms/${c._id}`)}>Open →</button>
                </div>
              </article>
            ))}
          </div>
        )}
      <Modal title="Join Classroom" open={joinOpen} onClose={() => setJoinOpen(false)}>
        <form className="form-grid" onSubmit={joinClassroom}>
          <div className="field">
            <label className="field-label">Class Code</label>
            <input required value={joinCode} onChange={e => setJoinCode(e.target.value)} placeholder="e.g. AB12CD" />
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={joinLoading}>{joinLoading ? "Joining…" : "Join"}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// ── STUDENT CLASSROOM DETAIL ──
const StudentClassroomDetail = ({ classroomId, onUnauthorized, onForbidden }) => {
  const [classroom, setClassroom] = useState(null)
  const [assignments, setAssignments] = useState([])
  const [submissions, setSubmissions] = useState({}) // assignmentId -> submission
  const [feedbackList, setFeedbackList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [submitOpen, setSubmitOpen] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState(null)
  const [submitFile, setSubmitFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState("assignments")

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const [cData, aData, fData] = await Promise.all([
        request("/api/classrooms/my"),
        request(`/api/assignments/classroom/${classroomId}`),
        request(`/api/feedback/${classroomId}/my`),
      ])
      const classrooms = Array.isArray(cData) ? cData : cData?.classrooms || []
      setClassroom(classrooms.map(normalizeClassroom).find(x => x._id === classroomId) || null)
      const aItems = (Array.isArray(aData) ? aData : aData?.assignments || []).map(normalizeAssignment)
      setAssignments(aItems)
      setFeedbackList(Array.isArray(fData) ? fData : fData?.feedback || [])
      // Load submissions for each assignment
      const subMap = {}
      await Promise.all(aItems.map(async a => {
        try {
          const s = await request(`/api/submissions/${a._id}/my`)
          if (s?.submission) subMap[a._id] = s.submission
        } catch {}
      }))
      setSubmissions(subMap)
    } catch (err) {
      if (err.status === 401) return onUnauthorized(err.message)
      setError(err.message || "Failed to load")
    } finally { setLoading(false) }
  }, [classroomId, onUnauthorized, onForbidden])

  useEffect(() => { void load() }, [load])

  const handleSubmit = async e => {
    e.preventDefault(); if (!submitFile) return
    setSubmitting(true)
    try {
      const fd = new FormData(); fd.append("file", submitFile)
      await request(`/api/submissions/${selectedAssignment._id}`, { method: "POST", multipart: true, body: fd })
      setSubmitOpen(false); setSubmitFile(null); await load()
    } catch (err) { setError(err.message || "Submission failed") }
    finally { setSubmitting(false) }
  }

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="dash-eyebrow">Student — Classroom</div>
          <h1 className="dash-title">{classroom?.title || "…"}</h1>
          {classroom?.description && <p className="dash-desc">{classroom.description}</p>}
        </div>
        <div className="dash-actions">
          <button className="btn btn-ghost" onClick={() => navigate("student")}>← Back</button>
        </div>
      </div>
      {error && <Banner onClose={() => setError("")}>{error}</Banner>}
      {loading ? <Spinner /> : (
        <>
          <div className="tab-row">
            <button className={`tab-btn ${activeTab === "assignments" ? "active" : ""}`} onClick={() => setActiveTab("assignments")}>Assignments</button>
            <button className={`tab-btn ${activeTab === "feedback" ? "active" : ""}`} onClick={() => setActiveTab("feedback")}>
              Feedback {feedbackList.length > 0 ? `(${feedbackList.length})` : ""}
            </button>
          </div>

          {activeTab === "assignments" && (
            assignments.length === 0
              ? <EmptyState title="No Assignments Yet" description="Your teacher hasn't posted any assignments yet." />
              : assignments.map(a => {
                const sub = submissions[a._id]
                return (
                  <div key={a._id} className="assignment-row">
                    <div>
                      <div className="assignment-row-title">{a.title}</div>
                      <div className="assignment-row-desc">{a.description}</div>
                      <div className="assignment-row-meta">
                        {a.dueDate && <span className="s-chip">Due {new Date(a.dueDate).toLocaleDateString()}</span>}
                        {a.attachmentUrl && (
                          <a className="btn btn-ghost btn-sm" href={a.attachmentUrl} target="_blank" rel="noreferrer">Download Assignment ↗</a>
                        )}
                        {sub
                          ? <span className={sub.status === "reviewed" ? "reviewed-badge" : "submitted-badge"}>
                            {sub.status === "reviewed" ? "✓ Reviewed" : "✓ Submitted"}
                          </span>
                          : <span className="pending-badge">Not Submitted</span>
                        }
                      </div>
                    </div>
                    <div>
                      <button className="btn btn-primary btn-sm" onClick={() => { setSelectedAssignment(a); setSubmitOpen(true) }}>
                        {sub ? "Resubmit" : "Submit Answer"}
                      </button>
                    </div>
                  </div>
                )
              })
          )}

          {activeTab === "feedback" && (
            feedbackList.length === 0
              ? <EmptyState title="No Feedback Yet" description="Your teacher will review your submissions and send feedback here." />
              : (
                <div className="feedback-panel">
                  <div className="section-label">AI-Generated Feedback from Teacher</div>
                  {feedbackList.map(item => (
                    <div key={item._id} className="feedback-item">
                      <div className="feedback-meta">
                        From {item.teacher?.name || "Teacher"} · {new Date(item.createdAt).toLocaleDateString()}
                      </div>
                      <div className="feedback-text">{item.feedbackText}</div>
                      {item.pdfUrl && (
                        <a className="feedback-link" href={item.pdfUrl} target="_blank" rel="noreferrer">
                          View Evaluated Document ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )
          )}
        </>
      )}

      <Modal title={`Submit Answer — ${selectedAssignment?.title || ""}`} open={submitOpen} onClose={() => setSubmitOpen(false)}>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="info-box">
            Upload your answer as a PDF. The teacher will use AI to compare it against the assignment and give you personalized feedback.
          </div>
          <div className="field">
            <label className="field-label">Your Answer (PDF)</label>
            <input required type="file" accept=".pdf,application/pdf" onChange={e => setSubmitFile(e.target.files?.[0] || null)} />
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={submitting || !submitFile}>
              {submitting ? "Uploading…" : "Submit Answer"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// ── ALL CLASSROOMS ──
const AllClassroomsPage = ({ onUnauthorized, onForbidden }) => {
  const [classrooms, setClassrooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [joiningId, setJoiningId] = useState("")

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const d = await request("/api/classrooms")
      setClassrooms((Array.isArray(d) ? d : d?.classrooms || []).map(normalizeClassroom))
    } catch (err) {
      if (err.status === 401) return onUnauthorized(err.message)
      setError(err.message || "Failed to load")
    } finally { setLoading(false) }
  }, [onUnauthorized, onForbidden])

  useEffect(() => { void load() }, [load])

  const join = async c => {
    setJoiningId(c._id); setError("")
    try {
      await request("/api/classrooms/join", { method: "POST", body: { classCode: c.classCode || c._id } })
      await load()
    } catch (err) { setError(err.message || "Failed to join") }
    finally { setJoiningId("") }
  }

  const filtered = classrooms.filter(c =>
    c.title.toLowerCase().includes(query.toLowerCase()) ||
    String(c.teacher).toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="dash-page">
      <div className="dash-header">
        <div>
          <div className="dash-eyebrow">Browse</div>
          <h1 className="dash-title">All Classrooms</h1>
        </div>
        <div className="dash-actions">
          <div className="search-bar">
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search classrooms…" />
          </div>
          <button className="btn btn-ghost" onClick={() => navigate("student")}>← Back</button>
        </div>
      </div>
      {error && <Banner>{error}</Banner>}
      {loading ? <Spinner /> : filtered.length === 0
        ? <EmptyState title="No Classrooms Found" description="Try a different search term." />
        : (
          <div className="card-grid">
            {filtered.map(c => (
              <article key={c._id} className="s-card">
                <div className="card-eyebrow">Active Classroom</div>
                <div className="card-title">{c.title}</div>
                <div className="card-desc">{c.description || "No description."}</div>
                <div className="card-sub">Teacher: {c.teacher} · {c.studentsCount} students</div>
                <div className="card-footer">
                  <button className="btn btn-primary btn-sm" onClick={() => join(c)} disabled={joiningId === c._id}>
                    {joiningId === c._id ? "Joining…" : "Join"}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate(`student/classrooms/${c._id}`)}>View →</button>
                </div>
              </article>
            ))}
          </div>
        )}
    </div>
  )
}

// ── TEACHER DASHBOARD ──
const TeacherDashboard = ({ onUnauthorized, onForbidden }) => {
  const [classrooms, setClassrooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({ title: "", description: "" })
  const [createLoading, setCreateLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const d = await request("/api/classrooms/teacher")
      setClassrooms((Array.isArray(d) ? d : d?.classrooms || []).map(normalizeClassroom))
    } catch (err) {
      if (err.status === 401) return onUnauthorized(err.message)
      setError(err.message || "Failed to load classrooms")
    } finally { setLoading(false) }
  }, [onUnauthorized, onForbidden])

  useEffect(() => { void load() }, [load])

  const handleCreate = async e => {
    e.preventDefault(); setCreateLoading(true)
    try {
      await request("/api/classrooms", { method: "POST", body: createForm })
      setCreateOpen(false); setCreateForm({ title: "", description: "" }); await load()
    } catch (err) { setError(err.message || "Creation failed") }
    finally { setCreateLoading(false) }
  }

  return (
    <div className="dash-page">
      <div className="dash-header">
        <div>
          <div className="dash-eyebrow">02 — Teacher</div>
          <h1 className="dash-title">Manage Classrooms</h1>
          <p className="dash-desc">Create classrooms, post assignments, and provide AI-assisted feedback.</p>
        </div>
        <div className="dash-actions">
          <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>+ Create Classroom</button>
        </div>
      </div>
      {error && <Banner onClose={() => setError("")}>{error}</Banner>}
      {loading ? <Spinner /> : classrooms.length === 0
        ? <EmptyState title="No Classrooms Yet" description="Create your first classroom to get started." actionLabel="Create Classroom" onAction={() => setCreateOpen(true)} />
        : (
          <div className="card-grid">
            {classrooms.map(c => (
              <article key={c._id} className="s-card">
                <div className="card-eyebrow">Your Classroom</div>
                <div className="card-title">{c.title}</div>
                <div className="card-desc">{c.description || "No description."}</div>
                <div className="card-sub">Code: {c.classCode} · {c.studentsCount} students</div>
                <div className="card-footer">
                  <button className="btn btn-primary btn-sm" onClick={() => navigate(`teacher/classrooms/${c._id}`)}>Manage →</button>
                </div>
              </article>
            ))}
          </div>
        )}
      <Modal title="Create Classroom" open={createOpen} onClose={() => setCreateOpen(false)}>
        <form className="form-grid" onSubmit={handleCreate}>
          <div className="field">
            <label className="field-label">Title</label>
            <input required value={createForm.title} onChange={e => setCreateForm({ ...createForm, title: e.target.value })} />
          </div>
          <div className="field">
            <label className="field-label">Description (Optional)</label>
            <textarea value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={createLoading}>{createLoading ? "Creating…" : "Create"}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// ── TEACHER CLASSROOM DETAIL ──
const TeacherClassroomDetail = ({ classroomId, onUnauthorized, onForbidden }) => {
  const [classroom, setClassroom] = useState(null)
  const [assignments, setAssignments] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  
  // Assignment creation
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignForm, setAssignForm] = useState({ title: "", description: "", dueDate: "" })
  const [assignFile, setAssignFile] = useState(null)
  const [assignLoading, setAssignLoading] = useState(false)
  
  // Feedback flow
  const [activeTab, setActiveTab] = useState("assignments") // "assignments" | "students"
  const [evalOpen, setEvalOpen] = useState(false)
  const [evalTarget, setEvalTarget] = useState(null) // { student, assignment, submission }
  const [evalLoading, setEvalLoading] = useState(false)
  const [evalText, setEvalText] = useState("")
  const [evalHistory, setEvalHistory] = useState([])
  
  // Submissions map: assignmentId -> array of submissions
  const [submissions, setSubmissions] = useState({})

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const [cListData, aData, studentsData] = await Promise.all([
        request(`/api/classrooms/teacher`),
        request(`/api/assignments/classroom/${classroomId}`),
        request(`/api/classrooms/${classroomId}/students`).catch(() => ({ students: [] }))
      ])
      
      const teacherClassrooms = Array.isArray(cListData) ? cListData : cListData?.classrooms || []
      const foundClassroom = teacherClassrooms.find(x => x._id === classroomId) || {}
      setClassroom(normalizeClassroom(foundClassroom))
      
      setStudents(Array.isArray(studentsData?.students) ? studentsData.students : [])
      
      const aItems = (Array.isArray(aData) ? aData : aData?.assignments || []).map(normalizeAssignment)
      setAssignments(aItems)
      
      // Load submissions for all assignments
      const subMap = {}
      await Promise.all(aItems.map(async a => {
        try {
          const sData = await request(`/api/submissions/${a._id}/all`)
          subMap[a._id] = sData?.submissions || []
        } catch {}
      }))
      setSubmissions(subMap)
      
    } catch (err) {
      if (err.status === 401) return onUnauthorized(err.message)
      setError(err.message || "Failed to load")
    } finally { setLoading(false) }
  }, [classroomId, onUnauthorized, onForbidden])

  useEffect(() => { void load() }, [load])

  const handleCreateAssignment = async e => {
    e.preventDefault(); if (!assignFile) return
    setAssignLoading(true); setError("")
    try {
      const fd = new FormData()
      fd.append("title", assignForm.title)
      fd.append("description", assignForm.description)
      if (assignForm.dueDate) fd.append("dueDate", new Date(assignForm.dueDate).toISOString())
      fd.append("file", assignFile)
      
      await request(`/api/assignments/classroom/${classroomId}`, { method: "POST", multipart: true, body: fd })
      setAssignOpen(false); setAssignForm({ title: "", description: "", dueDate: "" }); setAssignFile(null)
      await load()
    } catch (err) { setError(err.message || "Failed to create assignment") }
    finally { setAssignLoading(false) }
  }

  const openEvaluation = async (student, assignment) => {
    const sub = submissions[assignment._id]?.find(s => s.student?._id === student._id || s.student === student._id)
    if (!sub) return alert("Student has not submitted an answer yet.")
    
    setEvalTarget({ student, assignment, submission: sub })
    setEvalText("")
    setEvalOpen(true)
    
    // Load history
    try {
      const hData = await request(`/api/feedback/${classroomId}/students/${student._id}`)
      setEvalHistory(Array.isArray(hData?.feedback) ? hData.feedback : [])
    } catch (err) { console.error(err) }
  }

  const runAIAnalysis = async () => {
    if (!evalTarget) return
    setEvalLoading(true)
    try {
      const { assignment, student } = evalTarget
      const res = await request(`/api/feedback/${classroomId}/assignments/${assignment._id}/students/${student._id}/analyze`, { method: "POST" })
      setEvalText(res.feedbackText || "")
    } catch (err) {
      alert(err.message || "Analysis failed")
    } finally { setEvalLoading(false) }
  }

  const saveFeedback = async () => {
    if (!evalTarget || !evalText.trim()) return
    try {
      const { assignment, student, submission } = evalTarget
      await request(`/api/feedback/${classroomId}/assignments/${assignment._id}/students/${student._id}`, {
        method: "POST",
        body: {
          feedbackText: evalText,
          submissionFileUrl: submission.file?.url || submission.fileUrl,
          submissionFileName: submission.file?.originalName || submission.fileName,
        }
      })
      alert("Feedback saved and sent to student!")
      setEvalOpen(false)
      await load() // refresh to update submission status to reviewed
    } catch (err) {
      alert(err.message || "Failed to save feedback")
    }
  }

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="dash-eyebrow">Teacher — Classroom</div>
          <h1 className="dash-title">{classroom?.title || "…"}</h1>
          <p className="dash-desc">Code: {classroom?.classCode || "…"} · {students.length} students enrolled</p>
        </div>
        <div className="dash-actions">
          <button className="btn btn-ghost" onClick={() => navigate("teacher")}>← Back</button>
          <button className="btn btn-primary" onClick={() => setAssignOpen(true)}>+ New Assignment</button>
        </div>
      </div>
      
      {error && <Banner onClose={() => setError("")}>{error}</Banner>}
      {loading ? <Spinner /> : (
        <>
          <div className="tab-row">
            <button className={`tab-btn ${activeTab === "assignments" ? "active" : ""}`} onClick={() => setActiveTab("assignments")}>Assignments</button>
            <button className={`tab-btn ${activeTab === "students" ? "active" : ""}`} onClick={() => setActiveTab("students")}>Students ({students.length})</button>
          </div>

          {activeTab === "assignments" && (
            assignments.length === 0
              ? <EmptyState title="No Assignments" description="Create an assignment to request submissions." actionLabel="New Assignment" onAction={() => setAssignOpen(true)} />
              : assignments.map(a => {
                const subs = submissions[a._id] || []
                return (
                  <div key={a._id} className="assignment-row" style={{ display: "block" }}>
                    <div style={{ marginBottom: 16 }}>
                      <div className="assignment-row-title">{a.title}</div>
                      <div className="assignment-row-desc">{a.description}</div>
                      <div className="assignment-row-meta">
                        {a.dueDate && <span className="s-chip">Due {new Date(a.dueDate).toLocaleDateString()}</span>}
                        <span className="s-chip">{subs.length} / {students.length} Submitted</span>
                        {a.attachmentUrl && (
                          <a className="btn btn-ghost btn-sm" href={a.attachmentUrl} target="_blank" rel="noreferrer">View Assignment PDF ↗</a>
                        )}
                      </div>
                    </div>
                    {subs.length > 0 && (
                      <div style={{ paddingLeft: 16, borderLeft: "2px solid #ccc" }}>
                        <div className="section-label">Submissions</div>
                        {subs.map(s => (
                          <div key={s._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, fontSize: "0.85rem" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <strong>{s.student?.name || "Student"}</strong>
                              <span className={s.status === "reviewed" ? "reviewed-badge" : "submitted-badge"}>
                                {s.status === "reviewed" ? "Reviewed" : "Submitted"}
                              </span>
                            </div>
                            <div style={{ display: "flex", gap: 8 }}>
                              {s.file?.url && (
                                <a className="btn btn-ghost btn-sm" href={s.file.url} target="_blank" rel="noreferrer">
                                  View PDF
                                </a>
                              )}
                              <button className="btn btn-accent btn-sm" onClick={() => openEvaluation(s.student, a)}>
                                AI Checking / Evaluate
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })
          )}

          {activeTab === "students" && (
            <div style={{ borderTop: "2px solid #000" }}>
              {students.length === 0 ? <EmptyState title="No Students" description="Give your students the class code to join." /> : null}
              {students.map(s => (
                <div key={s._id} className="student-row" style={{ padding: "16px 24px" }}>
                  <div>
                    <div className="student-name">{s.name}</div>
                    <div className="student-email">{s.email}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Assignment Modal */}
      <Modal title="Create Assignment" open={assignOpen} onClose={() => setAssignOpen(false)}>
        <form className="form-grid" onSubmit={handleCreateAssignment}>
          <div className="field">
            <label className="field-label">Title</label>
            <input required value={assignForm.title} onChange={e => setAssignForm({ ...assignForm, title: e.target.value })} />
          </div>
          <div className="field">
            <label className="field-label">Description</label>
            <textarea value={assignForm.description} onChange={e => setAssignForm({ ...assignForm, description: e.target.value })} />
          </div>
          <div className="field">
            <label className="field-label">Due Date (Optional)</label>
            <input type="datetime-local" value={assignForm.dueDate} onChange={e => setAssignForm({ ...assignForm, dueDate: e.target.value })} />
          </div>
          <div className="field">
            <label className="field-label">Assignment Document (PDF)</label>
            <input required type="file" accept=".pdf,application/pdf" onChange={e => setAssignFile(e.target.files?.[0] || null)} />
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={assignLoading || !assignFile}>{assignLoading ? "Creating…" : "Create Assignment"}</button>
          </div>
        </form>
      </Modal>

      {/* Evaluation Modal */}
      <Modal title={`Evaluate: ${evalTarget?.student?.name}`} open={evalOpen} onClose={() => setEvalOpen(false)}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, height: "60vh" }}>
          
          <div style={{ display: "flex", flexDirection: "column", borderRight: "2px solid #000", paddingRight: 24 }}>
            <div className="section-label">Submission Document</div>
            {evalTarget?.submission?.file?.url || evalTarget?.submission?.fileUrl ? (
              <iframe 
                src={evalTarget?.submission?.file?.url || evalTarget?.submission?.fileUrl} 
                title="Student Submission"
                style={{ flex: 1, width: "100%", border: "2px solid #000", marginTop: 8 }}
              />
            ) : (
              <div className="empty-state">No PDF uploaded.</div>
            )}
            <div style={{ marginTop: 16 }}>
              <a className="btn btn-ghost btn-sm" href={evalTarget?.submission?.file?.url || evalTarget?.submission?.fileUrl} target="_blank" rel="noreferrer">
                Open PDF in new tab ↗
              </a>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", paddingRight: 8 }}>
            <div className="info-box" style={{ background: "#fff", border: "2px solid #000", borderLeft: "4px solid #ff3000" }}>
              <strong>Assignment Context:</strong> {evalTarget?.assignment?.title}
              <br />
              {evalTarget?.assignment?.attachmentUrl && (
                <a href={evalTarget?.assignment?.attachmentUrl} target="_blank" rel="noreferrer" style={{ fontSize: "0.75rem" }}>
                  View Assignment PDF ↗
                </a>
              )}
            </div>
            
            <div className="field" style={{ flex: 1 }}>
              <label className="field-label" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span>Teacher Feedback</span>
                <button className="btn btn-accent btn-sm" onClick={runAIAnalysis} disabled={evalLoading}>
                  {evalLoading ? "Analyzing..." : "Auto-Check with AI"}
                </button>
              </label>
              <p style={{ fontSize: "0.75rem", color: "#666", marginTop: "-8px", marginBottom: "8px" }}>
                You can manually write feedback, or click "Auto-Check with AI" to let the system compare the answer key and submission.
              </p>
              <textarea 
                value={evalText} 
                onChange={e => setEvalText(e.target.value)} 
                placeholder="Write feedback here or generate with AI..."
                style={{ flex: 1, minHeight: 200, border: "2px solid #000", padding: 12 }}
              />
            </div>
            
            <div className="form-actions" style={{ marginTop: "auto" }}>
              <button className="btn btn-primary" onClick={saveFeedback} disabled={!evalText.trim()} style={{ width: "100%" }}>
                Save & Send to Student
              </button>
            </div>

            {evalHistory.length > 0 && (
              <div style={{ marginTop: 24, borderTop: "2px solid #eee", paddingTop: 24 }}>
                <div className="section-label">Previous Feedback</div>
                {evalHistory.map(h => (
                  <div key={h._id} style={{ fontSize: "0.8rem", marginBottom: 16, paddingBottom: 16, borderBottom: "1px solid #eee" }}>
                    <div style={{ color: "#888", marginBottom: 4 }}>{new Date(h.createdAt).toLocaleDateString()}</div>
                    <div style={{ whiteSpace: "pre-wrap" }}>{h.feedbackText}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ── MAIN APP SHELL ──
const App = () => {
  const [auth, setAuth] = useState(getAuth)
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  const [appMessage, setAppMessage] = useState("")

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener("hashchange", sync)
    if (!window.location.hash) navigate("login")
    return () => window.removeEventListener("hashchange", sync)
  }, [])

  const signedIn = Boolean(auth.token)
  const dashboardRoute = routeForRole(auth.role)

  useEffect(() => {
    const protectedRoutes = ["student", "teacher", "classrooms", "not-allowed"]
    if (!signedIn && protectedRoutes.includes(route)) return navigate("login")
    if (signedIn && ["login", "register", ""].includes(route)) return navigate(dashboardRoute)
  }, [auth.role, dashboardRoute, route, signedIn])

  const handleAuthSuccess = useCallback(payload => {
    const next = readAuthPayload(payload)
    persistAuth(next); setAuth(next); setAppMessage(""); navigate(routeForRole(next.role))
  }, [])

  const handleUnauthorized = useCallback(msg => {
    clearAuth(); setAuth({ token: "", role: "" }); setAppMessage(msg || "Session expired."); navigate("login")
  }, [])

  const handleForbidden = useCallback(msg => {
    setAppMessage(msg || "Not allowed"); navigate("not-allowed")
  }, [])

  const logout = useCallback(() => {
    clearAuth(); setAuth({ token: "", role: "" }); setAppMessage(""); navigate("login")
  }, [])

  const view = useMemo(() => {
    if (!signedIn) {
      if (route === "register") return <RegisterPage onSuccess={handleAuthSuccess} />
      if (route === "not-allowed") return <NotAllowedPage onBack={() => navigate("login")} message={appMessage} />
      return <LoginPage onSuccess={handleAuthSuccess} />
    }
    if (route.startsWith("teacher/classrooms/")) return <TeacherClassroomDetail classroomId={route.replace("teacher/classrooms/", "")} onUnauthorized={handleUnauthorized} onForbidden={handleForbidden} />
    if (route.startsWith("student/classrooms/")) return <StudentClassroomDetail classroomId={route.replace("student/classrooms/", "")} onUnauthorized={handleUnauthorized} onForbidden={handleForbidden} />
    if (route === "classrooms") return <AllClassroomsPage onUnauthorized={handleUnauthorized} onForbidden={handleForbidden} />
    if (route === "not-allowed") return <NotAllowedPage onBack={() => navigate(dashboardRoute)} message={appMessage} />
    if (auth.role === "teacher") return <TeacherDashboard onUnauthorized={handleUnauthorized} onForbidden={handleForbidden} />
    if (auth.role === "student") return <StudentDashboard onUnauthorized={handleUnauthorized} onForbidden={handleForbidden} />
    return <NotAllowedPage onBack={logout} message="Role dashboard not found." />
  }, [appMessage, auth.role, dashboardRoute, handleAuthSuccess, handleForbidden, handleUnauthorized, logout, route, signedIn])

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <a href="#" className="topbar-logo" onClick={e => { e.preventDefault(); signedIn ? navigate(dashboardRoute) : navigate("login") }}>Scholar<span>.</span>AI</a>
        </div>
        <div className="topbar-actions">
          {signedIn ? (
            <>
              <span className="role-pill">{auth.role}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate(dashboardRoute)}>Dashboard</button>
              <button className="btn btn-primary btn-sm" onClick={logout}>Log Out</button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate("login")}>Login</button>
              <button className="btn btn-primary btn-sm" onClick={() => navigate("register")}>Register</button>
            </>
          )}
        </div>
      </header>
      {appMessage && <Banner type="info" onClose={() => setAppMessage("")}>{appMessage}</Banner>}
      <main className="page">{view}</main>
    </div>
  )
}

export default App
