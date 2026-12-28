# Phase 3 Specification — Configurable Career Milestones

**Status:** Draft
**Source:** [Product roadmap](product-roadmap.md), Phase 3
**First-release scope:** Configurable milestones for the existing roadmap.

**Research status:** No user research was done. All user needs, preferences, target-user descriptions, and prioritisation inputs in this document are assumptions and remain unvalidated. This is a product-scope proposal, not evidence of demand.

## Problem hypothesis

CareerBridge currently groups roadmap tasks under fixed milestone labels. A user may need different groups or dates to organize career-related work around their own plan. Configurable milestones could make the existing roadmap more useful while preserving the tasks and progress users have already saved.

This need has not been validated.

## Target user assumption

The initial intended user is an individual using CareerBridge to organize career-related tasks while exploring or preparing for a role. The early-career persona in the existing product documents is illustrative; it has not been validated through research.

## Assumptions

- Fixed milestone labels may not fit every user's planning timeline.
- Users may want to name milestones, add optional dates, and move tasks between milestones.
- Existing users expect task data and completion state to survive milestone changes.
- Local browser storage remains sufficient for this feature.

All assumptions above are unvalidated. No interviews, surveys, usability research, or market research were conducted or are included in this personal-project scope.

## Goals

- Let users add, rename, date, and delete their own roadmap milestones.
- Let users assign new and existing tasks to a milestone or leave them unassigned.
- Preserve current task fields and explicit milestone associations.
- Persist changes locally and retain them after refresh.
- Avoid guessing task associations or silently removing tasks.

## First-release feature: configurable milestones

### Rules

**Dates**

- Start and end dates are optional. With neither date, a milestone is undated.
- If both dates are present, start must be on or before end.
- Dates use inclusive local calendar dates. Adjacent ranges are allowed; overlapping dated or open-ended ranges are not.
- A start date without an end date is open-ended into the future. An end date without a start date is open-ended into the past. These ranges participate in overlap checks.
- Past dates are allowed and retained as entered; the app does not shift or delete them automatically.

**Renaming**

- Names are required, trimmed, limited to 80 characters, and unique ignoring case for user-created or renamed milestones.
- A milestone has a stable ID. Renaming it updates its displayed label but does not change task assignments or other task fields.

**Deleting**

- An empty milestone can be deleted after confirmation.
- A milestone with tasks cannot be deleted until the user moves those tasks to another milestone or **Unassigned**.
- Deleting a milestone never deletes tasks or changes their IDs, titles, categories, due-date text, or completion state.

**Migrating existing tasks**

- A task with an explicit, non-empty legacy `milestone` label is assigned to a milestone with that exact label. Repeated exact labels map to the same milestone.
- Tasks without a usable label are **Unassigned**.
- The app does not infer a task's milestone from its order, title, category, due date, current date, or demo-data position.
- Migrated milestones have no dates unless the user adds dates. Migration preserves task IDs and all existing task fields, and repeated migration does not create duplicates.

### User stories and acceptance criteria

#### Create and edit milestones

**As a CareerBridge user,** I want to create and edit milestones so I can organize my roadmap around my own plan.

- I can add a milestone with a name and optional start and end dates.
- I can edit its name and dates; changes persist after refresh.
- Empty names, names longer than 80 characters, duplicate names ignoring case, invalid dates, reversed date ranges, and overlapping ranges are rejected with a clear error.
- Undated, open-ended, adjacent, and past-dated ranges follow the rules above.
- Reordering milestones changes display order only; it never changes dates or task assignments.
- Empty milestone and empty roadmap states are clear.

#### Assign and move tasks

**As a CareerBridge user,** I want to assign tasks to milestones or leave them unassigned so I can organize work without rewriting task details.

- I can choose a milestone or **Unassigned** when creating a task.
- I can change a task's milestone while editing it.
- Moving a task does not change its task-specific due-date text or completion state.
- Assignments persist after refresh.

#### Rename and delete safely

**As a CareerBridge user,** I want to rename or remove milestones without losing tasks.

- Renaming preserves the milestone ID and all task assignments.
- An empty milestone requires confirmation before deletion.
- A milestone with tasks cannot be deleted until each task has been moved to another milestone or **Unassigned**.
- Cancelling deletion leaves saved data unchanged.

#### Migrate existing work

**As an existing CareerBridge user,** I want the milestone feature to preserve my current roadmap.

- Explicit legacy milestone labels map by exact label; tasks without a usable label appear under **Unassigned**.
- No association is inferred from task order, dates, or other fields.
- A populated legacy workspace retains every task's ID, title, category, due-date text, completion state, and other saved fields.
- Migration is idempotent and does not duplicate milestone records after refresh.
- If local storage is unavailable or migration fails, the app reports an error and does not claim the change was saved.

### User flow

1. The user opens **Roadmap** and sees existing milestone labels and any **Unassigned** tasks.
2. The user adds a milestone, enters a required name, and optionally enters dates.
3. The user assigns new tasks to a milestone, or edits an existing task to move it.
4. To delete a milestone, the user first moves its tasks elsewhere or to **Unassigned**, then confirms deletion.
5. The app saves the changes locally; after refresh, milestones, assignments, and task details remain.

## Later

These are not Phase 3 first-release features:

- Review cadence or recurring reminders.
- Calendar export or calendar-provider integrations.
- Downloadable PDF or other progress summaries.
- Dashboard additions related to milestones, cadence, or progress.

Cloud sync and external AI remain separate Phase 4 roadmap items.

## Illustrative RICE

RICE is shown only as an **illustrative planning exercise**. No user research or usage data supports these inputs; they are not evidence, forecasts, or delivery commitments. Reach is a hypothetical affected-user count per quarter, impact is on a 0.25–3 scale, confidence is an unvalidated percentage, and effort is a rough person-week estimate.

| First-release work | Hypothetical reach | Illustrative impact | Unvalidated confidence | Rough effort (person-weeks) | Illustrative RICE |
|---|---:|---:|---:|---:|---:|
| Preserve and migrate existing task groups | 100 | 2.5 | 40% | 2 | 50 |
| Create, edit, and assign milestones | 70 | 2.5 | 30% | 3 | 17.5 |
| Validate date ranges | 55 | 2 | 25% | 2 | 13.75 |

These scores should not be used to predict adoption or claim user value. Migration is required for data integrity regardless of score.

## Risks

| Risk | Mitigation |
|---|---|
| Migration guesses an association or loses task data. | Map only explicit labels, send unlabeled tasks to **Unassigned**, and test populated legacy records. |
| Date rules surprise users. | Show date errors at the milestone form and keep past dates valid. |
| Rename or deletion detaches tasks. | Use stable milestone IDs; require tasks to be reassigned before deletion. |
| Duplicate legacy labels differ only by case. | Preserve exact legacy labels and their associations; apply case-insensitive uniqueness to new names and renames. |
| Browser data is unavailable or cleared. | Surface storage errors; document that local browser storage is not a backup or sync mechanism. |
