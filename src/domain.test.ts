import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assessCareerFit,
  assessSkills,
  createRoadmapTask,
  deleteOpportunity,
  normalizeCareerProfile,
  normalizeOpportunity,
  profileCompletion,
  toggleRoadmapTask,
  updateOpportunity,
  updateRoadmapTask,
  type Opportunity,
  type Skill,
  type Task,
} from './domain.ts'

const skills: Skill[] = [
  { name: 'SQL', level: 60, target: 80 },
  { name: 'User research', level: 100, target: 90 },
]

test('migrates a legacy profile without losing existing fields', () => {
  const profile = normalizeCareerProfile({
    name: 'Sam', education: 'BSc Computer Science', experience: 'Product intern',
    target: 'Product Analyst',
  })

  assert.equal(profile.education, 'BSc Computer Science')
  assert.equal(profile.experience, 'Product intern')
  assert.deepEqual(profile.preferredRoles, ['Product Analyst'])
  assert.deepEqual(profile.educationHistory, [])
  assert.deepEqual(profile.workHistory, [])
})

test('scores requirements using importance-weighted proficiency and exposes coverage', () => {
  const result = assessSkills([
    { name: 'SQL', importance: 'High' },
    { name: 'User research', importance: 'Low' },
    { name: 'Untracked competency', importance: 'Medium' },
  ], skills)

  assert.equal(result.score, 47)
  assert.equal(result.assessed.find(item => item.name === 'SQL')?.status, 'Developing')
  assert.equal(result.assessed.find(item => item.name === 'User research')?.status, 'Matched')
  assert.equal(result.assessed.find(item => item.name === 'Untracked competency')?.status, 'Missing')
})

test('career fit explains missing and developing skills and ranks important next steps', () => {
  const result = assessCareerFit('Product Analyst', skills)

  assert.equal(result.score, 31)
  assert.ok(result.matched.some(item => item.name === 'User research'))
  assert.ok(result.developing.some(item => item.name === 'SQL'))
  assert.equal(result.nextSteps[0]?.name, 'Data analysis')
})

test('opportunity migration retains legacy skills and adds editable requirement metadata', () => {
  const opportunity = normalizeOpportunity({
    id: 8, company: 'Northstar', title: 'Analyst', deadline: '2027-01-01',
    status: 'Applied', skills: ['SQL', 'User research'],
  })

  assert.equal(opportunity.id, 8)
  assert.deepEqual(opportunity.skills, ['SQL', 'User research'])
  assert.deepEqual(opportunity.requirements, [
    { name: 'SQL', importance: 'Medium' },
    { name: 'User research', importance: 'Medium' },
  ])
})

test('roadmap task workflow creates, edits, and completes tasks immutably', () => {
  const original: Task[] = []
  const created = createRoadmapTask(original, {
    title: 'Build a case study', category: 'Portfolio', due: 'Friday', milestone: 'This month',
  }, 12)
  const edited = updateRoadmapTask(created, 12, { title: 'Publish a case study' })
  const completed = toggleRoadmapTask(edited, 12)

  assert.equal(original.length, 0)
  assert.equal(completed[0].title, 'Publish a case study')
  assert.equal(completed[0].done, true)
  assert.equal(edited[0].done, false)
})

test('opportunity workflow updates status and notes, then removes the selected item', () => {
  const item = normalizeOpportunity({ id: 4, company: 'A', title: 'Role', skills: ['SQL'] })
  const original: Opportunity[] = [item]
  const updated = updateOpportunity(original, 4, { status: 'Interviewing', notes: 'Prepare examples' })
  const deleted = deleteOpportunity(updated, 4)

  assert.equal(original[0].status, 'Saved')
  assert.equal(updated[0].status, 'Interviewing')
  assert.equal(updated[0].notes, 'Prepare examples')
  assert.deepEqual(deleted, [])
})

test('profile completion reflects saved sections rather than a fixed score', () => {
  const emptyProfile = normalizeCareerProfile({
    name: '', headline: '', location: '', education: '', experience: '', target: '',
    preferredRoles: [], interests: [],
  })
  assert.equal(profileCompletion(emptyProfile, []), 0)
  assert.ok(profileCompletion(normalizeCareerProfile({}), skills) > 0)
})
