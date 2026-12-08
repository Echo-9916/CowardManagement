// 项目审核列表：筛选 → 搜索 → 分页 → 进入详情审核
const root = document.querySelector("#admin-root");
const PAGE_SIZE = 8;
const state = { status: "all", category: "all", keyword: "", page: 1, sort: "desc" };

const REVIEW_STATUS = {
  0: { label: "待审核", cls: "a-badge--warning" },
  1: { label: "已通过", cls: "a-badge--success" },
  2: { label: "已驳回", cls: "a-badge--danger" },
};

/* 审核结果存在本地，列表与详情共用 ───────────────────────── */
function readDecisions() {
  try {
    return JSON.parse(window.localStorage.getItem("crowd:admin:reviews") || "{}");
  } catch (error) {
    return {};
  }
}

function writeDecision(id, patch) {
  try {
    const all = readDecisions();
    all[id] = { ...(all[id] || {}), ...patch };
    window.localStorage.setItem("crowd:admin:reviews", JSON.stringify(all));
  } catch (error) {
    /* 隐私模式下静默失败 */
  }
}

function withDecisions(list) {
  const all = readDecisions();
  return list.map((item) => ({ ...item, ...(all[item.id] || {}) }));
}

/* 数据加工 ─────────────────────────────────────────────── */
function allReviews() {
  return withDecisions(ADMIN_REVIEWS);
}

function filteredReviews() {
  const keyword = state.keyword.trim();

  return allReviews()
    .filter((item) => (state.status === "all" ? true : item.status === Number(state.status)))
    .filter((item) => (state.category === "all" ? true : item.category === state.category))
    .filter((item) =>
      keyword
        ? item.title.includes(keyword) || item.submitter.includes(keyword) || item.category.includes(keyword)
        : true,
    )
    .sort((a, b) =>
      state.sort === "desc"
        ? b.submittedAt.localeCompare(a.submittedAt)
        : a.submittedAt.localeCompare(b.submittedAt),
    );
}

function categories() {
  return [...new Set(ADMIN_REVIEWS.map((item) => item.category))];
}

/* 模板 ─────────────────────────────────────────────────── */
function filtersTemplate() {
  const options = [
    `<option value="all" ${state.category === "all" ? "selected" : ""}>全部分类</option>`,
    ...categories().map(
      (name) => `<option value="${name}" ${state.category === name ? "selected" : ""}>${name}</option>`,
    ),
  ].join("");

  return `
   <div class="a-filters">
    <div class="a-segmented" id="status-tabs" role="group" aria-label="审核状态">
     <button type="button" data-status="all" ${state.status === "all" ? 'class="is-active"' : ""}>全部</button>
     <button type="button" data-status="0" ${state.status === "0" ? 'class="is-active"' : ""}>待审核</button>
     <button type="button" data-status="1" ${state.status === "1" ? 'class="is-active"' : ""}>已通过</button>
     <button type="button" data-status="2" ${state.status === "2" ? 'class="is-active"' : ""}>已驳回</button>
    </div>

    <select class="a-select" id="category-filter" aria-label="项目分类">${options}</select>

    <label class="a-searchbox">
     ${icon("ph-magnifying-glass")}
     <input type="search" id="keyword" value="${state.keyword}" placeholder="搜索项目、发起人" />
    </label>

    <div class="a-filters__spacer"></div>

    <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="reset-filter">重置</button>
    <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="sort-toggle">
     ${icon(state.sort === "desc" ? "ph-sort-descending" : "ph-sort-ascending")}
     提交时间：${state.sort === "desc" ? "最新在前" : "最早在前"}
    </button>
   </div>
  `;
}

function rowTemplate(item) {
  const meta = REVIEW_STATUS[item.status];
  const action =
    item.status === 0
      ? `<button type="button" class="a-btn a-btn--primary a-btn--sm" data-open="${item.id}">审核</button>`
      : `<button type="button" class="a-btn a-btn--ghost a-btn--sm" data-open="${item.id}">查看</button>`;

  return `
   <tr data-row="${item.id}">
    <td>
     <div class="a-subject">
      <span>
       <span class="a-subject__name">${item.title}</span>
       <span class="a-subject__meta">${item.category} · 编号 ${item.id}</span>
      </span>
     </div>
    </td>
    <td class="is-muted is-nowrap">${item.submitter}</td>
    <td class="is-num">¥${item.target} 万</td>
    <td class="is-muted is-nowrap">${item.submittedAt}</td>
    <td><span class="a-badge ${meta.cls}">${meta.label}</span></td>
    <td>
     <div class="a-row-actions">${action}</div>
    </td>
   </tr>
  `;
}

function tableTemplate() {
  const rows = filteredReviews();
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(state.page, pages);
  const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const body = slice.length
    ? slice.map(rowTemplate).join("")
    : `
     <tr>
      <td colspan="6">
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
      <h2 class="a-card__title">审核列表</h2>
      <p class="a-card__meta">按提交时间排列 · 待审核项目优先处理</p>
     </div>
     <span class="a-count">共 ${rows.length} 条</span>
    </div>

    <table class="a-table">
     <colgroup>
      <col />
      <col style="width: 120px" />
      <col style="width: 112px" />
      <col style="width: 160px" />
      <col style="width: 104px" />
      <col style="width: 104px" />
     </colgroup>
     <thead>
      <tr>
       <th>项目</th>
       <th>发起人</th>
       <th style="text-align: right">目标金额</th>
       <th>提交时间</th>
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
  if (total === 0) return "";

  const buttons = Array.from({ length: pages }, (_, index) => index + 1)
    .map(
      (n) => `
     <button type="button" class="a-pagebtn ${n === page ? "is-active" : ""}" data-page="${n}">${n}</button>
    `,
    )
    .join("");

  return `
   <div class="a-pagination">
    <span class="a-pagination__info">第 ${page} / ${pages} 页 · 共 ${total} 条</span>
    <button type="button" class="a-pagebtn" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>
     ${icon("ph-caret-left")}
    </button>
    ${buttons}
    <button type="button" class="a-pagebtn" data-page="${page + 1}" ${page === pages ? "disabled" : ""}>
     ${icon("ph-caret-right")}
    </button>
   </div>
  `;
}

function pageTemplate() {
  const all = allReviews();
  const pending = all.filter((item) => item.status === 0).length;
  const passed = all.filter((item) => item.status === 1).length;
  const rejected = all.filter((item) => item.status === 2).length;

  return `
   ${sidebarTemplate("review")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: "项目审核",
       trail: [{ label: "审核列表" }],
       actions: `<span class="a-count">待审核 ${pending} · 已通过 ${passed} · 已驳回 ${rejected}</span>`,
     })}

     ${filtersTemplate()}

     <div class="a-section-gap" id="table-holder">${tableTemplate()}</div>
    </main>
   </div>
  `;
}

/* 渲染与交互 ───────────────────────────────────────────── */
function renderTable() {
  const holder = document.querySelector("#table-holder");
  if (holder) holder.innerHTML = tableTemplate();
}

// 行与分页的点击只绑一次：挂在稳定的 .a-content 上，避免重复绑定
function bindTable() {
  document.querySelector(".a-content")?.addEventListener("click", (event) => {
    const open = event.target.closest("[data-open]");
    if (open) {
      window.location.href = `./review-detail.html?id=${open.dataset.open}`;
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
    state.sort = state.sort === "desc" ? "asc" : "desc";
    state.page = 1;
    render();
  });
}

mountWithSkeleton(
  { active: "review", title: "项目审核", trail: [{ label: "审核列表" }], variant: "table" },
  render,
);
