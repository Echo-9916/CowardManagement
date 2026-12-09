(function () {
// 游客不可发布项目：先给出登录引导
if (!isAuthed()) {
  renderAuthGate({
    title: "登录后发布项目",
    copy: "发布项目需要登录后填写项目信息、上传材料并签署合规承诺声明。",
    note: "游客可以浏览项目大厅、查看项目详情与融资统计。",
  });
  return;
}

const app = document.querySelector("#app");

// 表单状态：键名与 CROWD_PROJECT 的列一一对应（见 backend/db/FIELD-MAPPING.md）
const state = {
  title: "", // TITLE
  category: "", // CATEGORY_ID（页面用分类名，提交时换 ID）
  description: "", // DESCRIPTION
  target: 0, // TARGET_AMOUNT
  limit: 0, // LIMIT_AMOUNT
  deadline: "", // DEADLINE
  images: [], // MATERIALS_URL 的 IMG 行：第一条为封面，其余进详情页图集
  docs: [], // MATERIALS_URL 的 DOC / VID 行
};

// 重新提交：?id=102&resubmit=1 时把原项目内容回显到表单
const pageParams = new URLSearchParams(window.location.search);
const resubmitId = Number(pageParams.get("id")) || 0;
const resubmitProject = resubmitId ? selfProjects.find((item) => item.id === resubmitId) : null;

if (resubmitProject) {
  Object.assign(state, {
    title: resubmitProject.title,
    category: resubmitProject.category,
    description: resubmitProject.description,
    target: resubmitProject.target,
    limit: resubmitProject.limit,
    deadline: resubmitProject.deadline,
    images: resubmitProject.gallery.map((url, index) => ({
      name: `${resubmitProject.title} 图片 ${index + 1}`,
      size: "",
      url,
    })),
    docs: resubmitProject.materials
      .filter((material) => material.action !== "stage")
      .map((material) => ({ name: material.name, size: material.size })),
  });
}

const money = (value) => Number(value || 0).toLocaleString("zh-CN");
const parseMoney = (text) => Number(String(text || "").replace(/[^\d]/g, "")) || 0;

// 截止日期下限：先读当前时间（相当于查一次 SYSDATE），
// 截到「日」后往后推一天，得到最早可选日期；不依赖任何写死的日期。
function currentDay() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function isoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const today = currentDay();

const deadlineMin = (() => {
  const earliest = new Date(today);
  earliest.setDate(earliest.getDate() + 1);
  return isoDate(earliest);
})();

function formatDate(value) {
  if (!value) return "未选择";
  const [year, month, day] = value.split("-");
  return `${year}年${Number(month)}月${Number(day)}日`;
}

function checks() {
  const title = state.title.trim();
  const description = state.description.trim();

  return [
    { key: "title", label: "项目标题", done: title.length >= 2 },
    { key: "category", label: "项目分类", done: Boolean(state.category) },
    { key: "description", label: "项目介绍（不少于 20 字）", done: description.length >= 20 },
    {
      key: "amount",
      label: "目标金额与个人限额",
      done: state.target > 0 && state.limit > 0 && state.limit <= state.target,
    },
    { key: "deadline", label: "截止日期（最早为明天）", done: Boolean(state.deadline) && state.deadline >= deadlineMin },
    { key: "materials", label: "项目图片与材料", done: state.images.length > 0 },
  ];
}

function pendingCount() {
  return checks().filter((item) => !item.done).length;
}

function categoryChips() {
  return categories
    .map(
      (name) => `
   <button type="button" class="pf-chip ${state.category === name ? "is-active" : ""}" data-category="${name}">
    ${name}
   </button>
  `,
    )
    .join("");
}

function previewTemplate() {
  const cover = state.images.length
    ? `<img src="${state.images[0].url}" alt="封面预览" />`
    : `
   <span class="pf-preview-empty">${icon("ri-image-line")}<em>封面待上传</em></span>
  `;

  return `
   <div class="pf-preview-media">${cover}</div>
   <div class="pf-preview-body">
    <span class="pf-preview-category">${state.category || "未选择分类"}</span>
    <p class="pf-preview-title">${state.title.trim() || "项目标题会显示在这里"}</p>
    <dl class="pf-preview-facts">
     <div><dt>目标金额</dt><dd>¥ ${money(state.target)}</dd></div>
     <div><dt>个人限额</dt><dd>¥ ${money(state.limit)}</dd></div>
     <div><dt>截止日期</dt><dd>${formatDate(state.deadline)}</dd></div>
    </dl>
   </div>
  `;
}

function checklistTemplate() {
  return checks()
    .map(
      (item) => `
   <li class="pf-check ${item.done ? "is-done" : ""}">
    <span class="pf-check-icon">${icon(item.done ? "ri-check-line" : "ri-subtract-line")}</span>
    <span>${item.label}</span>
   </li>
  `,
    )
    .join("");
}

function imagesTemplate() {
  const thumbs = state.images
    .map(
      (image, index) => `
   <li class="pf-thumb">
    <img src="${image.url}" alt="${image.name}" />
    ${index === 0 ? `<span class="pf-thumb-cover">封面</span>` : ""}
    <button type="button" class="pf-thumb-remove" data-remove-image="${index}" aria-label="移除 ${image.name}">
     ${icon("ri-close-line")}
    </button>
   </li>
  `,
    )
    .join("");

  return `
   ${thumbs}
   <li class="pf-thumb pf-thumb-add">
    <label class="pf-thumb-label" for="pf-images">
     ${icon("ri-add-line")}
     <span>${state.images.length ? "继续添加" : "上传图片"}</span>
    </label>
   </li>
  `;
}

function docsTemplate() {
  if (!state.docs.length) {
    return `<p class="pf-docs-empty">还没有添加材料</p>`;
  }

  return state.docs
    .map(
      (doc, index) => `
   <li class="pf-doc">
    <span class="pf-doc-name">${icon("ri-file-3-line")}${doc.name}</span>
    <span class="pf-doc-size">${doc.size}</span>
    <button type="button" class="pf-doc-remove" data-remove-doc="${index}" aria-label="移除 ${doc.name}">
     ${icon("ri-close-line")}
    </button>
   </li>
  `,
    )
    .join("");
}

// 只在未填完时提示缺几项；填完后按钮只保留「提交审核」，不再重复说明流程
function submitHint() {
  const pending = pendingCount();
  return pending > 0 ? `还需完成 ${pending} 项` : "";
}

function pageTemplate() {
  return `
   <div id="top" class="relative min-h-screen">
    <div class="lg-ambient" aria-hidden="true"></div>
    ${headerTemplate({ active: "publish", hallHref: "./index.html#hall", homeHref: "./index.html" })}

    <div class="detail-crumb">
     <nav class="detail-crumb-inner mx-auto max-w-[1440px] px-4 md:px-10" aria-label="面包屑">
      <a class="crumb-link" href="./index.html#hall">项目大厅</a>
      ${icon("ri-arrow-right-s-line", "crumb-sep")}
      <span class="crumb-item">项目发布</span>
     </nav>
    </div>

    <main class="pf-page mx-auto max-w-[1440px] px-4 md:px-10">
     <header class="pf-head">
      <h1 class="pf-title">${resubmitProject ? "修改并重新提交" : "发起一个众筹项目"}</h1>
      <p class="pf-sub">${
        resubmitProject
          ? "请根据驳回原因补充或修改材料，提交后将重新进入审核。"
          : "填写项目信息并上传材料，提交后进入审核；审核通过后会在项目大厅展示。"
      }</p>
     </header>

     ${
       resubmitProject
         ? `
     <div class="pf-resubmit">
      <span class="pf-resubmit-icon">${icon("ri-error-warning-line")}</span>
      <div>
       <p class="pf-resubmit-title">正在重新提交：${resubmitProject.title}</p>
       <p class="pf-resubmit-reason">上次驳回原因：${resubmitProject.rejectReason}</p>
      </div>
     </div>
     `
         : ""
     }

     <div class="pf-layout">
      <form class="pf-form" id="pf-form" novalidate>
       <section class="pf-card">
        <div class="pf-card-head">
         <span class="pf-step">01</span>
         <div class="pf-card-title">
          <h2>基本信息</h2>
          <p>标题与分类决定项目在大厅里的第一印象。</p>
         </div>
        </div>

        <div class="pf-field">
         <label class="pf-label" for="pf-title">项目标题</label>
         <input
          id="pf-title"
          class="pf-input"
          type="text"
          maxlength="100"
          autocomplete="off"
          placeholder="例如：青禾智能温室控制终端"
          value="${state.title}"
         />
         <span class="pf-counter"><em id="pf-title-count">${state.title.length}</em>/100</span>
        </div>

        <div class="pf-field">
         <span class="pf-label">项目分类</span>
         <div class="pf-chips" id="pf-categories">${categoryChips()}</div>
        </div>
       </section>

       <section class="pf-card">
        <div class="pf-card-head">
         <span class="pf-step">02</span>
         <div class="pf-card-title">
          <h2>项目介绍</h2>
          <p>说明你要做什么、为什么值得支持，这段文字会出现在详情页正文。</p>
         </div>
        </div>

        <div class="pf-field">
         <label class="pf-label" for="pf-description">详细介绍</label>
         <textarea
          id="pf-description"
          class="pf-input pf-textarea"
          rows="6"
          maxlength="2000"
          placeholder="从问题、方案、进展和资金用途四个方面展开，不少于 20 个字。"
         >${state.description}</textarea>
         <span class="pf-counter"><em id="pf-desc-count">${state.description.length}</em>/2000</span>
        </div>
       </section>

       <section class="pf-card">
        <div class="pf-card-head">
         <span class="pf-step">03</span>
         <div class="pf-card-title">
          <h2>众筹设置</h2>
          <p>目标金额是项目的募集上限，个人限额是单笔认购的上限。</p>
         </div>
        </div>

        <div class="pf-grid-2">
         <div class="pf-field">
          <label class="pf-label" for="pf-target">目标金额</label>
          <div class="pf-money">
           <span>¥</span>
           <input id="pf-target" class="pf-input" type="text" inputmode="numeric" placeholder="300,000" value="${state.target ? money(state.target) : ""}" />
          </div>
         </div>

         <div class="pf-field">
          <label class="pf-label" for="pf-limit">个人限额</label>
          <div class="pf-money">
           <span>¥</span>
           <input id="pf-limit" class="pf-input" type="text" inputmode="numeric" placeholder="5,000" value="${state.limit ? money(state.limit) : ""}" />
          </div>
          <span class="pf-error" id="pf-limit-error" hidden>个人限额不能超过目标金额</span>
         </div>
        </div>

        <div class="pf-field">
         <label class="pf-label" for="pf-deadline">截止日期</label>
         <input id="pf-deadline" class="pf-input pf-date" type="date" min="${deadlineMin}" value="${state.deadline}" />
         <span class="pf-error" id="pf-deadline-error" hidden>截止日期最早为 ${formatDate(deadlineMin)}</span>
         <span class="pf-hint">到期未达标即视为筹款失败。</span>
        </div>
       </section>

       <section class="pf-card">
        <div class="pf-card-head">
         <span class="pf-step">04</span>
         <div class="pf-card-title">
          <h2>项目图片与材料</h2>
          <p>第一张图片作为大厅封面，其余会出现在详情页图集里；材料供支持者下载查看。</p>
         </div>
        </div>

        <div class="pf-field">
         <span class="pf-label">项目图片</span>
         <ul class="pf-thumbs" id="pf-thumbs">${imagesTemplate()}</ul>
         <input id="pf-images" type="file" accept="image/*" multiple hidden />
         <span class="pf-hint">支持一次选择多张，JPG / PNG，单张不超过 5 MB；已添加 ${state.images.length} 张。</span>
        </div>

        <div class="pf-field">
         <span class="pf-label">补充材料</span>
         <div class="pf-docs">
          <ul class="pf-doc-list" id="pf-doc-list">${docsTemplate()}</ul>
          <label class="pf-doc-add" for="pf-docs">
           ${icon("ri-add-line")}添加文件（PDF / PPTX / 视频）
           <input id="pf-docs" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.mp4,.mov" multiple hidden />
          </label>
         </div>
        </div>
       </section>

       <div class="pf-actions">
        <a class="pf-cancel" href="./index.html#hall">取消</a>
        <button class="pf-submit" type="submit" ${pendingCount() > 0 ? "disabled" : ""}>
         <span>提交审核</span>
         <em id="pf-submit-hint" ${submitHint() ? "" : "hidden"}>${submitHint()}</em>
        </button>
       </div>
      </form>

      <aside class="pf-side">
       <div class="pf-preview" id="pf-preview">${previewTemplate()}</div>
       <div class="pf-side-card">
        <h3 class="pf-side-title">完成情况</h3>
        <ul class="pf-checklist" id="pf-checklist">${checklistTemplate()}</ul>
        <p class="pf-side-note">${icon("ri-information-line")}提交后进入审核，审核结果会通过站内消息通知。</p>
       </div>
      </aside>
     </div>
    </main>

    ${footerTemplate({ hallHref: "./index.html#hall" })}
   </div>
  `;
}

// 合规承诺与责任声明（Profile.md 原文）
const DECLARATION = {
  intro:
    "在您（以下称“发起人”）通过国家双创众筹管理系统（以下称“本平台”）发布众筹项目前，请务必审慎阅读、充分理解本声明的全部内容。当您勾选确认并点击“确认提交”按钮时，即视为您已完全接受本声明的全部约束。",
  clauses: [
    {
      title: "第一条 项目真实性与合法性承诺",
      items: [
        "1.1 发起人保证所提交的众筹项目名称、项目简介、资金目标、商业计划书、演示文稿、图片、音频及视频材料均真实、准确、完整，绝无任何虚构事实、夸大宣传或隐瞒重大风险的情形。",
        "1.2 发起人承诺所发布的项目严格遵守国家法律法规与双创政策导向，不涉及非法集资、金融诈骗、传销、色情、暴力及任何违反公序良俗的内容。",
      ],
    },
    {
      title: "第二条 知识产权与材料合规担保",
      items: [
        "2.1 发起人保证对上传至本平台的商业计划书（PDF、DOCX）、演示文稿（PPT、PPTX）、图片（JPG、PNG、JPEG）、音频（MP3）及视频（MP4）拥有合法的完整知识产权，或已取得原权利人的书面合法授权。",
        "2.2 若因发起人上传的材料侵犯任何第三方的专利权、商标权、著作权或商业秘密而引发法律纠纷，由发起人独立承担全部赔偿与法律责任，本平台不承担任何连带责任。",
      ],
    },
    {
      title: "第三条 众筹资金用途与履约责任",
      items: [
        "3.1 发起人承诺通过本平台签署《众筹项目意向认购协议》所募集的全部资金，将严格专款专用于所申报众筹项目的研发、生产、运营及承诺的回报交付，绝不挪作他用。",
        "3.2 项目进入“众筹中”状态后，发起人有义务通过本平台内置的即时通讯工具及时、客观地回复意向认购人的咨询，如实披露项目进展。",
      ],
    },
    {
      title: "第四条 审核机制与违规处置规则",
      items: [
        "4.1 发起人知晓并同意，项目提交后需经过本平台管理员的人工审核，审核通过后方可公开展示；若材料不全或存在违规嫌疑，管理员有权予以驳回。",
        "4.2 若发起人在项目发布后被核实存在虚假信息或违约行为，本平台有权立即下架该项目、冻结其账号权限，并保留向相关监管机构及司法机关报告的权利。",
      ],
    },
    {
      title: "第五条 平台免责声明",
      items: [
        "5.1 本平台仅作为早期创业项目的信息展示与电子契约存证服务方，不对发起人的商业履约能力及项目最终市场表现作任何形式的担保。",
      ],
    },
  ],
};

function declarationDialogTemplate() {
  return `
   <div class="decl-overlay" data-decl-close></div>
   <div class="decl-card" role="dialog" aria-modal="true" aria-labelledby="decl-title">
    <header class="decl-head">
     <p class="decl-eyebrow">发布项目 · 提交前确认</p>
     <h2 class="decl-title" id="decl-title">众筹项目发起人合规承诺与责任声明</h2>
    </header>

    <div class="decl-body">
     <p class="contract-preamble">${DECLARATION.intro}</p>
     ${DECLARATION.clauses
       .map(
         (clause) => `
      <h3 class="clause-title">${clause.title}</h3>
      ${clause.items.map((text) => `<p class="clause-text">${text}</p>`).join("")}
     `,
       )
       .join("")}
    </div>

    <footer class="decl-foot">
     <label class="decl-check" for="decl-agree">
      <input type="checkbox" id="decl-agree" />
      <span>我已阅读并确认遵守《众筹项目发起人合规承诺与责任声明》</span>
     </label>
     <div class="decl-actions">
      <button type="button" class="decl-btn is-ghost" data-decl-close>取消</button>
      <button type="button" class="decl-btn is-primary" id="decl-confirm" disabled>确认提交</button>
     </div>
    </footer>
   </div>
  `;
}

function render() {
  app.innerHTML = pageTemplate();
  bindNavState();
}

render();
// 首屏就按当前状态跑一次校验（含截止日期是否早于明天）
refreshPreview();

// —— 提交成功弹窗：5 秒倒计时返回项目大厅，也可再发布一个 ——
const dialog = document.createElement("div");
dialog.className = "sign-dialog";
dialog.hidden = true;
dialog.innerHTML = `
 <div class="sign-dialog-card" role="dialog" aria-modal="true" aria-labelledby="pf-dialog-title">
  <span class="sign-dialog-icon">${icon("ri-file-list-3-line")}</span>
  <h2 class="sign-dialog-title" id="pf-dialog-title">已提交，等待审核</h2>
  <p class="sign-dialog-copy"><span id="pf-countdown">5</span> 秒后返回项目大厅</p>
  <div class="sign-dialog-actions">
   <button type="button" class="sign-dialog-btn is-ghost" id="pf-again">再发布一个</button>
   <button type="button" class="sign-dialog-btn is-primary" id="pf-hall">返回项目大厅</button>
  </div>
 </div>
`;
document.body.appendChild(dialog);

const countdownNode = dialog.querySelector("#pf-countdown");
let countdownTimer = null;
let secondsLeft = 5;

function goHall() {
  window.clearInterval(countdownTimer);
  window.location.href = "./index.html#hall";
}

function startCountdown() {
  secondsLeft = 5;
  countdownNode.textContent = String(secondsLeft);

  window.clearInterval(countdownTimer);
  countdownTimer = window.setInterval(() => {
    secondsLeft -= 1;
    countdownNode.textContent = String(Math.max(secondsLeft, 0));
    if (secondsLeft <= 0) {
      window.clearInterval(countdownTimer);
      goHall();
    }
  }, 1000);
}

function openDialog() {
  const title = dialog.querySelector("#pf-dialog-title");
  if (title) title.textContent = resubmitProject ? "已重新提交，等待审核" : "已提交，等待审核";

  dialog.hidden = false;
  dialog.querySelector("#pf-hall").focus();
  startCountdown();
}

function resetForm() {
  Object.assign(state, {
    title: "",
    category: "",
    description: "",
    target: 0,
    limit: 0,
    deadline: "",
    images: [],
    docs: [],
  });
  render();
}

dialog.querySelector("#pf-hall").addEventListener("click", goHall);

dialog.querySelector("#pf-again").addEventListener("click", () => {
  window.clearInterval(countdownTimer);
  dialog.hidden = true;
  resetForm();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function refreshPreview() {
  const preview = document.querySelector("#pf-preview");
  const checklist = document.querySelector("#pf-checklist");
  const submit = document.querySelector(".pf-submit");

  if (preview) preview.innerHTML = previewTemplate();
  if (checklist) checklist.innerHTML = checklistTemplate();

  if (submit) {
    const pending = pendingCount();
    submit.disabled = pending > 0;
    const hint = submit.querySelector("em");
    if (hint) {
      const text = submitHint();
      hint.textContent = text;
      hint.hidden = !text;
    }
  }

  const limitInput = document.querySelector("#pf-limit");
  const limitError = document.querySelector("#pf-limit-error");
  if (limitInput && limitError) {
    const invalid = state.limit > 0 && state.target > 0 && state.limit > state.target;
    limitInput.classList.toggle("is-invalid", invalid);
    limitError.hidden = !invalid;
  }

  // 截止日期必须晚于今天：早于明天的日期不允许提交
  const deadlineInput = document.querySelector("#pf-deadline");
  const deadlineError = document.querySelector("#pf-deadline-error");
  if (deadlineInput && deadlineError) {
    const invalid = Boolean(state.deadline) && state.deadline < deadlineMin;
    deadlineInput.classList.toggle("is-invalid", invalid);
    deadlineError.hidden = !invalid;
  }
}

app.addEventListener("input", (event) => {
  const target = event.target;

  if (target.id === "pf-title") {
    state.title = target.value;
    const counter = document.querySelector("#pf-title-count");
    if (counter) counter.textContent = String(state.title.length);
    refreshPreview();
    return;
  }

  if (target.id === "pf-description") {
    state.description = target.value;
    const counter = document.querySelector("#pf-desc-count");
    if (counter) counter.textContent = String(state.description.length);
    refreshPreview();
    return;
  }

  if (target.id === "pf-target" || target.id === "pf-limit") {
    const value = parseMoney(target.value);
    target.value = value ? money(value) : "";
    if (target.id === "pf-target") state.target = value;
    else state.limit = value;
    refreshPreview();
  }
});

app.addEventListener("change", (event) => {
  const target = event.target;

  if (target.id === "pf-deadline") {
    state.deadline = target.value;
    refreshPreview();
    return;
  }

  if (target.id === "pf-images") {
    const files = Array.from(target.files || []).filter((file) => file.type.startsWith("image/"));
    files.forEach((file) => {
      state.images.push({
        name: file.name,
        size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        url: URL.createObjectURL(file),
      });
    });
    target.value = "";
    const thumbs = document.querySelector("#pf-thumbs");
    if (thumbs) thumbs.innerHTML = imagesTemplate();
    refreshPreview();
    return;
  }

  if (target.id === "pf-docs") {
    const files = Array.from(target.files || []);
    files.forEach((file) => {
      state.docs.push({ name: file.name, size: `${Math.max(1, Math.round(file.size / 1024))} KB` });
    });
    target.value = "";
    const list = document.querySelector("#pf-doc-list");
    if (list) list.innerHTML = docsTemplate();
    refreshPreview();
  }
});

app.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-category]");
  if (chip) {
    state.category = chip.dataset.category;
    document.querySelectorAll("[data-category]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.category === state.category);
    });
    refreshPreview();
    return;
  }

  const removeImage = event.target.closest("[data-remove-image]");
  if (removeImage) {
    state.images.splice(Number(removeImage.dataset.removeImage), 1);
    const thumbs = document.querySelector("#pf-thumbs");
    if (thumbs) thumbs.innerHTML = imagesTemplate();
    refreshPreview();
    return;
  }

  const removeDoc = event.target.closest("[data-remove-doc]");
  if (removeDoc) {
    state.docs.splice(Number(removeDoc.dataset.removeDoc), 1);
    const list = document.querySelector("#pf-doc-list");
    if (list) list.innerHTML = docsTemplate();
    refreshPreview();
  }
});

app.addEventListener("submit", (event) => {
  if (!event.target.closest("#pf-form")) return;
  event.preventDefault();
  if (pendingCount() > 0) return;

  // 先读《合规承诺与责任声明》，勾选确认后才真正提交
  openDeclaration();
});

// —— 合规承诺与责任声明 ——
const declDialog = document.createElement("div");
declDialog.className = "decl-dialog";
declDialog.hidden = true;
declDialog.innerHTML = declarationDialogTemplate();
document.body.appendChild(declDialog);

const declConfirm = declDialog.querySelector("#decl-confirm");
const declAgree = declDialog.querySelector("#decl-agree");

function openDeclaration() {
  declAgree.checked = false;
  declConfirm.disabled = true;
  declDialog.hidden = false;
  declDialog.querySelector(".decl-body").scrollTop = 0;
  declAgree.focus();
}

function closeDeclaration() {
  declDialog.hidden = true;
}

function buildProjectRecord() {
  return {
    id: resubmitProject ? resubmitProject.id : undefined,
    title: state.title.trim(),
    category: state.category,
    description: state.description.trim(),
    target: state.target,
    limit: state.limit,
    deadline: state.deadline,
    status: 0,
    materialsUrl: [
      ...state.images.map((image) => `IMG|${image.url}`),
      ...state.docs.map((doc) => `DOC|${doc.name.split(".").pop().toUpperCase()}|${doc.name}|${doc.size}|`),
    ].join("\n"),
  };
}

declAgree.addEventListener("change", () => {
  declConfirm.disabled = !declAgree.checked;
});

declDialog.addEventListener("click", (event) => {
  if (event.target.closest("[data-decl-close]")) {
    closeDeclaration();
    return;
  }

  if (event.target.closest("#decl-confirm")) {
    if (!declAgree.checked) return;

    // 重新提交：把项目状态从「已驳回」改回「审核中」，驳回原因清空
    if (resubmitProject) {
      writeProjectState(resubmitProject.id, { status: 0, rejectReason: "" });
    }

    console.log("提交的项目记录", buildProjectRecord());
    closeDeclaration();
    openDialog();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || declDialog.hidden) return;
  closeDeclaration();
});
})();
