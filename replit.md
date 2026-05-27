# Analysis Platform

An algorithmic analysis engine that connects business, cultural, community, regional, and creative information to produce actionable recommendations.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Storage: Local JSON filesystem (`local-data/` directory — no external database)
- Validation: Zod (`zod/v4`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `artifacts/api-server/src/lib/storage.ts` — JSON file read/write layer
- `artifacts/api-server/src/lib/algorithm/` — scoring engine, recommender, design profiler
- `artifacts/api-server/src/routes/` — one file per module
- `local-data/` — runtime JSON storage (gitignored, created on first write)

## Architecture decisions

- **No external database**: All data persisted as JSON files in `local-data/` on the local filesystem. Simple, portable, no provisioning needed.
- **No AI in Phase 1**: Algorithm is purely rule-based scoring and template-driven recommendations. Mistral AI integration is planned for Phase 2.
- **OpenAPI-first**: Spec defines the contract; codegen produces Zod schemas and React Query hooks. Server uses Zod for validation.
- **5 analysis dimensions**: business, community, cultural, regional, creative. Every piece of user input contributes weighted scores to these dimensions.
- **Algorithm flow**: load inputs → score dimensions → gap analysis → resource matching → generate recommendations → generate design profile → write results.

## Product — 8 Modules

| Module | Endpoint | Purpose |
|---|---|---|
| Identity | `PUT /api/identity` | User profile: name, role, sector, region, goals, strengths, interests |
| Cultural Frameworks | `CRUD /api/cultural-frameworks` | International/mindset lenses: regional, industry, community, creative, mindset, global |
| Integrations | `CRUD /api/integrations` | External sources: URL, RSS feed, API, database |
| Brainstorm | `CRUD /api/brainstorm` | Input items: PDF, doc, image, video, audio, text, URL, note |
| Ecosystem | `CRUD /api/ecosystem` | Resources: funding, partner, venue, service, tool, network, event, organization |
| Recommendations | `CRUD /api/recommendations` | Algorithmic + manual structured action plans |
| Design | `GET /api/design` | Font/color/layout profile derived from analysis |
| Inventory | `GET /api/inventory` | Summary count of all stored data |
| Analyze | `POST /api/analyze` | Run the full algorithm, returns scores + recommendations + design profile |

## Algorithm Logic

**Scoring**: Each input item (identity, frameworks, brainstorm, integrations) contributes points to dimensions via keyword matching, type-to-dimension mapping, and sector-specific boosts.

**Gap analysis**: Dimensions scoring below 33% normalized are flagged as gaps; above 66% are strengths.

**Recommendation generation**: For each gap/weak dimension, templated recommendations are generated with specific action steps and matched ecosystem resources.

**Design profiling**: Sector-specific palettes, font pairings, and aesthetic tags are derived from scores + cultural frameworks + regional context.

## User preferences

- No visual layer until internal logic is fully established
- No OpenAI — Mistral AI planned for Phase 2
- No external database — local filesystem storage only
- No cloud dependencies in Phase 1

## Gotchas

- `local-data/` is created automatically on first write — do not commit it
- Run `POST /api/analyze` to trigger scoring; it overwrites algorithmic recommendations but preserves manual ones
- The `GET /api/design` endpoint returns 404 until `/api/analyze` has been run at least once
