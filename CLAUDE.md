# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository state

This is a design/prototype repository for a course project (双创众筹管理系统). It contains static HTML/CSS/JS prototypes, database DDL and demo data, and API contracts. There is **no backend code, build step, package manager, linter, or test framework** in the repo. `Profile.md` specifies the intended production stack (Spring Boot 3 + MyBatis-Plus, Oracle, Vue3 + Element Plus + ECharts) but none of it is implemented here — do not assume a Vue app or Maven project exists.

## Commands

### Preview the prototypes

No build required; the pages are static and use plain global scripts.

```bash
cd design/client && python -m http.server 8000   # http://localhost:8000
cd design/admin  && python -m http.server 8001   # http://localhost:8001
```

Baseline acceptance size is **1440×900**. Fonts, Phosphor icons, and ECharts load from CDNs, so offline preview loses those; the stats pages have a bar-list fallback when ECharts fails.

### Database (Oracle, SQL*Plus)

`db_sql/crebas.sql` starts with `DROP TABLE/SEQUENCE` statements — it wipes the schema before recreating it. `demo_projects.sql` uses fixed primary keys and does not clean up, so rerunning requires `crebas.sql` first.

```bash
sqlplus user_coward/coward123@<dsn> @db_sql/crebas.sql
sqlplus user_coward/coward123@<dsn> @db_sql/demo_projects.sql
sqlplus user_coward/coward123@<dsn> @db_sql/verify.sql
```

After `verify.sql`, every query must return 0 rows except check 5.2, which must return exactly one row with count `1`.

### API smoke requests

Open [test_api/requests.http](test_api/requests.http) with the VS Code REST Client extension (or import into Apifox/Postman). `@host` defaults to `http://localhost:8080`; point it at a mock server when the backend is unavailable. Response samples live in [test_api/mock/](test_api/mock/).

## Architecture

### Data pipeline: SQL → mapping doc → JS projection

The database is the source of truth, and the prototype data files are hand-maintained projections of it:

- [db_sql/FIELD-MAPPING.md](db_sql/FIELD-MAPPING.md) maps every visible page value to a table/column or derived formula. Update it whenever page fields or SQL change.
- `design/client/data.js` projects `CROWD_PROJECT` + `PROJECT_CATEGORY` + `USER_INFO` + `FUNDING_CONTRACT` + `CHAT_MESSAGE`. The same array feeds the hall, detail, contract, profile, publish, and stats pages — change data in one place, not per page.
- `design/admin/admin-data.js` projects `CROWD_PROJECT`, `PROJECT_CATEGORY`, and `OPERATION_LOG`.

Media is not normalized into its own table. `CROWD_PROJECT.MATERIALS_URL` is newline-separated `IMG|…` / `VID|…|name|size` / `DOC|format|name|size|url` records, parsed by `parseMaterialsUrl()` in `data.js`. The encoding is documented in FIELD-MAPPING.md §3.

### User-facing prototype (`design/client/`)

Six pages: `index`, `project`, `contract`, `profile`, `publish`, `stats`. Shared files are loaded in this order and rely on globals:

1. `chrome.js` — nav/footer templates, icons, toast, login/register/reset modal, auth and signing helpers.
2. `data.js` — categories, projects, formatters, seed signed contracts, conversations.
3. `<page>.js` — renders that page into its HTML skeleton.

Client state is browser-local and demo-only:

- `crowd:user` — login state; `isAuthed()` / `readUser()` gate the protected pages.
- `crowd:signed:<projectId>` — signed contract record.
- `crowd:project:<projectId>` — status overrides after resubmission.
- Demo login `lin@backer.com` / `123456`; any email with a 6+ character password also works, so do not add strict password validation to the prototype.

Page flows and section order are documented in [design/STRUCTURE.md](design/STRUCTURE.md); treat it as authoritative when changing layouts.

### Admin prototype (`design/admin/`)

Eight pages: `index` (workbench), `review`, `review-detail`, `projects`, `project-detail`, `categories`, `stats`, `logs`. Each page mounts `#admin-root`; `admin-chrome.js` renders the 280px sidebar, 72px topbar, page head, and toast. Review approve/reject decisions persist in `crowd:admin:reviews` and are merged over `ADMIN_REVIEWS` by both list and detail pages.

Admin uses the Ayla SaaS admin system: Public Sans, hex tokens in `admin.css` `:root`, 12-column 1080px content grid, Phosphor **regular** icons only (`ph-*-fill` does not render).

### Two separate design systems

| End | Directory | System | Authoritative tokens |
|---|---|---|---|
| Client | `design/client/` | Inter + OKLCH, glass, 7-size type scale | `styles.css` `:root`, [design/DESIGN.md](design/DESIGN.md) |
| Admin | `design/admin/` | Public Sans + hex, white sidebar, cards/tables | `admin.css` `:root` |

Before editing either page set, read the project skill [.claude/skills/crowdfunding-design-tokens/SKILL.md](.claude/skills/crowdfunding-design-tokens/SKILL.md). It contains the exact color, type, spacing, radius, and component measurements. Do not mix tokens between the two ends. The client allows only 12/14/17/21/34/40/64px type and 8/11/18/9999px radii; admin body text uses `gray-600` or darker, never `gray-400`.

### API contract (`test_api/`)

[test_api/README.md](test_api/README.md) is the contract authority: uniform `{ code, message, data }` envelope, camelCase JSON mapped from `UPPER_SNAKE` columns, two-decimal amounts in yuan, `yyyy-MM-dd HH:mm:ss` times, `pageNum`/`pageSize` with `{ list, total }`, and a fixed 5-part format per endpoint in `client-api.md` / `admin-api.md`. This directory documents contracts only — do not change prototype pages or SQL while editing it.

## Domain rules that are easy to get wrong

- **Amount wording:** use 「意向认购」, never 「已筹」. Contracts are signed online but funds settle offline; `CURRENT_AMOUNT` is not platform revenue. Success rate counts only finished projects: `STATUS 2 / (STATUS 2 + STATUS 3)`.
- **Project status:** `0` 审核中, `1` 众筹中, `2` 筹款成功, `3` 筹款失败, `4` 已驳回. The admin review UI labels the same column 待审核 / 已通过 / 已驳回 (0 / 1 / 4) — map carefully.
- **Column name typos are deliberate:** `OPERATION_LOG.OPERATION_TYPR` and `OPTERATION_TIME` must keep their spelling in SQL, JSON, and docs.
- **Demo data coherence:** `db_sql/demo_projects.sql` is both the page dataset and the fixture for `verify.sql`. Changing it can break the 12 invariants.
- **UI copy is Chinese**; keep terminology consistent across pages (e.g. 项目大厅, 发起人, 单人限额, 融资金额「万」 formatting).
