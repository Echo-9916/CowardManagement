// 操作日志：按模块 / 类型 / 结果 / 时间范围筛选，支持关键词与分页
// 数据对应 OPERATION_LOG：time = OPTERATION_TIME，module = MODULE，
// type = OPERATION_TYPR，result = OPERATION_RESULT（前 20 字符内）
const root = document.querySelector("#admin-root");
const PAGE_SIZE = 10;
const state = { module: "all", type: "all", outcome: "all", range: "all", keyword: "", page: 1 };

const RANGE_DAYS = { "7": 7, "30": 30, "90": 90 };

/* 数据加工 ───────────────────────────────────────────── */
function logTime(row) {
  return new Date(row.time.replace(" ", "T"));
}

function modules() {
  return [...new Set(ADMIN_LOG_ROWS.map((row) => row.module))];
}

function types() {
  return [...new Set(ADMIN_LOG_ROWS.map((row) => row.type))];
}

function filteredLogs() {
  const keyword = state.keyword.trim();
  const days = RANGE_DAYS[state.range];
  const since = days ? Date.now() - days * 86400000 : null;

  return ADMIN_LOG_ROWS.filter((row) => (state.module === "all" ? true : row.module === state.module))
    .filter((row) => (state.type === "all" ? true : row.type === state.type))
    .filter((row) => (state.outcome === "all" ? true : logOutcome(row) === state.outcome))
    .filter((row) => (since ? logTime(row).getTime() >= since : true))
    .filter((row) =>
      keyword
        ? row.module.includes(keyword) ||
          row.type.includes(keyword) ||
          row.result.includes(keyword) ||
          row.time.includes(keyword)
        : true,
    )
    .sort((a, b) => b.time.localeCompare(a.time));
}

/* 模板 ───────────────────────────────────────────────── */
function filtersTemplate() {
  const moduleOptions = [
    `<option value="all" ${state.module === "all" ? "selected" : ""}>全部模块</option>`,
    ...modules().map(
      (name) => `<option value="${name}" ${state.module === name ? "selected" : ""}>${name}</option>`,
    ),
  ].join("");

  const typeOptions = [
    `<option value="all" ${state.type === "all" ? "selected" : ""}>全部类型</option>`,
    ...types().map(
      (name) => `<option value="${name}" ${state.type === name ? "selected" : ""}>${name}</option>`,
    ),
  ].join("");

  const rangeOptions = [
    ["all", "全部时间", state.range === "all"],
    ["7", "近 7 天", state.range === "7"],
    ["30", "近 30 天", state.range === "30"],
    ["90", "近 90 天", state.range === "90"],
  ]
    .map(([value, label, active]) => `<option value="${value}" ${active ? "selected" : ""}>${label}</option>`)
    .join("");

  const outcomeOptions = [
    ["all", "全部结果", state.outcome === "all"],
    ["成功", "成功", state.outcome === "成功"],
    ["失败", "失败", state.outcome === "失败"],
  ]
    .map(([value, label, active]) => `<option value="${value}" ${active ? "selected" : ""}>${label}</option>`)
    .join("");

  return `
   <div class="a-filters">
    <select class="a-select" id="module-filter" aria-label="所属模块">${moduleOptions}</select>
    <select class="a-select" id="type-filter" aria-label="操作类型">${typeOptions}</select>
    <select class="a-select" id="outcome-filter" aria-label="操作结果">${outcomeOptions}</select>
    <select class="a-select" id="range-filter" aria-label="时间范围">${rangeOptions}</select>

    <label class="a-searchbox">
     ${icon("ph-magnifying-glass")}
     <input type="search" id="keyword" value="${state.keyword}" placeholder="搜索类型、结果、时间" />
    </label>

    <div class="a-filters__spacer"></div>
    <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="reset-filter">重置</button>
   </div>
  `;
}

function rowTemplate(row) {
  const ok = logOutcome(row) === "成功";

  return `
   <tr data-row="${row.id}">
    <td class="is-muted is-nowrap">${row.time}</td>
    <td class="is-nowrap">${row.module}</td>
    <td class="is-nowrap">${row.type}</td>
    <td>
     <span class="a-badge ${ok ? "a-badge--success" : "a-badge--danger"}">${ok ? "成功" : "失败"}</span>
     <span class="a-log-detail">${logDetail(row)}</span>
    </td>
   </tr>
  `;
}

function tableTemplate() {
  const rows = filteredLogs();
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(state.page, pages);
  const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const body = slice.length
    ? slice.map(rowTemplate).join("")
    : `
     <tr>
      <td colspan="4">
       <div class="a-empty">
        ${icon("ph-clock-counter-clockwise")}
        <p class="a-empty__title">没有符合条件的操作记录</p>
        <p class="a-empty__text">换一个模块、类型或时间范围试试，也可以重置筛选。</p>
        <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="empty-reset">重置筛选</button>
       </div>
      </td>
     </tr>
    `;

  return `
   <section class="a-card a-card--bordered">
    <div class="a-queue__bar">
     <div>
      <h2 class="a-card__title">操作记录</h2>
      <p class="a-card__meta">默认按操作时间倒序，展示后台关键业务操作</p>
     </div>
    </div>

    <table class="a-table a-table-fixed a-table--left-last">
     <colgroup>
      <col style="width: 200px" />
      <col style="width: 160px" />
      <col style="width: 180px" />
      <col />
     </colgroup>
     <thead>
      <tr>
       <th>操作时间</th>
       <th>所属模块</th>
       <th>操作类型</th>
       <th>操作结果</th>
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
   ${sidebarTemplate("logs")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: "操作日志",
       trail: [{ label: "操作记录" }],
       actions: `<span class="a-count">覆盖项目审核、项目管理、分类管理</span>`,
     })}

     ${filtersTemplate()}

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
  state.module = "all";
  state.type = "all";
  state.outcome = "all";
  state.range = "all";
  state.keyword = "";
  state.page = 1;
  render();
}

function render() {
  root.innerHTML = pageTemplate();
  bindShellInteractions();
  bindPage();
}

function bindPage() {
  document.querySelector("#module-filter")?.addEventListener("change", (event) => {
    state.module = event.target.value;
    state.page = 1;
    renderTable();
  });

  document.querySelector("#type-filter")?.addEventListener("change", (event) => {
    state.type = event.target.value;
    state.page = 1;
    renderTable();
  });

  document.querySelector("#outcome-filter")?.addEventListener("change", (event) => {
    state.outcome = event.target.value;
    state.page = 1;
    renderTable();
  });

  document.querySelector("#range-filter")?.addEventListener("change", (event) => {
    state.range = event.target.value;
    state.page = 1;
    renderTable();
  });

  document.querySelector("#keyword")?.addEventListener("input", (event) => {
    state.keyword = event.target.value;
    state.page = 1;
    renderTable();
  });

  document.querySelector("#reset-filter")?.addEventListener("click", resetFilters);

  document.querySelector(".a-content")?.addEventListener("click", (event) => {
    const page = event.target.closest("[data-page]");
    if (page && !page.disabled) {
      state.page = Number(page.dataset.page);
      renderTable();
      return;
    }
    if (event.target.closest("#empty-reset")) resetFilters();
  });
}

mountWithSkeleton(
  { active: "logs", title: "操作日志", trail: [{ label: "操作记录" }], variant: "table" },
  render,
);
