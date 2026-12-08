// 审核详情：查看材料 → 通过 / 驳回
const root = document.querySelector("#admin-root");
const requestedId = Number(new URLSearchParams(window.location.search).get("id"));
const baseItem = ADMIN_REVIEWS.find((item) => item.id === requestedId) || ADMIN_REVIEWS[0];

const REVIEW_STATUS = {
  0: { label: "待审核", cls: "a-badge--warning" },
  1: { label: "已通过", cls: "a-badge--success" },
  2: { label: "已驳回", cls: "a-badge--danger" },
};

const QUICK_REASONS = ["材料不齐全", "资金用途不清晰", "描述与材料不一致", "目标金额设置不合理", "缺少相关资质证明"];

let state = { item: baseItem, lightbox: -1 };

/* 本地审核结果 ───────────────────────────────────────── */
function readDecisions() {
  try {
    return JSON.parse(window.localStorage.getItem("crowd:admin:reviews") || "{}");
  } catch (error) {
    return {};
  }
}

function withDecision(item) {
  const all = readDecisions();
  return { ...item, ...(all[item.id] || {}) };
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

/* 模板 ───────────────────────────────────────────────── */
function infoCard(item) {
  const rows = [
    ["项目编号", `#${item.id}`],
    ["项目分类", item.category],
    ["目标金额", `¥${item.target} 万`],
    ["单人限额", `¥${item.limit}`],
    ["截止日期", item.deadline],
    ["提交时间", item.submittedAt],
  ];

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">基本信息</h2>
     <span class="a-card__meta">来自发起人提交</span>
    </div>
    <div class="a-def">
     ${rows
       .map(
         ([label, value]) => `
      <div class="a-def__item">
       <span class="a-def__label">${label}</span>
       <span class="a-def__value">${value}</span>
      </div>
     `,
       )
       .join("")}
    </div>
   </section>
  `;
}

function descCard(item) {
  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">项目介绍</h2>
     <span class="a-card__meta">${item.description.length} 字</span>
    </div>
    <p class="a-prose">${item.description}</p>
   </section>
  `;
}

function materialsCard(item) {
  const images = item.images
    .map(
      (src, index) => `
     <button type="button" class="a-media__item" data-image="${index}" aria-label="查看第 ${index + 1} 张图片">
      <img src="${src}" alt="项目图片 ${index + 1}" loading="lazy" />
      <span class="a-media__zoom">${icon("ph-magnifying-glass-plus")}</span>
     </button>
    `,
    )
    .join("");

  // 视频排在第一张图之前，尺寸与图片一致，点击就地播放
  const video = item.video
    ? `
     <div class="a-media__item a-media__item--video" data-video>
      <video src="${item.video}" preload="none" playsinline></video>
      <span class="a-media__play">${icon("ph-play")}<span class="a-media__play-text">视频</span></span>
     </div>
    `
    : "";

  const docs = item.docs.length
    ? item.docs
        .map(
          (doc) => `
      <div class="a-doc">
       <span class="a-doc__icon">${icon(doc.format === "PDF" ? "ph-file-pdf" : "ph-file-ppt")}</span>
       <div class="a-doc__main">
        <p class="a-doc__name">${doc.name}</p>
        <p class="a-doc__meta">${doc.format} · ${doc.size}</p>
       </div>
       <a class="a-btn a-btn--ghost a-btn--sm a-doc__action" href="${doc.href}" download>
        ${icon("ph-download-simple")}下载
       </a>
      </div>
     `,
        )
        .join("")
    : `
      <div class="a-doc">
       <span class="a-doc__icon">${icon("ph-file-dashed")}</span>
       <div class="a-doc__main">
        <p class="a-doc__name">未上传文档</p>
        <p class="a-doc__meta">缺少商业计划书会影响审核通过</p>
       </div>
      </div>
     `;

  const total = item.images.length + item.docs.length + (item.video ? 1 : 0);

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">项目材料</h2>
     <span class="a-card__meta">共 ${total} 项</span>
    </div>

    <div class="a-media">${video}${images}</div>
    <div class="a-docs">${docs}</div>
   </section>
  `;
}

function historyCard(item) {
  const rows = item.history
    .map(
      (row, index) => `
     <div class="a-timeline__row ${index === item.history.length - 1 && item.status === 0 ? "is-active" : ""}">
      <span class="a-timeline__dot"></span>
      <p class="a-timeline__title">${row.action}</p>
      <p class="a-timeline__meta">${row.time} · ${row.note}</p>
     </div>
    `,
    )
    .join("");

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head"><h2 class="a-card__title">审核记录</h2></div>
    <div class="a-timeline">${rows}</div>
   </section>
  `;
}

function checksCard(item) {
  const checks = reviewChecks(item);

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">审核要点</h2>
     <span class="a-card__meta">${checks.filter((c) => c.ok).length}/${checks.length} 项通过</span>
    </div>
    <div class="a-checks">
     ${checks
       .map(
         (check) => `
      <div class="a-checkrow ${check.ok ? "is-ok" : "is-bad"}">
       <span class="a-checkrow__icon">${icon(check.ok ? "ph-check-circle" : "ph-warning-circle")}</span>
       <div>
        <p class="a-checkrow__label">${check.label}</p>
        <p class="a-checkrow__note">${check.note}</p>
       </div>
      </div>
     `,
       )
       .join("")}
    </div>
   </section>
  `;
}

function ownerCard(item) {
  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head"><h2 class="a-card__title">发起人</h2></div>
    <div class="a-owner">
     <span class="a-owner__avatar">${item.submitter.slice(0, 1)}</span>
     <div>
      <p class="a-owner__name">${item.submitter}</p>
      <p class="a-owner__mail">${item.email}</p>
     </div>
    </div>
   </section>
  `;
}

function actionCard(item) {
  if (item.status !== 0) {
    const meta = REVIEW_STATUS[item.status];
    return `
     <section class="a-card a-card--bordered">
      <div class="a-card__head"><h2 class="a-card__title">审核结果</h2></div>
      <div class="a-actioncard">
       <span class="a-badge ${meta.cls}">${meta.label}</span>
       <p class="a-actioncard__note">
        ${
          item.status === 1
            ? "该项目已通过审核，已进入众筹中并通知发起人。"
            : "该项目已被驳回，发起人修改材料后可重新提交。"
        }
       </p>
       <a class="a-btn a-btn--ghost" href="./review.html">返回审核列表</a>
      </div>
     </section>
    `;
  }

  return `
   <section class="a-card a-card--bordered a-sticky">
    <div class="a-card__head"><h2 class="a-card__title">审核操作</h2></div>
    <div class="a-actioncard">
     <p class="a-actioncard__note">通过后项目立即进入众筹中；驳回需要填写原因，发起人可修改后重新提交。</p>
     <button type="button" class="a-btn a-btn--primary a-btn--block" id="pass-btn">
      ${icon("ph-check")}通过审核
     </button>
     <button type="button" class="a-btn a-btn--danger a-btn--block" id="reject-btn">
      ${icon("ph-x")}驳回项目
     </button>
    </div>
   </section>
  `;
}

function pageTemplate() {
  const item = state.item;
  const meta = REVIEW_STATUS[item.status];

  const actions = `
   <a class="a-btn a-btn--ghost" href="./review.html">${icon("ph-arrow-left")}返回列表</a>
   <span class="a-badge ${meta.cls}">${meta.label}</span>
  `;

  return `
   ${sidebarTemplate("review")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: item.title,
       trail: [{ label: "项目审核", href: "./review.html" }, { label: `#${item.id}` }],
       actions,
     })}

     ${
       item.status === 2 && item.rejectReason
         ? `<section class="a-card a-card--bordered a-section-gap">
             <div class="a-card__head"><h2 class="a-card__title">驳回原因</h2></div>
             <p class="a-reason">${item.rejectReason}</p>
            </section>`
         : ""
     }

     <div class="a-grid a-section-gap">
      <div class="a-stack a-col-8">
       ${infoCard(item)}
       ${descCard(item)}
       ${materialsCard(item)}
       ${historyCard(item)}
      </div>
      <div class="a-stack a-col-4 a-rail">
       ${checksCard(item)}
       ${ownerCard(item)}
       ${actionCard(item)}
      </div>
     </div>
    </main>
   </div>
  `;
}

/* 图片预览 ───────────────────────────────────────────── */
function openLightbox(index) {
  state.lightbox = index;
  const item = state.item;
  let box = document.querySelector("#lightbox");

  if (!box) {
    box = document.createElement("div");
    box.id = "lightbox";
    box.className = "a-lightbox";
    document.body.appendChild(box);
  }

  box.innerHTML = `
   <div class="a-lightbox__bar">
    <span id="lightbox-count">${index + 1} / ${item.images.length}</span>
    <button type="button" class="a-lightbox__btn" id="lightbox-close" aria-label="关闭">${icon("ph-x")}</button>
   </div>
   <button type="button" class="a-lightbox__nav is-prev" id="lightbox-prev" aria-label="上一张">${icon("ph-caret-left")}</button>
   <img src="${item.images[index]}" alt="项目图片 ${index + 1}" />
   <button type="button" class="a-lightbox__nav is-next" id="lightbox-next" aria-label="下一张">${icon("ph-caret-right")}</button>
  `;

  box.hidden = false;

  box.onclick = (event) => {
    if (event.target.closest("#lightbox-close") || event.target === box) {
      box.hidden = true;
      return;
    }
    if (event.target.closest("#lightbox-prev")) {
      openLightbox((index - 1 + item.images.length) % item.images.length);
      return;
    }
    if (event.target.closest("#lightbox-next")) {
      openLightbox((index + 1) % item.images.length);
    }
  };
}

document.addEventListener("keydown", (event) => {
  const box = document.querySelector("#lightbox");
  if (!box || box.hidden) return;
  if (event.key === "Escape") box.hidden = true;
  if (event.key === "ArrowLeft") openLightbox((state.lightbox - 1 + state.item.images.length) % state.item.images.length);
  if (event.key === "ArrowRight") openLightbox((state.lightbox + 1) % state.item.images.length);
});

/* 弹窗：通过 / 驳回 ──────────────────────────────────── */
function ensureModal() {
  let modal = document.querySelector("#review-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "review-modal";
    modal.className = "a-modal";
    modal.hidden = true;
    document.body.appendChild(modal);
  }
  return modal;
}

function openPassModal() {
  const modal = ensureModal();
  const item = state.item;
  modal.innerHTML = `
   <div class="a-modal__overlay" data-close></div>
   <div class="a-modal__card" role="dialog" aria-modal="true" aria-labelledby="pass-title">
    <h2 class="a-modal__title" id="pass-title">确认通过审核</h2>
    <p class="a-modal__text">《${item.title}》通过后将进入众筹中，用户在项目大厅即可看到并参与认购。</p>
    <div class="a-modal__actions">
     <button type="button" class="a-btn a-btn--ghost" data-close>取消</button>
     <button type="button" class="a-btn a-btn--primary" id="pass-confirm">确认通过</button>
    </div>
   </div>
  `;
  modal.hidden = false;

  modal.onclick = (event) => {
    if (event.target.closest("[data-close]")) {
      modal.hidden = true;
      return;
    }
    if (event.target.closest("#pass-confirm")) {
      decide(1, "");
    }
  };
}

function openRejectModal() {
  const modal = ensureModal();
  const item = state.item;
  modal.innerHTML = `
   <div class="a-modal__overlay" data-close></div>
   <div class="a-modal__card" role="dialog" aria-modal="true" aria-labelledby="reject-title">
    <h2 class="a-modal__title" id="reject-title">驳回项目</h2>
    <p class="a-modal__text">驳回后发起人会收到通知，可修改材料后重新提交。</p>

    <div class="a-field">
     <span class="a-field__label">常见原因</span>
     <div class="a-chips">
      ${QUICK_REASONS.map((reason) => `<button type="button" class="a-chip" data-reason="${reason}">${reason}</button>`).join("")}
     </div>
    </div>

    <div class="a-field">
     <label class="a-field__label" for="reject-reason">驳回原因</label>
     <textarea class="a-textarea" id="reject-reason" placeholder="写明需要补充或修改的内容，便于发起人一次改到位"></textarea>
     <span class="a-field__hint">至少 10 个字，会原样展示给发起人。</span>
    </div>

    <div class="a-modal__actions">
     <button type="button" class="a-btn a-btn--ghost" data-close>取消</button>
     <button type="button" class="a-btn a-btn--primary" id="reject-confirm">确认驳回</button>
    </div>
   </div>
  `;
  modal.hidden = false;
  modal.querySelector("#reject-reason").focus();

  modal.onclick = (event) => {
    if (event.target.closest("[data-close]")) {
      modal.hidden = true;
      return;
    }

    const chip = event.target.closest("[data-reason]");
    if (chip) {
      const field = modal.querySelector("#reject-reason");
      const text = chip.dataset.reason;
      field.value = field.value.includes(text) ? field.value : `${field.value}${field.value ? "；" : ""}${text}。`;
      modal.querySelectorAll(".a-chip").forEach((node) => node.classList.toggle("is-active", node === chip));
      field.focus();
      return;
    }

    if (event.target.closest("#reject-confirm")) {
      const reason = modal.querySelector("#reject-reason").value.trim();
      if (reason.length < 10) {
        adminToast("驳回原因至少填写 10 个字", "danger");
        return;
      }
      decide(2, reason);
    }
  };
}

function decide(status, reason) {
  const item = state.item;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const time = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const history = [
    ...item.history,
    {
      time,
      action: status === 1 ? "审核通过" : "审核驳回",
      note: status === 1 ? "周敏 · 材料齐全，转入众筹中" : `周敏 · ${reason}`,
    },
  ];

  writeDecision(item.id, { status, rejectReason: status === 2 ? reason : "", history });
  state.item = withDecision({ ...item, status, rejectReason: status === 2 ? reason : "", history });

  const modal = document.querySelector("#review-modal");
  if (modal) modal.hidden = true;

  render();
  adminToast(status === 1 ? "已通过审核，项目进入众筹中" : "已驳回，已通知发起人修改", status === 1 ? "success" : "danger");
}

/* 渲染与绑定 ─────────────────────────────────────────── */
function bindDetail() {
  document.querySelectorAll("[data-image]").forEach((node) => {
    node.addEventListener("click", () => openLightbox(Number(node.dataset.image)));
  });

  // 视频就地播放：点一下在原尺寸卡片里播放
  document.querySelector("[data-video]")?.addEventListener("click", (event) => {
    const tile = event.currentTarget;
    const video = tile.querySelector("video");
    if (!video) return;
    tile.classList.add("is-playing");
    video.controls = true;
    video.play();
  });

  document.querySelector("#pass-btn")?.addEventListener("click", openPassModal);
  document.querySelector("#reject-btn")?.addEventListener("click", openRejectModal);
}

function render() {
  root.innerHTML = pageTemplate();
  bindDetail();
}

state.item = withDecision(baseItem);

mountWithSkeleton(
  {
    active: "review",
    title: baseItem.title,
    trail: [{ label: "项目审核", href: "./review.html" }, { label: `#${baseItem.id}` }],
    variant: "detail",
  },
  render,
);
