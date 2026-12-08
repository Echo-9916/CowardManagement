// 项目详情：基本信息 + 融资信息 + 材料 + 审核记录
const root = document.querySelector("#admin-root");
const requestedId = Number(new URLSearchParams(window.location.search).get("id"));
const item = ADMIN_PROJECTS.find((project) => project.id === requestedId) || ADMIN_PROJECTS[0];

let lightboxIndex = 0;

/* 模板 ───────────────────────────────────────────────── */
function infoCard() {
  const rows = [
    ["项目编号", `#${item.id}`],
    ["项目分类", item.category],
    ["目标金额", `¥${item.target} 万`],
    ["单人限额", `¥${item.limit || Math.round(item.target * 100)}`],
    ["提交时间", item.createdAt],
    ["截止日期", item.deadline],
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

function financeCard() {
  const rate = projectRate(item);
  const days = projectDaysLeft(item);
  const started = item.status !== 0 && item.status !== 4;
  const fillClass = item.status === 2 ? "is-done" : item.status === 3 ? "is-fail" : "";
  const leftNote = started
    ? days > 0
      ? `还剩 ${days} 天`
      : "已结束"
    : item.status === 0
      ? "审核通过后开始募集"
      : "未进入募集阶段";

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">融资信息</h2>
     <span class="a-card__meta">金额单位：万元</span>
    </div>

    <div class="a-finance">
     <div class="a-finance__item">
      <span class="a-finance__label">目标金额</span>
      <span class="a-finance__value">¥${item.target}<small>万</small></span>
     </div>
     <div class="a-finance__item">
      <span class="a-finance__label">意向认购金额</span>
      <span class="a-finance__value ${started ? "" : "is-muted"}">
       ${started ? `¥${Number(item.raised.toFixed(2))}<small>万</small>` : "—"}
      </span>
     </div>
     <div class="a-finance__item">
      <span class="a-finance__label">参与支持人次</span>
      <span class="a-finance__value ${started ? "" : "is-muted"}">
       ${started ? `${item.supporters}<small>人</small>` : "—"}
      </span>
     </div>
     <div class="a-finance__item">
      <span class="a-finance__label">完成率</span>
      <span class="a-finance__value ${started ? "" : "is-muted"}">${started ? `${rate}%` : "—"}</span>
     </div>

     <div class="a-finance__bar">
      <span class="a-progress">
       <span class="a-progress__fill ${fillClass}" style="width: ${started ? Math.min(rate, 100) : 0}%"></span>
      </span>
      <div class="a-finance__bar-meta">
       <span>${leftNote}</span>
       <span>截止 ${item.deadline}</span>
      </div>
      <p class="a-finance__bar-meta" style="justify-content: flex-start">
        意向认购金额为支持者已签署认购协议的金额，不代表实际到账，最终以结算结果为准。
      </p>
     </div>
    </div>
   </section>
  `;
}

function descCard() {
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

function materialsCard() {
  const video = item.video
    ? `
     <div class="a-media__item a-media__item--video" data-video>
      <video src="${item.video}" preload="none" playsinline></video>
      <span class="a-media__play">${icon("ph-play")}<span class="a-media__play-text">视频</span></span>
     </div>
    `
    : "";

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

  const docs = item.docs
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
    .join("");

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

function historyCard() {
  const rows = item.history
    .map(
      (row) => `
     <div class="a-timeline__row">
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

function ownerCard() {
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

function statusCard() {
  const meta = PROJECT_STATUS[item.status];
  const days = projectDaysLeft(item);

  let note = "";
  let action = "";

  if (item.status === 0) {
    note = "该项目正在等待审核，通过后会进入众筹中。";
    action = `<a class="a-btn a-btn--primary a-btn--block" href="./review-detail.html?id=${item.id}">${icon("ph-seal-check")}去审核</a>`;
  } else if (item.status === 1) {
    note = days > 0 ? `项目正在众筹中，距离截止还有 ${days} 天。` : "项目正在众筹中，今日到期。";
  } else if (item.status === 2) {
    note = `已达成目标（完成率 ${projectRate(item)}%），进入项目执行阶段。`;
  } else if (item.status === 3) {
    note = `截止时完成率 ${projectRate(item)}%，未达目标，认购款项按规则退回。`;
  } else {
    note = "该项目已被驳回，发起人修改材料后可重新提交。";
    action = `<a class="a-btn a-btn--ghost a-btn--block" href="./review-detail.html?id=${item.id}">${icon("ph-arrow-right")}查看审核记录</a>`;
  }

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">项目状态</h2>
     <span class="a-badge ${meta.cls}">${meta.label}</span>
    </div>
    <div class="a-actioncard">
     <p class="a-actioncard__note">${note}</p>
     ${action}
    </div>
   </section>
  `;
}

function pageTemplate() {
  const meta = PROJECT_STATUS[item.status];

  return `
   ${sidebarTemplate("projects")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: item.title,
       trail: [{ label: "项目管理", href: "./projects.html" }, { label: `#${item.id}` }],
       actions: `
        <a class="a-btn a-btn--ghost" href="./projects.html">${icon("ph-arrow-left")}返回列表</a>
        <span class="a-badge ${meta.cls}">${meta.label}</span>
       `,
     })}

     ${
       item.status === 4
         ? `<section class="a-card a-card--bordered a-section-gap">
             <div class="a-card__head"><h2 class="a-card__title">驳回原因</h2></div>
             <p class="a-reason">${PROJECT_REJECT_REASONS[item.id] || "材料不齐全，请补充后重新提交。"}</p>
            </section>`
         : ""
     }

     <div class="a-grid a-section-gap">
      <div class="a-stack a-col-8">
       ${infoCard()}
       ${financeCard()}
       ${descCard()}
       ${materialsCard()}
       ${historyCard()}
      </div>
      <div class="a-stack a-col-4 a-rail">
       ${statusCard()}
       ${ownerCard()}
      </div>
     </div>
    </main>
   </div>
  `;
}

/* 图片预览 ───────────────────────────────────────────── */
function openLightbox(index) {
  lightboxIndex = index;
  let box = document.querySelector("#lightbox");

  if (!box) {
    box = document.createElement("div");
    box.id = "lightbox";
    box.className = "a-lightbox";
    document.body.appendChild(box);
  }

  box.innerHTML = `
   <div class="a-lightbox__bar">
    <span>${index + 1} / ${item.images.length}</span>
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
  if (event.key === "ArrowLeft") openLightbox((lightboxIndex - 1 + item.images.length) % item.images.length);
  if (event.key === "ArrowRight") openLightbox((lightboxIndex + 1) % item.images.length);
});

/* 绑定 ───────────────────────────────────────────────── */
function bindDetail() {
  document.querySelectorAll("[data-image]").forEach((node) => {
    node.addEventListener("click", () => openLightbox(Number(node.dataset.image)));
  });

  document.querySelector("[data-video]")?.addEventListener("click", (event) => {
    const tile = event.currentTarget;
    const video = tile.querySelector("video");
    if (!video) return;
    tile.classList.add("is-playing");
    video.controls = true;
    video.play();
  });
}

function renderDetail() {
  root.innerHTML = pageTemplate();
  bindDetail();
}

mountWithSkeleton(
  {
    active: "projects",
    title: item.title,
    trail: [{ label: "项目管理", href: "./projects.html" }, { label: `#${item.id}` }],
    variant: "detail",
  },
  renderDetail,
);
