// 分类管理：新增 / 编辑 / 删除，名称非空且不重复，有项目的分类禁止删除
// 数据对应 PROJECT_CATEGORY：createdAt = CREATE_TIME，updatedAt = UPDATE_TIME；
// 关联项目数 = COUNT(CROWD_PROJECT WHERE CATEGORY_ID = 该分类)，不落库
const root = document.querySelector("#admin-root");

// 运行时数据：分类列表与项目列表（改名时同步项目上的分类名，保证计数一致）
let categories = ADMIN_CATEGORIES.map((item) => ({ ...item }));
let projects = ADMIN_PROJECTS.map((item) => ({ ...item }));

let editingId = null; // null = 新增，数字 = 编辑
const state = { keyword: "", usage: "all", sort: "count-desc" };

/* 工具 ───────────────────────────────────────────────── */
function nextCategoryId() {
  return categories.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function today() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

// 精确到分钟，用于更新时间
function nowMinute() {
  const now = new Date();
  return `${today()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

function countOf(name) {
  return categoryProjectCount(name, projects);
}

// 筛选 + 按引用数排序
function visibleCategories() {
  const keyword = state.keyword.trim();

  return categories
    .filter((item) => (keyword ? item.name.includes(keyword) : true))
    .filter((item) => {
      const count = countOf(item.name);
      if (state.usage === "used") return count > 0;
      if (state.usage === "empty") return count === 0;
      return true;
    })
    .sort((a, b) => {
      const diff = countOf(a.name) - countOf(b.name);
      return state.sort === "count-asc" ? diff : -diff;
    });
}

/* 模板 ───────────────────────────────────────────────── */
function rowTemplate(item) {
  const count = countOf(item.name);

  return `
   <tr data-row="${item.id}">
    <td><span class="a-cat-name">${item.name}</span></td>
    <td><span class="a-cat-count ${count ? "" : "is-empty"}">${count}</span></td>
    <td class="is-muted is-nowrap">${item.createdAt}</td>
    <td class="is-muted is-nowrap">${item.updatedAt}</td>
    <td>
     <div class="a-row-actions">
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" data-edit="${item.id}">编辑</button>
      <button type="button" class="a-btn a-btn--danger a-btn--sm" data-delete="${item.id}">删除</button>
     </div>
    </td>
   </tr>
  `;
}

function filtersTemplate() {
  return `
   <div class="a-filters">
    <select class="a-select" id="usage-filter" aria-label="引用情况">
     <option value="all" ${state.usage === "all" ? "selected" : ""}>全部引用情况</option>
     <option value="used" ${state.usage === "used" ? "selected" : ""}>有引用项目</option>
     <option value="empty" ${state.usage === "empty" ? "selected" : ""}>暂无引用</option>
    </select>

    <label class="a-searchbox">
     ${icon("ph-magnifying-glass")}
     <input type="search" id="keyword" value="${state.keyword}" placeholder="搜索分类名称" />
    </label>

    <div class="a-filters__spacer"></div>

    <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="reset-filter">重置</button>
    <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="sort-toggle">
     ${icon(state.sort === "count-desc" ? "ph-sort-descending" : "ph-sort-ascending")}
     引用数：${state.sort === "count-desc" ? "从多到少" : "从少到多"}
    </button>
   </div>
  `;
}

function tableTemplate() {
  const rows = visibleCategories();

  const body = rows.length
    ? rows.map(rowTemplate).join("")
    : `
     <tr>
      <td colspan="5">
       <div class="a-empty">
        ${icon("ph-tag")}
        <p class="a-empty__title">没有符合条件的分类</p>
        <p class="a-empty__text">换个关键词或引用情况试试，也可以重置筛选。</p>
        <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="empty-reset">重置筛选</button>
       </div>
      </td>
     </tr>
    `;

  return `
   <section class="a-card a-card--bordered">
    <div class="a-queue__bar">
     <div>
      <h2 class="a-card__title">项目分类</h2>
      <p class="a-card__meta">有关联项目的分类不能改名或删除，需先调整这些项目的分类</p>
     </div>
    </div>

    <table class="a-table a-table-fixed">
     <colgroup>
      <col style="width: 280px" />
      <col style="width: 190px" />
      <col style="width: 200px" />
      <col style="width: 210px" />
      <col style="width: 200px" />
     </colgroup>
     <thead>
      <tr>
       <th>分类名称</th>
       <th>关联项目</th>
       <th>创建时间</th>
       <th>更新时间</th>
       <th style="text-align: right">操作</th>
      </tr>
     </thead>
     <tbody>${body}</tbody>
    </table>
   </section>
  `;
}

function pageTemplate() {
  return `
   ${sidebarTemplate("categories")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: "分类管理",
       trail: [{ label: "项目分类" }],
       actions: `<button type="button" class="a-btn a-btn--primary" id="add-category">${icon("ph-plus")}新增分类</button>`,
     })}

     ${filtersTemplate()}

     <div class="a-section-gap" id="table-holder">${tableTemplate()}</div>
    </main>
   </div>
  `;
}

/* 弹窗：新增 / 编辑 ───────────────────────────────────── */
function ensureModal() {
  let modal = document.querySelector("#category-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "category-modal";
    modal.className = "a-modal";
    modal.hidden = true;
    document.body.appendChild(modal);
  }
  return modal;
}

function openFormModal(id = null) {
  editingId = id;
  const current = categories.find((item) => item.id === id);
  const modal = ensureModal();

  modal.innerHTML = `
   <div class="a-modal__overlay" data-close></div>
   <div class="a-modal__card" role="dialog" aria-modal="true" aria-labelledby="category-title">
    <h2 class="a-modal__title" id="category-title">${current ? "编辑分类" : "新增分类"}</h2>
    <p class="a-modal__text">${current ? "修改名称后会同步更新该分类下的项目。" : "新分类创建后即可在项目发布时选用。"}</p>

    <div class="a-field">
     <label class="a-field__label" for="category-name">分类名称</label>
     <input class="a-input" id="category-name" type="text" maxlength="10" placeholder="例如：教育" value="${current ? current.name : ""}" />
     <span class="a-field__hint">2-10 个字，不能与现有分类重名</span>
     <span class="a-field__error" id="category-error" hidden></span>
    </div>

    <div class="a-modal__actions">
     <button type="button" class="a-btn a-btn--ghost" data-close>取消</button>
     <button type="button" class="a-btn a-btn--primary" id="category-save">${current ? "保存修改" : "创建分类"}</button>
    </div>
   </div>
  `;

  modal.hidden = false;
  const input = modal.querySelector("#category-name");
  input.focus();
  input.select();

  modal.onclick = (event) => {
    if (event.target.closest("[data-close]")) {
      modal.hidden = true;
      return;
    }
    if (event.target.closest("#category-save")) saveCategory();
  };

  modal.onkeydown = (event) => {
    if (event.key === "Enter" && event.target === input) {
      event.preventDefault();
      saveCategory();
    }
  };
}

function showFieldError(message) {
  const modal = document.querySelector("#category-modal");
  if (!modal) return;
  const input = modal.querySelector("#category-name");
  const error = modal.querySelector("#category-error");
  input.classList.add("is-invalid");
  error.textContent = message;
  error.hidden = false;
  input.focus();
}

function clearFieldError() {
  const modal = document.querySelector("#category-modal");
  if (!modal) return;
  modal.querySelector("#category-name")?.classList.remove("is-invalid");
  const error = modal.querySelector("#category-error");
  if (error) error.hidden = true;
}

function saveCategory() {
  const modal = document.querySelector("#category-modal");
  const input = modal.querySelector("#category-name");
  const name = input.value.trim();

  if (!name) {
    showFieldError("分类名称不能为空");
    return;
  }

  if (name.length > 10) {
    showFieldError("分类名称最多 10 个字");
    return;
  }

  const duplicated = categories.some((item) => item.name === name && item.id !== editingId);
  if (duplicated) {
    showFieldError(`已存在名为「${name}」的分类`);
    return;
  }

  if (editingId) {
    const target = categories.find((item) => item.id === editingId);
    // 规则：只有没有关联项目的分类才允许改名，所以这里不需要联动项目
    target.name = name;
    target.updatedAt = nowMinute();

    modal.hidden = true;
    render();
    adminToast(`已保存：${name}`, "success");
    return;
  }

  categories = [...categories, { id: nextCategoryId(), name, createdAt: nowMinute(), updatedAt: nowMinute() }];
  modal.hidden = true;
  render();
  adminToast(`已创建分类：${name}`, "success");
}

/* 通用「不可操作」弹窗 */
function openBlockedModal({ title, text }) {
  const modal = ensureModal();
  modal.innerHTML = `
   <div class="a-modal__overlay" data-close></div>
   <div class="a-modal__card" role="dialog" aria-modal="true" aria-labelledby="blocked-title">
    <h2 class="a-modal__title" id="blocked-title">${title}</h2>
    <p class="a-modal__text">${text}</p>
    <div class="a-modal__actions">
     <button type="button" class="a-btn a-btn--primary" data-close>知道了</button>
    </div>
   </div>
  `;
  modal.hidden = false;
  modal.onclick = (event) => {
    if (event.target.closest("[data-close]")) modal.hidden = true;
  };
}

/* 弹窗：删除 ─────────────────────────────────────────── */
function openDeleteModal(id) {
  const target = categories.find((item) => item.id === id);
  if (!target) return;

  const count = countOf(target.name);
  const modal = ensureModal();

  if (count > 0) {
    // 有项目：禁止删除，并说明原因
    openBlockedModal({
      title: `无法删除「${target.name}」`,
      text: `该分类下还有 <b>${count} 个</b>关联项目。为避免项目失去归属，需要先处理这些项目（结束或调整分类）后再删除分类。`,
    });
    return;
  }

  // 无项目：二次确认
  modal.innerHTML = `
   <div class="a-modal__overlay" data-close></div>
   <div class="a-modal__card" role="dialog" aria-modal="true" aria-labelledby="delete-title">
    <h2 class="a-modal__title" id="delete-title">删除分类</h2>
    <p class="a-modal__text">确认删除「${target.name}」？删除后该分类不再出现在发布项目的选项里，且无法恢复。</p>
    <div class="a-modal__actions">
     <button type="button" class="a-btn a-btn--ghost" data-close>取消</button>
     <button type="button" class="a-btn a-btn--primary" id="delete-confirm">确认删除</button>
    </div>
   </div>
  `;
  modal.hidden = false;

  modal.onclick = (event) => {
    if (event.target.closest("[data-close]")) {
      modal.hidden = true;
      return;
    }
    if (event.target.closest("#delete-confirm")) {
      categories = categories.filter((item) => item.id !== id);
      modal.hidden = true;
      render();
      adminToast(`已删除分类：${target.name}`, "danger");
    }
  };
}

/* 渲染与绑定 ─────────────────────────────────────────── */
function render() {
  root.innerHTML = pageTemplate();
  bindShellInteractions();
  bindPage();
}

function renderTable() {
  const holder = document.querySelector("#table-holder");
  if (holder) holder.innerHTML = tableTemplate();
}

function resetFilters() {
  state.keyword = "";
  state.usage = "all";
  state.sort = "count-desc";
  render();
}

function bindPage() {
  document.querySelector("#add-category")?.addEventListener("click", () => openFormModal(null));

  document.querySelector(".a-content")?.addEventListener("click", (event) => {
    const edit = event.target.closest("[data-edit]");
    if (edit) {
      const target = categories.find((item) => item.id === Number(edit.dataset.edit));
      const count = target ? countOf(target.name) : 0;

      // 规则：只有没有关联项目的分类才能改名
      if (count > 0) {
        openBlockedModal({
          title: `无法修改「${target.name}」`,
          text: `该分类下还有 <b>${count} 个</b>关联项目。分类名称与项目归属绑定，需要先调整这些项目的分类后才能改名。`,
        });
        return;
      }

      openFormModal(Number(edit.dataset.edit));
      return;
    }

    const remove = event.target.closest("[data-delete]");
    if (remove) {
      openDeleteModal(Number(remove.dataset.delete));
      return;
    }

    if (event.target.closest("#empty-reset")) resetFilters();
  });

  document.querySelector("#usage-filter")?.addEventListener("change", (event) => {
    state.usage = event.target.value;
    renderTable();
  });

  document.querySelector("#keyword")?.addEventListener("input", (event) => {
    state.keyword = event.target.value;
    renderTable();
  });

  document.querySelector("#reset-filter")?.addEventListener("click", resetFilters);

  document.querySelector("#sort-toggle")?.addEventListener("click", () => {
    state.sort = state.sort === "count-desc" ? "count-asc" : "count-desc";
    render();
  });

  // 输入时清掉错误提示
  document.querySelector("#category-modal")?.addEventListener("input", (event) => {
    if (event.target.id === "category-name") clearFieldError();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const modal = document.querySelector("#category-modal");
    if (modal) modal.hidden = true;
  });
}

mountWithSkeleton(
  { active: "categories", title: "分类管理", trail: [{ label: "项目分类" }], variant: "table" },
  render,
);
