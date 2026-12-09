# 前后端骨架与连调冒烟 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立可运行的 Spring Boot + Vue3 最小骨架，并通过 `/api/health` 验证 Oracle、后端、前端三端连通。

**Architecture:** 后端是单模块 Maven 应用，`health` 包内完成 Controller → Service → Mapper 的查询链路；前端是 Vite + Vue3 单页应用，通过 Vite 代理调用后端；冒烟脚本用 Node 原生 `fetch` 检查后端直连、前端页面与代理三条路径。

**Tech Stack:** Java 21、Spring Boot 3.3.5、MyBatis-Plus 3.5.7、Oracle 26ai、Maven 3.9；Vue 3、Vite、Element Plus、Axios、Node 22。

**Spec:** [`docs/superpowers/specs/2026-12-08-fullstack-skeleton-design.md`](../specs/2026-12-08-fullstack-skeleton-design.md)

## Global Constraints

- 后端端口 `8080`，前端开发端口 `5173`。
- 数据库默认 `jdbc:oracle:thin:@//localhost:1521/FREEPDB1`，用户 `user_coward` / `coward123`，均可用 `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` 覆盖。
- 统一响应体固定为 `{ "code": 200, "message": "操作成功", "data": ... }`。
- 数据表名沿用 `CROWD_PROJECT` 等大写写法；不要改数据库列名。
- 项目当前不是 git 仓库，本计划不执行 commit；若后续初始化 git 再补提交。
- 前端只写相对路径 `/api/health`，不写死 `localhost:8080`。

## Review Focus

- **Oracle 未启动或连接失败**：`/api/health` 必须返回 HTTP 500 和 `code: 500`，冒烟脚本必须失败，不能伪装成 UP。
- **项目表被清空**：`projectCount` 应为 0 而不是报错；冒烟断言的是 `11`，表被改动时脚本应明确失败。
- **Vite 代理未生效**：前端直接请求 `/api/health` 会返回 HTML 或 404，冒烟必须覆盖代理路径。
- **端口被占用**：启动失败时冒烟应给出可读错误，而不是一直挂起。

---

### Task 1: 后端骨架与健康检查

**Files:**
- Create: `backend/pom.xml`
- Create: `backend/src/main/resources/application.yml`
- Create: `backend/src/main/java/com/crowdfunding/CrowdfundingApplication.java`
- Create: `backend/src/main/java/com/crowdfunding/common/ApiResponse.java`
- Create: `backend/src/main/java/com/crowdfunding/common/GlobalExceptionHandler.java`
- Create: `backend/src/main/java/com/crowdfunding/health/HealthMapper.java`
- Create: `backend/src/main/java/com/crowdfunding/health/HealthService.java`
- Create: `backend/src/main/java/com/crowdfunding/health/HealthController.java`
- Create: `backend/src/main/java/com/crowdfunding/health/HealthVO.java`
- Test: `backend/src/test/java/com/crowdfunding/health/HealthControllerTest.java`

**Interfaces:**
- Produces: `GET /api/health` → `ApiResponse<HealthVO>`，`HealthVO(db: String, projectCount: long, serverTime: String)`。

- [ ] **Step 1: 写失败的集成测试**

`HealthControllerTest` 用 `@SpringBootTest` + `@AutoConfigureMockMvc`，断言 `/api/health` 返回 200、`$.code = 200`、`$.data.db = "UP"`、`$.data.projectCount = 11`。

- [ ] **Step 2: 运行测试确认失败**

Run: `cd backend && mvn -q -Dtest=HealthControllerTest test`
Expected: 编译失败或 404，证明测试先红。

- [ ] **Step 3: 实现后端**

`pom.xml` 使用 Spring Boot parent 3.3.5、Java 21，依赖 `spring-boot-starter-web`、`mybatis-plus-spring-boot3-starter:3.5.7`、`ojdbc11:23.5.0.24.07`、`spring-boot-starter-test`。`HealthMapper` 用 `@Select("SELECT COUNT(*) FROM CROWD_PROJECT")`，`HealthService` 返回 `new HealthVO("UP", count, now)`，`HealthController` 返回 `ApiResponse.ok(...)`。`GlobalExceptionHandler` 把异常转成 HTTP 500 + `code 500`。

- [ ] **Step 4: 运行测试确认通过**

Run: `cd backend && mvn -q -Dtest=HealthControllerTest test`
Expected: `BUILD SUCCESS`，测试通过。

- [ ] **Step 5: 打包**

Run: `cd backend && mvn -q -DskipTests package`
Expected: `backend/target/crowdfunding-backend-0.0.1-SNAPSHOT.jar` 存在。

---

### Task 2: 前端骨架与健康检查页

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.js`
- Create: `frontend/src/App.vue`
- Create: `frontend/src/style.css`

**Interfaces:**
- Consumes: `GET /api/health` 的 `{ code, message, data: { db, projectCount, serverTime } }`。
- Produces: 页面加载即请求一次，可点「重新检查」再次请求；成功显示绿色状态，失败显示错误信息。

- [ ] **Step 1: 建 Vite + Vue3 工程**

`package.json` 脚本：`dev: vite`、`build: vite build`、`preview: vite preview`；依赖 `vue`、`element-plus`、`axios`，开发依赖 `vite`、`@vitejs/plugin-vue`。

- [ ] **Step 2: 配置代理与页面**

`vite.config.js` 把 `/api` 代理到 `http://localhost:8080`。`App.vue` 用 Element Plus 卡片展示 `db`、`projectCount`、`serverTime`，异常时显示 `el-alert`。

- [ ] **Step 3: 安装依赖并构建**

Run: `cd frontend && npm install && npm run build`
Expected: 构建成功，生成 `frontend/dist/`。

---

### Task 3: 冒烟脚本与实跑

**Files:**
- Create: `scripts/smoke.mjs`

**Interfaces:**
- Consumes: `BACKEND_URL`（默认 `http://localhost:8080`）、`FRONTEND_URL`（默认 `http://localhost:5173`）。
- Produces: 三条检查逐条打印 PASS/FAIL；任一失败以非 0 退出。

- [ ] **Step 1: 写冒烟脚本**

检查 1：`GET {BACKEND}/api/health` 返回 200、`json.code === 200`、`json.data.db === "UP"`、`json.data.projectCount === 11`。
检查 2：`GET {FRONTEND}/` 返回 200 且 HTML 含 `id="app"`。
检查 3：`GET {FRONTEND}/api/health` 返回 200 且 `projectCount === 11`。

- [ ] **Step 2: 启动后端**

Run: `cd backend && java -jar target/crowdfunding-backend-0.0.1-SNAPSHOT.jar`（后台）。
Expected: 日志出现 `Tomcat started on port 8080`。

- [ ] **Step 3: 启动前端**

Run: `cd frontend && npm run dev -- --host 127.0.0.1`（后台）。
Expected: 日志出现 `Local: http://127.0.0.1:5173/`。

- [ ] **Step 4: 跑冒烟**

Run: `node scripts/smoke.mjs`
Expected: 三行 PASS，退出码 0。

- [ ] **Step 5: 收尾**

停止后端与前端进程，确认 8080 / 5173 释放。
