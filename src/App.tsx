import { lazy, Suspense, useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import {
  BriefcaseBusiness, CheckCircle2, ChevronDown, ChevronRight, ChevronUp, CircleUserRound, ClipboardCheck,
  Download, FileText, LayoutDashboard, Lightbulb, Menu, MessageSquareText, Pencil,
  Plus, Settings, Target, Trash2, TrendingUp, X,
} from 'lucide-react'
import {
  assessCareerFit, assessSkills, CAREER_ROLES, createRoadmapTask,
  deleteMilestone, deleteOpportunity, migrateLegacyTaskMilestones, milestonesFromLegacyTasks,
  normalizeCareerProfile, normalizeMilestones, normalizeOpportunities, normalizeSkills,
  profileCompletion, reorderMilestone, toggleRoadmapTask, updateMilestone, updateOpportunity, updateRoadmapTask,
  validateMilestone,
  type CareerProfile, type CareerProject, type Certification, type EducationRecord,
  type Milestone,
  type Importance, type Opportunity, type OpportunityRequirement, type Skill, type Task,
  type WorkRecord,
} from './domain'
import {
  clearResumeDocuments, deleteResumeDocument, downloadResumeDocument,
  listResumeDocuments, saveResumeDocument, validateResumeFile, type ResumeDocument,
} from './resumeStorage'
import './App.css'

const DashboardSkillChart = lazy(() => import('./components/DashboardSkillChart'))

const demoSkills: Skill[] = [
  { name: 'Product strategy', level: 72, target: 90 },
  { name: 'User research', level: 58, target: 85 },
  { name: 'Data analysis', level: 64, target: 80 },
  { name: 'SQL', level: 35, target: 75 },
  { name: 'Stakeholder management', level: 68, target: 85 },
  { name: 'Roadmapping', level: 76, target: 90 },
  { name: 'Experiment design', level: 25, target: 70 },
  { name: 'Requirements analysis', level: 40, target: 75 },
  { name: 'Process mapping', level: 35, target: 70 },
  { name: 'Workflow automation', level: 20, target: 65 },
  { name: 'Operational metrics', level: 30, target: 70 },
]

const demoTasks: Task[] = [
  { id: 1, title: 'Complete a user interview guide', category: 'User research', due: 'This week', done: true, milestone:'This month' },
  { id: 2, title: 'Build a product analytics dashboard', category: 'Portfolio', due: 'Oct 20', done: false, milestone:'This month' },
  { id: 3, title: 'Finish SQL for data analysis course', category: 'Learning', due: 'Oct 27', done: false, milestone:'Next month' },
  { id: 4, title: 'Publish a case study on priority trade-offs', category: 'Portfolio', due: 'Nov 03', done: false, milestone:'Following month' },
]

const demoOpportunities: Opportunity[] = [
  { id: 1, company: 'Northstar Labs', title: 'Product Intern', deadline: 'Oct 18', status: 'Saved', skills: ['Roadmapping', 'Data analysis', 'SQL'], requirements: [{name:'Roadmapping',importance:'Medium'},{name:'Data analysis',importance:'Medium'},{name:'SQL',importance:'Medium'}], description: 'Support product planning and use data to evaluate user problems.', notes: '' },
  { id: 2, company: 'Brightside', title: 'Associate Product Manager', deadline: 'Oct 24', status: 'Applied', skills: ['Product strategy', 'User research', 'Stakeholder management'], requirements: [{name:'Product strategy',importance:'Medium'},{name:'User research',importance:'Medium'},{name:'Stakeholder management',importance:'Medium'}], description: 'Partner with design and engineering to ship customer-focused product improvements.', notes: '' },
  { id: 3, company: 'Kinetiq', title: 'Product Operations Intern', deadline: 'Nov 02', status: 'Researching', skills: ['Process mapping', 'Operational metrics', 'SQL'], requirements: [{name:'Process mapping',importance:'Medium'},{name:'Operational metrics',importance:'Medium'},{name:'SQL',importance:'Medium'}], description: 'Improve product team workflows and establish operational reporting.', notes: '' },
]

const initialProfile: CareerProfile = {
  name: 'Alex Kumar',
  headline: 'Aspiring Product Manager',
  location: 'Pune, India',
  education: 'B.Tech, Computer Science',
  experience: '1 year of internship experience',
  target: 'Product Management',
  educationHistory: [],
  workHistory: [],
  certifications: [],
  projects: [],
  interests: [],
  preferredRoles: ['Product Management'],
}

type OpportunityForm = {
  company: string
  title: string
  description: string
  notes: string
  deadline: string
  status: string
  requirements: OpportunityRequirement[]
}
const emptyOpportunityForm = (): OpportunityForm => ({
  company:'',title:'',description:'',notes:'',deadline:'',status:'Saved',requirements:[],
})

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/profile', label: 'Career Profile', icon: CircleUserRound },
  { to: '/fit', label: 'Career Fit', icon: Target },
  { to: '/skills', label: 'Skill Gap', icon: TrendingUp },
  { to: '/roadmap', label: 'Roadmap', icon: ClipboardCheck },
  { to: '/opportunities', label: 'Opportunities', icon: BriefcaseBusiness },
  { to: '/copilot', label: 'Career Copilot', icon: MessageSquareText },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function reportStorageError(error: unknown) {
  console.error('CareerBridge could not access local data.', error)
  const event = () => window.dispatchEvent(new CustomEvent('careerbridge-storage-error', {
    detail: 'CareerBridge could not read or save local data. Changes may not persist; check browser storage settings.',
  }))
  event()
  window.setTimeout(event, 0)
}

function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      if (!saved) return initial
      const parsed: unknown = JSON.parse(saved)
      if (key === 'careerbridge_profile') return normalizeCareerProfile(parsed) as T
      if (key === 'careerbridge_opportunities') return normalizeOpportunities(parsed) as T
      if (key === 'careerbridge_milestones') return normalizeMilestones(parsed) as T
      if (key === 'careerbridge_skills' && Array.isArray(initial)) {
        const version = Number(localStorage.getItem('careerbridge_skills_version') ?? 0)
        return normalizeSkills(parsed, initial as Skill[], version) as T
      }
      return parsed as T
    } catch (error) {
      reportStorageError(error)
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      if (key === 'careerbridge_skills') localStorage.setItem('careerbridge_skills_version', '2')
    } catch (error) {
      reportStorageError(error)
    }
  }, [key, value])
  return [value, setValue] as const
}

function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [storageError, setStorageError] = useState(() => {
    try {
      localStorage.getItem('careerbridge_profile')
      return ''
    } catch {
      return 'CareerBridge could not read or save local data. Changes may not persist; check browser storage settings.'
    }
  })
  const closeMobileNav = () => setMobileOpen(false)
  useEffect(() => {
    const showStorageError = (event: Event) => setStorageError((event as CustomEvent<string>).detail)
    window.addEventListener('careerbridge-storage-error', showStorageError)
    return () => window.removeEventListener('careerbridge-storage-error', showStorageError)
  }, [])

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">CB</div>
          <div><strong>CareerBridge</strong><span>Personal navigator</span></div>
          <button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18}/></button>
        </div>
        <nav>
          <p className="nav-label">Workspace</p>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={closeMobileNav} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18}/><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-chip"><div className="avatar"><CircleUserRound size={17}/></div><div><strong>Personal workspace</strong><span>Local-only data</span></div></div>
        </div>
      </aside>
      {mobileOpen && <button className="overlay" onClick={() => setMobileOpen(false)} aria-label="Close navigation"/>}
      <main className="main">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button>
          <span className="local-label">Private workspace · stored on this device</span>
        </header>
        {storageError && <div className="storage-error" role="alert">{storageError}</div>}
        <Routes>
          <Route path="/" element={<Dashboard/>}/>
          <Route path="/profile" element={<ProfilePage/>}/>
          <Route path="/fit" element={<FitPage/>}/>
          <Route path="/skills" element={<SkillsPage/>}/>
          <Route path="/roadmap" element={<RoadmapPage/>}/>
          <Route path="/opportunities" element={<OpportunitiesPage/>}/>
          <Route path="/copilot" element={<CopilotPage/>}/>
          <Route path="/settings" element={<SettingsPage/>}/>
        </Routes>
      </main>
    </div>
  )
}

function PageHeader({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="page-header">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>
      {action}
    </div>
  )
}

function Dashboard() {
  const [tasks] = useStoredState('careerbridge_tasks', demoTasks)
  const [opportunities] = useStoredState('careerbridge_opportunities', demoOpportunities)
  const [skills] = useStoredState('careerbridge_skills', demoSkills)
  const [profile] = useStoredState('careerbridge_profile', initialProfile)
  const complete = tasks.filter((task: Task) => task.done).length
  const activeOpportunities = opportunities.filter((opportunity: Opportunity) => opportunity.status !== 'Closed').length
  const appliedCount = opportunities.filter((opportunity: Opportunity) => ['Applied', 'Interviewing'].includes(opportunity.status)).length
  const completionRate = profileCompletion(profile, skills)
  const onTrackCount = skills.filter((skill: Skill) => skill.level >= skill.target).length
  const prioritySkill = skills.filter((skill: Skill) => skill.level < skill.target).sort((a: Skill, b: Skill) => (b.target - b.level) - (a.target - a.level))[0]
  const nextOpportunity = opportunities.find((opportunity: Opportunity) => opportunity.status !== 'Closed')
  return (
    <div className="page">
      <PageHeader eyebrow="Your career workspace" title={`Good morning, ${profile.name.split(' ')[0] || 'there'}`} action={<NavLink className="primary-button" to="/opportunities?add=1"><Plus size={17}/>Add opportunity</NavLink>}/>
      <div className="demo-note"><Lightbulb size={15}/><span><strong>Demonstration workspace</strong> — sample profile and opportunities are included so you can explore before entering your own data.</span></div>
      <div className="metrics-grid">
        <Metric label="Profile completion" value={`${completionRate}%`} detail="Based on saved profile sections" progress={completionRate}/>
        <Metric label="Skills on track" value={`${onTrackCount} / ${skills.length}`} detail={skills.length - onTrackCount ? `${skills.length - onTrackCount} need focus` : 'All tracked skills on target'} progress={skills.length ? onTrackCount / skills.length * 100 : 0}/>
        <Metric label="Roadmap progress" value={`${tasks.length ? Math.round(complete / tasks.length * 100) : 0}%`} detail={`${complete} of ${tasks.length} tasks complete`} progress={tasks.length ? complete / tasks.length * 100 : 0}/>
        <Metric label="Active opportunities" value={String(activeOpportunities)} detail={`${appliedCount} applied or interviewing`} progress={activeOpportunities ? Math.min(100, appliedCount / activeOpportunities * 100) : 0}/>
      </div>
      <div className="dashboard-grid">
        <section className="card chart-card">
          <div className="card-heading"><div><p className="eyebrow">Self-assessed skills</p><h2>Current vs. target proficiency</h2></div><span className="trend">Not a hiring score</span></div>
          {skills.length ? <div className="chart-wrap">
            <Suspense fallback={<p className="empty-state">Loading skill chart…</p>}><DashboardSkillChart skills={skills}/></Suspense>
          </div> : <p className="empty-state">Add skills to your profile to see your proficiency summary.</p>}
        </section>
        <section className="card next-card">
          <div className="card-heading"><div><p className="eyebrow">Recommended next</p><h2>Your focus</h2></div></div>
          <NavLink className="focus-item focus-link" to="/skills"><div className="focus-icon purple"><Target size={19}/></div><div><strong>{prioritySkill ? `Build ${prioritySkill.name}` : skills.length ? 'Skills are on target' : 'Add your first skill'}</strong><p>{prioritySkill ? `${prioritySkill.target - prioritySkill.level} points below your target` : skills.length ? 'Keep your proficiency evidence current' : 'Track current and target proficiency'}</p></div><ChevronRight size={17}/></NavLink>
          {nextOpportunity && <NavLink className="focus-item focus-link" to="/opportunities"><div className="focus-icon teal"><BriefcaseBusiness size={19}/></div><div><strong>Review {nextOpportunity.company}</strong><p>{assessSkills(nextOpportunity.requirements, skills).score === null ? 'Add required skills to assess fit' : `${assessSkills(nextOpportunity.requirements, skills).score}% stated-skill alignment`}</p></div><ChevronRight size={17}/></NavLink>}
          <NavLink className="focus-item focus-link" to="/roadmap"><div className="focus-icon amber"><Lightbulb size={19}/></div><div><strong>{tasks.find((task: Task) => !task.done)?.title ?? 'Plan your next milestone'}</strong><p>Keep your development plan moving</p></div><ChevronRight size={17}/></NavLink>
        </section>
      </div>
      <section className="card table-card">
        <div className="card-heading"><div><p className="eyebrow">This week</p><h2>Priority roadmap tasks</h2></div><NavLink className="text-link" to="/roadmap">View roadmap <ChevronRight size={15}/></NavLink></div>
        <TaskTable/>
      </section>
    </div>
  )
}

function Metric({ label, value, detail, progress }: { label: string; value: string; detail: string; progress: number }) {
  return <section className="metric-card"><p>{label}</p><strong>{value}</strong><div className="progress"><span style={{ width: `${progress}%` }}/></div><small>{detail}</small></section>
}

function TaskTable() {
  const [tasks, setTasks] = useStoredState<Task[]>('careerbridge_tasks', demoTasks)
  const toggle = (id: number) => setTasks(tasks.map(task => task.id === id ? { ...task, done: !task.done } : task))
  if (!tasks.length) return <p className="empty-state">No roadmap tasks yet. Add a task on the Roadmap page to see it here.</p>
  return <div className="task-list">{tasks.map(task => (
    <div className="task-row" key={task.id}>
      <button className={`check ${task.done ? 'checked' : ''}`} onClick={() => toggle(task.id)} aria-label={`Mark ${task.title} ${task.done ? 'incomplete' : 'complete'}`}>{task.done && <CheckCircle2 size={18}/>}</button>
      <div><strong className={task.done ? 'done' : ''}>{task.title}</strong><span>{task.category}</span></div><span className="due">{task.due}</span>
    </div>
  ))}</div>
}

function ProfilePage() {
  const [profile, setProfile] = useStoredState('careerbridge_profile', initialProfile)
  const [skills, setSkills] = useStoredState<Skill[]>('careerbridge_skills', demoSkills)
  const [editing, setEditing] = useState(false)
  const update = (key: keyof CareerProfile, value: string) => setProfile(current => ({ ...current, [key]: value }))
  const completion = profileCompletion(profile, skills)
  const initials = profile.name.split(/\s+/).filter(Boolean).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  const updateEducation = (id: string, key: keyof EducationRecord, value: string) => setProfile(current => ({ ...current, educationHistory: current.educationHistory.map(item => item.id === id ? { ...item, [key]: value } : item) }))
  const updateWork = (id: string, key: keyof WorkRecord, value: string) => setProfile(current => ({ ...current, workHistory: current.workHistory.map(item => item.id === id ? { ...item, [key]: value } : item) }))
  const updateCertification = (id: string, key: keyof Certification, value: string) => setProfile(current => ({ ...current, certifications: current.certifications.map(item => item.id === id ? { ...item, [key]: value } : item) }))
  const updateProject = (id: string, key: keyof CareerProject, value: string) => setProfile(current => ({ ...current, projects: current.projects.map(item => item.id === id ? { ...item, [key]: value } : item) }))
  const togglePreferredRole = (role: string) => setProfile(current => {
    const preferredRoles = current.preferredRoles.includes(role)
      ? current.preferredRoles.filter(item => item !== role)
      : [...current.preferredRoles, role]
    return { ...current, preferredRoles, target: preferredRoles.includes(current.target) ? current.target : preferredRoles[0] ?? 'Product Management' }
  })
  return <div className="page">
    <PageHeader eyebrow="Personal foundation" title="Career profile" action={<button className="secondary-button" onClick={() => setEditing(!editing)}>{editing ? 'Save profile' : 'Edit profile'}</button>}/>
    <div className="demo-note"><Lightbulb size={15}/><span>Demonstration profile — edit these fields to create your own working profile.</span></div>
    <div className="profile-layout">
      <section className="card profile-summary">
        <div className="profile-avatar">{initials || '?'}</div><h2>{profile.name || 'Your name'}</h2><p>{profile.headline || 'Add a professional headline'}</p><span>{profile.location || 'Add your location'}</span>
        <div className="completion-ring" style={{ background: `conic-gradient(#6268d2 ${completion}%, #eef0fb 0)` }}><strong>{completion}%</strong><small>Profile complete</small></div>
      </section>
      <div className="profile-sections">
        <section className="card profile-form">
          <h2>Professional details</h2>
          {([
            ['name','Full name'], ['headline','Professional headline'], ['location','Location'], ['education','Legacy education summary'],
            ['experience','Legacy experience summary'],
          ] as [keyof CareerProfile,string][]).map(([key,label]) => <label key={key}>{label}{editing
            ? <input value={String(profile[key])} onChange={e => update(key,e.target.value)}/>
            : <div className="field-value">{String(profile[key]) || '—'}</div>}</label>)}
        </section>
        <RecordEditor title="Education history" items={profile.educationHistory} editing={editing} emptyText="No education history added." fields={[
          {key:'qualification',label:'Qualification'}, {key:'field',label:'Field of study'}, {key:'institution',label:'Institution'},
          {key:'startDate',label:'Start date',type:'month'}, {key:'endDate',label:'End date',type:'month'}, {key:'details',label:'Details',multiline:true},
        ]} onAdd={()=>setProfile(current=>({...current,educationHistory:[...current.educationHistory,{id:crypto.randomUUID(),institution:'',qualification:'',field:'',startDate:'',endDate:'',details:''}]}))} onChange={updateEducation} onDelete={id=>setProfile(current=>({...current,educationHistory:current.educationHistory.filter(item=>item.id!==id)}))}/>
        <RecordEditor title="Work experience" items={profile.workHistory} editing={editing} emptyText="No work experience added." fields={[
          {key:'jobTitle',label:'Job title'}, {key:'company',label:'Company'}, {key:'startDate',label:'Start date',type:'month'},
          {key:'endDate',label:'End date',type:'month'}, {key:'responsibilities',label:'Responsibilities',multiline:true},
        ]} onAdd={()=>setProfile(current=>({...current,workHistory:[...current.workHistory,{id:crypto.randomUUID(),jobTitle:'',company:'',startDate:'',endDate:'',responsibilities:''}]}))} onChange={updateWork} onDelete={id=>setProfile(current=>({...current,workHistory:current.workHistory.filter(item=>item.id!==id)}))}/>
        <SkillsEditor skills={skills} updateSkills={setSkills} editing={editing}/>
        <RecordEditor title="Certifications" items={profile.certifications} editing={editing} emptyText="No certifications added." fields={[
          {key:'name',label:'Certification'}, {key:'issuer',label:'Issuing organization'}, {key:'issueDate',label:'Issue date',type:'month'}, {key:'expiryDate',label:'Expiry date',type:'month'},
        ]} onAdd={()=>setProfile(current=>({...current,certifications:[...current.certifications,{id:crypto.randomUUID(),name:'',issuer:'',issueDate:'',expiryDate:''}]}))} onChange={updateCertification} onDelete={id=>setProfile(current=>({...current,certifications:current.certifications.filter(item=>item.id!==id)}))}/>
        <RecordEditor title="Projects" items={profile.projects} editing={editing} emptyText="No projects added." fields={[
          {key:'name',label:'Project name'}, {key:'link',label:'Project link',type:'url'}, {key:'skills',label:'Skills used'}, {key:'description',label:'Description',multiline:true},
        ]} onAdd={()=>setProfile(current=>({...current,projects:[...current.projects,{id:crypto.randomUUID(),name:'',description:'',link:'',skills:''}]}))} onChange={updateProject} onDelete={id=>setProfile(current=>({...current,projects:current.projects.filter(item=>item.id!==id)}))}/>
        <section className="card profile-form">
          <h2>Career interests and preferred roles</h2>
          <label>Career interests (comma-separated){editing
            ? <input value={profile.interests.join(', ')} onChange={e=>setProfile(current=>({...current,interests:e.target.value.split(',').map(value=>value.trim()).filter(Boolean)}))}/>
            : <div className="field-value">{profile.interests.join(', ') || 'Not set'}</div>}</label>
          <div className="role-options">{Object.keys(CAREER_ROLES).map(role=><label key={role}><input type="checkbox" checked={profile.preferredRoles.includes(role)} disabled={!editing} onChange={()=>togglePreferredRole(role)}/>{role}</label>)}</div>
          {!profile.preferredRoles.length&&<p className="empty-state">Choose at least one target role while editing.</p>}
        </section>
        <ResumeManager/>
      </div>
    </div>
  </div>
}

type RecordField<T> = { key: keyof T; label: string; type?: string; multiline?: boolean }
function RecordEditor<T extends { id: string }>({ title, items, fields, editing, emptyText, onAdd, onChange, onDelete }: {
  title: string
  items: T[]
  fields: RecordField<T>[]
  editing: boolean
  emptyText: string
  onAdd: () => void
  onChange: (id: string, key: keyof T, value: string) => void
  onDelete: (id: string) => void
}) {
  return <section className="card profile-record-section">
    <div className="card-heading"><h2>{title}</h2>{editing&&<button className="secondary-button" onClick={onAdd}><Plus size={15}/>Add</button>}</div>
    {items.length ? items.map(item=><div className="record-fields" key={item.id}>
      {fields.map(field=><label key={String(field.key)}>{field.label}{editing
        ? field.multiline
          ? <textarea value={String(item[field.key] ?? '')} onChange={e=>onChange(item.id,field.key,e.target.value)}/>
          : <input type={field.type??'text'} value={String(item[field.key]??'')} onChange={e=>onChange(item.id,field.key,e.target.value)}/>
        : <div className="field-value">{String(item[field.key]??'')||'—'}</div>}</label>)}
      {editing&&<button className="icon-button remove-record" aria-label={`Remove ${title} record`} onClick={()=>onDelete(item.id)}><Trash2 size={15}/></button>}
    </div>) : <p className="empty-state">{emptyText}</p>}
  </section>
}

function SkillsEditor({ skills, updateSkills, editing }: { skills: Skill[]; updateSkills: (value: Skill[] | ((current: Skill[]) => Skill[])) => void; editing: boolean }) {
  const [name,setName] = useState('')
  const [error,setError] = useState('')
  const add = () => {
    const clean = name.trim()
    if (!clean) { setError('Enter a skill name.'); return }
    if (skills.some(skill=>skill.name.toLowerCase()===clean.toLowerCase())) { setError('That skill is already in your profile.'); return }
    updateSkills([...skills,{name:clean,level:0,target:70}])
    setName('')
    setError('')
  }
  const change = (skillName:string,key:'level'|'target',value:number) => updateSkills(skills.map(skill=>skill.name===skillName?{...skill,[key]:value}:skill))
  return <section className="card skills-editor">
    <div className="card-heading"><div><p className="eyebrow">Profile skills</p><h2>Skills and proficiency</h2></div>{editing&&<div className="add-skill"><input aria-label="New skill name" value={name} onChange={e=>setName(e.target.value)} placeholder="Add a skill"/><button className="secondary-button" onClick={add}><Plus size={15}/>Add</button></div>}</div>
    {error&&<p className="form-error" role="alert">{error}</p>}
    {skills.length ? skills.map(skill=><div className="profile-skill-row" key={skill.name}>
      <strong>{skill.name}</strong>
      <label>Current <span>{skill.level}/100</span><input type="range" min="0" max="100" value={skill.level} disabled={!editing} onChange={e=>change(skill.name,'level',Number(e.target.value))}/></label>
      <label>Target <span>{skill.target}/100</span><input type="range" min="0" max="100" value={skill.target} disabled={!editing} onChange={e=>change(skill.name,'target',Number(e.target.value))}/></label>
      {editing&&<button className="icon-button" aria-label={`Remove ${skill.name}`} onClick={()=>updateSkills(skills.filter(item=>item.name!==skill.name))}><Trash2 size={15}/></button>}
    </div>) : <p className="empty-state">Add skills and set your current and target levels.</p>}
  </section>
}

function ResumeManager() {
  const [documents,setDocuments] = useState<ResumeDocument[]>([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  const refresh = async () => {
    try {
      setDocuments(await listResumeDocuments())
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Resume documents could not be loaded.')
    }
  }
  useEffect(()=>{
    let active=true
    void listResumeDocuments().then(items=>{
      if(active)setDocuments(items)
    }).catch(reason=>{
      if(active)setError(reason instanceof Error?reason.message:'Resume documents could not be loaded.')
    }).finally(()=>{
      if(active)setLoading(false)
    })
    return ()=>{active=false}
  },[])
  const upload = async (event:React.ChangeEvent<HTMLInputElement>) => {
    const files=Array.from(event.target.files??[])
    event.target.value=''
    if(!files.length)return
    try {
      const invalid=files.map(file=>validateResumeFile(file)).find(Boolean)
      if(invalid)throw new Error(invalid)
      await Promise.all(files.map(saveResumeDocument))
      setMessage(`${files.length} resume document${files.length===1?'':'s'} saved locally.`)
      await refresh()
    } catch(reason) {
      await refresh()
      setError(reason instanceof Error?reason.message:'Resume upload failed.')
    }
  }
  const download = async (resume:ResumeDocument) => {
    try {
      const stored=await downloadResumeDocument(resume.id)
      const url=URL.createObjectURL(stored.blob)
      const anchor=document.createElement('a')
      anchor.href=url
      anchor.download=stored.name
      anchor.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
    } catch(reason) {
      setError(reason instanceof Error?reason.message:'Resume download failed.')
    }
  }
  const remove = async (document:ResumeDocument) => {
    if(!window.confirm(`Delete ${document.name} from this browser?`))return
    try {
      await deleteResumeDocument(document.id)
      setDocuments(current=>current.filter(item=>item.id!==document.id))
      setMessage('Resume document deleted.')
    } catch(reason) {
      setError(reason instanceof Error?reason.message:'Resume deletion failed.')
    }
  }
  return <section className="card resume-card">
    <div className="card-heading"><div><p className="eyebrow">Optional document management</p><h2>Resume documents</h2></div><label className="primary-button resume-upload"><Plus size={15}/>Upload resume<input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple onChange={upload}/></label></div>
    <p className="assessment-note">Files are stored in this browser’s IndexedDB. CareerBridge does not extract or parse resume content.</p>
    {error&&<p className="form-error" role="alert">{error}</p>}{message&&<p className="settings-message" role="status">{message}</p>}
    {loading?<p className="empty-state">Loading resume documents…</p>:documents.length?documents.map(document=><div className="resume-row" key={document.id}><FileText size={18}/><div><strong>{document.name}</strong><span>{formatBytes(document.size)} · Added {new Date(document.uploadedAt).toLocaleDateString()}</span></div><button className="text-action" onClick={()=>void download(document)}>Download</button><button className="icon-button" aria-label={`Delete ${document.name}`} onClick={()=>void remove(document)}><Trash2 size={15}/></button></div>):<p className="empty-state">No resume documents stored.</p>}
  </section>
}

function formatBytes(bytes:number) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes/1024)} KB` : `${(bytes/(1024*1024)).toFixed(1)} MB`
}

function FitPage() {
  const [profile, setProfile] = useStoredState('careerbridge_profile', initialProfile)
  const [skills] = useStoredState('careerbridge_skills', demoSkills)
  const [tasks,setTasks] = useStoredState<Task[]>('careerbridge_tasks',demoTasks)
  const [milestones] = useStoredState<Milestone[]>('careerbridge_milestones',milestonesFromLegacyTasks(tasks))
  const [message,setMessage] = useState('')
  const career = CAREER_ROLES[profile.target] ? profile.target : 'Product Management'
  const assessment = assessCareerFit(career,skills)
  const setCareer = (role:string) => setProfile(current=>({...current,target:role,preferredRoles:current.preferredRoles.includes(role)?current.preferredRoles:[...current.preferredRoles,role]}))
  const addToRoadmap = (skill:string) => {
    const title=`Develop ${skill} for ${career}`
    if(tasks.some(task=>task.title===title&&!task.done)){setMessage(`A task for ${skill} is already on your roadmap.`);return}
    const milestone=milestones.find(item=>item.name==='This month')
    setTasks(createRoadmapTask(tasks,{title,category:'Skill development',due:'Unscheduled',milestone:milestone?.name,milestoneId:milestone?.id}))
    setMessage(`Added ${skill} to your roadmap.`)
  }
  return <div className="page">
    <PageHeader eyebrow="Evidence-based assessment" title="Career fit analysis"/>
    <div className="fit-controls"><label>Target career role<select value={career} onChange={e => setCareer(e.target.value)}>{Object.keys(CAREER_ROLES).map(role => <option key={role}>{role}</option>)}</select></label><span>Importance-weighted skill alignment · v2</span></div>
    <div className="fit-layout">
      <section className="card score-card"><p className="eyebrow">Stated-skill alignment</p><div className="score-ring" style={{ '--score': `${assessment.score}%` } as React.CSSProperties}><strong>{assessment.score}%</strong></div><p className="assessment-copy">Weighted average of your self-assessed proficiency (0–100) across {assessment.requirements.length} competencies. Importance weights: High 3, Medium 2, Low 1. Missing skills count as 0. This is not a hiring probability.</p></section>
      <section className="card fit-breakdown"><h2>Matched skills</h2>{assessment.matched.length?assessment.matched.map(item=><FitRequirement key={item.name} item={item}/>):<p className="empty-state">No tracked skills currently meet their role benchmark.</p>}</section>
      <section className="card fit-breakdown"><h2>Needs development or missing</h2>{[...assessment.developing,...assessment.missing].length?[...assessment.developing,...assessment.missing].map(item=><FitRequirement key={item.name} item={item}/>):<p className="empty-state">All listed competencies meet their role benchmarks.</p>}</section>
    </div>
    <section className="card recommended-steps"><div className="card-heading"><div><p className="eyebrow">Prioritized by role importance and proficiency gap</p><h2>Recommended next steps</h2></div></div>
      {assessment.nextSteps.length?assessment.nextSteps.slice(0,3).map((item,index)=><div className="next-step-row" key={item.name}><span className="step-number">{index+1}</span><div><strong>Develop {item.name}</strong><p>{item.importance} importance · {item.level}/100 current · {item.target}/100 role benchmark</p></div><button className="secondary-button" onClick={()=>addToRoadmap(item.name)}><Plus size={14}/>Add to roadmap</button></div>):<p className="empty-state">No open skill gaps for this role.</p>}
      {message&&<p className="settings-message" role="status">{message}</p>}
    </section>
  </div>
}

function FitRequirement({item}:{item:ReturnType<typeof assessCareerFit>['requirements'][number]}) {
  return <div className="fit-requirement"><div><strong>{item.name}</strong><p>{item.level}/100 self-assessed · {item.target}/100 benchmark</p></div><span className={`importance ${item.importance.toLowerCase()}`}>{item.importance}</span><span className={`fit-status ${item.status.toLowerCase()}`}>{item.status}</span></div>
}

function SkillsPage() {
  const [skills, setSkills] = useStoredState<Skill[]>('careerbridge_skills', demoSkills)
  const priorities = [...skills].filter(skill=>skill.level<skill.target).sort((a, b) => (b.target - b.level) - (a.target - a.level)).slice(0, 3)
  return <div className="page">
    <PageHeader eyebrow="Skill intelligence" title="Skill gap overview"/>
    <div className="skills-layout">
      <SkillsEditor skills={skills} updateSkills={setSkills} editing/>
      <section className="card priority-card"><p className="eyebrow">Recommended priorities</p><h2>Next skills to build</h2>
        {priorities.length ? priorities.map((skill,index)=><Priority key={skill.name} name={skill.name} reason={`${Math.max(0,skill.target-skill.level)} points below your target`} level={index===0?'High':index===1?'High':'Medium'}/>) : <p className="empty-state">Add skills and proficiency targets to see priorities.</p>}
      </section>
    </div>
  </div>
}
function Priority({name,reason,level}:{name:string;reason:string;level:string}) {
  return <div className="priority-item"><div><strong>{name}</strong><p>{reason}</p></div><span className={level.toLowerCase()}>{level}</span></div>
}

function RoadmapPage() {
  const [tasks, setTasks] = useStoredState<Task[]>('careerbridge_tasks', demoTasks)
  const [milestones,setMilestones] = useStoredState<Milestone[]>('careerbridge_milestones',milestonesFromLegacyTasks(tasks))
  const [draft,setDraft] = useState({ title:'', category:'Personal', due:'Unscheduled', milestoneId:milestones.find(item=>item.name==='This month')?.id??'' })
  const [editingId,setEditingId] = useState<number | null>(null)
  const [editDraft,setEditDraft] = useState({ title:'', category:'', due:'', milestoneId:'' })
  const [taskError,setTaskError] = useState('')
  const [milestoneDraft,setMilestoneDraft] = useState({ name:'', startDate:'', endDate:'' })
  const [editingMilestoneId,setEditingMilestoneId] = useState<string|null>(null)
  const [milestoneError,setMilestoneError] = useState('')
  const [milestoneFormOpen,setMilestoneFormOpen] = useState(false)
  useEffect(()=>{
    const migrated=migrateLegacyTaskMilestones(tasks,milestones)
    if(migrated!==tasks)setTasks(migrated)
  },[tasks,milestones,setTasks])
  const resetMilestoneForm=()=>{
    setMilestoneDraft({name:'',startDate:'',endDate:''})
    setEditingMilestoneId(null)
    setMilestoneError('')
    setMilestoneFormOpen(false)
  }
  const saveMilestone=()=>{
    const candidate={...milestoneDraft,name:milestoneDraft.name.trim()}
    const validation=validateMilestone(candidate,milestones,editingMilestoneId??undefined)
    if(validation){setMilestoneError(validation);return}
    if(editingMilestoneId){
      const updated=updateMilestone(milestones,tasks,editingMilestoneId,candidate)
      setMilestones(updated.milestones)
      setTasks(updated.tasks)
    }else{
      setMilestones([...milestones,{...candidate,id:crypto.randomUUID()}])
    }
    resetMilestoneForm()
  }
  const editMilestone=(milestone:Milestone)=>{
    setMilestoneDraft({name:milestone.name,startDate:milestone.startDate,endDate:milestone.endDate})
    setEditingMilestoneId(milestone.id)
    setMilestoneError('')
    setMilestoneFormOpen(true)
  }
  const removeMilestone=(milestone:Milestone)=>{
    if(!window.confirm(`Delete the empty milestone "${milestone.name}"?`))return
    try{
      setMilestones(deleteMilestone(milestones,tasks,milestone.id))
      setMilestoneError('')
    }catch(error){
      setMilestoneError(error instanceof Error?error.message:'The milestone could not be deleted.')
    }
  }
  const startAddMilestone=()=>{
    setMilestoneDraft({name:'',startDate:'',endDate:''})
    setEditingMilestoneId(null)
    setMilestoneError('')
    setMilestoneFormOpen(true)
  }
  const addTask = () => {
    if(!draft.title.trim()) { setTaskError('Enter a task title before adding it.'); return }
    const milestone=milestones.find(item=>item.id===draft.milestoneId)
    setTasks(createRoadmapTask(tasks,{
      title:draft.title.trim(),category:draft.category.trim()||'Personal',due:draft.due.trim()||'Unscheduled',
      milestone:milestone?.name,milestoneId:milestone?.id,
    }))
    setDraft({title:'',category:'Personal',due:'Unscheduled',milestoneId:milestones.find(item=>item.name==='This month')?.id??''})
    setTaskError('')
  }
  const toggle = (id:number) => setTasks(toggleRoadmapTask(tasks,id))
  const saveEdit = () => {
    if (!editDraft.title.trim() || editingId === null) { setTaskError('Task title cannot be empty.'); return }
    const milestone=milestones.find(item=>item.id===editDraft.milestoneId)
    setTasks(updateRoadmapTask(tasks,editingId,{
      ...editDraft,title:editDraft.title.trim(),milestone:milestone?.name,milestoneId:milestone?.id,
    }))
    setEditingId(null)
    setTaskError('')
  }
  const completed = tasks.filter(task=>task.done).length
  const taskMilestoneId=(task:Task)=>task.milestoneId??milestones.find(item=>item.name===task.milestone)?.id
  const assignedTasks=(milestone:Milestone)=>tasks.filter(task=>taskMilestoneId(task)===milestone.id)
  const unassignedTasks=tasks.filter(task=>!milestones.some(item=>taskMilestoneId(task)===item.id))
  const groups=[
    ...milestones.map(milestone=>({id:milestone.id,name:milestone.name,milestone,tasks:assignedTasks(milestone)})),
    {id:'unassigned',name:'Unassigned',milestone:null,tasks:unassignedTasks},
  ]
  const formatMilestoneDates=(milestone:Milestone)=>{
    if(milestone.startDate&&milestone.endDate)return `${milestone.startDate} – ${milestone.endDate}`
    if(milestone.startDate)return `${milestone.startDate} onward`
    if(milestone.endDate)return `Through ${milestone.endDate}`
    return 'No dates set'
  }
  return <div className="page">
    <PageHeader eyebrow="Career development plan" title="Career roadmap" action={<button className="primary-button" disabled={milestoneFormOpen} onClick={startAddMilestone}><Plus size={16}/>Add milestone</button>}/>
    <section className="card milestone-settings">
      <div className="card-heading"><div><p className="eyebrow">Plan your own timeline</p><h2>Milestones</h2></div></div>
      {milestoneFormOpen&&<div className="milestone-form">
        <label>Milestone name<input aria-label="Milestone name" maxLength={80} value={milestoneDraft.name} onChange={e=>setMilestoneDraft({...milestoneDraft,name:e.target.value})}/></label>
        <label>Start date (optional)<input aria-label="Milestone start date" type="date" value={milestoneDraft.startDate} onChange={e=>setMilestoneDraft({...milestoneDraft,startDate:e.target.value})}/></label>
        <label>End date (optional)<input aria-label="Milestone end date" type="date" value={milestoneDraft.endDate} onChange={e=>setMilestoneDraft({...milestoneDraft,endDate:e.target.value})}/></label>
        {milestoneError&&<p className="form-error" role="alert">{milestoneError}</p>}
        <div className="form-actions"><button className="secondary-button" onClick={resetMilestoneForm}>Cancel</button><button className="primary-button" onClick={saveMilestone}>{editingMilestoneId?'Save changes':'Save milestone'}</button></div>
      </div>}
      {milestoneError&&!milestoneFormOpen&&<p className="form-error" role="alert">{milestoneError}</p>}
      {!milestones.length&&<p className="empty-state">No milestones yet. Add one to organize roadmap tasks around your timeline.</p>}
    </section>
    <div className="roadmap-task-form">
      <input aria-label="New task title" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} onKeyDown={e=>e.key==='Enter'&&addTask()} placeholder="What will you work on?"/>
      <input aria-label="Task category" value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})} placeholder="Category"/>
      <input aria-label="Task due date" value={draft.due} onChange={e=>setDraft({...draft,due:e.target.value})} placeholder="Due date or note"/>
      <select aria-label="Task roadmap milestone" value={draft.milestoneId} onChange={e=>setDraft({...draft,milestoneId:e.target.value})}><option value="">Unassigned</option>{milestones.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select>
      <button className="primary-button" onClick={addTask}><Plus size={16}/>Add task</button>
    </div>
    {taskError&&<p className="form-error" role="alert">{taskError}</p>}
    <div className="roadmap-summary"><div><p>Overall completion</p><strong>{tasks.length ? Math.round(completed/tasks.length*100) : 0}%</strong></div><div className="roadmap-progress"><span style={{width:`${tasks.length ? completed/tasks.length*100 : 0}%`}}/></div><span>{completed} of {tasks.length} tasks</span></div>
    <div className="roadmap-grid">
      {groups.map(group=>{
        const milestone=group.milestone
        return <section className="card milestone" key={group.id}>
          <div className="milestone-card-heading"><div><p className="eyebrow">{milestone?formatMilestoneDates(milestone):'Tasks without a milestone'}</p><h2>{group.name}</h2></div>
            {milestone&&<div className="milestone-actions">
              <button className="icon-button" aria-label={`Move ${milestone.name} up`} disabled={milestones[0]?.id===milestone.id} onClick={()=>setMilestones(reorderMilestone(milestones,milestone.id,-1))}><ChevronUp size={14}/></button>
              <button className="icon-button" aria-label={`Move ${milestone.name} down`} disabled={milestones.at(-1)?.id===milestone.id} onClick={()=>setMilestones(reorderMilestone(milestones,milestone.id,1))}><ChevronDown size={14}/></button>
              <button className="text-action" onClick={()=>editMilestone(milestone)}>Edit</button>
              <button className="text-action danger-text" disabled={group.tasks.length>0} title={group.tasks.length?'Move tasks to Unassigned before deleting.':undefined} onClick={()=>removeMilestone(milestone)}>Delete</button>
            </div>}
          </div>
          {group.tasks.map(task=><div className="milestone-task" key={task.id}>
            {editingId === task.id ? <div className="task-edit-form">
              <input aria-label="Edit task title" value={editDraft.title} onChange={e=>setEditDraft({...editDraft,title:e.target.value})}/>
              <input aria-label="Edit task category" value={editDraft.category} onChange={e=>setEditDraft({...editDraft,category:e.target.value})}/>
              <input aria-label="Edit task due date" value={editDraft.due} onChange={e=>setEditDraft({...editDraft,due:e.target.value})}/>
              <select aria-label="Edit task milestone" value={editDraft.milestoneId} onChange={e=>setEditDraft({...editDraft,milestoneId:e.target.value})}><option value="">Unassigned</option>{milestones.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select>
              <div><button className="text-action" onClick={saveEdit}>Save</button><button className="text-action" onClick={()=>{setEditingId(null);setTaskError('')}}>Cancel</button></div>
            </div> : <>
              <button className={`check ${task.done?'checked':''}`} aria-label={`Mark ${task.title} ${task.done?'incomplete':'complete'}`} onClick={()=>toggle(task.id)}>{task.done&&<CheckCircle2 size={17}/>}</button>
              <div className="milestone-task-copy"><strong className={task.done?'done':''}>{task.title}</strong><span>{task.category} · {task.due}</span></div>
              <button className="edit-task-button" aria-label={`Edit ${task.title}`} onClick={()=>{setEditingId(task.id);setEditDraft({title:task.title,category:task.category,due:task.due,milestoneId:taskMilestoneId(task)??''})}}><Pencil size={14}/></button>
            </>}
          </div>)}
          {!group.tasks.length && <p className="empty-state">No tasks in this milestone yet.</p>}
          {milestone&&group.tasks.length>0&&<p className="milestone-delete-note">Move tasks to another milestone or Unassigned before deleting.</p>}
        </section>
      })}
    </div>
  </div>
}

function OpportunitiesPage() {
  const [opportunities,setOpportunities] = useStoredState<Opportunity[]>('careerbridge_opportunities',demoOpportunities)
  const [showForm,setShowForm] = useState(() => new URLSearchParams(window.location.search).get('add') === '1')
  const [editingId,setEditingId] = useState<number|null>(null)
  const [form,setForm] = useState(emptyOpportunityForm)
  const [error,setError] = useState('')
  const [skills] = useStoredState('careerbridge_skills',demoSkills)
  const startAdd = () => {setEditingId(null);setForm(emptyOpportunityForm());setError('');setShowForm(true)}
  const startEdit = (opportunity:Opportunity) => {
    setEditingId(opportunity.id)
    setForm({
      company:opportunity.company,title:opportunity.title,description:opportunity.description,
      notes:opportunity.notes,deadline:opportunity.deadline==='Not set'?'':opportunity.deadline,
      status:opportunity.status,requirements:opportunity.requirements.map(item=>({...item})),
    })
    setError('')
    setShowForm(true)
  }
  const save = () => {
    if(!form.company.trim()||!form.title.trim()) { setError('Company and job title are required.'); return }
    const requirements=form.requirements.map(item=>({...item,name:item.name.trim()})).filter(item=>item.name)
    const opportunity:Opportunity={
      id:editingId??Date.now(),company:form.company.trim(),title:form.title.trim(),
      description:form.description.trim(),notes:form.notes.trim(),deadline:form.deadline||'Not set',
      status:form.status,requirements,skills:requirements.map(item=>item.name),
    }
    setOpportunities(editingId===null?[...opportunities,opportunity]:updateOpportunity(opportunities,editingId,opportunity))
    setForm(emptyOpportunityForm());setError('');setShowForm(false);setEditingId(null)
  }
  const updateForm=(key:keyof OpportunityForm,value:string)=>setForm(current=>({...current,[key]:value}))
  const updateRequirement=(index:number,key:keyof OpportunityRequirement,value:string)=>setForm(current=>({...current,requirements:current.requirements.map((item,itemIndex)=>itemIndex===index?{...item,[key]:value}:item)}))
  const remove=(opportunity:Opportunity)=>{
    if(!window.confirm(`Delete ${opportunity.title} at ${opportunity.company}?`))return
    setOpportunities(deleteOpportunity(opportunities,opportunity.id))
  }
  const updateStatus=(id:number,status:string)=>setOpportunities(updateOpportunity(opportunities,id,{status}))
  return <div className="page">
    <PageHeader eyebrow="Manual opportunity tracker" title="Opportunities" action={<button className="primary-button" onClick={()=>showForm?setShowForm(false):startAdd()}><Plus size={17}/>Add opportunity</button>}/>
    <p className="assessment-note">Suitability is the importance-weighted average of listed skills’ self-assessed proficiency. Untracked skills count as 0; this is not a hiring probability.</p>
    {showForm&&<div className="card opportunity-form">
      <label>Company<input value={form.company} onChange={e=>updateForm('company',e.target.value)}/></label>
      <label>Job title<input value={form.title} onChange={e=>updateForm('title',e.target.value)}/></label>
      <label>Deadline<input type="text" value={form.deadline} onChange={e=>updateForm('deadline',e.target.value)} placeholder="e.g. 2027-01-15"/></label>
      <label>Application status<select value={form.status} onChange={e=>updateForm('status',e.target.value)}>{['Saved','Researching','Applied','Interviewing','Offer','Rejected','Withdrawn','Closed'].map(status=><option key={status}>{status}</option>)}</select></label>
      <label>Job description<textarea value={form.description} onChange={e=>updateForm('description',e.target.value)} placeholder="Paste the role details you want to remember"/></label>
      <div className="requirement-editor"><div className="card-heading"><strong>Required skills and importance</strong><button className="text-action" onClick={()=>setForm(current=>({...current,requirements:[...current.requirements,{name:'',importance:'Medium'}]}))}>+ Add skill</button></div>
        {form.requirements.map((item,index)=><div className="requirement-form-row" key={index}><input aria-label={`Required skill ${index+1}`} value={item.name} onChange={e=>updateRequirement(index,'name',e.target.value)} placeholder="Skill name"/><select aria-label={`Importance for skill ${index+1}`} value={item.importance} onChange={e=>updateRequirement(index,'importance',e.target.value as Importance)}><option>High</option><option>Medium</option><option>Low</option></select><button className="icon-button" aria-label={`Remove requirement ${index+1}`} onClick={()=>setForm(current=>({...current,requirements:current.requirements.filter((_,itemIndex)=>itemIndex!==index)}))}><X size={14}/></button></div>)}
        {!form.requirements.length&&<p className="empty-state">No requirements entered. Suitability cannot be calculated until you add skills.</p>}
      </div>
      <label>Personal notes<textarea value={form.notes} onChange={e=>updateForm('notes',e.target.value)} placeholder="Notes, contact details, or follow-up actions"/></label>
      {error&&<p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button className="secondary-button" onClick={()=>{setShowForm(false);setEditingId(null);setError('')}}>Cancel</button><button className="primary-button" onClick={save}>{editingId===null?'Save opportunity':'Save changes'}</button></div>
    </div>}
    {opportunities.length ? <div className="opportunity-grid">{opportunities.map(opportunity=>{
      const match=assessSkills(opportunity.requirements,skills)
      return <section className="card opportunity-card" key={opportunity.id}>
        <div className="opportunity-top"><div className="company-mark">{opportunity.company[0]??'?'}</div><span className={`status ${opportunity.status.toLowerCase()}`}>{opportunity.status}</span></div>
        <p className="eyebrow">Deadline {opportunity.deadline}</p><h2>{opportunity.title}</h2><p className="company-name">{opportunity.company}</p>
        {opportunity.description&&<p className="opportunity-description">{opportunity.description}</p>}
        <div className="match-row"><span>Stated-skill alignment</span><strong>{match.score===null?'Not assessed':`${match.score}%`}</strong></div>
        {match.score!==null&&<div className="match-bar"><span style={{width:`${match.score}%`}}/></div>}
        {match.assessed.length?match.assessed.map(item=><div className="opportunity-requirement" key={item.name}><div><strong>{item.name}</strong><small>{item.level}/100 self-assessed</small></div><span className={`importance ${item.importance.toLowerCase()}`}>{item.importance}</span><span className={`fit-status ${item.status.toLowerCase()}`}>{item.status}</span></div>):<p className="empty-state">Add required skills to assess alignment.</p>}
        {opportunity.notes&&<div className="opportunity-notes"><strong>Notes</strong><p>{opportunity.notes}</p></div>}
        <label className="status-control">Application status<select aria-label={`Status for ${opportunity.title}`} value={opportunity.status} onChange={e=>updateStatus(opportunity.id,e.target.value)}>{['Saved','Researching','Applied','Interviewing','Offer','Rejected','Withdrawn','Closed'].map(status=><option key={status}>{status}</option>)}</select></label>
        <div className="opportunity-actions"><button className="text-action" onClick={()=>startEdit(opportunity)}><Pencil size={14}/>Edit</button><button className="text-action danger-text" onClick={()=>remove(opportunity)}><Trash2 size={14}/>Delete</button></div>
      </section>
    })}</div> : <section className="card empty-state-card"><h2>No opportunities tracked</h2><p>Add an internship or job manually to compare its stated skills with your profile.</p><button className="secondary-button" onClick={()=>setShowForm(true)}>Add your first opportunity</button></section>}
  </div>
}

function SettingsPage() {
  const [message, setMessage] = useState('')
  const exportData = async () => {
    try {
      const data: Record<string, unknown> = { resumeDocuments: await listResumeDocuments() }
      for (const key of ['careerbridge_profile', 'careerbridge_skills', 'careerbridge_skills_version', 'careerbridge_tasks', 'careerbridge_milestones', 'careerbridge_opportunities']) {
        data[key] = localStorage.getItem(key)
      }
      const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = 'careerbridge-data.json'
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
      setMessage('Your local workspace data was exported.')
    } catch (error) {
      reportStorageError(error)
      setMessage('Export failed. Check browser storage permissions and try again.')
    }
  }
  const resetData = async () => {
    if (!window.confirm('Clear CareerBridge data from this browser? The demonstration workspace will load again.')) return
    try {
      await clearResumeDocuments()
      for (const key of ['careerbridge_profile', 'careerbridge_skills', 'careerbridge_skills_version', 'careerbridge_tasks', 'careerbridge_milestones', 'careerbridge_opportunities']) {
        localStorage.removeItem(key)
      }
      window.location.reload()
    } catch (error) {
      reportStorageError(error)
      setMessage('Data could not be cleared. Check browser storage permissions.')
    }
  }
  return <div className="page">
    <PageHeader eyebrow="Privacy and workspace" title="Settings"/>
    <section className="card settings-card"><p className="eyebrow">Local data</p><h2>Your information stays in this browser</h2><p>CareerBridge stores profile, skills, roadmap, opportunities, and resume files on this device. Local workspace records export as JSON; download resume files separately. Data is not synced or backed up automatically.</p><div className="settings-actions"><button className="secondary-button" onClick={()=>void exportData()}><Download size={16}/>Export workspace data</button><button className="danger-button" onClick={()=>void resetData()}>Clear workspace data</button></div>{message&&<p className="settings-message" role="status">{message}</p>}</section>
  </div>
}

function CopilotPage() {
  const [messages,setMessages]=useState([{role:'assistant',text:'I’m ready to help you plan your career. Ask about a role, a skill gap, an opportunity, or your next best step.'}])
  const [input,setInput]=useState('')
  const send=()=>{
    if(!input.trim())return
    const question=input.toLowerCase()
    let answer='A useful next step is to make the goal evidence-based: define the role outcome, identify two supporting skills, complete one portfolio exercise, and review progress weekly.'
    if(question.includes('sql'))answer='For SQL, start with a 2-week sequence: basic filtering and joins, then aggregations, then a small portfolio project using a public product dataset. Practise 30–45 minutes three times a week.'
    if(question.includes('pm')||question.includes('product'))answer='For Product Management, build evidence across strategy, discovery, prioritisation, and delivery. I recommend a single case study that starts with a user problem and ends with a measurable experiment plan.'
    if(question.includes('internship')||question.includes('opportunity'))answer='When evaluating an internship, compare the role’s required skills with your strongest evidence. Prioritise roles that provide ownership, mentorship, and a concrete outcome you can add to a portfolio.'
    setMessages([...messages,{role:'user',text:input.trim()},{role:'assistant',text:answer}]);setInput('')
  }
  return <div className="page">
    <PageHeader eyebrow="Local, rules-based assistant" title="Career Copilot"/>
    <div className="copilot-layout">
      <section className="card chat-card"><div className="chat-header"><div className="copilot-avatar"><Lightbulb size={18}/></div><div><strong>CareerBridge Copilot</strong><span>Ready to help</span></div></div><div className="messages">{messages.map((message,index)=><div className={`message ${message.role}`} key={index}>{message.text}</div>)}</div><div className="chat-input"><input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder="Ask about your next career step…"/><button onClick={send}>Send</button></div></section>
      <aside className="card prompt-card"><p className="eyebrow">Suggested prompts</p><h2>Start with a question</h2>{['What should I focus on this month?','How can I improve my SQL?','Evaluate my PM readiness','Prepare for an internship interview'].map(prompt=><button key={prompt} onClick={()=>setInput(prompt)}>{prompt}<ChevronRight size={15}/></button>)}</aside>
    </div>
  </div>
}

export default App
