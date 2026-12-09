# 前后端骨架与连调冒烟 · 设计

## 目标

在现有静态原型、Oracle 数据库和接口契约之上，建立可运行的最小全栈骨架：Spring Boot 后端能连 Oracle，Vue3 前端能通过 Vite 代理调用后端，并用一个脚本验证三端（Oracle → 后端 → 前端）连通。

## 范围

**做：**

- `backend/`：Spring Boot 3.3.5、Java 21、Maven、MyBatis-Plus、`ojdbc11`。
- `GET /api/health`：返回统一响应体，包含 `db = "UP"`、`projectCount`（来自 `COUNT(*) FROM CROWD_PROJECT`）、`serverTime`。
- `frontend/`：Vite + Vue3 + Element Plus + Axios，一个健康检查页面。
- `scripts/smoke.mjs`：检查后端直连、前端页面、Vite 代理三条路径。
- 实际启动两端并执行冒烟，另跑后端打包与前端构建。

**不做：**

- 登录、注册、Session/BCrypt、业务接口、Vue Router/Pinia、ECharts、管理端。
- 数据写入与合同签署。
- 既有静态原型的迁移或视觉复刻。

## 关键决定

- **不引入 Router/Pinia**：只有一个页面，等出现第二个页面再加。
- **健康检查直接查库**：用 MyBatis-Plus 的 `@Select` 查询项目数，证明 ORM 与 Oracle 连接都可用，而不是只返回常量。
- **Vite 代理**：`/api` 转发到 `http://localhost:8080`，前端代码只写相对路径，避免 CORS。
- **配置用环境变量覆盖**：默认值指向本地 `USER_COWARD`，便于换环境。
- **后端集成测试**：`HealthControllerTest` 直接连本地 Oracle，断言 `projectCount = 11`；这是冒烟脚本之外的第二道验证。

## 验收

- `mvn -DskipTests package` 成功。
- `mvn test` 中健康检查集成测试通过。
- `npm run build` 成功。
- 启动后端与 Vite 后，`node scripts/smoke.mjs` 三条检查全部 PASS。
