const app = document.querySelector("#app");

const requestedId = Number(new URLSearchParams(window.location.search).get("id"));
const project = projects.find((item) => item.id === requestedId) || projects[0];

// 是否已签署：必须同时有登录用户和属于该用户的签署凭证；未登录一律显示未支持
const currentUser = readUser();
const storedSigned = signedRecord(project.id);
const isSigned = Boolean(
  currentUser &&
    storedSigned &&
    storedSigned.investorEmail &&
    storedSigned.investorEmail === currentUser.email,
);

const MATERIAL_ICONS = {
  PDF: "ri-file-text-line",
  PPTX: "ri-file-ppt-2-line",
  WAV: "ri-music-2-line",
  MP4: "ri-movie-2-line",
  JPG: "ri-image-line",
};

const ACTION_META = {
  "new-tab": { label: "新标签查看", icon: "ri-external-link-line" },
  download: { label: "下载", icon: "ri-download-2-line" },
  stage: { label: "页面内查看", icon: "ri-play-circle-line" },
};

function stageTemplate(media) {
  if (media.type === "video") {
    // 先出封面 + 播放按钮，点了才创建 video，避免首屏就去拉解码器
    return `
     <img class="detail-media-el" src="${media.poster}" alt="${media.alt}" />
     <button
      type="button"
      class="detail-play"
      data-play="${media.src}"
      data-poster="${media.poster}"
      aria-label="播放${media.alt}"
     >${icon("ri-play-fill")}</button>
    `;
  }

  return `<img class="detail-media-el" data-zoom src="${media.src}" alt="${media.alt}" />`;
}

function thumbsTemplate(item) {
  if (item.media.length <= 1) return "";

  return `
   <div class="detail-thumbs" role="group" aria-label="项目图片与视频">
    ${item.media
      .map((media, index) => {
        const active = index === 0;
        const cover = media.type === "video" ? media.poster : media.src;
        return `
         <button
          type="button"
          class="detail-thumb ${active ? "is-active" : ""}"
          data-media-index="${index}"
          aria-label="${media.alt}"
          aria-pressed="${active}"
         >
          <img src="${cover}" alt="" loading="lazy" />
          ${media.type === "video" ? `<span class="detail-thumb-play">${icon("ri-play-fill")}</span>` : ""}
         </button>
        `;
      })
      .join("")}
   </div>
  `;
}

function ringTemplate(item, size = 32) {
  const stroke = 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(100, rateOf(item)) / 100;
  const filled = circumference * ratio;

  return `
   <svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="筹款进度 ${Math.round(rateOf(item))}%">
    <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke-width="${stroke}" />
    <circle class="ring-value" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke-width="${stroke}"
     stroke-linecap="round" stroke-dasharray="${filled} ${circumference - filled}"
     transform="rotate(-90 ${size / 2} ${size / 2})" />
   </svg>
  `;
}

// 同分类项目，最多取 2 个
function relatedProjects(item) {
  return projects.filter((other) => other.id !== item.id && other.category === item.category).slice(0, 2);
}

function relatedCardTemplate(item) {
  return `
   <a class="related-card" href="./project.html?id=${item.id}">
    <span class="related-thumb">
     <img src="${item.coverage}" alt="${item.title}" loading="lazy" />
    </span>
    <span class="related-body">
     <span class="related-title">${item.title}</span>
     <span class="related-summary">${item.description}</span>
     <span class="related-meta">
      ${ringTemplate(item)}
      <span class="related-amount">¥${formatWan(item.current)} / ${formatWan(item.target)}</span>
      <span class="related-link">查看项目</span>
     </span>
    </span>
   </a>
  `;
}

function relatedSectionTemplate(item) {
  const list = relatedProjects(item);

  return `
   <section class="detail-section" aria-labelledby="related-title">
    <div class="detail-section-head">
     <h2 id="related-title" class="text-subhead font-semibold">相关推荐</h2>
     <a class="detail-more" href="./index.html#hall">更多${icon("ri-arrow-right-s-line")}</a>
    </div>
    ${
      list.length
        ? `<div class="related-list">${list.map(relatedCardTemplate).join("")}</div>`
        : `<p class="related-empty">${icon("ri-seedling-line")}<span>该分类下暂无其它项目</span></p>`
    }
   </section>
  `;
}

function materialRowTemplate(material) {
  const action = ACTION_META[material.action] || ACTION_META.download;
  const iconName = MATERIAL_ICONS[material.format] || "ri-file-line";

  let control = "";
  if (material.action === "stage") {
    control = `<button type="button" class="material-action" data-stage-jump>
      ${icon(action.icon)}<span>${action.label}</span>
     </button>`;
  } else if (material.action === "new-tab") {
    control = `<a class="material-action" href="${material.href}" target="_blank" rel="noopener">
      ${icon(action.icon)}<span>${action.label}</span>
     </a>`;
  } else {
    control = `<a class="material-action" href="${material.href}" download>
      ${icon(action.icon)}<span>${action.label}</span>
     </a>`;
  }

  return `
   <li class="material-row">
    <span class="material-icon">${icon(iconName)}</span>
    <span class="material-main">
     <span class="material-name">${material.name}</span>
     <span class="material-meta">${material.format} · ${material.size}</span>
    </span>
    ${control}
   </li>
  `;
}

function materialsSectionTemplate(item) {
  return `
   <section class="detail-section" aria-labelledby="materials-title">
    <div class="detail-section-head">
     <h2 id="materials-title" class="text-subhead font-semibold">项目材料</h2>
    </div>
    <ul class="material-list">
     ${item.materials.map(materialRowTemplate).join("")}
    </ul>
   </section>
  `;
}

function specTemplate(item) {
  const rows = [
    { label: "资金目标", value: `¥${formatWan(item.target)}` },
    { label: "单人限额", value: `¥${item.limit.toLocaleString("zh-CN")}` },
    { label: "支持人次", value: `${item.supporters} 人` },
    { label: "截止时间", value: item.deadline },
  ];

  return `
   <dl class="detail-spec">
    ${rows
      .map(
        (row) => `
     <div class="detail-spec-item">
      <dt>${row.label}</dt>
      <dd>${row.value}</dd>
     </div>
    `,
      )
      .join("")}
   </dl>
  `;
}

function supportCardTemplate(item) {
  const rate = Math.round(rateOf(item));
  const barWidth = Math.min(100, rateOf(item));
  const left = daysLeft(item);
  const closed = item.status === 2 || item.status === 3;

  return `
   <div class="support-card">
    <p class="support-eyebrow">项目进度</p>
    <div class="support-head">
     <div>
      <p class="support-label">意向认购金额</p>
      <p class="support-amount">¥${formatWan(item.current)}</p>
     </div>
     <p class="support-target">目标 ¥${formatWan(item.target)}</p>
    </div>
    <div class="support-progress"><span style="width:${barWidth}%"></span></div>
    <p class="support-rate">已完成 ${rate}%</p>
    <div class="support-facts">
     <div><span>${item.supporters}</span><em>支持人次</em></div>
     <div><span>${closed ? "已结束" : left}</span><em>${closed ? "众筹状态" : "剩余天数"}</em></div>
    </div>
    <button type="button" class="support-cta ${isSigned ? "is-signed" : ""}" id="support-button">
      ${icon(isSigned ? "ri-check-double-line" : "ri-hand-heart-line")}<span>${isSigned ? "已支持" : "参与支持"}</span>
    </button>
    ${
      isSigned
        ? `<p class="support-note"><a class="support-note-link" href="./contract.html?id=${item.id}&signed=1">查看已签署的《众筹项目意向认购协议》</a></p>`
        : `<p class="support-note">点击后进入合同签署页，确认认购金额并签署《众筹项目意向认购协议》。</p>`
    }
   </div>
  `;
}

function pageTemplate(item) {
  const status = statusMeta(item.status);

  return `
   <div id="top" class="relative min-h-screen">
    <div class="lg-ambient" aria-hidden="true"></div>
    ${headerTemplate({ active: "hall", hallHref: "./index.html#hall", homeHref: "./index.html" })}

    <div class="detail-crumb">
     <nav class="detail-crumb-inner mx-auto max-w-[1440px] px-4 md:px-10" aria-label="面包屑">
      <a class="crumb-link" href="./index.html#hall">项目大厅</a>
      ${icon("ri-arrow-right-s-line", "crumb-sep")}
      <span class="crumb-item">项目详情</span>
      ${icon("ri-arrow-right-s-line", "crumb-sep")}
      <span class="crumb-current" aria-current="page">${item.title}</span>
     </nav>
    </div>

    <main class="detail-page mx-auto max-w-[1440px] px-4 md:px-10">
     <div class="detail-layout">
      <div class="detail-main">
       <figure class="detail-media" data-media-type="${item.media[0].type}">
        <div class="detail-stage" id="detail-stage">${stageTemplate(item.media[0])}</div>
        ${thumbsTemplate(item)}
       </figure>

       <div class="detail-tags">
        <span class="detail-chip">${item.category}</span>
        <span class="detail-status" data-tone="${status.tone}">${status.label}</span>
       </div>

       <h1 class="detail-title text-section">${item.title}</h1>
       <p class="detail-desc">${item.description}</p>

       ${specTemplate(item)}
       ${materialsSectionTemplate(item)}
       ${relatedSectionTemplate(item)}
      </div>

      <aside class="detail-aside">
       ${supportCardTemplate(item)}
      </aside>
     </div>
    </main>

    ${footerTemplate({ hallHref: "./index.html#hall" })}
   </div>
  `;
}

app.innerHTML = pageTemplate(project);
document.title = `${project.title} · 双创众筹管理系统`;

bindNavState();
bindDemoLinks();

// 缩略图切换大图
function selectMedia(index) {
  const media = project.media[index];
  const stage = document.querySelector("#detail-stage");
  if (!media || !stage) return;

  stage.innerHTML = stageTemplate(media);

  const figure = stage.closest(".detail-media");
  if (figure) {
    figure.setAttribute("data-media-type", media.type);
    figure.removeAttribute("data-playing");
  }

  document.querySelectorAll("[data-media-index]").forEach((button) => {
    const active = Number(button.dataset.mediaIndex) === index;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

// 点击封面后才真正创建播放器
function playVideo(media) {
  const stage = document.querySelector("#detail-stage");
  const figure = stage?.closest(".detail-media");
  if (!stage || !figure) return;

  stage.innerHTML = `
   <video class="detail-media-el" controls autoplay playsinline poster="${media.poster}">
    <source src="${media.src}" type="video/mp4" />
   </video>
  `;
  figure.setAttribute("data-playing", "true");
}

app.addEventListener("click", (event) => {
  const thumb = event.target.closest("[data-media-index]");
  if (thumb) {
    selectMedia(Number(thumb.dataset.mediaIndex));
    return;
  }

  const stageJump = event.target.closest("[data-stage-jump]");
  if (stageJump) {
    const first = project.media[0];
    selectMedia(0);
    if (first && first.type === "video") playVideo(first);
    document.querySelector("#detail-stage")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const play = event.target.closest("[data-play]");
  if (play) {
    playVideo({ src: play.dataset.play, poster: play.dataset.poster });
    return;
  }

  const zoomable = event.target.closest("[data-zoom]");
  if (zoomable) {
    openLightbox(zoomable.getAttribute("src"), zoomable.getAttribute("alt"));
  }
});

// 「参与支持 / 已支持」都进入合同页；已签署时直接看签署后的合同
// 游客点「参与支持」需要先登录
document.querySelector("#support-button")?.addEventListener("click", () => {
  if (!isSigned && !isAuthed()) {
    showToast("登录后才能参与支持");
    openAccount("login");
    return;
  }

  window.location.href = `./contract.html?id=${project.id}${isSigned ? "&signed=1" : ""}`;
});

// 图片放大预览
const lightbox = document.createElement("div");
lightbox.className = "lightbox";
lightbox.hidden = true;
lightbox.innerHTML = `
 <button type="button" class="lightbox-close" aria-label="关闭">${icon("ri-close-line")}</button>
 <figure class="lightbox-figure">
  <img class="lightbox-image" alt="" />
  <figcaption class="lightbox-caption"></figcaption>
 </figure>
`;
document.body.appendChild(lightbox);

const lightboxImage = lightbox.querySelector(".lightbox-image");
const lightboxCaption = lightbox.querySelector(".lightbox-caption");

function closeLightbox() {
  lightbox.hidden = true;
  lightboxImage.removeAttribute("src");
}

function openLightbox(src, title) {
  lightboxImage.src = src;
  lightboxImage.alt = title || "";
  lightboxCaption.textContent = title || "";
  lightbox.hidden = false;
  lightbox.querySelector(".lightbox-close").focus();
}

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox || event.target.closest(".lightbox-close")) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !lightbox.hidden) closeLightbox();
});
