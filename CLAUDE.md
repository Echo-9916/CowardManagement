# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository state

Course project (双创众筹管理系统) organized into five top-level folders:

- `design/client/`, `design/admin/` — static HTML/CSS/JS prototypes (user and admin).
- `backend/` — Spring Boot 3.3.5 + Java 21 + MyBatis-Plus; auth, project hall, and health endpoints.
- `frontend/` — Vite + Vue3; `index.html` is the C-end app and `admin.html` is the admin app. Both reuse their respective prototype CSS directly.
- `backend/db/` — Oracle DDL, demo data, invariant checks, field mapping.
- `docs/` — requirements, PowerDesigner models, API contracts, design notes, plans.

[docs/requirements/Profile.md](docs/requirements/Profile.md) nominally targets Spring Boot + MyBatis-Plus, Oracle, Vue3 + Element Plus + ECharts. The implemented frontend deliberately does **not** use Element Plus: both apps reuse their `design/client` / `design/admin` prototype CSS so pages stay 1:1 with the design. C-end: auth, project hall, project detail, contract signing/list/detail, profile, publish/resubmit, uploads, and financing stats. Admin: workbench, review, project management, categories, platform stats, and operation logs. Messages are still a placeholder.

## Commands

### Backend

```bash
cd backend
mvn -Dtest=HealthControllerTest test          # requires the Oracle container + demo data
mvn -DskipTests package
java -jar target/crowdfunding-backend-0.0.1-SNAPSHOT.jar
```

`application.yml` reads `DB_URL` (default `jdbc:oracle:thin:@//localhost:1521/FREEPDB1`), `DB_USERNAME` (default `user_coward`), and `DB_PASSWORD` (default `coward123`).

### Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (C-end) and /admin.html (admin), proxies /api to :8080
npm run build
```

### Integration smoke

Start the backend on `8080` and Vite on `5173`, then:

```bash
node scripts/smoke.mjs
```

It checks health, auth (login/session/401/logout), project hall, project detail, my contracts and project detail, my projects, stats aggregation, C-end routes, plus admin workbench/review/categories/stats/logs/page-entry/permission checks. Exit code 0 means all checks passed.

### Static prototypes

No build step:

```bash
cd design/client && python -m http.server 8000
cd design/admin  && python -m http.server 8001
```

Baseline acceptance size is **1440×900**. Fonts, Phosphor icons, and ECharts load from CDNs; stats pages fall back to bar lists when ECharts fails.

### Database (Oracle, SQL*Plus)

`backend/db/crebas.sql` starts with `DROP TABLE/SEQUENCE` — it wipes the schema before recreating it. Run `plsql.sql` next for the timestamp triggers and PL/SQL packages, then `demo_projects.sql` (fixed primary keys, so rerunning requires `crebas.sql` first), then `verify.sql`. `reset_demo.sql` wraps all four for a one-command restore (it must run from the directory containing the other scripts).

```bash
sqlplus user_coward/coward123@<dsn> @backend/db/crebas.sql
sqlplus user_coward/coward123@<dsn> @backend/db/plsql.sql
sqlplus user_coward/coward123@<dsn> @backend/db/demo_projects.sql
sqlplus user_coward/coward123@<dsn> @backend/db/verify.sql
```

In this environment Oracle runs in the Docker container `oracle-dev` and there is no host `sqlplus`; pipe the scripts through `docker exec -i oracle-dev bash -lc 'export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; sqlplus ...'`. After `verify.sql`, every query must return 0 rows except check 5.2, which must return one row with count `1`.

### API smoke requests

Open [docs/api/requests.http](docs/api/requests.http) with the VS Code REST Client extension (or import into Apifox/Postman). `@host` defaults to `http://localhost:8080`; response samples live in [docs/api/mock/](docs/api/mock/).

## Architecture

### Backend (`backend/`)

- `com.crowdfunding.common` — `ApiResponse<T>` (`{ code, message, data }`), `BusinessException(code, message)`, and `GlobalExceptionHandler` (business/validation errors map to their HTTP status; unexpected errors return 500 + `code: 500`).
- `com.crowdfunding.health` — `HealthController` → `HealthService` → `HealthMapper`; the mapper runs `SELECT COUNT(*) FROM CROWD_PROJECT`, so the endpoint proves the Oracle connection rather than returning a constant.
- `com.crowdfunding.auth` — classic three layers: `controller` → `service` (interface) → `service.impl` → `mapper` → `entity`; DTOs and VOs sit beside them. `UserInfoMapper` extends MyBatis-Plus `BaseMapper`, `nextUserId()` pulls `SEQ_USER_INFO.NEXTVAL`, and `updatePassword()` updates by ID.
- Session auth: login writes `userId` into `HttpSession`; `/api/auth/me` reads it; `POST /api/auth/logout` invalidates it (an implementation extra, not in the original contract). Passwords use BCrypt (`spring-security-crypto`); register/reset verification code is fixed `123456` (no mail).
- `com.crowdfunding.project` — C-end and admin project APIs share this feature package; admin classes keep the `Admin` prefix (`AdminProjectController`, `AdminProjectService`, `AdminProjectMapper`, `AdminProjectVO`). C-end `ProjectMapper` is an XML mapper ([ProjectMapper.xml](backend/src/main/resources/mapper/ProjectMapper.xml)). `GET /api/projects` defaults to `STATUS IN (1,2,3)` and `PROJECT_ID ASC`, and supports `keyword`, `categoryId`, `minAmount`, `maxAmount`, `minSuccessRate`, `maxSuccessRate`, `createdWithinDays`, `sort` (`default`/`latest`/`ending`/`amount`/`rate`), `pageNum`, `pageSize`, returning `{ total, list }`. `GET /api/projects/{id}` returns the detail with creator, limits, derived progress, and parsed `materials` (`images` / `videos` / `docs`); non-published or missing IDs return 404. `POST /api/projects` publishes via MyBatis (`STATUS = 0`), `POST /api/projects/{id}/resubmit` calls Oracle `pkg_project.resubmit_project` to return a rejected project to review, and `GET /api/my/projects` powers the profile's "我发起的" tab.
- `com.crowdfunding.contract` — signing (`POST /api/contracts/sign`), my contracts (`GET /api/contracts`), and contract detail (`GET /api/contracts/{id}`). Java validates status/limit, generates `CF-yyyyMMdd-000n`, converts the amount with `ChineseAmountUtils`, then calls the Oracle procedure `pkg_contract.sign_contract` through a MyBatis CALLABLE statement; the procedure locks the project row, revalidates, inserts the contract, increments `CURRENT_AMOUNT`, and writes `OPERATION_LOG`.
- `com.crowdfunding.stats` — C-end `GET /api/stats/summary` and admin `GET /api/admin/stats/summary` share this package; admin classes keep the `Admin` prefix. C-end filters published projects by category/time/amount/rate and returns `overview`, `byCategory`, `byPeriod`, `ranking`, and `scatter` (with cover/status/limit fields for the prototype charts/table).
- `com.crowdfunding.category` — admin category list/create/update/delete (`/api/admin/categories`), including the "referenced category cannot be renamed/deleted" guard.
- `com.crowdfunding.workbench` — admin workbench overview (`/api/admin/workbench/overview`): KPI, audit queue, recent logs, attention, and 7/30/90-day trend.
- `com.crowdfunding.log` — admin operation-log query (`/api/admin/logs`) with module/type/outcome/range/keyword filters.
- `com.crowdfunding.upload` — `POST /api/uploads` stores whitelisted files under `uploads/` and returns `/uploads/...`; [WebConfig.java](backend/src/main/java/com/crowdfunding/config/WebConfig.java) serves them. The directory is gitignored.
- **Lombok convention:** all response/VO/entity classes use `@Data @Builder` and are constructed through their builder. Request DTOs stay `@Data` for Jackson deserialization. Do not add `@AllArgsConstructor` or call constructors for data objects.
- **PL/SQL:** `backend/db/plsql.sql` (separate from the table DDL) defines the timestamp triggers plus `pkg_contract.sign_contract`, `pkg_project.resubmit_project`, and `pkg_admin_project.audit_project`. [ContractMapper.java](backend/src/main/java/com/crowdfunding/contract/mapper/ContractMapper.java), [ProjectMapper.java](backend/src/main/java/com/crowdfunding/project/mapper/ProjectMapper.java), and [AdminProjectMapper.java](backend/src/main/java/com/crowdfunding/project/mapper/AdminProjectMapper.java) invoke them with `{CALL ...}` + `StatementType.CALLABLE`. Publish remains MyBatis-Plus per contract.
- Add business APIs as their own packages following the same layers. Keep service interfaces separate from `service.impl`.
- Timestamp triggers on `USER_INFO`, `PROJECT_CATEGORY`, and `CROWD_PROJECT` auto-fill create time on INSERT and refresh update time on UPDATE. Do not manually set update time in SQL; see `backend/db/FIELD-MAPPING.md` §11.

### Frontend (`frontend/`)

- The UI is a 1:1 port of the `design/client` home prototype. `src/main.js` imports `design/client/styles.css` and `app.css` directly; [frontend/index.html](frontend/index.html) loads Inter + Remix Icon. Do not reintroduce Element Plus or ad-hoc component styles — reuse the prototype classes.
- `vite.config.js` proxies `/api` to `http://localhost:8080`; code uses relative paths only.
- `src/api.js` is the shared Axios instance (`baseURL: '/api'`, `withCredentials: true`). `src/router/client.js` defines `/` (HomeView), `/project/:id`, `/contract/:id`, `/profile`, `/publish`, and `/stats`; `src/App.vue` is the shared layout with header, footer, toast, account modal, and provided auth helpers. The footer is hidden on `/contract/:id` to match the prototype.
- `src/views/client/HomeView.vue` composes hero/stats, hall, how-it-works, safeguards, and FAQ. `src/components/client/ProjectHall.vue` is the prototype hall: custom category pills, custom filter dropdowns, skeleton/progress, 4/2/1-column cards, placeholder fillers, and custom pagination. Card descriptions are clamped to exactly 3 lines with an ellipsis (`.project-card-summary`). Cards are `router-link`s to project detail.
- `src/views/client/ProjectDetail.vue` ports `design/client/project.js`: breadcrumb, gallery with video/thumbnails/lightbox, tags, spec row, materials actions, related projects, and the sticky support card. The support button opens the login modal for guests or routes to `/contract/:id`.
- `src/views/client/ContractView.vue` ports the A4 contract pagination/signature/amount-uppercase/success-dialog flow; `ProfileView.vue` covers orders/projects (messages placeholder); `PublishView.vue` covers publish/resubmit, uploads, declaration modal, and success countdown; `StatsView.vue` renders the ECharts bubble/rose charts and ranking table.
- `src/components/client/AccountModal.vue` is the prototype login/register/reset dialog wired to the auth API (including the fixed `123456` code; register auto-logs in).
- Cover URLs come from the backend as `./assets/...`; components rewrite the leading `./` to `/`. Demo assets are copied to [frontend/public/assets](frontend/public/assets) — if `design/client/assets` changes, re-copy them.
- Vue Router is in place; Pinia is not. Header/footer links all resolve to real routes. The messages tab is a placeholder because the message APIs are intentionally out of scope.

### Admin app (shared `frontend/src/`)

- Separate Vite entry [frontend/admin.html](frontend/admin.html) at `http://localhost:5173/admin.html#/workbench`; it loads `src/admin.js`, imports `design/admin/admin.css`, and does not share the C-end stylesheet.
- C-end is the default entry. A role-1 user signed in on C-end sees 进入工作台 in the top-right account menu, which opens the admin entry; logging out in admin clears the session and returns to the C-end root.
- The admin entry has no login form. Unauthenticated or non-admin visitors are redirected to the C-end root; sign in there as an admin (`zhoumin@admin.com` / `123456`) and use 进入工作台 from the nickname menu.
- Routes are in `src/router/admin.js`: `/workbench`, `/review`, `/review/:id`, `/projects`, `/projects/:id`, `/categories`, `/stats`, `/logs`. Views live in `src/views/admin/`, admin-only components in `src/components/admin/`, and shared/format helpers in `src/utils/`.
- Pages reuse the admin prototype classes (`a-shell`, `a-card`, `a-table`, `a-kpi`, `a-modal`, `a-chart`, etc.). Admin APIs live under `/api/admin/**` and every controller calls `SessionUtils.requireAdmin(session)`.
- Workbench queue/trend, review approve/reject, category CRUD, platform charts, and the log filter all call the backend; no mock `admin-data.js` is used at runtime.

### Static prototypes (`design/`)

- `design/client/`: six pages (`index`, `project`, `contract`, `profile`, `publish`, `stats`). Each page loads `chrome.js` → `data.js` → `<page>.js`, relying on globals. `chrome.js` owns nav/footer/toast/login modal/auth helpers; `data.js` is the single project dataset and formatter source.
- Client state is browser-local: `crowd:user`, `crowd:signed:<projectId>`, `crowd:project:<projectId>`. Demo login `lin@backer.com` / `123456`; any email with a 6+ character password also works.
- `design/admin/`: eight pages mounting `#admin-root`; `admin-chrome.js` renders the sidebar/topbar/page head, `admin-data.js` mirrors the database, and review decisions persist in `crowd:admin:reviews`.
- Page flows are in [design/STRUCTURE.md](design/STRUCTURE.md); client visual rules are in [design/DESIGN.md](design/DESIGN.md).

### Data pipeline

- [backend/db/FIELD-MAPPING.md](backend/db/FIELD-MAPPING.md) maps every visible page value to a table/column or derived formula. Update it whenever page fields or SQL change.
- `design/client/data.js` projects `CROWD_PROJECT` + `PROJECT_CATEGORY` + `USER_INFO` + `FUNDING_CONTRACT` + `CHAT_MESSAGE`; `design/admin/admin-data.js` projects `CROWD_PROJECT`, `PROJECT_CATEGORY`, and `OPERATION_LOG`.
- Media lives in `CROWD_PROJECT.MATERIALS_URL` as newline-separated `IMG|…` / `VID|…|name|size` / `DOC|format|name|size|url` records. The static prototype parses it with `parseMaterialsUrl()`; the backend extracts the first `IMG|` line for the hall cover.
- Project hall is public and shows only `STATUS IN (1,2,3)`; `successRate = CURRENT_AMOUNT / TARGET_AMOUNT × 100` and `daysLeft = CEIL(DEADLINE - SYSDATE)` are derived in SQL.

### API contract (`docs/api/`)

[docs/api/README.md](docs/api/README.md) is the contract authority: uniform `{ code, message, data }` envelope, camelCase JSON mapped from `UPPER_SNAKE` columns, two-decimal amounts in yuan, `yyyy-MM-dd HH:mm:ss` times, `pageNum`/`pageSize` with `{ list, total }`, and a fixed 5-part format per endpoint in `client-api.md` / `admin-api.md`. This directory documents contracts only — do not change prototype pages or SQL while editing it.

PL/SQL call sites, parameters, error codes, and transaction semantics are documented in [docs/PLSQL.md](docs/PLSQL.md).

### Apifox automation (`docs/apifox/`)

[docs/apifox/README.md](docs/apifox/README.md) is the authority for the live project: project `9134246`, environment `50999973` (`http://localhost:8080`). Read-only suite `47173` (92 cases + 2 scenarios = 103 steps) lives on main:

```bash
apifox test-suite run 47173 --project 9134246 \
  --environment 50999973 --reporters cli,json
```

The 92 read cases' assertion updates live on AI branch `ai/20261213-from-main-case-assertions`; merge that branch before expecting suite `47173` on main to use the predicate/invariant assertions.

Write-flow suite `47681` (23 cases) lives on AI branch `ai/20261213-from-main-write-cases`; reset the demo DB before running it (`backend/db/reset_demo.sql`):

```bash
apifox test-suite run 47681 --project 9134246 \
  --branch ai/20261213-from-main-write-cases \
  --environment 50999973 --reporters cli,json
```

The environment must keep both `baseUrls.default` and the empty-string key (`{"default": "...", "": "..."}`); otherwise endpoints without a service resolve to `http:///api/...`. `docs/apifox/coverage.md` records the per-endpoint audit; `cases/`, `write-cases/`, `suites/full-suite.json`, and `suites/write-suite.json` mirror the live definitions.

### Design systems

| End | Directory | System | Authoritative tokens |
|---|---|---|---|
| Client | `design/client/` | Inter + OKLCH, glass, 7-size type scale | `styles.css` `:root`, [design/DESIGN.md](design/DESIGN.md) |
| Admin | `design/admin/` | Public Sans + hex, white sidebar, cards/tables | `admin.css` `:root` |

Before editing either page set, read [.claude/skills/crowdfunding-design-tokens/SKILL.md](.claude/skills/crowdfunding-design-tokens/SKILL.md). Do not mix tokens between the two ends. Client allows only 12/14/17/21/34/40/64px type and 8/11/18/9999px radii; admin body text uses `gray-600` or darker, never `gray-400`.

## Domain rules that are easy to get wrong

- **Amount wording:** use 「意向认购」, never 「已筹」. Contracts are signed online but funds settle offline; `CURRENT_AMOUNT` is not platform revenue. Success rate counts only finished projects: `STATUS 2 / (STATUS 2 + STATUS 3)`.
- **Project status:** `0` 审核中, `1` 众筹中, `2` 筹款成功, `3` 筹款失败, `4` 已驳回. The admin review UI labels the same column 待审核 / 已通过 / 已驳回 (0 / 1 / 4).
- **Column name typos are deliberate:** `OPERATION_LOG.OPERATION_TYPR` and `OPTERATION_TIME` must keep their spelling in SQL, JSON, and docs. `OPERATION_LOG.BEAR_ID` is the affected object ID (project / category / user); the admin log query resolves its title by module.
- **Demo data coherence:** `backend/db/demo_projects.sql` is generated by [scripts/generate-demo-data.mjs](scripts/generate-demo-data.mjs) and is both the page dataset and the fixture for `verify.sql`. It contains 432 users, 28 published projects (6 categories, statuses 1/2/3), 3 pending, 3 rejected, 2,407 contracts, 24 chats, and 20 logs; demo user 林知远 owns 5 projects covering all five statuses and has 21 contracts. It uses a real BCrypt hash for `123456`; sequences restart at `1000` except `SEQ_CONTRACT` at `5000`. Regenerate rather than hand-edit.
- **UI copy is Chinese**; keep terminology consistent across pages (e.g. 项目大厅, 发起人, 单人限额, 融资金额「万」 formatting).
- **Other docs:** `docs/requirements/` holds the spec and course report; `docs/db-model/` holds the PowerDesigner CDM/PDM; `docs/assets/` holds their exported images.
