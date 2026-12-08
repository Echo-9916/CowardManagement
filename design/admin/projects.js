// 项目管理：全平台项目总览 + 组合筛选 + 分页 + 详情查看
// 数据对应 CROWD_PROJECT；createdAt = PROJECT_CREATE_TIME，更新时间列预留 PROJECT_UPDATE_TIME
const root = document.querySelector("#admin-root");
const PAGE_SIZE = 10;
const state = { status: "all", category: "all", keyword: "", sort: "created", page: 1 };

/* 数据加工 ───────────────────────────────────────────── */
function allProjects() {
  return ADMIN_PROJECTS;
}

function filteredProjects() {
  const keyword = state.keyword.trim();

  return allProjects()
    .filter((item) => (state.status === "all" ? true : item.status === Number(state.status)))
    .filter((item) => (state.category === "all" ? true : item.category === state.category))
    .filter((item) =>
      keyword
        ? item.title.includes(keyword) ||
          item.submitter.includes(keyword) ||
          item.category.includes(keyword) ||
          String(item.id).includes(keyword)
        : true,
    )
    .sort((a, b) =>
      state.sort === "created"
        ? b.createdAt.localeCompare(a.createdAt)
        : a.deadline.localeCompare(b.deadline),
    );
}

function categories() {
  return [...new Set(ADMIN_PROJECTS.map((item) => item.category))];
}

function sumRaised(list) {
  return list.reduce((total, item) => total + item.raised, 0);
}

/* 模板 ───────────────────────────────────────────────── */
function statsTemplate() {
  const all = allProjects();
  const live = all.filter((item) => item.status === 1);
  const success = all.filter((item) => item.status === 2).length;
  const failed = all.filter((item) => item.status === 3).length;
  const soon = live.filter((item) => {
    const days = projectDaysLeft(item);
    return days > 0 && days <= 7;
  }).length;

  const cards = [
    {
      label: "全部项目",
      value: String(all.length),
      unit: "个",
      note: `众筹中 ${live.length} · 已结束 ${success + failed}`,
      icon: "ph-folder-open",
      tone: "neutral",
    },
    {
      label: "众筹中意向认购",
      value: `¥${sumRaised(live).toFixed(1)}`,
      unit: "万",
      note: `覆盖 ${live.reduce((n, item) => n + item.supporters, 0)} 人次`,
      icon: "ph-hand-coins",
      tone: "neutral",
    },
    {
      label: "筹款成功率",
      value: success + failed ? String(Math.round((success / (success + failed)) * 100)) : "—",
      unit: "%",
      note: `成功 ${success} · 失败 ${failed}`,
      icon: "ph-target",
      tone: "neutral",
    },
    {
      label: "7 天内截止",
      value: String(soon),
      unit: "个",
      note: soon ? "需要提醒发起人跟进" : "暂无临近截止项目",
      icon: "ph-clock",
      tone: soon ? "warn" : "neutral",
    },
  ];

  return cards
    .map(
      (item) => `
   <article class="a-kpi a-col-3">
    <p class="a-kpi__label">${item.label}${icon(item.icon)}</p>
    <p class="a-kpi__value">${item.value}<small>${item.unit}</small></p>
    <p class="a-kpi__note ${item.tone === "warn" ? "is-warn" : ""}">
     ${item.tone === "warn" ? icon("ph-warning-circle") : ""}${item.note}
    </p>
   </article>
  `,
    )
    .join("");
}

function filtersTemplate() {
  const options = [
    `<option value="all" ${state.category === "all" ? "selected" : ""}>全部分类</option>`,
    ...categories().map(
      (name) => `<option value="${name}" ${state.category === name ? "selected" : ""}>${name}</option>`,
    ),
  ].join("");

  const statusTabs = [{ key: "all", label: "全部" }]
    .concat(PROJECT_STATUS_LIST.map((status) => ({ key: String(status), label: PROJECT_STATUS[status].label })))
    .map(
      (tab) => `
     <button type="button" data-status="${tab.key}" ${state.status === tab.key ? 'class="is-active"' : ""}>
      ${tab.label}
     </button>
    `,
    )
    .join("");

  return `
   <div class="a-filters">
    <div class="a-segmented" id="status-tabs" role="group" aria-label="项目状态">${statusTabs}</div>

    <select class="a-select" id="category-filter" aria-label="项目分类">${options}</select>

    <label class="a-searchbox">
     ${icon("ph-magnifying-glass")}
     <input type="search" id="keyword" value="${state.keyword}" placeholder="搜索项目、发起人、编号" />
    </label>

    <div class="a-filters__spacer"></div>

    <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="reset-filter">重置</button>
    <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="sort-toggle">
     ${icon("ph-sort-descending")}
     ${state.sort === "created" ? "提交时间：最新在前" : "截止时间：最近在前"}
    </button>
   </div>
  `;
}

function rateCell(item) {
  if (item.status === 0 || item.status === 4) {
    return `<span class="a-progress__num is-muted">—</span>`;
  }

  const rate = projectRate(item);
  const fillClass = item.status === 2 ? "is-done" : item.status === 3 ? "is-fail" : "";

  return `
   <span class="a-progress"><span class="a-progress__fill ${fillClass}" style="width: ${Math.min(rate, 100)}%"></span></span>
   <span class="a-progress__num">${rate}%</span>
  `;
}

function rowTemplate(item) {
  const meta = PROJECT_STATUS[item.status];
  const days = projectDaysLeft(item);
  const deadlineNote = item.status === 1 && days > 0 ? `剩 ${days} 天` : item.deadline;

  return `
   <tr data-row="${item.id}">
    <td>
     <div class="a-subject">
      <span>
       <span class="a-subject__name">${item.title}</span>
       <span class="a-subject__meta">编号 ${item.id}</span>
      </span>
     </div>
    </td>
    <td class="is-muted is-nowrap">${item.submitter}</td>
    <td class="is-muted is-nowrap">${item.category}</td>
    <td class="is-num">¥${item.target} 万</td>
    <td class="is-num">${item.raised ? `¥${Number(item.raised.toFixed(2))} 万` : "—"}</td>
    <td>${rateCell(item)}</td>
    <td class="is-muted is-nowrap">${deadlineNote}</td>
    <td><span class="a-badge ${meta.cls}">${meta.label}</span></td>
    <td>
     <div class="a-row-actions">
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" data-open="${item.id}">查看</button>
     </div>
    </td>
   </tr>
  `;
}

function tableTemplate() {
  const rows = filteredProjects();
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(state.page, pages);
  const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const body = slice.length
    ? slice.map(rowTemplate).join("")
    : `
     <tr>
      <td colspan="9">
       <div class="a-empty">
        ${icon("ph-magnifying-glass")}
        <p class="a-empty__title">没有符合条件的项目</p>
        <p class="a-empty__text">换个状态或关键词试试，也可以重置筛选条件。</p>
        <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="empty-reset">重置筛选</button>
       </div>
      </td>
     </tr>
    `;

  return `
   <section class="a-card a-card--bordered">
    <div class="a-queue__bar">
     <div>
      <h2 class="a-card__title">项目列表</h2>
      <p class="a-card__meta">金额均为意向认购金额，不代表实际到账</p>
     </div>
     <span class="a-count">共 ${rows.length} 条</span>
    </div>

    <table class="a-table">
     <colgroup>
      <col />
      <col style="width: 92px" />
      <col style="width: 72px" />
      <col style="width: 96px" />
      <col style="width: 112px" />
      <col style="width: 158px" />
      <col style="width: 108px" />
      <col style="width: 92px" />
      <col style="width: 76px" />
     </colgroup>
     <thead>
      <tr>
       <th>项目</th>
       <th>发起人</th>
       <th>分类</th>
       <th style="text-align: right">目标金额</th>
       <th style="text-align: right">意向认购</th>
       <th>完成率</th>
       <th>截止时间</th>
       <th>状态</th>
       <th style="text-align: right">操作</th>
      </tr>
     </thead>
     <tbody>${body}</tbody>
    </table>

    ${paginationTemplate(rows.length, page, pages)}
   </section>
  `;
}

function paginationTemplate(total, page, pages) {
  if (!total) return "";

  const buttons = Array.from({ length: pages }, (_, index) => index + 1)
    .map((n) => `<button type="button" class="a-pagebtn ${n === page ? "is-active" : ""}" data-page="${n}">${n}</button>`)
    .join("");

  return `
   <div class="a-pagination">
    <span class="a-pagination__info">第 ${page} / ${pages} 页 · 共 ${total} 条</span>
    <button type="button" class="a-pagebtn" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>${icon("ph-caret-left")}</button>
    ${buttons}
    <button type="button" class="a-pagebtn" data-page="${page + 1}" ${page === pages ? "disabled" : ""}>${icon("ph-caret-right")}</button>
   </div>
  `;
}

function pageTemplate() {
  return `
   ${sidebarTemplate("projects")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: "项目管理",
       trail: [{ label: "全平台项目" }],
       actions: `<span class="a-count">覆盖审核中、众筹中与已结束的全部项目</span>`,
     })}

     <div class="a-grid">${statsTemplate()}</div>

     <div class="a-section-gap">${filtersTemplate()}</div>

     <div class="a-section-gap" id="table-holder">${tableTemplate()}</div>
    </main>
   </div>
  `;
}

/* 渲染与交互 ─────────────────────────────────────────── */
function renderTable() {
  const holder = document.querySelector("#table-holder");
  if (holder) holder.innerHTML = tableTemplate();
}

function resetFilters() {
  state.status = "all";
  state.category = "all";
  state.keyword = "";
  state.page = 1;
  render();
}

function render() {
  root.innerHTML = pageTemplate();
  bindShellInteractions();
  bindFilters();
  bindTable();
}

function bindTable() {
  document.querySelector(".a-content")?.addEventListener("click", (event) => {
    const open = event.target.closest("[data-open]");
    if (open) {
      window.location.href = `./project-detail.html?id=${open.dataset.open}`;
      return;
    }

    const page = event.target.closest("[data-page]");
    if (page && !page.disabled) {
      state.page = Number(page.dataset.page);
      renderTable();
      return;
    }

    if (event.target.closest("#empty-reset")) resetFilters();
  });

  // 点行内其余位置也能进详情
  document.querySelector("#table-holder")?.addEventListener("click", (event) => {
    if (event.target.closest("[data-open],[data-page],#empty-reset")) return;
    const row = event.target.closest("tr[data-row]");
    if (row) window.location.href = `./project-detail.html?id=${row.dataset.row}`;
  });
}

function bindFilters() {
  document.querySelector("#status-tabs")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-status]");
    if (!btn) return;
    state.status = btn.dataset.status;
    state.page = 1;
    render();
  });

  document.querySelector("#category-filter")?.addEventListener("change", (event) => {
    state.category = event.target.value;
    state.page = 1;
    renderTable();
  });

  document.querySelector("#keyword")?.addEventListener("input", (event) => {
    state.keyword = event.target.value;
    state.page = 1;
    renderTable();
  });

  document.querySelector("#reset-filter")?.addEventListener("click", resetFilters);

  document.querySelector("#sort-toggle")?.addEventListener("click", () => {
    state.sort = state.sort === "created" ? "deadline" : "created";
    state.page = 1;
    render();
  });
}

mountWithSkeleton(
  { active: "projects", title: "项目管理", trail: [{ label: "全平台项目" }], variant: "table-kpi" },
  render,
);
