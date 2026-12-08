(function () {
// 游客不可进入个人中心：先给出登录引导
if (!isAuthed()) {
  renderAuthGate({
    title: "登录后查看个人中心",
    copy: "个人中心里是你签署的认购合同、发起与参与的项目，以及站内消息。",
    note: "游客可以浏览项目大厅、查看项目详情与融资统计。",
  });
  return;
}

const app = document.querySelector("#app");

// 与顶栏共用同一个登录用户（chrome.js 的 readUser）
const storedUser = readUser();
const USER = {
  name: storedUser.name,
  email: storedUser.email,
  role: storedUser.role === 1 ? "管理员" : "普通用户",
  joined: "2026年3月12日",
};

const orders = signedOrders();
const totalAmount = orders.reduce((sum, item) => sum + Number(item.record.amount || 0), 0);
// 我发起的项目：data.js 中按当前登录用户筛选好的列表（CROWD_PROJECT WHERE USER_ID = 当前用户）
const myProjects = selfProjects;
const unreadCount = conversations.reduce((count, item) => count + (item.unread || 0), 0);

// 支持 ?tab=messages / ?tab=projects 直接落到对应页签（页脚「消息交流」用）
const initialTab = new URLSearchParams(window.location.search).get("tab");
let activeTab = ["orders", "projects", "messages"].includes(initialTab) ? initialTab : "orders";
let viewMode = "list";
let activeChat = conversations[0]?.id ?? null;

const money = (value) => `¥${Number(value || 0).toLocaleString("zh-CN")}`;

function headTemplate() {
  return `
   <section class="profile-head">
    <div class="profile-id">
     <span class="profile-avatar">${USER.name.slice(0, 1)}</span>
     <div class="profile-id-text">
      <p class="profile-name">${USER.name}</p>
      <p class="profile-meta">${USER.email} · ${USER.role} · 注册于 ${USER.joined}</p>
     </div>
    </div>
    <div class="profile-stats">
     <div class="profile-stat"><span>${orders.length}</span><em>已认购合同</em></div>
     <div class="profile-stat"><span>${money(totalAmount)}</span><em>累计认购</em></div>
     <div class="profile-stat"><span>${orders.length}</span><em>参与项目</em></div>
    </div>
   </section>
  `;
}

function navTemplate() {
  const items = [
    { key: "orders", label: "我认购的", count: orders.length },
    { key: "projects", label: "我发起的", count: myProjects.length },
    { key: "messages", label: "消息", count: unreadCount, badge: true },
  ];

  return `
   <nav class="profile-nav" aria-label="个人中心导航">
    ${items
      .map(
        (item) => `
     <button type="button" class="profile-tab ${item.key === activeTab ? "is-active" : ""}" data-tab="${item.key}">
      <span>${item.label}</span>
      ${item.count > 0 ? `<span class="profile-tab-count ${item.badge ? "is-badge" : ""}">${item.count}</span>` : ""}
     </button>
    `,
      )
      .join("")}
   </nav>
  `;
}

function viewToggleTemplate() {
  return `
   <div class="view-toggle" role="group" aria-label="展示方式">
    <button type="button" class="view-toggle-btn ${viewMode === "list" ? "is-active" : ""}" data-view="list" aria-pressed="${viewMode === "list"}">
     ${icon("ri-list-check")}<span>列表</span>
    </button>
    <button type="button" class="view-toggle-btn ${viewMode === "grid" ? "is-active" : ""}" data-view="grid" aria-pressed="${viewMode === "grid"}">
     ${icon("ri-grid-line")}<span>网格</span>
    </button>
   </div>
  `;
}

function orderRowTemplate({ project, record }) {
  return `
   <article class="order-row">
    <a class="order-thumb" href="./project.html?id=${project.id}">
     <img src="${project.coverage}" alt="${project.title}" loading="lazy" />
    </a>
    <div class="order-main">
     <a class="order-title" href="./project.html?id=${project.id}">${project.title}</a>
     <span class="order-meta">
      <span class="order-contract">${record.contractNo}</span>
      <a class="order-project-link" href="./project.html?id=${project.id}">项目详情${icon("ri-arrow-right-s-line")}</a>
     </span>
    </div>
    <span class="order-amount">${money(record.amount)}</span>
    <a class="order-contract-btn" href="./contract.html?id=${project.id}&signed=1">查看合同</a>
    <span class="order-time">${record.dateText}</span>
   </article>
  `;
}

function orderCardTemplate({ project, record }) {
  return `
   <article class="order-card">
    <a class="order-card-cover" href="./project.html?id=${project.id}">
     <img src="${project.coverage}" alt="${project.title}" loading="lazy" />
    </a>
    <div class="order-card-body">
     <a class="order-card-title" href="./project.html?id=${project.id}">${project.title}</a>
     <p class="order-card-meta">${record.contractNo}</p>
     <div class="order-card-facts">
      <span class="order-amount">${money(record.amount)}</span>
      <span class="order-time">${record.dateText}</span>
     </div>
     <div class="order-card-actions">
      <a class="order-contract-btn" href="./contract.html?id=${project.id}&signed=1">查看合同</a>
      <a class="order-project-link" href="./project.html?id=${project.id}">项目详情${icon("ri-arrow-right-s-line")}</a>
     </div>
    </div>
   </article>
  `;
}

function emptyStateTemplate({ iconName, title, note, cta, href, demo }) {
  return `
   <div class="panel-empty">
    ${icon(iconName, "panel-empty-icon")}
    <p class="panel-empty-title">${title}</p>
    <p class="panel-empty-note">${note}</p>
    <a class="panel-empty-cta" href="${href}" ${demo ? "data-demo-link" : ""}>${cta}</a>
   </div>
  `;
}

function ordersPanel() {
  const body = orders.length
    ? viewMode === "grid"
      ? `<div class="order-grid">${orders.map(orderCardTemplate).join("")}</div>`
      : `<div class="order-list">${orders.map(orderRowTemplate).join("")}</div>`
    : emptyStateTemplate({
        iconName: "ri-file-list-3-line",
        title: "还没有认购记录",
        note: "浏览项目并签署认购协议后，合同会出现在这里。",
        cta: "去项目大厅",
        href: "./index.html#hall",
      });

  return `
   <div class="profile-panel" data-panel="orders">
    <div class="panel-head">
     <div>
      <h2 class="panel-title">我认购的</h2>
      <p class="panel-note">共 ${orders.length} 份合同 · 合计 ${money(totalAmount)}</p>
     </div>
     ${orders.length ? viewToggleTemplate() : ""}
    </div>
    ${body}
   </div>
  `;
}

function myProjectRowTemplate(item) {
  const rejected = item.status === 4;
  const pending = item.status === 0;
  const rate = Math.min(100, Math.round(rateOf(item)));
  const meta = `${item.category} · 发起于 ${item.createTime.replace(/-/g, "年").replace(/年(\d+)$/, "月$1日")}`;
  const badgeClass = rejected ? "is-rejected" : pending ? "is-pending" : "is-live";

  const subText = pending
    ? "材料已提交，等待管理员审核"
    : rejected
      ? "尚未开始募集"
      : `已完成 ${rate}% · ${item.supporters} 人 · ${deadlineLabel(item)}`;

  return `
   <article class="my-row">
    <span class="my-thumb"><img src="${item.coverage}" alt="${item.title}" loading="lazy" /></span>

    <div class="my-main">
     <div class="my-title-line">
      <span class="my-title">${item.title}</span>
      <span class="my-badge ${badgeClass}">${statusMeta(item.status).label}</span>
     </div>
     <p class="my-meta">${meta}</p>
     ${rejected ? `<p class="my-reason">${icon("ri-error-warning-line")}驳回原因：${item.rejectReason}</p>` : ""}
    </div>

    <div class="my-facts">
     <span class="my-amount">¥ ${formatWan(item.current)} <em>/ ${formatWan(item.target)}</em></span>
     <span class="my-progress"><em style="width: ${rejected || pending ? 0 : rate}%"></em></span>
     <span class="my-sub">${subText}</span>
    </div>

    ${
      item.status === 4
        ? `<a class="my-action is-primary" href="./publish.html?id=${item.id}&resubmit=1">重新提交</a>`
        : item.status === 0
          ? `<span class="my-action is-muted">审核中，暂不可编辑</span>`
          : `<a class="my-action" href="./project.html?id=${item.id}">查看项目${icon("ri-arrow-right-s-line")}</a>`
    }
   </article>
  `;
}

function projectsPanel() {
  const live = myProjects.filter((item) => item.status === 1).length;
  const pending = myProjects.filter((item) => item.status === 0).length;
  const rejected = myProjects.filter((item) => item.status === 4).length;

  const summary = [`共 ${myProjects.length} 个项目`];
  if (live) summary.push(`众筹中 ${live}`);
  if (pending) summary.push(`审核中 ${pending}`);
  if (rejected) summary.push(`已驳回 ${rejected}`);

  const body = myProjects.length
    ? `<div class="my-list">${myProjects.map(myProjectRowTemplate).join("")}</div>`
    : emptyStateTemplate({
        iconName: "ri-seedling-line",
        title: "还没有发起项目",
        note: "发布第一个众筹项目，开始接受支持者的认购。",
        cta: "发起我的项目",
        href: "./publish.html",
      });

  return `
   <div class="profile-panel" data-panel="projects">
    <div class="panel-head">
     <div>
      <h2 class="panel-title">我发起的</h2>
      <p class="panel-note">${
        myProjects.length ? summary.join(" · ") : "作为项目发起人，这里会显示你发布的项目。"
      }</p>
     </div>
     ${myProjects.length ? `<a class="panel-link" href="./publish.html">发起新项目</a>` : ""}
    </div>
    ${body}
   </div>
  `;
}

function chatMainTemplate() {
  const conversation = conversations.find((item) => item.id === activeChat) || conversations[0];
  if (!conversation) return "";

  return `
   <header class="chat-head">
    <span class="chat-head-name">${conversation.peer}</span>
    <a class="chat-head-link" href="./project.html?id=${conversation.projectId}">查看项目${icon("ri-arrow-right-s-line")}</a>
   </header>
   <div class="chat-body">
    ${conversation.messages
      .map(
        (message) => `
     <div class="bubble ${message.from === "me" ? "is-mine" : "is-theirs"}">${message.text}</div>
     <span class="bubble-time ${message.from === "me" ? "is-mine" : ""}">${message.time}</span>
    `,
      )
      .join("")}
   </div>
   <form class="chat-input" id="chat-form">
    <input type="text" placeholder="输入消息（暂未开放）" disabled />
    <button type="submit">发送</button>
   </form>
  `;
}

function messagesPanel() {
  return `
   <div class="profile-panel" data-panel="messages">
    <div class="panel-head">
     <div>
      <h2 class="panel-title">消息</h2>
      <p class="panel-note">${unreadCount > 0 ? `${unreadCount} 条未读` : "暂无未读消息"}</p>
     </div>
    </div>
    <div class="chat-layout">
     <div class="chat-list">
      ${conversations
        .map(
          (item) => `
       <button type="button" class="chat-item ${item.id === activeChat ? "is-active" : ""}" data-chat="${item.id}">
        <span class="chat-avatar">${item.peer.slice(0, 1)}</span>
        <span class="chat-item-main">
         <span class="chat-item-name">${item.peer}</span>
         <span class="chat-item-last">${item.messages[item.messages.length - 1]?.text || ""}</span>
        </span>
        ${item.unread ? `<span class="chat-badge">${item.unread}</span>` : ""}
       </button>
      `,
        )
        .join("")}
     </div>
     <div class="chat-main" id="chat-main">${chatMainTemplate()}</div>
    </div>
   </div>
  `;
}

function panelsTemplate() {
  if (activeTab === "projects") return projectsPanel();
  if (activeTab === "messages") return messagesPanel();
  return ordersPanel();
}

function pageTemplate() {
  return `
   <div id="top" class="relative min-h-screen">
    <div class="lg-ambient" aria-hidden="true"></div>
    ${headerTemplate({ active: "me", hallHref: "./index.html#hall", homeHref: "./index.html" })}

    <main class="profile-page mx-auto max-w-[1440px] px-4 md:px-10">
     ${headTemplate()}
     <div class="profile-layout">
      ${navTemplate()}
      <div class="profile-panels" id="profile-panels">${panelsTemplate()}</div>
     </div>
    </main>

    ${footerTemplate({ hallHref: "./index.html#hall" })}
   </div>
  `;
}

app.innerHTML = pageTemplate();

bindNavState();
bindDemoLinks();

// 新消息默认停在底部
function scrollChatToEnd() {
  const body = document.querySelector(".chat-body");
  if (body) body.scrollTop = body.scrollHeight;
}

scrollChatToEnd();

// 模拟一次"查询认购记录"：先出骨架行，再回显真实数据
let hasLoadedOnce = false;

function ordersSkeletonTemplate() {
  return `
   <div class="profile-panel" data-panel="orders">
    <div class="panel-head">
     <div>
      <h2 class="panel-title">我认购的</h2>
     </div>
    </div>
    <div class="order-list">
     ${Array.from(
       { length: 3 },
       () => `
      <div class="sk-row" aria-hidden="true">
       <div class="sk-block sk-thumb"></div>
       <div class="sk-row-main">
        <div class="sk-line sk-line-lg" style="width:46%"></div>
        <div class="sk-line" style="width:32%"></div>
       </div>
       <div class="sk-line" style="width:64px"></div>
       <div class="sk-line" style="width:72px"></div>
       <div class="sk-line" style="width:96px"></div>
      </div>
     `,
     ).join("")}
    </div>
   </div>
  `;
}

function bootPanels() {
  const host = document.querySelector("#profile-panels");
  if (!host || hasLoadedOnce) return;
  hasLoadedOnce = true;

  // 骨架屏只用于默认的「我认购的」查询，其他页签直接出内容
  if (activeTab !== "orders") {
    host.innerHTML = panelsTemplate();
    if (activeTab === "messages") scrollChatToEnd();
    return;
  }

  host.innerHTML = ordersSkeletonTemplate();
  window.setTimeout(() => {
    host.innerHTML = panelsTemplate();
  }, 650);
}

bootPanels();

function renderPanels() {
  const host = document.querySelector("#profile-panels");
  if (!host) return;
  host.innerHTML = panelsTemplate();
  if (activeTab === "messages") scrollChatToEnd();
}

app.addEventListener("click", (event) => {
  // 左侧导航
  const tab = event.target.closest("[data-tab]");
  if (tab) {
    activeTab = tab.dataset.tab;
    document.querySelectorAll("[data-tab]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.tab === activeTab);
    });
    renderPanels();
    return;
  }

  // 列表 / 网格切换
  const view = event.target.closest("[data-view]");
  if (view) {
    viewMode = view.dataset.view;
    renderPanels();
    return;
  }

  // 切换会话
  const chat = event.target.closest("[data-chat]");
  if (chat) {
    activeChat = Number(chat.dataset.chat);
    document.querySelectorAll("[data-chat]").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.chat) === activeChat);
    });
    const main = document.querySelector("#chat-main");
    if (main) {
      main.innerHTML = chatMainTemplate();
      scrollChatToEnd();
    }
  }
});

// 发送暂未开放
app.addEventListener("submit", (event) => {
  if (!event.target.closest("#chat-form")) return;
  event.preventDefault();
  showToast("消息发送暂未开放");
});
})();
