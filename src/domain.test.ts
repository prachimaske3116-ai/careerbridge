import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assessCareerFit,
  assessSkills,
  assignRoadmapTask,
  createRoadmapTask,
  deleteMilestone,
  deleteOpportunity,
  migrateLegacyTaskMilestones,
  milestonesFromLegacyTasks,
  normalizeCareerProfile,
  normalizeOpportunity,
  normalizeMilestones,
  profileCompletion,
  reorderMilestone,
  toggleRoadmapTask,
  updateMilestone,
  updateOpportunity,
  updateRoadmapTask,
  validateMilestone,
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

test('migrates only explicit legacy milestone labels and preserves task data', () => {
  const original: Task[] = [
    { id: 1, title: 'Apply for roles', category: 'Career', due: 'Friday', done: true, milestone: 'Next month' },
    { id: 2, title: 'Practice SQL', category: 'Learning', due: 'Oct 20', done: false, milestone: 'This month' },
    { id: 3, title: 'Unsorted task', category: 'Personal', due: 'Soon', done: false },
    { id: 4, title: 'Blank label', category: 'Personal', due: 'Later', done: false, milestone: '  ' },
  ]
  const milestones = milestonesFromLegacyTasks(original)
  const migrated = migrateLegacyTaskMilestones(original, milestones)

  assert.deepEqual(milestones.map(item => item.name), ['This month', 'Next month'])
  assert.equal(migrated[0].milestoneId, milestones[1].id)
  assert.equal(migrated[1].milestoneId, milestones[0].id)
  assert.equal(migrated[2].milestoneId, undefined)
  assert.equal(migrated[3].milestoneId, undefined)
  assert.deepEqual(migrated.map(({ id, title, category, due, done }) => ({ id, title, category, due, done })),
    original.map(({ id, title, category, due, done }) => ({ id, title, category, due, done })))
  assert.equal(migrateLegacyTaskMilestones(migrated, milestones), migrated)
  assert.deepEqual(normalizeMilestones(milestones), milestones)
})

test('validates milestone dates including overlap, open ranges, adjacency, and past dates', () => {
  const existing = [{ id: 'm1', name: 'January', startDate: '2026-01-01', endDate: '2026-01-31' }]
  const candidate = (name: string, startDate: string, endDate: string) => ({ name, startDate, endDate })

  assert.equal(validateMilestone(candidate('February', '2026-02-01', '2026-02-28'), existing), null)
  assert.equal(validateMilestone(candidate('Overlap', '2026-01-31', '2026-02-10'), existing), 'Milestone date ranges cannot overlap.')
  assert.equal(validateMilestone(candidate('Open past overlap', '', '2026-01-01'), existing), 'Milestone date ranges cannot overlap.')
  assert.equal(validateMilestone(candidate('Open future overlap', '2026-01-31', ''), existing), 'Milestone date ranges cannot overlap.')
  assert.equal(validateMilestone(candidate('Open future', '2026-02-01', ''), existing), null)
  assert.equal(validateMilestone(candidate('Undated', '', ''), existing), null)
  assert.equal(validateMilestone(candidate('Past', '2025-01-01', '2025-01-31'), existing), null)
  assert.equal(validateMilestone(candidate('Backwards', '2026-03-01', '2026-02-01'), existing), 'The start date must be on or before the end date.')
  assert.equal(validateMilestone(candidate('Invalid day', '2026-02-30', ''), existing), 'Enter a valid start date.')
  assert.equal(validateMilestone(candidate('x'.repeat(81), '', ''), existing), 'Milestone names must be 80 characters or fewer.')
  assert.equal(validateMilestone(candidate('january', '', ''), existing), 'A milestone with that name already exists.')
  assert.equal(validateMilestone(candidate('   ', '', ''), existing), 'Enter a milestone name.')
})

test('renaming preserves task association and deletion requires reassignment', () => {
  const milestones = [{ id: 'm1', name: 'Portfolio', startDate: '', endDate: '' }]
  const tasks: Task[] = [
    { id: 7, title: 'Publish case study', category: 'Portfolio', due: 'Friday', done: true, milestone: 'Portfolio', milestoneId: 'm1' },
  ]
  const renamed = updateMilestone(milestones, tasks, 'm1', { name: 'Case studies' })

  assert.equal(renamed.milestones[0].id, 'm1')
  assert.equal(renamed.milestones[0].name, 'Case studies')
  assert.equal(renamed.tasks[0].milestoneId, 'm1')
  assert.equal(renamed.tasks[0].milestone, 'Case studies')
  assert.equal(renamed.tasks[0].due, 'Friday')
  assert.equal(renamed.tasks[0].done, true)
  assert.throws(() => deleteMilestone(renamed.milestones, renamed.tasks, 'm1'), /Move assigned tasks/)

  const unassigned = assignRoadmapTask(renamed.tasks, 7)
  assert.equal(unassigned[0].milestoneId, undefined)
  assert.equal(unassigned[0].milestone, undefined)
  assert.deepEqual(deleteMilestone(renamed.milestones, unassigned, 'm1'), [])
})

test('reordering milestones changes order without mutating milestones', () => {
  const milestones = [
    { id: 'm1', name: 'First', startDate: '', endDate: '' },
    { id: 'm2', name: 'Second', startDate: '', endDate: '' },
  ]
  const moved = reorderMilestone(milestones, 'm2', -1)

  assert.deepEqual(moved.map(item => item.id), ['m2', 'm1'])
  assert.deepEqual(milestones.map(item => item.id), ['m1', 'm2'])
  assert.equal(reorderMilestone(milestones, 'm1', -1), milestones)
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
