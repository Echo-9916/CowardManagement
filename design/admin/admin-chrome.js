// 管理员端公共外壳：侧边栏、顶栏、页头、轻提示
// 图标使用 Phosphor（Ayla 指定字体族，regular 字重）

const ADMIN_NAV = [
  { key: "workbench", label: "工作台", icon: "ph-squares-four", href: "./index.html", badge: 0, ready: true },
  { key: "review", label: "项目审核", icon: "ph-seal-check", href: "./review.html", badge: 8, ready: true },
  { key: "projects", label: "项目管理", icon: "ph-folder-open", href: "./projects.html", badge: 0, ready: true },
  { key: "categories", label: "分类管理", icon: "ph-tag", href: "./categories.html", badge: 0, ready: true },
  { key: "stats", label: "平台统计", icon: "ph-chart-line-up", href: "./stats.html", badge: 0, ready: true },
  { key: "logs", label: "操作日志", icon: "ph-clock-counter-clockwise", href: "./logs.html", badge: 0, ready: true },
];

function icon(name, className = "") {
  return `<i class="ph ${name}${className ? ` ${className}` : ""}" aria-hidden="true"></i>`;
}

function navItemTemplate(item, activeKey) {
  // 待审数量以真实队列为准
  const badge =
    item.key === "review" && typeof ADMIN_QUEUE !== "undefined" ? ADMIN_QUEUE.length : item.badge;

  const inner = `
   ${icon(item.icon)}
   <span>${item.label}</span>
   ${badge ? `<span class="a-nav__badge">${badge}</span>` : ""}
  `;

  // 还没开发的页面用按钮占位，避免指向不存在的文件
  if (!item.ready) {
    return `<button type="button" class="a-nav__item" data-nav="${item.key}">${inner}</button>`;
  }

  return `
   <a class="a-nav__item ${item.key === activeKey ? "is-active" : ""}" href="${item.href}" data-nav="${item.key}"
    ${item.key === activeKey ? 'aria-current="page"' : ""}>${inner}</a>
  `;
}

function sidebarTemplate(activeKey) {
  return `
   <aside class="a-sidebar">
    <div class="a-sidebar__brand">
     <span class="a-sidebar__mark"><i class="ri-seedling-line" aria-hidden="true"></i></span>
     <div>
      <p class="a-sidebar__name">双创众筹</p>
      <p class="a-sidebar__sub">管理后台</p>
     </div>
    </div>

    <nav class="a-nav" aria-label="后台导航">
     <p class="a-nav__section">运营</p>
     ${ADMIN_NAV.map((item) => navItemTemplate(item, activeKey)).join("")}
    </nav>

    <div class="a-sidebar__foot">
     <p>内部系统 · v0.1</p>
    </div>
   </aside>
  `;
}

function topnavTemplate() {
  return `
   <header class="a-topnav">
    <label class="a-search">
     ${icon("ph-magnifying-glass")}
     <input type="search" id="admin-search" placeholder="搜索项目、发起人或分类" />
    </label>

    <div class="a-topnav__spacer"></div>

    <button type="button" class="a-iconbtn" id="admin-help" aria-label="帮助">
     ${icon("ph-question")}
    </button>
    <button type="button" class="a-iconbtn" id="admin-bell" aria-label="通知">
     ${icon("ph-bell")}
     <span class="a-iconbtn__dot"></span>
    </button>

    <span class="a-user">
     <span class="a-user__avatar">周</span>
     <span class="a-user__name">周敏</span>
    </span>
   </header>
  `;
}

function pageheadTemplate({ title, trail = [], actions = "" }) {
  const trailHtml = [
    `<a href="./index.html">工作台</a>`,
    ...trail.map((item) => (item.href ? `<a href="${item.href}">${item.label}</a>` : item.label)),
  ].join(" / ");

  return `
   <div class="a-pagehead">
    <div>
     <h1 class="a-pagehead__title">${title}</h1>
     <p class="a-pagehead__trail">${trailHtml}</p>
    </div>
    <div class="a-pagehead__actions">${actions}</div>
   </div>
  `;
}

// 轻提示：success / danger / info
function adminToast(message, type = "success") {
  let wrap = document.querySelector(".a-toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "a-toast-wrap";
    document.body.appendChild(wrap);
  }

  const icons = { success: "ph-check-circle", danger: "ph-x-circle", info: "ph-info" };
  const toast = document.createElement("div");
  toast.className = `a-toast a-toast--${type}`;
  toast.innerHTML = `${icon(icons[type] || icons.info)}<span>${message}</span>`;
  wrap.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(6px)";
    toast.style.transition = "opacity 180ms ease, transform 180ms ease";
    window.setTimeout(() => toast.remove(), 200);
  }, 2200);
}

// 外壳交互：document 级委托，重复调用不会重复绑定
let shellBound = false;

function bindShellInteractions() {
  if (shellBound) return;
  shellBound = true;

  document.addEventListener("click", (event) => {
    // 顶栏帮助 / 通知
    if (event.target.closest("#admin-help")) {
      adminToast("操作手册将在演示版中提供", "info");
      return;
    }
    if (event.target.closest("#admin-bell")) {
      adminToast("8 个项目等待审核", "info");
      return;
    }

    const link = event.target.closest("[data-nav]");
    if (!link) return;

    const key = link.dataset.nav;
    const target = ADMIN_NAV.find((item) => item.key === key);

    // 已经做好的页面直接跳转，未开发的给占位提示
    if (target && target.ready) {
      event.preventDefault();
      window.location.href = target.href;
      return;
    }

    event.preventDefault();
    adminToast(`${link.textContent.trim()}页面将在下一阶段完成`, "info");
  });
}

/* =========================================================================
   首屏骨架：各页面按 variant 渲染占位块，再换成真实内容
   ========================================================================= */

function sk(width, height, radius = 4) {
  return `<div class="a-skeleton" style="width: ${width}; height: ${height}px; border-radius: ${radius}px"></div>`;
}

function skCardShell(inner) {
  return `<section class="a-card a-card--bordered">${inner}</section>`;
}

function skTableRows(rows, cols = 4) {
  return Array.from(
    { length: rows },
    (_, index) => `
     <div class="a-sk-row">
      ${sk(index % 3 === 0 ? "42%" : index % 3 === 1 ? "34%" : "50%", 14)}
      <div class="a-sk-row__tail">${sk("68px", 12)}${sk("104px", 12)}${sk("72px", 12)}</div>
     </div>
    `,
  ).join("");
}

function skBody(variant) {
  if (variant === "dashboard") {
    return `
     <div class="a-grid">
      ${Array.from(
        { length: 4 },
        () => `
       <article class="a-kpi a-col-3">
        ${sk("56%", 10)}
        ${sk("42%", 24, 6)}
        ${sk("64%", 10)}
       </article>
      `,
      ).join("")}
     </div>

     <div class="a-grid a-section-gap">
      ${skCardShell(`
       <div class="a-card__head">${sk("180px", 16)}</div>
       <div style="padding: 16px 24px 24px">${sk("100%", 200, 8)}</div>
      `).replace('<section class="a-card a-card--bordered">', '<section class="a-card a-card--bordered a-col-8">')}
      ${skCardShell(`
       <div class="a-card__head">${sk("120px", 16)}</div>
       <div style="padding: 16px 24px 24px">${sk("100%", 200, 8)}</div>
      `).replace('<section class="a-card a-card--bordered">', '<section class="a-card a-card--bordered a-col-4">')}
     </div>
    `;
  }

  if (variant === "detail") {
    return `
     <div class="a-grid a-section-gap">
      <div class="a-stack a-col-8">
       ${skCardShell(`
        <div class="a-card__head">${sk("96px", 16)}</div>
        <div style="padding: 16px 24px 24px; display: grid; gap: 16px 24px; grid-template-columns: repeat(3, 1fr)">
         ${Array.from({ length: 6 }, () => `<div>${sk("48%", 10)}<div style="height:6px"></div>${sk("72%", 14)}</div>`).join("")}
        </div>
       `)}
       ${skCardShell(`
        <div class="a-card__head">${sk("96px", 16)}</div>
        <div style="padding: 16px 24px 24px; display: flex; flex-direction: column; gap: 10px">
         ${sk("100%", 12)}${sk("92%", 12)}${sk("84%", 12)}
        </div>
       `)}
       ${skCardShell(`
        <div class="a-card__head">${sk("96px", 16)}</div>
        <div style="padding: 16px 24px 24px; display: grid; gap: 12px; grid-template-columns: repeat(3, 1fr)">
         ${sk("100%", 96, 6)}${sk("100%", 96, 6)}${sk("100%", 96, 6)}
        </div>
       `)}
      </div>
      <div class="a-stack a-col-4">
       ${skCardShell(`
        <div class="a-card__head">${sk("96px", 16)}</div>
        <div style="padding: 16px 24px 24px; display: flex; flex-direction: column; gap: 14px">
         ${sk("88%", 12)}${sk("70%", 12)}${sk("80%", 12)}
        </div>
       `)}
       ${skCardShell(`
        <div class="a-card__head">${sk("72px", 16)}</div>
        <div style="padding: 16px 24px 24px">${sk("100%", 40, 6)}</div>
       `)}
      </div>
     </div>
    `;
  }

  // 表格页（筛选栏 + 列表）
  const tableBody = `
   <div class="a-filters">${sk("180px", 36)}${sk("220px", 36)}<div class="a-filters__spacer"></div>${sk("96px", 28)}</div>
   <div class="a-section-gap">
    ${skCardShell(`
     <div class="a-queue__bar">${sk("120px", 16)}</div>
     <div style="padding: 0 24px 20px">${skTableRows(7)}</div>
    `)}
   </div>
  `;

  // 指标 + 表格页（项目管理）
  if (variant === "table-kpi") {
    return `
     <div class="a-grid">
      ${Array.from(
        { length: 4 },
        () => `
       <article class="a-kpi a-col-3">
        ${sk("56%", 10)}
        ${sk("42%", 24, 6)}
        ${sk("64%", 10)}
       </article>
      `,
      ).join("")}
     </div>
     ${tableBody}
    `;
  }

  return tableBody;
}

// 生成整页骨架（含侧边栏与顶栏），variant: dashboard / table / detail
function adminSkeleton({ active = "", title = "", trail = [], variant = "table" }) {
  return `
   ${sidebarTemplate(active)}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title,
       trail,
       actions: `<span class="a-skeleton" style="width: 132px; height: 36px; border-radius: 4px"></span>`,
     })}

     ${skBody(variant)}
    </main>
   </div>
  `;
}

// 首屏骨架：内容立刻渲染（保证可测量、可无障碍读取），骨架以覆盖层呈现后淡出
function mountWithSkeleton(options, render) {
  render();
  bindShellInteractions();

  const overlay = document.createElement("div");
  overlay.className = "a-sk-overlay";
  overlay.innerHTML = `
   <div class="a-sk-overlay__inner">
    ${pageheadTemplate({
      title: options.title || "",
      trail: options.trail || [],
      actions: `<span class="a-skeleton" style="width: 132px; height: 36px; border-radius: 4px"></span>`,
    })}
    ${skBody(options.variant || "table")}
   </div>
  `;
  document.body.appendChild(overlay);

  window.setTimeout(() => {
    overlay.classList.add("is-out");
    window.setTimeout(() => overlay.remove(), 240);
  }, options.delay || 320);
}
