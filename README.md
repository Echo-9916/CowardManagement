# 双创众筹管理系统

面向早期创业项目的众筹信息展示与意向认购平台。项目为 B/S 前后端分离架构：创业者发布项目并上传材料，普通用户浏览、筛选并在线签署《众筹项目意向认购协议》，管理员审核项目、维护分类、查看平台统计与操作日志。

> 平台仅提供信息撮合与电子契约存证，资金由甲乙双方线下交割；页面统一使用“意向认购”，`CURRENT_AMOUNT` 不代表平台收入。

## 功能概览

**用户端**

- 首页与项目大厅：分类、关键词、金额区间、成功率、发布时间筛选与排序、分页
- 项目详情：图集、视频、材料清单、发起人信息、吸顶支持卡
- 电子认购：金额校验、人民币大写、A4 合同预览、电子签署
- 个人中心：我的合同、我发起的项目（消息为占位）
- 项目发布 / 驳回后重新提交：材料上传、合规声明、审核状态流转
- 融资统计：ECharts 气泡图与玫瑰图

**管理端**

- 工作台：待审队列、KPI、趋势、最近操作
- 项目审核：通过 / 驳回（驳回需填写原因）
- 项目管理：分类、完成率、目标金额与意向认购展示
- 分类管理、平台统计、操作日志

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | Java 21、Spring Boot 3.3.5、MyBatis-Plus 3.5.7、Lombok、HikariCP |
| 数据库 | Oracle 26ai（3NF，PL/SQL 存储过程与触发器） |
| 前端 | Vue 3、Vue Router、Vite 5、Axios、ECharts（直接复用原型 CSS，不使用 Element Plus） |
| 测试 | JUnit 5、Apifox、Apache JMeter 5.5、Node.js 冒烟脚本 |

## 目录结构

```text
backend/                 Spring Boot 后端与 Oracle 脚本
  db/                    crebas / plsql / demo_projects / verify / reset_demo
  src/main/java/com/crowdfunding/
    auth project contract stats category workbench log upload common ...
frontend/                Vite + Vue3 前端（index.html C 端，admin.html 管理端）
design/                  HTML/CSS/JS 原型（client、admin）与原型说明
docs/                    API 契约、Apifox 资产、性能测试、演示手册与报告
  api/                   接口契约与请求样例
  apifox/                OpenAPI、用例载荷、套件与覆盖审计
  perf/                  JMeter 计划、SQL、结果与说明
  requirements/          需求与课程报告
scripts/                 冒烟、Apifox 资产生成、演示数据生成脚本
```

## 快速开始

### 1. 数据库

Oracle 运行在 Docker 容器 `oracle-dev`，业务用户 `user_coward / coward123`，服务名 `FREEPDB1`。

首次或需要恢复演示数据时，复制脚本到容器并执行 `reset_demo.sql`：

```bash
docker cp backend/db oracle-dev:/tmp/crowdfunding-db
docker exec -i oracle-dev bash -lc 'export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; cd /tmp/crowdfunding-db; sqlplus -s user_coward/coward123@//localhost:1521/FREEPDB1 @reset_demo.sql'
```

也可以按顺序执行 `crebas.sql → plsql.sql → demo_projects.sql → verify.sql`。演示数据包含 432 个用户、34 个项目（28 个已发布、3 个待审、3 个已驳回）、2,407 份合同。

### 2. 后端

```bash
cd backend
mvn -DskipTests package
java -jar target/crowdfunding-backend-0.0.1-SNAPSHOT.jar
```

默认连接 `jdbc:oracle:thin:@//localhost:1521/FREEPDB1`、`user_coward`、`coward123`，可通过环境变量 `DB_URL`、`DB_USERNAME`、`DB_PASSWORD` 覆盖。健康检查：`http://localhost:8080/api/health`。

### 3. 前端

```bash
cd frontend
npm install
npm run dev
```

- C 端：`http://localhost:5173/`
- 管理端：`http://localhost:5173/admin.html#/workbench`

Vite 将 `/api` 代理到 `http://localhost:8080`。管理端没有独立登录页：先在 C 端用管理员账号登录，再从右上角昵称菜单进入工作台。

### 演示账号

| 角色 | 邮箱 | 密码 |
|---|---|---|
| 普通用户 | `lin@backer.com` | `123456` |
| 管理员 | `zhoumin@admin.com` | `123456` |

注册 / 找回密码验证码固定为 `123456`（不接邮件服务）。

## 测试

### 端到端冒烟

后端与 Vite 启动后：

```bash
node scripts/smoke.mjs
```

### Apifox 接口测试

项目 `9134246`，环境 `50999973`（`http://localhost:8080`）：

```bash
# 只读回归（92 用例 + 2 场景）
apifox test-suite run 47173 --project 9134246 \
  --environment 50999973 --reporters cli,json

# 写流程回归（23 用例，运行前先恢复演示数据库）
apifox test-suite run 47681 --project 9134246 \
  --branch ai/20261213-from-main-write-cases \
  --environment 50999973 --reporters cli,json
```

只读断言优化分支：`ai/20261213-from-main-case-assertions`。覆盖审计与用例说明见 [docs/apifox/README.md](docs/apifox/README.md) 和 [docs/apifox/coverage.md](docs/apifox/coverage.md)。

### JMeter 性能测试

- 用户只读、管理端只读、用户写接口三套独立计划在 `docs/perf/jmeter/`
- 写接口夹具与清理 SQL 在 `docs/perf/sql/`
- 执行命令、结果与边界说明见 [docs/perf/README.md](docs/perf/README.md)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File docs/perf/run-jmeter.ps1 -Phase coverage
```

## 文档导航

- [CLAUDE.md](CLAUDE.md)：仓库结构、开发约定与领域规则
- [docs/api/README.md](docs/api/README.md)：统一响应格式与接口契约
- [docs/PLSQL.md](docs/PLSQL.md)：存储过程与触发器调用说明
- [docs/DEMO.md](docs/DEMO.md)：演示流程与数据恢复
- [docs/VIDEO_SCRIPT.md](docs/VIDEO_SCRIPT.md)：视频演示讲稿
- [docs/perf/README.md](docs/perf/README.md)：性能测试方案与结果
- [docs/requirements/](docs/requirements/)：需求规格与课程报告

## 说明

- `uploads/`、`docs/perf/results/`、`frontend/node_modules/`、`frontend/dist/`、`backend/target/`、`.apifox/`、`display/` 为本地运行产物或大文件，已被 `.gitignore` 忽略。
- 消息 / 即时通讯模块不在本期范围；个人中心“消息”为占位页。
