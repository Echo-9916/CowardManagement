---
version: alpha
name: 双创众筹管理系统-设计规范
description: 一个玻璃拟态质感的众筹平台落地页。深色摄影首屏开场，一块悬浮的半透明玻璃数据条压在首屏下沿，随后是浅色筛选面板与固定四列的项目卡网格；中段用一段近黑玻璃卡片讲流程，紧接着浅色保障机制、深色 FAQ、浅灰页脚。全站只有一个品牌蓝承担交互信号，字号收敛为固定 7 级阶梯，所有颜色以 OKLCH 变量定义。

colors:
  primary: "#005FB8"
  primary-hover: "#0051A2"
  primary-on-dark: "#8BC1FF"
  ink: "#1E1E1F"
  body: "#1E1E1F"
  body-muted: "#6C6C6C"
  meta: "#747478"
  body-on-dark: "#FFFFFF"
  body-on-dark-muted: "rgba(255, 255, 255, 0.55)"
  canvas: "#FFFFFF"
  canvas-parchment: "#F4F5F6"
  surface-tile: "#29292A"
  surface-deep: "#1E1E1F"
  surface-nav: "rgba(29, 29, 31, 0.80)"
  hairline: "#E8E8E9"
  hairline-card: "#E3E6EA"
  hairline-soft: "#ECEEF1"
  placeholder-border: "#D7DBE1"
  accent-cobalt: "#3156D3"
  accent-teal: "#0F766E"
  accent-amber: "#B06B12"
  accent-graphite: "#475569"
  on-primary: "#FFFFFF"

typography:
  hero:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 64px
    fontWeight: 600
    lineHeight: 1.07
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 1.0
    letterSpacing: "-0.02em"
  subhead:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 21px
    fontWeight: 600
    lineHeight: 1.0
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.47
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.47
    letterSpacing: 0
  caption:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: 0
  kicker:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.18em"
  nav-link:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.0
    letterSpacing: 0

rounded:
  none: 0px
  sm: 8px
  md: 11px
  lg: 18px
  pill: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 80px

components:
  global-nav:
    backgroundColor: "{colors.surface-nav}"
    textColor: "{colors.body-on-dark}"
    typography: "{typography.nav-link}"
    height: 44px
    backdropFilter: "saturate(1.8) blur(20px)"
  hero:
    backgroundColor: "{colors.surface-deep}"
    textColor: "{colors.body-on-dark}"
    typography: "{typography.hero}"
    height: 560px
  stat-bar:
    backgroundColor: "rgba(255, 255, 255, 0.72)"
    textColor: "{colors.ink}"
    typography: "{typography.heading}"
    rounded: "{rounded.lg}"
    backdropFilter: "blur(28px) saturate(180%)"
  filter-panel:
    backgroundColor: "rgba(255, 255, 255, 0.72)"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 24px
  category-pill:
    backgroundColor: "rgba(255, 255, 255, 0.55)"
    textColor: "{colors.body}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "6px 16px"
  category-pill-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.pill}"
  search-input:
    backgroundColor: "rgba(255, 255, 255, 0.55)"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "10px 16px 10px 40px"
    height: 40px
  filter-dropdown:
    backgroundColor: "rgba(255, 255, 255, 0.55)"
    textColor: "{colors.body}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    height: 40px
  project-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.lead}"
    rounded: "{rounded.lg}"
    border: "1px solid {colors.hairline}"
    imageHeight: 176px
    padding: 24px
  project-card-placeholder:
    backgroundColor: "linear-gradient(180deg, #FBFCFD 0%, #F4F6F8 100%)"
    textColor: "{colors.meta}"
    rounded: "{rounded.lg}"
    border: "1px dashed {colors.placeholder-border}"
    minHeight: 460px
  pagination-button:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: 36px
  step-card:
    backgroundColor: "rgba(255, 255, 255, 0.08)"
    textColor: "{colors.body-on-dark}"
    typography: "{typography.lead}"
    rounded: "{rounded.lg}"
    padding: 32px
  safeguard-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.lead}"
    rounded: "{rounded.lg}"
    border: "1px solid {colors.hairline-card}"
    minHeight: 304px
    padding: "22px 26px 26px"
  faq-item:
    backgroundColor: "rgba(255, 255, 255, 0.08)"
    textColor: "{colors.body-on-dark}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "20px 28px"
  footer:
    backgroundColor: "{colors.canvas-parchment}"
    textColor: "{colors.meta}"
    typography: "{typography.body}"
    padding: "76px 0 28px"
  dialog:
    backgroundColor: "rgba(14, 14, 15, 0.55)"
    cardBackgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.subhead}"
    rounded: "{rounded.lg}"
    padding: "32px 28px 24px"
    maxWidth: 400px
---

## Overview

这是课程众筹系统的桌面端界面语言：**深色摄影 + 玻璃材质 + 单一品牌蓝**。基调取自 Apple 式的低密度、大留白与整屏段落交替，但把极简白换成了**半透明玻璃**——面板、卡片、手风琴共用一套 backdrop-filter 材质，配 1px 高光内描边和极淡的投影，层级靠模糊与亮度差表达，而不是靠阴影。

**核心特征：**

- **一个品牌色**：{colors.primary}（#005FB8）承担全部交互信号——主按钮、选中态、链接、进度条；深色区换 {colors.primary-on-dark}。语义色（钴蓝/青绿/琥珀/石墨）只属于保障卡，不参与交互。
- **七级字号阶梯**：12 / 14 / 17 / 21 / 34 / 40 / 64，全部由 --fs-* 变量供给，不允许出现第八种字号。
- **玻璃用于浮起**：只有需要压住内容时才使用玻璃材质，按钮、文字、页脚不加任何阴影。
- **明暗交替制造节奏**：段落之间用底色切换分隔，不加分割线。
- **文书另有一套字体**：合同纸用衬线 --font-document、签名用楷体 --font-signature，与 Inter 的操作面板形成对比。

页面结构（每页由什么组成、怎么排、怎么跳）见 [STRUCTURE.md](./STRUCTURE.md)。


## Colors

> 颜色全部以 **OKLCH** 自定义属性定义在 `styles.css` 的 `:root` 中，使用时写成 `oklch(var(--token) / alpha)`。下列 hex 为 alpha = 1 时的等效值，用于和设计稿、截图核对。

### 品牌与交互
- **品牌蓝**（`{colors.primary}` — #005FB8，OKLCH `0.49 0.16 254`）：主按钮底色、选中的分类胶囊、进度条、"查看项目"链接。全站唯一的交互色。
- **品牌蓝悬停**（`{colors.primary-hover}` — #0051A2，`0.44 0.15 254`）：按钮 hover 与按下时的加深值。
- **深底亮蓝**（`{colors.primary-on-dark}` — #8BC1FF，`0.8 0.11 254`）：深色区里的链接与强调，因 #005FB8 在 #29292A 上会糊掉。

### 表面
- **纯白画布**（`{colors.canvas}` — #FFFFFF）：项目卡、保障卡、筛选区玻璃底。
- **羊皮纸**（`{colors.canvas-parchment}` — #F4F5F6）：页脚与整页底色，比纯白低一档，用来和白色卡片拉开层次。
- **近黑流程区**（`{colors.surface-tile}` — #29292A，`0.28 0.002 286`）：「众筹如何进行」段落的底色。
- **深黑 FAQ 区**（`{colors.surface-deep}` — #1E1E1F）：FAQ 段落与所有深色文字（ink 同值）。
- **导航半透明黑**（`{colors.surface-nav}` — rgba(29,29,31,0.80)）：顶栏。滚动时不做任何变化，只靠固定的 20px 模糊压住下方内容。

### 文字
- **主文字**（`{colors.ink}` — #1E1E1F）：标题与正文，不用纯黑，避免在白底上过于印刷感。
- **次级文字**（`{colors.body-muted}` — #6C6C6C）：段落副说明、卡片简介。
- **元信息**（`{colors.meta}` — #747478）：分类、金额、支持人数、剩余天数等小字。**这是全站最浅的合法正文色，白底对比度 4.66:1**，再浅就过不了 4.5:1。
- **深底正文**（`{colors.body-on-dark}` — #FFFFFF）与 `{colors.body-on-dark-muted}`（白色 55% 叠加）：深色区里的正文与说明。

### 描边
- **常规描边**（`{colors.hairline}` — #E8E8E9）：项目卡、输入框外圈。
- **卡片描边**（`{colors.hairline-card}` — #E3E6EA）：保障卡、分页按钮。
- **弱分隔**（`{colors.hairline-soft}` — #ECEEF1）：段落之间的 1px 分界线。
- **占位卡描边**（`{colors.placeholder-border}` — #D7DBE1）：虚线。

### 保障卡四色
四张保障卡各带一个语义色，只作用于图标、顶部 3px 短线、标签和结论文字，**不参与全站交互**：
`{colors.accent-cobalt}` #3156D3（实名核验）、`{colors.accent-teal}` #0F766E（人工审核）、`{colors.accent-amber}` #B06B12（合同存证）、`{colors.accent-graphite}` #475569（资金公示）。

### 渐变
**没有装饰性渐变。** 唯一的渐变是两处功能性的：首屏图片上的黑色蒙版（`black/60 → black/35 → black/75`，为压住标题而存在），以及玻璃面板的 `linear-gradient(158deg, white/72 → white/44 → background-100/52)`（模拟玻璃的厚薄变化）。两者都不作为品牌表达。

## Typography

### 字体
- 全站统一 **Inter**（Google Fonts 可变字重），回退 `system-ui, -apple-system, sans-serif`；中文自动落到系统字体（Windows 为微软雅黑）。
- 数字（金额、百分比、人数）**不启用** `font-variant-numeric`，直接沿用 Inter 默认等宽数字，保证进度条旁的 `72%` 与 `¥ 21.6万 / 30万` 垂直对齐。

### 阶梯

| 变量 | 字号 | 用途 | 行高 | 字距 |
|---|---|---|---|---|
| `--fs-hero` | **64px** | 首屏主标题（`md` 以下 40px） | 1.07 | -0.02em |
| `--fs-section` | **40px** | 各段落大标题（`md` 以下 34px） | 1.1 | -0.02em |
| `--fs-heading` | **34px** | 数据条数字、流程步骤序号、空状态图标 | 1.0 | -0.02em |
| `--fs-subhead` | **21px** | 卡片内的完成率数字 | 1.0 | -0.02em |
| `--fs-lead` | **17px** | 卡片标题、段落副标题、页脚栏目标题 | 1.47 | -0.02em |
| `--fs-body` | **14px** | 正文、按钮文字、FAQ 问题与答案、页脚链接 | 1.47 | 0 |
| `--fs-caption` | **12px** | 分类、金额、人数、天数、角标、kicker | 1.43 | 0 |

### 原则

- **只有七级。** 这套页面此前散落过 22 种字号（8 / 8.5 / 9 / 9.5 / 10 / 10.5 / 11 / 11.5 / 12 / 12.5 / 13 / 14 / 15 / 16 / 17 / 19 / 21 / 34 / 36 / 40 / 44 / 64），已被强制收敛。**新增界面时不允许再写 `font-size: 13px` 这类中间值**，只能从七级里选。
- **最小 12px。** 曾有一批 8–11px 的"装饰性小字"（保障卡里的模拟 UI 标签），现统一抬到 12px；再小会触发可读性检查失败。
- **大标题负字距，小字不加。** 40px 以上用 `-0.02em`（`tracking-tightest`），12px 一律 0——小字加负字距会糊成一团。
- **kicker 用正字距。** `What it works` / `FAQ` / `Trust & Compliance` 这类英文小标要用 `0.16–0.18em` 的大写正字距，与中文标题形成节奏对比。
- **字重只用 400 / 500 / 600。** 正文 400，强调（按钮、导航、卡片标题）500–600，大标题 600。不用 700，不用 300。
- **行长受控。** FAQ 答案设为 `max-width: 44em`（约 44 个汉字一行），超过 45 字必须换行——这是本次修订专门加的规则。

## Layout

### 间距
- **基准 4px**，结构布局落在 8 / 12 / 16 / 24 / 32 / 48 / 80。
- **容器**：max-width 1440px，左右内边距 16px / 40px（md 起）。
- **段落实体内边距**：按重量取 56 / 80 / 96 / 112 四档。
- **卡片内边距**：默认 24px，紧凑卡 22–28px。
- **网格间距**：16px（紧凑）/ 24px（标准）/ 48px（大区块）。

### 栅格
- 内容锁在 1440px；≥1024px 用桌面栅格，<1024px 依次降为 2 列、1 列。
- 12 栏栅格只用于「标题 + 内容」分栏（4 / 8 拆分）。
- 每个页面用几列、怎么分，见 [STRUCTURE.md](./STRUCTURE.md)。

### 留白
段落之间靠底色切换分隔，不加分割线也不加阴影。每个段落顶部至少 56px 空气，标题与正文之间 12–16px，正文与内容块之间 24–40px。


## Elevation & Glass

| 层级 | 处理 | 用于 |
|---|---|---|
| 平面 | 无阴影无描边 | 首屏、深色段落、页脚 |
| 细线 | 1px `{colors.hairline}` | 项目卡、筛选胶囊、分页按钮 |
| 玻璃（浅） | `blur(28px) saturate(180%)` + 白色 72%→44% 渐变 + 顶部 1px 内高光 | 首屏数据条、大厅筛选面板 |
| 玻璃（暗） | `blur(24px) saturate(160%)` + 白色 11%→5% 渐变 + 1px 白色 12% 描边 | 流程卡、FAQ 手风琴、深底胶囊 |
| 镜片 | `blur(12px) saturate(160%)` + 白色 55% | 搜索框、下拉框、未选中胶囊 |
| 悬浮 | `0 18px 42px rgba(24,29,35,0.09)` | 保障卡 hover |

**玻璃的原则**：只表达"这块浮在内容之上"，不表达"这块更重要"。因此所有玻璃卡片的阴影都不超过 10% 不透明度，靠的是 `backdrop-filter` 和 1px 内高光，而不是投影。**按钮、文字、页脚不加任何阴影。**

## Shapes

| 变量 | 值 | 用途 |
|---|---|---|
| `{rounded.sm}` | 8px | 图标容器、小标签 |
| `{rounded.md}` | 11px | 保障卡内的模拟 UI 节点 |
| `{rounded.lg}` | 18px | 项目卡、玻璃面板、流程卡、FAQ 容器、保障卡 |
| `{rounded.pill}` | 9999px | 主按钮、分类胶囊、搜索框、分页按钮、状态角标 |

- **图片不圆角**——项目卡顶部 176px 高的封面图直接顶边，圆角只由外层卡片裁切提供。
- **圆角只有三档 + 胶囊**，不要出现 12px、14px 这类中间值。

## Components

front matter 里的 components 是**基础控件的样式 token**（按钮 / 输入 / 卡片底 / 页脚），只回答长什么样，不回答放在哪。

具体页面的段落顺序、组件结构与交互流程见 [STRUCTURE.md](./STRUCTURE.md)。


## Do's and Don'ts

### Do
- 交互一律用 `{colors.primary}` #005FB8；深色区换成 `{colors.primary-on-dark}` #8BC1FF。
- 字号只从 `--fs-*` 七级里取，用语义类 `.text-caption / .text-body / .text-lead / .text-subhead / .text-heading / .text-section / .text-hero`，不写裸 px。
- 颜色从 `styles.css` 的 OKLCH 变量取，写 `oklch(var(--token) / alpha)`，不写新的 hex。
- 玻璃效果只复用已有的四个类：`.lg-glass`（浅）、`.lg-glass-dark`（暗）、`.lg-glass-panel`、`.lg-lens`（镜片）。
- 段落之间用底色切换分隔（白 → 羊皮纸 → 近黑 → 白 → 深黑 → 羊皮纸），不加分割线。
- 点击区不小于 24×24px；纯文字链接用 `min-height: 24px` 或内边距撑开。
- 正文对比度保持 ≥ 4.5:1；`{colors.meta}`（#747478）就是下限。

### Don't
- 不要引入第二个交互色；语义色（钴蓝 / 青绿 / 琥珀 / 石墨）只属于保障卡，不能拿去做按钮。
- 不要在卡片、按钮、文字上加阴影；阴影只给 hover 浮起和玻璃外沿。
- 不要用 12px 以下的字，也不要出现 13 / 15 / 16 / 18 / 19 这类阶梯外的值。
- 不要把项目网格改成 3 列或 5 列；1024px 以上恒为 4 列。
- 不要让占位卡出现在有数据的行里替代真实项目，它只补齐最后一行。
- 不要在深色区使用 #005FB8 做文字或图标——对比度不足，用 #8BC1FF。
- 不要在产品界面暴露实现细节——数据库、时间戳、待开发、接口这类词只属于开发文档；界面上（包括合同正文）只说用户能感知的结果。
- 不要在正文上用负字距；`-0.02em` 只属于 40px 以上的标题。

## Responsive Behavior

| 断点 | 宽度 | 用途 |
|---|---|---|
| sm | 640px | 单列 → 双列 |
| md | 768px | 恢复完整顶栏、正文字号升档 |
| lg | 1024px | 桌面栅格 |
| xl | 1280px | 宽屏 |
| 内容锁 | 1440px | 两侧留白吸收多余宽度 |

- **主验收尺寸为 1440×900**，设计检查以该尺寸通过为准。
- 标题逐级降档：--fs-hero 64 → 40，--fs-section 40 → 34。
- 长标题启用 text-wrap: balance，避免末行只剩一两个字。
- 各页面元素在断点上的具体变化，见 [STRUCTURE.md](./STRUCTURE.md)。


## Iteration Guide

1. **一次只改一个组件**，直接引用它的 token 键（`{component.project-card}`）。
2. 变体作为独立条目存在（`-selected`、`-hover`、`-placeholder`），不要写成嵌套修饰。
3. 只用 `{token.ref}`，不内联 hex 或裸字号。
4. 不记录 hover 的中间态，只写默认与激活 / 禁用。
5. 改字号前先确认七级阶梯里已有合适的一档；没有就说明需求有问题，而不是加第八级。
6. 新增颜色先问它属于「交互 / 文字 / 表面 / 描边 / 语义」哪一类，再决定挂在哪个变量上。
7. 加内容前先跑一次 `check_design`（1440×900），确认没有溢出、对比度和行长问题。

## Known Gaps

- 深色模式未设计；页面里的深色段落是版式结构，不是主题切换。
- 表单组件只有输入框与勾选，单选、上传、验证码、弹窗尚无样式规范。
- 移动端只做了最小可用处理（单列化、隐藏导航），没有汉堡菜单与触屏手势。
- 印章红 #B4362E 是全站唯一的例外色，只用于合同电子印章图形，不参与任何 UI。
- 图片与音视频均为演示素材，生产环境需替换为真实项目封面与材料。
- 页面完成度、演示态入口、数据来源见 [STRUCTURE.md](./STRUCTURE.md) 末尾。

