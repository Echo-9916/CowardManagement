// 全站共用的顶栏、页脚与基础工具。
// index.html 与 project.html 共用这一份，避免两页的导航/页脚走样。

function icon(name, extraClass = "") {
  return `<i class="${name}${extraClass ? ` ${extraClass}` : ""}"></i>`;
}

// 当前登录用户：没有登录记录时即为游客（null）
const DEFAULT_USER = { name: "林知远", email: "lin@backer.com", role: 0 };

function readUser() {
  try {
    const raw = window.localStorage.getItem("crowd:user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.name ? { ...DEFAULT_USER, ...parsed } : null;
  } catch (error) {
    return null;
  }
}

function isAuthed() {
  return Boolean(readUser());
}

function clearUser() {
  try {
    window.localStorage.removeItem("crowd:user");
  } catch (error) {
    /* 隐私模式下静默失败 */
  }
}

function writeUser(user) {
  try {
    window.localStorage.setItem("crowd:user", JSON.stringify(user));
  } catch (error) {
    /* 隐私模式下静默失败 */
  }
}

// 项目状态覆盖：重新提交等动作后，个人中心需要看到新的状态
function readProjectState(projectId) {
  try {
    const raw = window.localStorage.getItem(`crowd:project:${projectId}`);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function writeProjectState(projectId, patch) {
  try {
    const current = readProjectState(projectId) || {};
    window.localStorage.setItem(`crowd:project:${projectId}`, JSON.stringify({ ...current, ...patch }));
  } catch (error) {
    /* 隐私模式下静默失败 */
  }
}

function refreshHeaderUser() {
  const user = readUser();
  document.querySelectorAll(".site-nav-actions").forEach((node) => {
    node.innerHTML = accountActionsTemplate();
  });
}

// 顶栏右侧：已登录显示头像 + 昵称（点开下面是退出登录），游客显示「登录 / 注册」
function accountActionsTemplate() {
  const user = readUser();

  if (!user) {
    return `
     <button type="button" class="site-nav-login" data-account-open aria-haspopup="dialog">
      ${icon("ri-user-line")}<span class="whitespace-nowrap">登录 / 注册</span>
     </button>
    `;
  }

  return `
   <div class="nav-account">
    <button type="button" class="site-nav-user" data-account-toggle aria-haspopup="menu" aria-expanded="false" aria-label="账户菜单">
     <span class="site-nav-avatar">${user.name.slice(0, 1)}</span>
     <span class="site-nav-name whitespace-nowrap">${user.name}</span>
    </button>
    <div class="nav-account-menu" hidden>
     <a class="nav-account-item" href="./profile.html">${icon("ri-user-3-line")}个人中心</a>
     <button type="button" class="nav-account-item is-danger" id="nav-logout">${icon("ri-logout-box-r-line")}退出登录</button>
    </div>
   </div>
  `;
}

// 需要登录的页面：游客看到的是登录引导，登录成功后刷新恢复本页
let authGatePending = false;

function renderAuthGate({ title, copy, note = "", withFooter = true }) {
  const app = document.querySelector("#app");
  if (!app) return;

  authGatePending = true;

  app.innerHTML = `
   <div id="top" class="relative min-h-screen">
    <div class="lg-ambient" aria-hidden="true"></div>
    ${headerTemplate({ active: "", hallHref: "./index.html#hall", homeHref: "./index.html" })}

    <main class="gate-page mx-auto max-w-[1440px] px-4 md:px-10">
     <div class="gate-card">
      <span class="gate-icon">${icon("ri-lock-2-line")}</span>
      <h1 class="gate-title">${title}</h1>
      <p class="gate-copy">${copy}</p>
      ${note ? `<p class="gate-note">${note}</p>` : ""}
      <button type="button" class="gate-btn" data-account-open>登录 / 注册</button>
      <a class="gate-link" href="./index.html#hall">先去逛逛项目大厅</a>
     </div>
    </main>

    ${withFooter ? footerTemplate({ hallHref: "./index.html#hall" }) : ""}
   </div>
  `;

  bindNavState();
  bindDemoLinks();
}

function headerTemplate({ active = "hall", hallHref = "#hall", homeHref = "#top" } = {}) {
  const navItems = [
    { key: "hall", label: "项目大厅", href: hallHref },
    { key: "publish", label: "发布项目", href: "./publish.html" },
    { key: "stats", label: "融资统计", href: "./stats.html" },
    { key: "me", label: "个人中心", href: "./profile.html" },
  ];

  return `
  <header class="site-header fixed inset-x-0 top-0 z-40 w-full">
   <nav id="main-nav" data-nav-state="top" class="site-nav" aria-label="主导航">
    <a class="site-nav-logo flex cursor-pointer items-center gap-2" href="${homeHref}" aria-label="双创众筹首页">
     <span class="site-nav-mark flex h-6 w-6 items-center justify-center text-lead">${icon("ri-seedling-line")}</span>
     <span class="text-body font-semibold whitespace-nowrap">双创众筹</span>
    </a>
    <div class="site-nav-links">
     ${navItems
       .map(
         (item) => `
        <a
         aria-current="${item.key === active ? "page" : "false"}"
         class="nav-link whitespace-nowrap ${item.key === active ? "is-active" : ""}"
         href="${item.href}"
         ${item.demo ? "data-demo-link" : ""}
        >${item.label}</a>
       `,
       )
       .join("")}
    </div>
    <div class="site-nav-actions">
     ${accountActionsTemplate()}
    </div>
   </nav>
  </header>
 `;
}

function footerTemplate({ hallHref = "#hall" } = {}) {
  return `
  <footer id="site-footer" class="site-footer mt-0">
   <div class="footer-shell mx-auto max-w-[1440px]">
    <div class="footer-grid">
     <div class="footer-brand">
      <p class="footer-brand-title">${icon("ri-seedling-line")}<span>双创众筹管理系统</span></p>
      <p class="footer-brand-copy">响应国家双创号召，为创业者提供项目展示、意向认购与电子契约存证服务。</p>
     </div>
     <div class="footer-column">
      <p class="footer-title">平台功能</p>
      <div class="footer-links">
       <a class="footer-link" href="${hallHref}">项目大厅</a>
       <a class="footer-link" href="./publish.html">发布项目</a>
       <a class="footer-link" href="./stats.html">融资统计</a>
      </div>
     </div>
     <div class="footer-column">
      <p class="footer-title">账户</p>
      <div class="footer-links">
       <a class="footer-link" href="./profile.html">个人中心</a>
       <a class="footer-link" href="./profile.html?tab=messages">消息交流</a>
       <a class="footer-link" href="./publish.html">发起项目</a>
      </div>
     </div>
     <div class="footer-column footer-risk">
      <p class="footer-title">风险提示</p>
      <p class="footer-risk-copy">早期创业项目存在失败风险，平台仅提供信息撮合与电子契约存证，不对项目收益作任何担保。</p>
     </div>
    </div>
    <div class="footer-bottom">
     <span>© 2026 双创众筹管理系统</span>
    </div>
   </div>
  </footer>
 `;
}

// 顶栏滚动状态：与首页共用一个观察函数
function bindNavState() {
  const mainNav = document.querySelector("#main-nav");
  if (!mainNav) return;

  const sync = () => {
    mainNav.dataset.navState = window.scrollY > 16 ? "scrolled" : "top";
  };

  sync();
  window.addEventListener("scroll", sync, { passive: true });
}

// 演示态链接的按压反馈（尚未开发的入口）
function bindDemoLinks(root = document) {
  root.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-demo-link]");
    if (!link) return;
    event.preventDefault();
    link.classList.remove("route-press");
    void link.offsetWidth;
    link.classList.add("route-press");
    window.setTimeout(() => link.classList.remove("route-press"), 340);
  });
}

// 轻提示：用于「参与支持」等尚未开发的交互
function showToast(message) {
  let toast = document.querySelector("#site-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "site-toast";
    toast.className = "site-toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add("is-visible");

  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

// 签署凭证：跨页面记住"哪个项目已经签过"，详情页与合同页共用
function readSigned(projectId) {
  try {
    const raw = window.localStorage.getItem(`crowd:signed:${projectId}`);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function writeSigned(projectId, record) {
  try {
    window.localStorage.setItem(`crowd:signed:${projectId}`, JSON.stringify(record));
  } catch (error) {
    /* 隐私模式等场景下静默失败，页面仍靠 URL 参数降级 */
  }
}

/* ==========================================================
   登录 / 注册弹窗
   邮箱验证码按课程演示统一为 123456（真实实现由 Spring Mail 下发）
   ========================================================== */
const DEMO_CODE = "123456";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let accountMode = "login";
let accountDialog = null;
let codeTimer = null;
let codeSeconds = 0;
let pendingEmail = "";

function passwordFieldTemplate(id, label, extra = "") {
  return `
    <div class="acct-field">
     <div class="acct-label-row">
      <label class="acct-label" for="${id}">${label}</label>
      ${extra}
     </div>
     <span class="acct-pass">
      <input class="acct-input" type="password" id="${id}" placeholder="至少 6 位" autocomplete="current-password" />
      <button type="button" class="acct-eye" data-pass-toggle aria-label="显示密码">${icon("ri-eye-off-line")}</button>
     </span>
    </div>
  `;
}

function accountFormTemplate() {
  const isLogin = accountMode === "login";
  const isReset = accountMode === "reset";
  const needsCode = !isLogin;

  return `
   <form class="acct-form" id="acct-form" novalidate>
    <label class="acct-field">
     <span class="acct-label">电子邮箱</span>
     <input class="acct-input" type="email" id="acct-email" placeholder="you@example.com" autocomplete="email" value="${pendingEmail}" />
    </label>
    ${
      needsCode
        ? `
    <div class="acct-field">
     <span class="acct-label">邮箱验证码</span>
     <span class="acct-code">
      <input class="acct-input" type="text" id="acct-code" inputmode="numeric" maxlength="6" placeholder="6 位数字" />
      <button type="button" class="acct-code-btn" id="acct-send">获取验证码</button>
     </span>
    </div>
    `
        : ""
    }
    ${
      accountMode === "register"
        ? `
    <label class="acct-field">
     <span class="acct-label">用户名</span>
     <input class="acct-input" type="text" id="acct-username" maxlength="50" placeholder="展示在顶栏与合同里" />
    </label>
    `
        : ""
    }
    ${passwordFieldTemplate(
      "acct-password",
      isReset ? "新密码" : "密码",
      isLogin ? `<button type="button" class="acct-forgot" data-acct-mode="reset">忘记密码？</button>` : "",
    )}
    <p class="acct-error" id="acct-error" hidden></p>
    <button class="acct-submit" type="submit">${isLogin ? "登录" : isReset ? "重置密码" : "注册并登录"}</button>
   </form>
  `;
}

function accountDialogTemplate() {
  const isLogin = accountMode === "login";
  const isReset = accountMode === "reset";

  const heading = isReset ? "找回密码" : isLogin ? "欢迎回来" : "创建账号";
  const copy = isReset
    ? "验证注册邮箱后设置新密码。"
    : isLogin
      ? "登录后可发布项目、参与认购并查看合同。"
      : "注册成功后即可发起项目或参与认购。";

  const top = isReset
    ? `<button type="button" class="acct-back" data-acct-tab="login">${icon("ri-arrow-left-s-line")}返回登录</button>`
    : `
    <div class="acct-tabs" role="tablist">
     <button type="button" class="acct-tab ${isLogin ? "is-active" : ""}" data-acct-tab="login" role="tab" aria-selected="${isLogin}">登录</button>
     <button type="button" class="acct-tab ${isLogin ? "" : "is-active"}" data-acct-tab="register" role="tab" aria-selected="${!isLogin}">注册</button>
    </div>
    `;

  return `
   <div class="acct-overlay" data-account-close></div>
   <div class="acct-card" role="dialog" aria-modal="true" aria-labelledby="acct-title">
    <button type="button" class="acct-close" data-account-close aria-label="关闭">${icon("ri-close-line")}</button>

    ${top}

    <h2 class="acct-title" id="acct-title">${heading}</h2>
    <p class="acct-sub">${copy}</p>

    ${accountFormTemplate()}
   </div>
  `;
}

function clearCodeTimer() {
  if (codeTimer) window.clearInterval(codeTimer);
  codeTimer = null;
  codeSeconds = 0;
}

function updateSendButton() {
  const button = accountDialog && accountDialog.querySelector("#acct-send");
  if (!button) return;

  if (codeSeconds > 0) {
    button.disabled = true;
    button.textContent = `${codeSeconds}s 后重发`;
  } else {
    button.disabled = false;
    button.textContent = "获取验证码";
  }
}

function startCodeCountdown() {
  codeSeconds = 60;
  updateSendButton();
  window.clearInterval(codeTimer);
  codeTimer = window.setInterval(() => {
    codeSeconds -= 1;
    if (codeSeconds <= 0) {
      window.clearInterval(codeTimer);
      codeTimer = null;
      codeSeconds = 0;
    }
    updateSendButton();
  }, 1000);
}

function setAccountError(message) {
  if (!accountDialog) return false;
  const node = accountDialog.querySelector("#acct-error");
  if (!node) return false;
  node.textContent = message || "";
  node.hidden = !message;
  return !message;
}

function openAccount(mode = "login", options = {}) {
  accountMode = mode;
  pendingEmail = options.email || "";

  if (!accountDialog) {
    accountDialog = document.createElement("div");
    accountDialog.className = "acct-dialog";
    accountDialog.hidden = true;
    document.body.appendChild(accountDialog);
    accountDialog.addEventListener("click", onAccountClick);
    accountDialog.addEventListener("submit", onAccountSubmit);
  }

  accountDialog.innerHTML = accountDialogTemplate();
  accountDialog.hidden = false;
  document.body.classList.add("acct-lock");
  clearCodeTimer();
  updateSendButton();

  const first = accountDialog.querySelector("#acct-email");
  if (first) first.focus();
}

function closeAccount() {
  if (!accountDialog) return;
  accountDialog.hidden = true;
  document.body.classList.remove("acct-lock");
  clearCodeTimer();
}

function onAccountClick(event) {
  if (event.target.closest("[data-account-close]")) {
    closeAccount();
    return;
  }

  const tab = event.target.closest("[data-acct-tab]");
  if (tab) {
    const emailField = accountDialog.querySelector("#acct-email");
    openAccount(tab.dataset.acctTab, { email: emailField ? emailField.value.trim() : "" });
    return;
  }

  // 忘记密码 → 进入找回流程
  const modeLink = event.target.closest("[data-acct-mode]");
  if (modeLink) {
    const emailField = accountDialog.querySelector("#acct-email");
    openAccount(modeLink.dataset.acctMode, { email: emailField ? emailField.value.trim() : "" });
    return;
  }

  // 密码显示 / 隐藏
  const eye = event.target.closest("[data-pass-toggle]");
  if (eye) {
    const wrapper = eye.closest(".acct-pass");
    const input = wrapper ? wrapper.querySelector("input") : null;
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    eye.innerHTML = icon(show ? "ri-eye-line" : "ri-eye-off-line");
    eye.setAttribute("aria-label", show ? "隐藏密码" : "显示密码");
    return;
  }

  if (event.target.closest("#acct-send")) {
    startCodeCountdown();
    showToast("验证码已发送，请查收邮箱");
  }
}

function onAccountSubmit(event) {
  if (!event.target.closest("#acct-form")) return;
  event.preventDefault();

  const email = (accountDialog.querySelector("#acct-email").value || "").trim();
  const password = accountDialog.querySelector("#acct-password").value || "";
  const isLogin = accountMode === "login";

  if (!EMAIL_PATTERN.test(email)) {
    setAccountError("请输入正确的电子邮箱");
    return;
  }

  if (accountMode === "reset") {
    const code = (accountDialog.querySelector("#acct-code").value || "").trim();

    if (code !== DEMO_CODE) {
      setAccountError("验证码不正确，请重新输入");
      return;
    }

    if (password.length < 6) {
      setAccountError("新密码至少 6 位");
      return;
    }

    closeAccount();
    openAccount("login", { email });
    showToast("密码已重置，请用新密码登录");
    return;
  }

  if (password.length < 6) {
    setAccountError("密码至少 6 位");
    return;
  }

  if (!isLogin) {
    const code = (accountDialog.querySelector("#acct-code").value || "").trim();
    const username = (accountDialog.querySelector("#acct-username").value || "").trim();

    if (code !== DEMO_CODE) {
      setAccountError("验证码不正确，请重新输入");
      return;
    }

    if (username.length < 2) {
      setAccountError("用户名至少 2 个字");
      return;
    }

    writeUser({ name: username, email, role: 0 });
    closeAccount();
    if (authGatePending) {
      window.location.reload();
      return;
    }
    refreshHeaderUser();
    showToast(`注册成功，已自动登录：${username}`);
    return;
  }

  const name = email.toLowerCase() === DEFAULT_USER.email ? DEFAULT_USER.name : email.split("@")[0];
  writeUser({ name, email, role: 0 });
  closeAccount();
  if (authGatePending) {
    window.location.reload();
    return;
  }
  refreshHeaderUser();
  showToast(`已登录：${name}`);
}

document.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-account-toggle]");
  if (toggle) {
    const wrap = toggle.closest(".nav-account");
    const menu = wrap ? wrap.querySelector(".nav-account-menu") : null;
    if (!menu) return;
    const willOpen = menu.hidden;
    document.querySelectorAll(".nav-account-menu").forEach((node) => {
      node.hidden = true;
    });
    document.querySelectorAll("[data-account-toggle]").forEach((node) => {
      node.setAttribute("aria-expanded", "false");
    });
    menu.hidden = !willOpen;
    toggle.setAttribute("aria-expanded", String(willOpen));
    return;
  }

  // 退出登录
  if (event.target.closest("#nav-logout")) {
    clearUser();
    if (authGatePending) {
      window.location.reload();
      return;
    }
    refreshHeaderUser();
    showToast("已退出登录");
    return;
  }

  // 点空白处收起菜单
  if (!event.target.closest(".nav-account")) {
    document.querySelectorAll(".nav-account-menu").forEach((node) => {
      node.hidden = true;
    });
    document.querySelectorAll("[data-account-toggle]").forEach((node) => {
      node.setAttribute("aria-expanded", "false");
    });
  }

  if (!event.target.closest("[data-account-open]")) return;
  event.preventDefault();
  openAccount("login");
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !accountDialog || accountDialog.hidden) return;
  closeAccount();
});
