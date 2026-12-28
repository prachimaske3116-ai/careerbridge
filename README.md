# CareerBridge

CareerBridge is a personal career intelligence application for one individual. It combines a career profile, role-fit assessment, skill-gap prioritisation, development roadmap, opportunity tracking, and a local career copilot.

## Features

- Personal career profile
- Career fit assessment
- Skill gap intelligence
- Editable roadmap with configurable milestones
- Manual opportunity tracker
- Rules-based career copilot
- Local progress dashboard

## Career roadmap milestones

Create milestones with optional start and end dates, then assign roadmap tasks to them. Date ranges cannot overlap; past and undated milestones are allowed. A task's due date remains separate from its milestone dates.

Milestones and task assignments are saved locally. On first use, existing tasks with an explicit milestone label are grouped under that label. Tasks without a usable label stay **Unassigned**; CareerBridge does not infer a milestone from task order or due dates. Renaming a milestone preserves its task assignments. To delete a milestone, first move its tasks to another milestone or **Unassigned**.

## Run locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Run the domain workflow tests:

```bash
npm test
```

The initial workspace includes clearly labelled demonstration data. User edits are persisted in browser localStorage. No account, backend, recruitment integration, or paid AI API is required for the MVP.
Resume files are stored locally in IndexedDB and are not parsed automatically.

## Product documents

- [Product vision](docs/product-vision.md)
- [Problem statement](docs/problem-statement.md)
- [Target persona](docs/persona.md)
- [Jobs to Be Done](docs/jobs-to-be-done.md)
- [Product requirements](docs/prd.md)
- [User journeys](docs/user-journeys.md)
- [MVP prioritisation](docs/mvp-prioritisation.md)
- [RICE prioritisation](docs/rice-prioritisation.md)
- [Roadmap](docs/product-roadmap.md)
- [Phase 3 specification](docs/phase-3-spec.md)
- [Success metrics](docs/success-metrics.md)
- [Assumptions and risks](docs/assumptions-and-risks.md)
