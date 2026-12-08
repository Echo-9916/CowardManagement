# Mock 响应样例

前端在接口未就绪时可直接用这三份样例联调，字段与 `client-api.md` / `admin-api.md` 保持一致。

| 文件 | 对应接口 |
|---|---|
| `login.json` | `POST /api/auth/login` |
| `project-detail.json` | `GET /api/projects/1` |
| `admin-logs.json` | `GET /api/admin/logs?pageNum=1&pageSize=2` |

使用方式（Apifox / Mock Server）：把文件内容作为该接口的示例响应（Example）即可；或本地用任意静态服务器把 `mock/*.json` 直接映射到对应路径。
