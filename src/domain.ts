export type Skill = { name: string; level: number; target: number }
export type Importance = 'High' | 'Medium' | 'Low'
export type CareerRoleRequirement = { name: string; importance: Importance; target: number }
export type OpportunityRequirement = { name: string; importance: Importance }
export type EducationRecord = {
  id: string
  institution: string
  qualification: string
  field: string
  startDate: string
  endDate: string
  details: string
}
export type WorkRecord = {
  id: string
  jobTitle: string
  company: string
  startDate: string
  endDate: string
  responsibilities: string
}
export type Certification = { id: string; name: string; issuer: string; issueDate: string; expiryDate: string }
export type CareerProject = { id: string; name: string; description: string; link: string; skills: string }
export type CareerProfile = {
  name: string
  headline: string
  location: string
  education: string
  experience: string
  target: string
  educationHistory: EducationRecord[]
  workHistory: WorkRecord[]
  certifications: Certification[]
  projects: CareerProject[]
  interests: string[]
  preferredRoles: string[]
}
export type Task = {
  id: number
  title: string
  category: string
  due: string
  done: boolean
  milestone?: string
}
export type Opportunity = {
  id: number
  company: string
  title: string
  deadline: string
  status: string
  skills: string[]
  requirements: OpportunityRequirement[]
  description: string
  notes: string
}

export const IMPORTANCE_WEIGHT: Record<Importance, number> = { High: 3, Medium: 2, Low: 1 }

export const CAREER_ROLES: Record<string, CareerRoleRequirement[]> = {
  'Product Management': [
    { name: 'Product strategy', importance: 'High', target: 70 },
    { name: 'User research', importance: 'High', target: 70 },
    { name: 'Data analysis', importance: 'Medium', target: 65 },
    { name: 'Stakeholder management', importance: 'High', target: 70 },
    { name: 'Roadmapping', importance: 'Medium', target: 65 },
  ],
  'Product Analyst': [
    { name: 'Data analysis', importance: 'High', target: 75 },
    { name: 'SQL', importance: 'High', target: 70 },
    { name: 'Experiment design', importance: 'Medium', target: 65 },
    { name: 'User research', importance: 'Low', target: 55 },
  ],
  'Business Analyst': [
    { name: 'Requirements analysis', importance: 'High', target: 70 },
    { name: 'Process mapping', importance: 'High', target: 65 },
    { name: 'Data analysis', importance: 'Medium', target: 65 },
    { name: 'Stakeholder management', importance: 'High', target: 70 },
    { name: 'SQL', importance: 'Low', target: 55 },
  ],
  'Product Operations': [
    { name: 'Process mapping', importance: 'High', target: 70 },
    { name: 'Workflow automation', importance: 'Medium', target: 60 },
    { name: 'Operational metrics', importance: 'High', target: 70 },
    { name: 'Stakeholder management', importance: 'Medium', target: 65 },
    { name: 'Roadmapping', importance: 'Low', target: 55 },
  ],
}

const skillAliases: Record<string, string> = {
  strategy: 'Product strategy',
  research: 'User research',
  analytics: 'Data analysis',
  operations: 'Operational metrics',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function textList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  return typeof value === 'string' ? value.split(',').map(item => item.trim()).filter(Boolean) : []
}

function importance(value: unknown): Importance {
  return value === 'High' || value === 'Low' ? value : 'Medium'
}

function normalizeRecords<T extends { id: string }>(
  value: unknown,
  fields: string[],
  prefix: string,
): T[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item, index) => {
    if (!isRecord(item)) return []
    const normalized: Record<string, string> = { id: text(item.id, `${prefix}-${index}`) }
    for (const field of fields) normalized[field] = text(item[field])
    return [normalized as T]
  })
}

export function normalizeCareerProfile(value: unknown): CareerProfile {
  const profile = isRecord(value) ? value : {}
  const target = text(profile.target, 'Product Management')
  return {
    name: text(profile.name, 'Alex Kumar'),
    headline: text(profile.headline, 'Aspiring Product Manager'),
    location: text(profile.location, 'Pune, India'),
    education: text(profile.education, 'B.Tech, Computer Science'),
    experience: text(profile.experience, '1 year of internship experience'),
    target,
    educationHistory: normalizeRecords<EducationRecord>(profile.educationHistory, ['institution', 'qualification', 'field', 'startDate', 'endDate', 'details'], 'education'),
    workHistory: normalizeRecords<WorkRecord>(profile.workHistory, ['jobTitle', 'company', 'startDate', 'endDate', 'responsibilities'], 'work'),
    certifications: normalizeRecords<Certification>(profile.certifications, ['name', 'issuer', 'issueDate', 'expiryDate'], 'certification'),
    projects: normalizeRecords<CareerProject>(profile.projects, ['name', 'description', 'link', 'skills'], 'project'),
    interests: textList(profile.interests),
    preferredRoles: textList(profile.preferredRoles).length ? textList(profile.preferredRoles) : target ? [target] : [],
  }
}

export function normalizeSkills(value: unknown, defaults: Skill[], schemaVersion: number): Skill[] {
  const parsed = Array.isArray(value)
    ? value.flatMap((item): Skill[] => {
      if (!isRecord(item) || typeof item.name !== 'string' || !item.name.trim()) return []
      const toLevel = (candidate: unknown, fallback: number) => typeof candidate === 'number' && Number.isFinite(candidate)
        ? Math.max(0, Math.min(100, candidate))
        : fallback
      return [{
        name: item.name.trim(),
        level: toLevel(item.level, 0),
        target: toLevel(item.target, 70),
      }]
    })
    : []
  if (schemaVersion >= 2) return parsed
  const savedByName = new Map(parsed.map(skill => [skill.name.toLowerCase(), skill]))
  const migrated = defaults.map(skill => savedByName.get(skill.name.toLowerCase()) ?? skill)
  const custom = parsed.filter(skill => !defaults.some(item => item.name.toLowerCase() === skill.name.toLowerCase()))
  return [...migrated, ...custom]
}

export function normalizeOpportunity(value: unknown, index = 0): Opportunity {
  const opportunity = isRecord(value) ? value : {}
  const skills = textList(opportunity.skills)
  const requirements = Array.isArray(opportunity.requirements)
    ? opportunity.requirements.flatMap((item): OpportunityRequirement[] => {
      if (typeof item === 'string') return [{ name: item, importance: 'Medium' }]
      if (!isRecord(item) || typeof item.name !== 'string' || !item.name.trim()) return []
      return [{ name: item.name.trim(), importance: importance(item.importance) }]
    })
    : skills.map(name => ({ name, importance: 'Medium' as const }))
  const normalizedSkills = skills.length ? skills : requirements.map(item => item.name)
  return {
    id: typeof opportunity.id === 'number' ? opportunity.id : Date.now() + index,
    company: text(opportunity.company),
    title: text(opportunity.title),
    deadline: text(opportunity.deadline, 'Not set'),
    status: text(opportunity.status, 'Saved'),
    skills: normalizedSkills,
    requirements,
    description: text(opportunity.description),
    notes: text(opportunity.notes),
  }
}

export function normalizeOpportunities(value: unknown): Opportunity[] {
  return Array.isArray(value) ? value.map((item, index) => normalizeOpportunity(item, index)) : []
}

export function assessSkills(requirements: OpportunityRequirement[], skills: Skill[]) {
  const assessed = requirements.map(requirement => {
    const canonical = skillAliases[requirement.name.toLowerCase()] ?? requirement.name
    const skill = skills.find(item => item.name.toLowerCase() === canonical.toLowerCase())
    return {
      ...requirement,
      level: skill?.level ?? 0,
      personalTarget: skill?.target ?? 0,
      status: !skill ? 'Missing' as const : skill.level >= skill.target ? 'Matched' as const : 'Developing' as const,
    }
  })
  const totalWeight = assessed.reduce((sum, item) => sum + IMPORTANCE_WEIGHT[item.importance], 0)
  const score = totalWeight
    ? Math.round(assessed.reduce((sum, item) => sum + item.level * IMPORTANCE_WEIGHT[item.importance], 0) / (totalWeight * 100) * 100)
    : null
  return { score, assessed }
}

export function assessCareerFit(role: string, skills: Skill[]) {
  const requirements = CAREER_ROLES[role] ?? []
  const assessment = assessSkills(requirements, skills)
  const assessed = assessment.assessed.map((item, index) => ({
    ...item,
    target: requirements[index].target,
    status: item.level >= requirements[index].target ? 'Matched' as const : item.status === 'Missing' ? 'Missing' as const : 'Developing' as const,
  }))
  const totalWeight = requirements.reduce((sum, item) => sum + IMPORTANCE_WEIGHT[item.importance], 0)
  const score = totalWeight
    ? Math.round(assessed.reduce((sum, item) => sum + item.level * IMPORTANCE_WEIGHT[item.importance], 0) / (totalWeight * 100) * 100)
    : 0
  const nextSteps = [...assessed]
    .filter(item => item.status !== 'Matched')
    .sort((a, b) => IMPORTANCE_WEIGHT[b.importance] - IMPORTANCE_WEIGHT[a.importance] || (b.target - b.level) - (a.target - a.level))
  return {
    score,
    requirements: assessed,
    matched: assessed.filter(item => item.status === 'Matched'),
    developing: assessed.filter(item => item.status === 'Developing'),
    missing: assessed.filter(item => item.status === 'Missing'),
    nextSteps,
  }
}

export function profileCompletion(profile: CareerProfile, skills: Skill[]): number {
  const sections = [
    Boolean(profile.name.trim() && profile.headline.trim() && profile.location.trim()),
    profile.educationHistory.length > 0 || Boolean(profile.education.trim()),
    profile.workHistory.length > 0 || Boolean(profile.experience.trim()),
    skills.length > 0,
    profile.certifications.length > 0,
    profile.projects.length > 0,
    profile.interests.length > 0,
    profile.preferredRoles.length > 0,
  ]
  return Math.round(sections.filter(Boolean).length / sections.length * 100)
}

export function createRoadmapTask(tasks: Task[], input: Omit<Task, 'id' | 'done'>, id = Date.now()): Task[] {
  return [...tasks, { ...input, id, done: false }]
}

export function updateRoadmapTask(tasks: Task[], id: number, patch: Partial<Omit<Task, 'id'>>): Task[] {
  return tasks.map(task => task.id === id ? { ...task, ...patch } : task)
}

export function toggleRoadmapTask(tasks: Task[], id: number): Task[] {
  return tasks.map(task => task.id === id ? { ...task, done: !task.done } : task)
}

export function updateOpportunity(opportunities: Opportunity[], id: number, patch: Partial<Opportunity>): Opportunity[] {
  return opportunities.map(opportunity => opportunity.id === id ? { ...opportunity, ...patch, id } : opportunity)
}

export function deleteOpportunity(opportunities: Opportunity[], id: number): Opportunity[] {
  return opportunities.filter(opportunity => opportunity.id !== id)
}
