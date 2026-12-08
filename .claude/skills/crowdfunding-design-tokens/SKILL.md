---
name: crowdfunding-design-tokens
description: 双创众筹系统前端设计 token 与页面度量（用户端 Inter + OKLCH 亮色体系、管理端 Public Sans + hex 后台体系）——颜色、字号阶梯、间距、圆角、阴影、栅格与组件尺寸；改动 design/client 或 design/admin 任一页面前先读本技能。
---

# 双创众筹 · 前端设计 Token

这个仓库有**两套互不相同的视觉体系**，改页面前先确认在改哪一端，不要混用数值。

| 端 | 目录 | 视觉语言 | 权威 token 来源 |
|---|---|---|---|
| 用户端（C 端） | `design/client/` | 亮色内容站：Inter + OKLCH 调色板、玻璃材质、大留白、深色段落做节奏 | `design/client/styles.css` 的 `:root` |
| 管理端（B 端） | `design/admin/` | 后台：Public Sans + hex 调色板、白侧栏、卡片 + 表格、40px 页边距 | `design/admin/admin.css` 的 `:root` |

> 数值只从 token 取。发现需要新颜色/新字号时，先判断能否复用现有档位；不能复用才扩展，并同步 `DESIGN.md`（C 端）或 `admin.css :root`（B 端）。

---

## 一、用户端 `design/client/`

### 1.1 颜色（OKLCH，写法 `oklch(var(--token) / alpha)`）

| 语义 | hex 等效 | OKLCH 变量 |
|---|---|---|
| 品牌蓝（唯一交互色） | `#005FB8` | `--primary-500: .49 .16 254` |
| 品牌蓝悬停 | `#0051A2` | `--primary-600: .44 .15 254` |
| 深底亮蓝（深色区链接） | `#8BC1FF` | `--primary-300: .8 .11 254` |
| 纯白画布 | `#FFFFFF` | `--background-50: 1 0 0` |
| 羊皮纸底色（页脚/页面底） | `#F4F5F6` | `--background-100/.985 .002 286`、`--background-200` |
| 描边 | `#E8E8E9` / `#E3E6EA` | `--background-300` |
| 近黑流程区 | `#29292A` | `--accent-500: .28 .002 286` |
| 深黑 FAQ 区 / 主墨色 | `#1E1E1F` | `--foreground-950: .235 .003 286` |
| 次级文字 | `#6C6C6C` | `--foreground-500: .56 .007 286` |
| 元信息（最浅合法正文） | `#747478` | 白底对比 4.66:1，再浅就过不了 4.5:1 |
| 导航半透明黑 | `rgba(29,29,31,.80)` | 直接写值，滚动时不变，只靠 20px 模糊 |

保障卡四色（只作用于图标/3px 顶线/标签，不参与全站交互）：`#3156D3` 钴蓝、`#0F766E` 青绿、`#B06B12` 琥珀、`#475569` 石墨。

**没有装饰性渐变**：唯一两处是首屏黑色蒙版 `black/60 → black/35 → black/75` 和玻璃面板 `linear-gradient(158deg, white/72 → white/44 → background-100/52)`。

### 1.2 字体与字号阶梯

- 字体：`--font-heading / --font-body / --font-label` 全为 **Inter**（Google Fonts 可变字重），回退 `system-ui, -apple-system, sans-serif`。
- 文书另配：`--font-document` 衬线（Songti SC / SimSun）、`--font-signature` 楷体（KaiTi），只用于合同纸与签名。
- **全站只有 7 级字号**，禁止出现 13px、15px 这类中间值：

| 变量 | 字号 | 行高 | 字距 | 用途 |
|---|---|---|---|---|
| `--fs-hero` | 64px（<768px 降到 40） | 1.07 | -0.02em | 首屏主标题 |
| `--fs-section` | 40px（<768px 降到 34） | 1.1 | -0.02em | 段落大标题 |
| `--fs-heading` | 34px | 1.0 | -0.02em | 数据条数字、流程步骤号 |
| `--fs-subhead` | 21px | 1.0 | -0.02em | 卡片完成率数字 |
| `--fs-lead` | 17px | 1.47 | -0.02em | 卡片标题、栏目标题 |
| `--fs-body` | 14px | 1.47 | 0 | 正文、按钮、FAQ |
| `--fs-caption` | 12px | 1.43 | 0 | 分类、金额、人数、天数、kicker |

字重只用 **400 / 500 / 600**（不用 700、不用 300）；kicker 类英文小标用 `0.16–0.18em` 大写正字距；FAQ 答案限宽 `44em`。

### 1.3 间距 / 圆角 / 布局

- 基准 4px，结构布局落在 **8 / 12 / 16 / 24 / 32 / 48 / 80**；段落实体内边距 **56 / 80 / 96 / 112**；卡片内边距默认 **24px**；网格间距 **16 / 24 / 48**。
- 圆角只有三档 + 胶囊：`rounded-sm: 8px`、`rounded-md: 11px`、`rounded-lg: 18px`、`rounded-full: 9999px`。**不出现 12/14px 这类中间值。**
- 容器：`max-width: 1440px`，左右内边距 16px（md 起 40px）；内容列常用 1200px。
- 顶栏：高 **44px**，`rgba(29,29,31,0.8)` + `blur(20px) saturate(1.8)`。
- 栅格：≥1024px 用 12 列（8/4、4/4/4 等组合），<1024px 降 2 列、再降 1 列。
- 图片不单独加圆角，圆角只由外层卡片裁切提供。

### 1.4 组件度量

| 组件 | 度量 |
|---|---|
| 主按钮 | 高 44–48px，圆角 9999px，`--primary-500` 底 + 白字，hover 用 `--primary-600` |
| 分类胶囊 | 高 32px，圆角 9999px，选中 `--primary-500`，未选中 `--background-100` |
| 项目卡 | 圆角 18px，封面 176px 高顶边，内边距 24px，hover `translateY(-4px)` + 阴影抬升 |
| 玻璃面板 | `lg-glass` 系列：`blur(28px) saturate(180%)` + 1px `background-50/.8` 描边 + 内高光 |
| 进度条 | 高 8px，圆角 9999px，底 `--background-300`，值 `--primary-500` |
| 表单控件 | 签认购金额输入高 52px，圆角 11px，描边 `--background-300`，聚焦描边 `--primary-300`；发布页表单字段同档 |

---

## 二、管理端 `design/admin/`

### 2.1 颜色（hex）

| 语义 | 变量 | 值 |
|---|---|---|
| 品牌蓝 | `--color-primary-500` | `#005CE8` |
| 品牌蓝浅底 / 描边 | `--color-primary-50` / `-100` | `#F0F6FF` / `#CFDFF7` |
| 侧栏选中条 | `--color-primary-accent-bar` | `#0E5FD9` |
| 成功（底/标/文） | `--color-success-50/500/700` | `#E7F7EF` / `#0FAF62` / `#0A7C46` |
| 警告（底/标/文） | `--color-warning-200/700/800` | `#FFD599` / `#8A5A00` / `#6B4500` |
| 危险（底/标/文） | `--color-danger-50/500/700` | `#FDECEC` / `#E84646` / `#B42318` |
| 中性灰阶 | `--color-gray-50/100/300/400/600/700/900` | `#F5F6F7` `#E5E7E8` `#B0B7BA` `#959FA3` `#626C70` `#4A5154` `#191B1C` |
| 遮罩 / 分隔线 | `--overlay` / `--hairline` | `rgba(0,0,0,.4)` / `1px solid #E5E7E8` |

> 正文与小字用 `--color-gray-600`（`#959FA3` 只有 2.7:1，不能做正文）；徽标文字必须用 `-700/-800` 深色档，浅色档只做底。

### 2.2 字体

- `--font-family: "Public Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`。
- 只用 **400 / 500 / 600**：正文 14/20，表格单元 14/20，表头 12/500 + `0.06em` 字距，KPI 数值 24/32/600 + `tabular-nums`。

### 2.3 间距 / 圆角 / 阴影

| 维度 | token | 值 |
|---|---|---|
| 间距 | `--space-1…7` | 4 / 8 / 12 / 16 / 24 / 32 / 40 |
| 圆角 | `--radius-sm/md/full` | 4 / 8 / 9999（卡片 8、控件 4） |
| 卡片 hover | `--shadow-card-hover` | `0 1px 2px rgba(0,0,0,.04), 0 4px 8px rgba(0,0,0,.04)` |
| 浮层/弹窗 | `--shadow-pop` | `0 12px 32px -8px rgba(0,0,0,.18), 0 0 0 1px rgba(0,0,0,.06)` |
| 聚焦环 | 直接写 | `0 0 0 3px rgba(0,92,232,.12)` + 描边 `--color-primary-500` |

### 2.4 布局与栅格

- 侧栏 **280px**（固定）、顶栏 **72px**（sticky）、页内边距 **40px**、栅格间距 **24px** ⇒ 内容区固定 **1080px**。
- 栅格：12 列。四宫格 KPI = `4 × 252 + 3 × 24`；主次布局 = `8 列 712 + 24 + 4 列 344`。
- 页面结构：`侧栏 + 顶栏 + 页头(pagehead) + 内容`；卡片容器 `.a-card`，页头下首块内容用 `.a-section-gap`（24px）。

### 2.5 组件度量

| 组件 | 度量 |
|---|---|
| 卡片 | 圆角 8px，1px `#E5E7E8` 描边，白底；`__head` 内边距 `20px 24px 0`；正文区 `16–24px` |
| KPI 卡 | 内边距 `20px 24px`，内部 gap 6px；标签 12px/`gray-600`，数值 24–28px/600 |
| 按钮 | 高 36px、圆角 4px、内边距 `0 16px`、gap 6px；`--sm` 高 28px、`0 10px`、12px/600 |
| 徽标 badge | 高 22px、内边距 `0 8px`、圆角 4px、12px/500 |
| 输入/下拉 | 高 36px、圆角 4px、描边 `gray-100`、内边距 `0 12px`（下拉右侧留 32px 放箭头）；搜索框宽 220px |
| 筛选栏 | 内边距 `16px 24px`，gap 12px，`flex-wrap` |
| 表格 | `th`：`0 16px 10px`、12px/500、`gray-600`、字距 `0.06em`；`td`：`12px 16px`、14px/20；**末列右对齐**（操作列），非操作列用 `.a-table--left-last` 覆盖 |
| 表格固定列宽 | `.a-table--fixed` + `<colgroup>`，宽度合计等于 1080 |
| 分页 | `.a-pagebtn` 最小 32×32、圆角 4px；容器内边距 `16px 24px 20px`，gap 8px |
| 弹窗 | 最大宽 472px、内边距 32px、圆角 8px；遮罩 `rgba(0,0,0,.4)` |
| Toast | 内边距 `10px 16px`、圆角 4px |
| 骨架屏 | `.a-skeleton` 微光块（1.4s）；首屏用覆盖层 `.a-sk-overlay` 停留 320ms 后淡出，真实内容始终在 DOM 里 |
| 图标 | Phosphor **regular 只允许**（`ph-*`）；`ph-*-fill` 不会渲染。品牌标记用 Remix `ri-seedling-line` |

---

## 三、两端通用规则

**要做**

- 一个动作只用一个主色；主按钮同屏不超过一个。
- 数字与金额用等宽数字自然对齐（金额「万」保留 1 位小数，整数不带小数）。
- 状态色只表达状态，不做装饰：成功绿、警告琥珀、失败红、中性灰。
- 间距从 token 档位取，不做 `13px`、`18px` 这类一次性数值。

**不要做**

- ❌ 把两端 token 混用（管理端的 `#005CE8` 不要出现在 C 端；C 端的 OKLCH 变量名在管理端不存在）。
- ❌ 新增第 8 级字号，或给 C 端加纯黑 `#000` 文字。
- ❌ 给按钮、文字、页脚加阴影（C 端规则：玻璃只用于「需要压住内容」的浮层）。
- ❌ 用 `--color-gray-400` 写正文；用 `-50` 浅色当文字色。
- ❌ 用 12px 以下小字（对比度与可读性检查会挂）。

---

## 四、改完怎么验

1. 打开预览：`preview_page`（C 端 `design/client/index.html`，B 端 `design/admin/index.html`）——设计工作台的「当前设计目录」跟随最近一次预览目标。
2. 截图：`look_design`（1440×900）确认排版、对齐、色值观感。
3. 体检：`check_design` 在 1440×900 下必须 **0 问题**（溢出、叠字、对比度、遮挡、缺资源）；页面若有滚动，看「滚到底时离内容」是否为正。
4. 对照本文件复核：字号是否都在 7 级内、圆角是否只有规定档位、正文色是否 ≥4.5:1。

---

## 五、权威来源（改了源码要同步这里）

| 内容 | 文件 |
|---|---|
| C 端 token 与组件样式 | `design/client/styles.css`（`:root` 调色板 + 七级字号）、`design/client/app.css` |
| C 端设计说明 | `design/DESIGN.md`（颜色/字体/布局/组件 rationale） |
| B 端 token 与组件样式 | `design/admin/admin.css`（`:root` + `.a-*` 组件） |
| B 端页面结构 | `design/admin/*.html`、`admin-chrome.js`（侧栏/顶栏/页头模板） |
| 页面结构说明 | `design/STRUCTURE.md` |
