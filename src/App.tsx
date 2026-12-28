import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  BriefcaseBusiness, CheckCircle2, ChevronRight, CircleUserRound, ClipboardCheck,
  LayoutDashboard, Lightbulb, Menu, MessageSquareText, Plus, Search, Settings,
  Target, TrendingUp, X,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './App.css'

type Skill = { name: string; level: number; target: number }
type Task = { id: number; title: string; category: string; due: string; done: boolean }
type Opportunity = { id: number; company: string; title: string; deadline: string; status: string; match: number; skills: string[] }
type Profile = { name: string; headline: string; location: string; education: string; experience: string; target: string }

const demoSkills: Skill[] = [
  { name: 'Product strategy', level: 72, target: 90 },
  { name: 'User research', level: 58, target: 85 },
  { name: 'Data analysis', level: 64, target: 80 },
  { name: 'SQL', level: 35, target: 75 },
  { name: 'Stakeholder management', level: 68, target: 85 },
  { name: 'Roadmapping', level: 76, target: 90 },
]

const demoTasks: Task[] = [
  { id: 1, title: 'Complete a user interview guide', category: 'User research', due: 'This week', done: true },
  { id: 2, title: 'Build a product analytics dashboard', category: 'Portfolio', due: 'Oct 20', done: false },
  { id: 3, title: 'Finish SQL for data analysis course', category: 'Learning', due: 'Oct 27', done: false },
  { id: 4, title: 'Publish a case study on priority trade-offs', category: 'Portfolio', due: 'Nov 03', done: false },
]

const demoOpportunities: Opportunity[] = [
  { id: 1, company: 'Northstar Labs', title: 'Product Intern', deadline: 'Oct 18', status: 'Saved', match: 78, skills: ['Roadmapping', 'Data analysis', 'SQL'] },
  { id: 2, company: 'Brightside', title: 'Associate Product Manager', deadline: 'Oct 24', status: 'Applied', match: 71, skills: ['Strategy', 'Research', 'Stakeholder management'] },
  { id: 3, company: 'Kinetiq', title: 'Product Operations Intern', deadline: 'Nov 02', status: 'Researching', match: 84, skills: ['Operations', 'Analytics', 'SQL'] },
]

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/profile', label: 'Career Profile', icon: CircleUserRound },
  { to: '/fit', label: 'Career Fit', icon: Target },
  { to: '/skills', label: 'Skill Gap', icon: TrendingUp },
  { to: '/roadmap', label: 'Roadmap', icon: ClipboardCheck },
  { to: '/opportunities', label: 'Opportunities', icon: BriefcaseBusiness },
  { to: '/copilot', label: 'Career Copilot', icon: MessageSquareText },
]

function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved ? JSON.parse(saved) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value])
  return [value, setValue] as const
}

function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setMobileOpen(false), [location.pathname])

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
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18}/><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item"><Settings size={18}/><span>Settings</span></button>
          <div className="user-chip"><div className="avatar">AK</div><div><strong>Alex Kumar</strong><span>Personal workspace</span></div></div>
        </div>
      </aside>
      {mobileOpen && <button className="overlay" onClick={() => setMobileOpen(false)} aria-label="Close navigation"/>}
      <main className="main">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button>
          <div className="search-box"><Search size={17}/><input aria-label="Search" placeholder="Search your workspace"/></div>
          <button className="demo-button">Demo workspace</button>
        </header>
        <Routes>
          <Route path="/" element={<Dashboard/>}/>
          <Route path="/profile" element={<ProfilePage/>}/>
          <Route path="/fit" element={<FitPage/>}/>
          <Route path="/skills" element={<SkillsPage/>}/>
          <Route path="/roadmap" element={<RoadmapPage/>}/>
          <Route path="/opportunities" element={<OpportunitiesPage/>}/>
          <Route path="/copilot" element={<CopilotPage/>}/>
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
  const complete = tasks.filter((task: Task) => task.done).length
  const chart = [
    { week: 'W1', score: 42 }, { week: 'W2', score: 48 }, { week: 'W3', score: 51 },
    { week: 'W4', score: 57 }, { week: 'W5', score: 63 }, { week: 'W6', score: 68 },
  ]
  return (
    <div className="page">
      <PageHeader eyebrow="Monday, October 14" title="Good morning, Alex" action={<button className="primary-button"><Plus size={17}/>Add opportunity</button>}/>
      <div className="demo-note"><Lightbulb size={15}/><span><strong>Demonstration workspace</strong> — sample profile and opportunities are included so you can explore before entering your own data.</span></div>
      <div className="metrics-grid">
        <Metric label="Profile completion" value="68%" detail="+12% this month" progress={68}/>
        <Metric label="Skills on track" value="4 / 6" detail="2 need focus" progress={67}/>
        <Metric label="Roadmap progress" value={`${Math.round(complete / tasks.length * 100)}%`} detail={`${complete} of ${tasks.length} tasks complete`} progress={complete / tasks.length * 100}/>
        <Metric label="Active opportunities" value={String(opportunities.length)} detail="1 application submitted" progress={55}/>
      </div>
      <div className="dashboard-grid">
        <section className="card chart-card">
          <div className="card-heading"><div><p className="eyebrow">Career readiness</p><h2>Development trend</h2></div><span className="trend">+18% in 6 weeks</span></div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs><linearGradient id="readiness" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#5b67df" stopOpacity={0.28}/><stop offset="95%" stopColor="#5b67df" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/>
                <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fill:'#8c96a8', fontSize:12 }}/><YAxis tickLine={false} axisLine={false} tick={{ fill:'#8c96a8', fontSize:12 }}/>
                <Tooltip/><Area type="monotone" dataKey="score" stroke="#5b67df" strokeWidth={2.5} fill="url(#readiness)"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="card next-card">
          <div className="card-heading"><div><p className="eyebrow">Recommended next</p><h2>Your focus</h2></div></div>
          <div className="focus-item"><div className="focus-icon purple"><Target size={19}/></div><div><strong>Strengthen SQL foundations</strong><p>Highest-impact gap for Product Analyst roles</p></div><ChevronRight size={17}/></div>
          <div className="focus-item"><div className="focus-icon teal"><BriefcaseBusiness size={19}/></div><div><strong>Review Kinetiq internship</strong><p>84% stated skills match</p></div><ChevronRight size={17}/></div>
          <div className="focus-item"><div className="focus-icon amber"><Lightbulb size={19}/></div><div><strong>Prepare an analytics case study</strong><p>Build evidence for your portfolio</p></div><ChevronRight size={17}/></div>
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
  return <div className="task-list">{tasks.map(task => (
    <div className="task-row" key={task.id}>
      <button className={`check ${task.done ? 'checked' : ''}`} onClick={() => toggle(task.id)} aria-label={`Mark ${task.title} ${task.done ? 'incomplete' : 'complete'}`}>{task.done && <CheckCircle2 size={18}/>}</button>
      <div><strong className={task.done ? 'done' : ''}>{task.title}</strong><span>{task.category}</span></div><span className="due">{task.due}</span>
    </div>
  ))}</div>
}

function ProfilePage() {
  const [profile, setProfile] = useStoredState<Profile>('careerbridge_profile', {
    name: 'Alex Kumar', headline: 'Aspiring Product Manager', location: 'Pune, India',
    education: 'B.Tech, Computer Science', experience: '1 year of internship experience', target: 'Product Management',
  })
  const [editing, setEditing] = useState(false)
  const update = (key: keyof Profile, value: string) => setProfile({ ...profile, [key]: value })
  return <div className="page">
    <PageHeader eyebrow="Personal foundation" title="Career profile" action={<button className="secondary-button" onClick={() => setEditing(!editing)}>{editing ? 'Save changes' : 'Edit profile'}</button>}/>
    <div className="demo-note"><Lightbulb size={15}/><span>Demonstration profile — edit these fields to create your own working profile.</span></div>
    <div className="profile-layout">
      <section className="card profile-summary">
        <div className="profile-avatar">AK</div><h2>{profile.name}</h2><p>{profile.headline}</p><span>{profile.location}</span>
        <div className="completion-ring"><strong>68%</strong><small>Profile complete</small></div>
      </section>
      <section className="card profile-form">
        <h2>Professional details</h2>
        {([
          ['name','Full name'], ['headline','Professional headline'], ['location','Location'], ['education','Education'],
          ['experience','Experience'], ['target','Target career']
        ] as [keyof Profile,string][]).map(([key,label]) => <label key={key}>{label}{editing
          ? <input value={profile[key]} onChange={e => update(key,e.target.value)}/>
          : <div className="field-value">{profile[key]}</div>}</label>)}
      </section>
    </div>
  </div>
}

function FitPage() {
  const [career, setCareer] = useState('Product Management')
  const roles: Record<string, { score:number; strengths:string[]; gaps:string[] }> = {
    'Product Management': { score:68, strengths:['Strategic thinking','Roadmapping','Stakeholder communication'], gaps:['Advanced data analysis','Formal product discovery','SQL'] },
    'Product Analyst': { score:61, strengths:['Data curiosity','Cross-functional work','Documentation'], gaps:['SQL','Experiment design','Dashboards'] },
    'Business Analyst': { score:74, strengths:['Requirements gathering','Process thinking','Stakeholder communication'], gaps:['Business modelling','Advanced Excel','SQL'] },
    'Product Operations': { score:72, strengths:['Process ownership','Roadmapping','Stakeholder coordination'], gaps:['Workflow automation','Analytics tooling','Operational metrics'] },
  }
  const selected = roles[career]
  return <div className="page">
    <PageHeader eyebrow="Evidence-based assessment" title="Career fit analysis"/>
    <div className="fit-controls"><label>Target career role<select value={career} onChange={e => setCareer(e.target.value)}>{Object.keys(roles).map(role => <option key={role}>{role}</option>)}</select></label><span>Assessment methodology v1.0</span></div>
    <div className="fit-layout">
      <section className="card score-card"><p className="eyebrow">Stated-skill alignment</p><div className="score-ring" style={{ '--score': `${selected.score}%` } as React.CSSProperties}><strong>{selected.score}%</strong></div><p className="assessment-copy">This is a transparent skills alignment indicator, not a hiring probability or validated prediction.</p></section>
      <section className="card"><h2>Strengths</h2>{selected.strengths.map((item,i)=><div className="result-row" key={item}><div className="result-icon good"><CheckCircle2 size={16}/></div><div><strong>{item}</strong><p>Already reflected in your profile</p></div><span>{i === 0 ? 'Strong' : 'Developing'}</span></div>)}</section>
      <section className="card"><h2>Priority gaps</h2>{selected.gaps.map((item,i)=><div className="result-row" key={item}><div className="result-icon gap">{i+1}</div><div><strong>{item}</strong><p>{i === 0 ? 'High priority' : 'Build through focused practice'}</p></div></div>)}</section>
    </div>
  </div>
}

function SkillsPage() {
  const [skills, setSkills] = useStoredState<Skill[]>('careerbridge_skills', demoSkills)
  const adjust = (name:string, delta:number) => setSkills(skills.map(skill => skill.name === name ? {...skill, level: Math.max(0, Math.min(100, skill.level + delta))} : skill))
  return <div className="page">
    <PageHeader eyebrow="Skill intelligence" title="Skill gap overview"/>
    <div className="skills-layout">
      <section className="card skill-list-card"><div className="card-heading"><div><p className="eyebrow">Your competencies</p><h2>Current vs. target</h2></div></div>
        {skills.map(skill => <div className="skill-row" key={skill.name}><div className="skill-name"><strong>{skill.name}</strong><span>{skill.level}% / {skill.target}%</span></div><div className="dual-progress"><span className="target" style={{ width:`${skill.target}%` }}/><span className="actual" style={{ width:`${skill.level}%` }}/></div><div className="stepper"><button onClick={() => adjust(skill.name,-5)}>-</button><button onClick={() => adjust(skill.name,5)}>+</button></div></div>)}
      </section>
      <section className="card priority-card"><p className="eyebrow">Recommended priorities</p><h2>Next skills to build</h2>
        <Priority name="SQL" reason="High demand across target roles" level="High"/>
        <Priority name="User research" reason="Directly supports product decisions" level="High"/>
        <Priority name="Data analysis" reason="Strengthen evidence-based planning" level="Medium"/>
      </section>
    </div>
  </div>
}
function Priority({name,reason,level}:{name:string;reason:string;level:string}) {
  return <div className="priority-item"><div><strong>{name}</strong><p>{reason}</p></div><span className={level.toLowerCase()}>{level}</span></div>
}

function RoadmapPage() {
  const [tasks, setTasks] = useStoredState<Task[]>('careerbridge_tasks', demoTasks)
  const [title,setTitle] = useState('')
  const addTask = () => { if(!title.trim()) return; setTasks([...tasks,{ id:Date.now(),title:title.trim(),category:'Personal',due:'Unscheduled',done:false }]); setTitle('') }
  const toggle = (id:number) => setTasks(tasks.map(task=>task.id===id?{...task,done:!task.done}:task))
  const completed = tasks.filter(task=>task.done).length
  return <div className="page">
    <PageHeader eyebrow="12-week development plan" title="Career roadmap" action={<div className="add-task"><input value={title} onChange={e=>setTitle(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addTask()} placeholder="Add a task"/><button className="primary-button" onClick={addTask}><Plus size={16}/>Add</button></div>}/>
    <div className="roadmap-summary"><div><p>Overall completion</p><strong>{tasks.length ? Math.round(completed/tasks.length*100) : 0}%</strong></div><div className="roadmap-progress"><span style={{width:`${tasks.length ? completed/tasks.length*100 : 0}%`}}/></div><span>{completed} of {tasks.length} tasks</span></div>
    <div className="roadmap-grid">
      {['This month','Next month','Following month'].map((month,index)=> <section className="card milestone" key={month}><p className="eyebrow">Milestone {index+1}</p><h2>{month}</h2>
        {(index===0?tasks.slice(0,2):index===1?tasks.slice(2,3):tasks.slice(3)).map(task=><div className="milestone-task" key={task.id}><button className={`check ${task.done?'checked':''}`} onClick={()=>toggle(task.id)}>{task.done&&<CheckCircle2 size={17}/>}</button><div><strong className={task.done?'done':''}>{task.title}</strong><span>{task.category}</span></div></div>)}
      </section>)}
    </div>
  </div>
}

function OpportunitiesPage() {
  const [opportunities,setOpportunities] = useStoredState<Opportunity[]>('careerbridge_opportunities',demoOpportunities)
  const [showForm,setShowForm] = useState(false)
  const [form,setForm] = useState({company:'',title:'',deadline:''})
  const add = () => { if(!form.company||!form.title)return; setOpportunities([...opportunities,{id:Date.now(),company:form.company,title:form.title,deadline:form.deadline||'Not set',status:'Saved',match:65,skills:['To assess']}]);setForm({company:'',title:'',deadline:''});setShowForm(false) }
  const updateStatus=(id:number,status:string)=>setOpportunities(opportunities.map(o=>o.id===id?{...o,status}:o))
  return <div className="page">
    <PageHeader eyebrow="Manual opportunity tracker" title="Opportunities" action={<button className="primary-button" onClick={()=>setShowForm(!showForm)}><Plus size={17}/>Add opportunity</button>}/>
    {showForm&&<div className="card opportunity-form"><label>Company<input value={form.company} onChange={e=>setForm({...form,company:e.target.value})}/></label><label>Job title<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Deadline<input type="date" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})}/></label><button className="primary-button" onClick={add}>Save opportunity</button></div>}
    <div className="opportunity-grid">{opportunities.map(opportunity=><section className="card opportunity-card" key={opportunity.id}><div className="opportunity-top"><div className="company-mark">{opportunity.company[0]}</div><span className={`status ${opportunity.status.toLowerCase()}`}>{opportunity.status}</span></div><p className="eyebrow">Deadline {opportunity.deadline}</p><h2>{opportunity.title}</h2><p className="company-name">{opportunity.company}</p><div className="match-row"><span>Stated skill match</span><strong>{opportunity.match}%</strong></div><div className="match-bar"><span style={{width:`${opportunity.match}%`}}/></div><div className="skill-tags">{opportunity.skills.slice(0,3).map(skill=><span key={skill}>{skill}</span>)}</div><select aria-label={`Status for ${opportunity.title}`} value={opportunity.status} onChange={e=>updateStatus(opportunity.id,e.target.value)}><option>Saved</option><option>Researching</option><option>Applied</option><option>Interviewing</option><option>Closed</option></select></section>)}</div>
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
