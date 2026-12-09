# PL/SQL 使用情况说明

本文说明 `backend/db/plsql.sql` 中的触发器、存储过程、调用入口、事务边界和错误码。PL/SQL 与建表 DDL 分文件维护：

```text
backend/db/crebas.sql        # 表、索引、约束、序列
backend/db/plsql.sql         # 触发器 + PL/SQL 包
backend/db/demo_projects.sql # 演示数据
backend/db/verify.sql        # 不变式校验
```

执行顺序：`crebas.sql → plsql.sql → demo_projects.sql → verify.sql`。

## 一、总体使用位置

| 程序单元                            | 类型     | 业务用途                   | Java 调用入口                                                                  |
| ----------------------------------- | -------- | -------------------------- | ------------------------------------------------------------------------------ |
| `TRG_USER_INFO_TIME`              | 触发器   | 用户创建/更新时间          | 所有 `USER_INFO` 插入、更新                                                  |
| `TRG_PROJECT_CATEGORY_TIME`       | 触发器   | 分类创建/更新时间          | 所有 `PROJECT_CATEGORY` 插入、更新                                           |
| `TRG_CROWD_PROJECT_TIME`          | 触发器   | 项目创建/更新时间          | 所有 `CROWD_PROJECT` 插入、更新                                              |
| `pkg_contract.sign_contract`      | 存储过程 | 签署认购合同并累加项目金额 | `ContractMapper.signContract` → `POST /api/contracts/sign`                |
| `pkg_project.resubmit_project`    | 存储过程 | 驳回项目修改后重新提交     | `ProjectMapper.resubmitProject` → `POST /api/projects/{id}/resubmit`      |
| `pkg_admin_project.audit_project` | 存储过程 | 管理员审核通过/驳回        | `AdminProjectMapper.auditProject` → `POST /api/admin/projects/{id}/audit` |

## 二、时间戳触发器

三个触发器结构一致，采用 `BEFORE INSERT OR UPDATE ... FOR EACH ROW`：

- `INSERT` 时：
  - 创建时间为空则填 `SYSTIMESTAMP`；
  - 更新时间为空则等于创建时间。
- `UPDATE` 时：
  - 强制把更新时间刷新为 `SYSTIMESTAMP`；
  - 显式传入的非空创建时间不会被覆盖。

对应表：

| 表                   | 创建时间列              | 更新时间列              |
| -------------------- | ----------------------- | ----------------------- |
| `USER_INFO`        | `USER_CREATE_TIME`    | `USER_UPDATE_TIME`    |
| `PROJECT_CATEGORY` | `CREATE_TIME`         | `UPDATE_TIME`         |
| `CROWD_PROJECT`    | `PROJECT_CREATE_TIME` | `PROJECT_UPDATE_TIME` |

因此业务 SQL 不需要手写更新时间；见 `backend/db/FIELD-MAPPING.md` §11。

## 三、合同签署：`pkg_contract.sign_contract`

### 1. 调用链

```text
POST /api/contracts/sign
  → ContractController.sign
  → ContractServiceImpl.sign
      ├─ 查询项目状态/单人限额（Java 预校验，返回友好 400）
      ├─ SEQ_CONTRACT.NEXTVAL 生成合同 ID
      ├─ ChineseAmountUtils 生成人民币大写
      └─ ContractMapper.signContract
           → {CALL pkg_contract.sign_contract(...)}
```

MyBatis 使用 `StatementType.CALLABLE`：

```java
@Options(statementType = StatementType.CALLABLE)
@Update("{CALL pkg_contract.sign_contract("
        + "#{projectId,jdbcType=NUMERIC}, #{userId,jdbcType=NUMERIC}, "
        + "#{contractId,jdbcType=NUMERIC}, #{contractNo,jdbcType=VARCHAR}, "
        + "#{supportAmount,jdbcType=NUMERIC}, #{amountUpper,jdbcType=VARCHAR})}")
void signContract(...);
```

### 2. 参数

| 参数                 | 来源                                   |
| -------------------- | -------------------------------------- |
| `p_project_id`     | 请求体 `projectId`                   |
| `p_user_id`        | Session 中的当前用户                   |
| `p_contract_id`    | `SEQ_CONTRACT.NEXTVAL`               |
| `p_contract_no`    | Java 生成 `CF-yyyyMMdd-000n`         |
| `p_support_amount` | 请求体 `supportAmount`               |
| `p_amount_upper`   | `ChineseAmountUtils.toChineseAmount` |

### 3. 过程内逻辑

1. `SELECT ... FOR UPDATE` 锁定 `CROWD_PROJECT` 行。
2. 校验状态必须为 `1`（众筹中）。
3. 校验金额 `> 0`。
4. 校验金额不超过 `LIMIT_AMOUNT`。
5. 插入 `FUNDING_CONTRACT`。
6. `CURRENT_AMOUNT = NVL(CURRENT_AMOUNT, 0) + 支持金额`。
7. 写入 `OPERATION_LOG`：模块「项目管理」、`BEAR_ID = p_project_id`、类型「状态变更」、结果「成功 · 新增认购合同」。

行锁保证并发签署时金额累加不会丢失更新；Java 预校验和过程内校验构成双保险。

### 4. 错误码

| Oracle 错误   | 含义                 |
| ------------- | -------------------- |
| `ORA-20001` | 项目当前不可认购     |
| `ORA-20002` | 认购金额必须大于 0   |
| `ORA-20003` | 认购金额超过单人限额 |
| `ORA-20004` | 项目不存在           |

正常 API 调用会先在 Java 层命中同样的业务校验并返回 `code: 400`；过程内错误主要在并发窗口或直接调用 PL/SQL 时出现。

## 四、项目重新提交：`pkg_project.resubmit_project`

调用链：

```text
POST /api/projects/{id}/resubmit
  → ProjectController.resubmit
  → ProjectServiceImpl.resubmit
  → ProjectMapper.resubmitProject
       → {CALL pkg_project.resubmit_project(...)}
```

参数覆盖标题、分类、介绍、目标金额、单人限额、截止时间、材料地址，未传入的字段用 `NVL` 保留原值。

过程内逻辑：

1. `SELECT ... FOR UPDATE` 锁定项目行。
2. 校验 `USER_ID` 等于当前用户，防止越权修改。
3. 校验当前状态必须为 `4`（已驳回）。
4. `STATUS = 0`（审核中）、`REJECT_REASON = NULL`，刷新更新时间。
5. 写入 `OPERATION_LOG`：模块「项目审核」、`BEAR_ID = p_project_id`、类型「状态变更」、结果「成功 · 重新提交」。

错误码：

| Oracle 错误   | 含义                         |
| ------------- | ---------------------------- |
| `ORA-20011` | 无权修改该项目               |
| `ORA-20012` | 只有已驳回的项目可以重新提交 |
| `ORA-20013` | 项目不存在                   |

## 五、管理员审核：`pkg_admin_project.audit_project`

调用链：

```text
POST /api/admin/projects/{id}/audit
  → AdminProjectController.audit
  → AdminProjectServiceImpl.audit
  → AdminProjectMapper.auditProject
       → {CALL pkg_admin_project.audit_project(...)}
```

参数：

| 参数             | 说明                     |
| ---------------- | ------------------------ |
| `p_project_id` | 项目 ID                  |
| `p_action`     | `APPROVE` / `REJECT` |
| `p_reason`     | 驳回原因，通过时为空     |

过程内逻辑：

1. `SELECT ... FOR UPDATE` 锁定项目行。
2. 校验当前状态必须为 `0`（审核中）。
3. `APPROVE`：`STATUS = 1`、清空驳回原因，写「审核通过 · 成功 · 转入众筹中」。
4. `REJECT`：校验驳回原因非空，`STATUS = 4`、写入原因，写「审核驳回 · 失败 · 原因摘要」（摘要截取前 12 个字符）。
5. 两种动作都刷新 `PROJECT_UPDATE_TIME`，并向 `OPERATION_LOG` 写入 `BEAR_ID = p_project_id`。

错误码：

| Oracle 错误   | 含义                   |
| ------------- | ---------------------- |
| `ORA-20101` | 该项目当前状态不可审核 |
| `ORA-20102` | 驳回原因不能为空       |
| `ORA-20103` | 审核动作不合法         |
| `ORA-20104` | 项目不存在             |

## 六、事务与一致性

- 三个存储过程都运行在调用方事务中。Java Service 使用 `@Transactional` 的接口（签约、审核）由 Spring 管理事务；PL/SQL 内任一语句失败会抛出异常并回滚本次事务。
- `FOR UPDATE` 是并发控制的关键：签约、重新提交、审核都先锁项目行，再读状态/限额，避免两个请求同时通过校验。
- 合同签署的合同 ID 由 Java 先取序列，再作为参数传入；`OPERATION_LOG` 的日志 ID 在过程内取 `SEQ_OPERATION_LOG.NEXTVAL`，`BEAR_ID` 取项目 ID，供日志页显示项目标题。
- 时间列由触发器维护；存储过程内的 `project_update_time = systimestamp` 是显式业务需要，触发器也会在更新时刷新，二者不冲突。

## 七、手工验证

直接调用示例（SQL*Plus）：

```sql
-- 查看过程状态
select object_name, object_type, status
  from user_objects
 where object_name in ('PKG_CONTRACT','PKG_PROJECT','PKG_ADMIN_PROJECT');

-- 查看触发器
select trigger_name, table_name, status
  from user_triggers
 where trigger_name like 'TRG_%_TIME';

-- 查看最近日志
select log_id, module, operation_typr, operation_result, opteration_time
  from operation_log
 order by log_id desc
 fetch first 10 rows only;
```

API 验证入口：

- 签约：`POST /api/contracts/sign`
- 重新提交：`POST /api/projects/{id}/resubmit`
- 审核：`POST /api/admin/projects/{id}/audit`

对应测试请求见 `docs/api/requests.http`，自动化测试见 `docs/apifox/`。

## 八、注意事项

- 不要把 PL/SQL 写回 `crebas.sql`；建表与程序单元分开维护。
- `OPERATION_LOG` 的列名拼写是建表时的既有约定：`BEAR_ID`、`OPERATION_TYPR`、`OPTERATION_TIME`，不要在 SQL 中“纠正”操作类型/操作时间的拼写。
- 过程内错误码使用 `RAISE_APPLICATION_ERROR`，可被 JDBC 作为 `SQLException` 捕获；目前 API 的正常业务校验主要在 Java 层完成，直接调用过程时需自行处理 `ORA-20xxx`。
- 修改过程签名后，同步更新对应 Mapper 的 `{CALL ...}` 参数列表和 `docs/api` 契约。
