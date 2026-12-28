# CareerBridge

CareerBridge is a personal career intelligence application for one individual. It combines a career profile, role-fit assessment, skill-gap prioritisation, development roadmap, opportunity tracking, and a local career copilot.

## MVP modules

- Personal career profile
- Career fit assessment
- Skill gap intelligence
- Editable 12-week roadmap
- Manual opportunity tracker
- Rules-based career copilot
- Local progress dashboard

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
- [Success metrics](docs/success-metrics.md)
- [Assumptions and risks](docs/assumptions-and-risks.md)
