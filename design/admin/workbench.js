// 工作台：今天有哪些项目等我处理，平台整体是否健康
const root = document.querySelector("#admin-root");
const state = { range: "30", keyword: "", queue: [], sort: "desc", scrollTop: 0, startIndex: -1 };
// 等待超过该小时数即标红
const LATE_HOURS = 48;
const ROW_H = 63;
const HEAD_H = 34; // 吸顶表头高度
const VISIBLE_ROWS = 6;
let trendChart = null;

/* ---------------- 模板 ---------------- */

function kpiTemplate(item, index) {
  // 第一张卡「待审核项目」跟随真实队列，避免数字与列表对不上
  const live = index === 0;
  const value = live ? state.queue.length : item.value;
  const note = live ? `最久等待 ${maxWaitHours()} 小时` : item.note;

  return `
   <article class="a-kpi a-col-3">
    <p class="a-kpi__label">${item.label}${icon(item.icon)}</p>
    <p class="a-kpi__value"><span id="kpi-pending-value">${value}</span><small>${item.unit}</small></p>
    <p class="a-kpi__note ${item.tone === "warn" ? "is-warn" : ""}">
     ${item.tone === "warn" ? icon("ph-warning-circle") : ""}<span id="${live ? "kpi-pending-note" : `kpi-note-${index}`}">${note}</span>
    </p>
   </article>
  `;
}

function maxWaitHours() {
  return state.queue.reduce((max, item) => Math.max(max, item.waitHours), 0);
}

// 按提交时间排序：desc = 最新提交在前
function sortedQueue() {
  return [...state.queue].sort((a, b) =>
    state.sort === "desc" ? b.submittedAt.localeCompare(a.submittedAt) : a.submittedAt.localeCompare(b.submittedAt),
  );
}

function queueRowTemplate(item) {
  const late = item.waitHours > LATE_HOURS;
  return `
   <tr data-row="${item.id}">
    <td>
     <div class="a-subject">
      <span>
       <span class="a-subject__name">${item.title}</span>
       <span class="a-subject__meta">${item.category} · ${item.submitter} · 目标 ¥${item.target} 万</span>
      </span>
     </div>
    </td>
    <td class="is-muted is-nowrap">${item.submittedAt}</td>
    <td class="is-nowrap">
     <span class="a-wait ${late ? "is-late" : ""}">
      ${late ? icon("ph-warning-circle") : icon("ph-hourglass-medium")}${item.waitHours} 小时
     </span>
    </td>
    <td>
     <div class="a-row-actions">
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" data-approve="${item.id}">通过</button>
      <button type="button" class="a-btn a-btn--danger a-btn--sm" data-reject="${item.id}">驳回</button>
     </div>
    </td>
   </tr>
  `;
}

function queueBodyTemplate() {
  if (!state.queue.length) {
    return `
     <tr>
      <td colspan="4">
       <div class="a-empty">
        ${icon("ph-check-circle")}
        <p class="a-empty__title">队列已清空</p>
        <p class="a-empty__text">当前没有待审核项目，新提交的项目会出现在这里。</p>
        <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="reload-queue">重新加载队列</button>
       </div>
      </td>
     </tr>
    `;
  }

  // 只渲染可视窗口内的行，其余用等高占位行撑起滚动高度
  // 行从 thead 下方（HEAD_H）开始排，窗口起点据此换算，顶部不留空白
  const rows = sortedQueue();
  const start = Math.min(rows.length, Math.max(0, Math.floor((state.scrollTop - HEAD_H) / ROW_H)));
  const end = Math.min(rows.length, start + VISIBLE_ROWS);
  const visible = rows.slice(start, end);
  state.startIndex = start;

  const above = start > 0 ? `<tr class="a-spacer" style="height: ${start * ROW_H}px"><td colspan="4"></td></tr>` : "";
  const below =
    end < rows.length ? `<tr class="a-spacer" style="height: ${(rows.length - end) * ROW_H}px"><td colspan="4"></td></tr>` : "";

  return above + visible.map(queueRowTemplate).join("") + below;
}

function queueCardTemplate() {
  const count = state.queue.length;

  return `
   <section class="a-card a-card--bordered a-queue">
    <div class="a-queue__bar">
     <div>
      <h2 class="a-card__title">待审核队列</h2>
      <p class="a-card__meta">${count} 个项目等待处理 · 超过 ${LATE_HOURS} 小时的标红</p>
     </div>
     <div class="a-queue__bar-right">
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" id="sort-toggle" aria-live="polite">
       ${icon(state.sort === "desc" ? "ph-sort-descending" : "ph-sort-ascending")}
       按提交时间：${state.sort === "desc" ? "最新在前" : "最早在前"}
      </button>
      <a class="a-btn a-btn--ghost a-btn--sm" href="./review.html">进入审核列表${icon("ph-arrow-right")}</a>
     </div>
    </div>
    <div class="a-queue__scroll">
     <table class="a-table">
      <colgroup>
       <col />
       <col style="width: 152px" />
       <col style="width: 108px" />
       <col style="width: 136px" />
      </colgroup>
      <thead>
       <tr>
        <th>项目</th>
        <th>提交时间</th>
        <th>等待时长</th>
        <th>操作</th>
       </tr>
      </thead>
      <tbody id="queue-body">${queueBodyTemplate()}</tbody>
     </table>
    </div>
   </section>
  `;
}

function trendCardTemplate() {
  return `
   <section class="a-card a-card--bordered a-trend">
    <div class="a-card__head">
     <div>
      <h2 class="a-card__title">新增认购额</h2>
      <p class="a-card__meta">单位：万元</p>
     </div>
     <div class="a-segmented" id="range-switch" role="group" aria-label="时间范围">
      <button type="button" data-range="7" ${state.range === "7" ? 'class="is-active"' : ""}>7 天</button>
      <button type="button" data-range="30" ${state.range === "30" ? 'class="is-active"' : ""}>30 天</button>
      <button type="button" data-range="90" ${state.range === "90" ? 'class="is-active"' : ""}>90 天</button>
     </div>
    </div>
    <div class="a-trend__chart" id="trend-chart"></div>
    <div class="a-trend__legend">
     <span><i class="a-trend__dot"></i>本周期</span>
     <span><i class="a-trend__dot a-trend__dot--ghost"></i>上周期</span>
    </div>
   </section>
  `;
}

function activityCardTemplate() {
  const rows = ADMIN_ACTIVITY.map(
    (item) => `
     <div class="a-activity__row">
      <span class="a-activity__dot ${item.ok ? "a-activity__dot--ok" : "a-activity__dot--no"}">
       ${icon(item.ok ? "ph-check" : "ph-x")}
      </span>
      <div class="a-activity__main">
       <p class="a-activity__text"><b>${item.title}</b> · ${item.note}</p>
       <p class="a-activity__time">${item.time}</p>
      </div>
     </div>
    `,
  ).join("");

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">最近审核记录</h2>
     <span class="a-card__meta">近 24 小时</span>
    </div>
    <div class="a-activity">${rows}</div>
   </section>
  `;
}

function attentionCardTemplate() {
  // 第一条跟着队列实时算，避免「N 个项目超时」与列表对不上
  const lateCount = state.queue.filter((item) => item.waitHours > LATE_HOURS).length;
  const longest = [...state.queue].sort((a, b) => b.waitHours - a.waitHours)[0];
  const live = {
    tone: "warn",
    icon: "ph-clock-countdown",
    title: `${lateCount} 个项目已超 ${LATE_HOURS} 小时未审`,
    text: longest ? `最长 ${longest.waitHours} 小时：${longest.title}` : "当前没有积压项目",
    action: "去审核",
    tab: "review",
  };
  const items = [live, ...ADMIN_ATTENTION.slice(1)];

  const rows = items.map(
    (item) => `
     <div class="a-attention__item ${item.tone === "warn" ? "is-warn" : ""}">
      <span class="a-attention__icon">${icon(item.icon)}</span>
      <div class="a-attention__main">
       <p class="a-attention__title">${item.title}</p>
       <p class="a-attention__text">${item.text}</p>
       <button type="button" class="a-attention__link" data-nav="${item.tab}">
        ${item.action}${icon("ph-arrow-right")}
       </button>
      </div>
     </div>
    `,
  ).join("");

  return `
   <section class="a-card a-card--bordered">
    <div class="a-card__head">
     <h2 class="a-card__title">需要关注</h2>
     <span class="a-card__meta">${items.length} 项</span>
    </div>
    <div class="a-attention">${rows}</div>
   </section>
  `;
}

function pageTemplate() {
  return `
   ${sidebarTemplate("workbench")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: "工作台",
       trail: [{ label: "今日概览" }],
       actions: `
        <button type="button" class="a-btn a-btn--ghost" id="export-btn">${icon("ph-download-simple")}导出</button>
       `,
     })}

     <div class="a-grid">
      ${ADMIN_KPIS.map(kpiTemplate).join("")}
      <div class="a-stack a-col-8">
       ${queueCardTemplate()}
       ${activityCardTemplate()}
      </div>
      <div class="a-stack a-col-4">
       ${trendCardTemplate()}
       ${attentionCardTemplate()}
      </div>
     </div>
    </main>
   </div>
  `;
}

/* ---------------- 渲染 ---------------- */

function render() {
  root.innerHTML = pageTemplate();
  bindShellInteractions();
  bindWorkbench();
  renderTrend();
  // 容器宽度在布局完成后才稳定，补一次 resize 避免图表右侧被裁
  window.setTimeout(() => {
    if (trendChart) trendChart.resize();
  }, 80);
}

/* ---------------- 趋势图 ---------------- */

function renderTrend() {
  const host = document.querySelector("#trend-chart");
  if (!host) return;

  const data = ADMIN_TREND[state.range];

  if (typeof echarts === "undefined") {
    host.innerHTML = `
     <div class="a-empty">
      ${icon("ph-chart-line")}
      <p class="a-empty__text">图表组件未加载，本周期最新 ${data.current[data.current.length - 1]} 万元</p>
     </div>
    `;
    return;
  }

  // 每次整页重渲染都会换掉容器节点，旧实例必须重建，否则 canvas 已脱离文档
  if (!trendChart || typeof trendChart.isDisposed !== "function" || trendChart.isDisposed() || trendChart.getDom() !== host) {
    if (trendChart && !trendChart.isDisposed()) trendChart.dispose();
    host.innerHTML = ""; // 清掉可能残留的旧 canvas
    trendChart = echarts.init(host);
  } else {
    trendChart.resize();
  }

  trendChart.setOption({
    animationDuration: 420,
    grid: { top: 16, left: 4, right: 22, bottom: 4, containLabel: true },
    tooltip: {
      trigger: "axis",
      backgroundColor: "#1f2530",
      borderWidth: 0,
      textStyle: { color: "#fff", fontSize: 12 },
      formatter: (items) =>
        `${items[0].name}<br/>本周期 ${items[0].value} 万<br/>上周期 ${items[1] ? items[1].value : "—"} 万`,
    },
    xAxis: {
      type: "category",
      data: data.labels,
      boundaryGap: false,
      axisLine: { lineStyle: { color: "#e5e7e8" } },
      axisTick: { show: false },
      axisLabel: { color: "#959fa3", fontSize: 11, hideOverlap: true, showMaxLabel: true, margin: 10 },
      axisPointer: { lineStyle: { color: "#c9ced2" } },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: "#f1f2f3" } },
      axisLabel: { color: "#959fa3", fontSize: 11, formatter: "{value}" },
    },
    series: [
      {
        name: "上周期",
        type: "line",
        smooth: true,
        symbol: "none",
        lineStyle: { color: "#b0b7ba", width: 1.5, type: "dashed" },
        data: data.previous,
      },
      {
        name: "本周期",
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 6,
        showSymbol: state.range === "7",
        lineStyle: { color: "#0e5fd9", width: 2 },
        itemStyle: { color: "#0e5fd9" },
        areaStyle: { color: "rgba(14, 95, 217, 0.10)" },
        data: data.current,
      },
    ],
  });
}
/* ---------------- 交互 ---------------- */

function setRange(range) {
  state.range = range;
  document.querySelectorAll("#range-switch button").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.range === range);
  });

  const host = document.querySelector("#trend-chart");
  if (host) {
    host.innerHTML = '<div class="a-skeleton" style="width: 100%; height: 180px; margin-top: 12px"></div>';
    window.setTimeout(() => {
      host.innerHTML = "";
      if (trendChart && !trendChart.isDisposed()) {
        trendChart.dispose();
        trendChart = null;
      }
      renderTrend();
    }, 180);
    return;
  }

  renderTrend();
}

function syncSortButton() {
  const btn = document.querySelector("#sort-toggle");
  if (!btn) return;
  btn.innerHTML = `${icon(state.sort === "desc" ? "ph-sort-descending" : "ph-sort-ascending")}按提交时间：${
    state.sort === "desc" ? "最新在前" : "最早在前"
  }`;
}

function updateQueue() {
  const body = document.querySelector("#queue-body");
  if (body) body.innerHTML = queueBodyTemplate();

  const count = document.querySelector(".a-queue .a-card__meta");
  if (count) count.textContent = `${state.queue.length} 个项目等待处理 · 超过 ${LATE_HOURS} 小时的标红`;

  const badge = document.querySelector(".a-nav__badge");
  if (badge) {
    if (state.queue.length) badge.textContent = state.queue.length;
    else badge.remove();
  }

  const kpiValue = document.querySelector("#kpi-pending-value");
  if (kpiValue) kpiValue.textContent = state.queue.length;

  const kpiNote = document.querySelector("#kpi-pending-note");
  if (kpiNote) {
    const max = maxWaitHours();
    kpiNote.textContent = max ? `最久等待 ${max} 小时` : "队列已清空";
  }

  syncSortButton();
}

// 通过前二次确认：避免在工作台误点直接放行项目
function openApproveModal(id) {
  const item = state.queue.find((row) => row.id === id);
  if (!item) return;

  let modal = document.querySelector("#approve-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "approve-modal";
    modal.className = "a-modal";
    modal.hidden = true;
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
   <div class="a-modal__overlay" data-close></div>
   <div class="a-modal__card" role="dialog" aria-modal="true" aria-labelledby="approve-title">
    <h2 class="a-modal__title" id="approve-title">确认通过审核</h2>
    <p class="a-modal__text">《${item.title}》通过后立即进入众筹中，用户可在项目大厅看到并参与认购。</p>
    <div class="a-modal__actions">
     <button type="button" class="a-btn a-btn--ghost" data-close>取消</button>
     <button type="button" class="a-btn a-btn--primary" id="approve-confirm">确认通过</button>
    </div>
   </div>
  `;

  modal.hidden = false;
  modal.querySelector("#approve-confirm").focus();

  modal.onclick = (event) => {
    if (event.target.closest("[data-close]")) {
      modal.hidden = true;
      return;
    }
    if (event.target.closest("#approve-confirm")) {
      modal.hidden = true;
      approveIDs([id]);
    }
  };
}

function approveIDs(ids) {
  const titles = state.queue.filter((item) => ids.includes(item.id)).map((item) => item.title);
  state.queue = state.queue.filter((item) => !ids.includes(item.id));
  updateQueue();

  const msg = ids.length > 1 ? `已通过 ${ids.length} 个项目` : `已通过：${titles[0]}`;
  adminToast(`${msg}，已通知发起人`, "success");
}

function openRejectModal(id) {
  const item = state.queue.find((row) => row.id === id);
  if (!item) return;

  let modal = document.querySelector("#reject-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "reject-modal";
    modal.className = "a-modal";
    modal.hidden = true;
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
   <div class="a-modal__overlay" data-close></div>
   <div class="a-modal__card" role="dialog" aria-modal="true" aria-labelledby="reject-title">
    <h2 class="a-modal__title" id="reject-title">驳回项目</h2>
    <p class="a-modal__text">驳回后发起人会收到通知，可修改材料后重新提交。</p>
    <div class="a-field">
     <label class="a-field__label" for="reject-reason">驳回原因</label>
     <textarea class="a-textarea" id="reject-reason" placeholder="例如：缺少商业计划书，资金用途说明不清"></textarea>
     <span class="a-field__hint">建议写明需要补充的材料，便于发起人一次改到位。</span>
    </div>
    <div class="a-modal__actions">
     <button type="button" class="a-btn a-btn--ghost" data-close>取消</button>
     <button type="button" class="a-btn a-btn--primary" id="reject-submit">确认驳回</button>
    </div>
   </div>
  `;

  modal.hidden = false;
  modal.querySelector("#reject-reason").focus();
  modal.dataset.target = String(id);

  modal.onclick = (event) => {
    if (event.target.closest("[data-close]")) {
      modal.hidden = true;
      return;
    }
    if (event.target.closest("#reject-submit")) {
      const reason = modal.querySelector("#reject-reason").value.trim();
      if (!reason) {
        adminToast("请填写驳回原因", "danger");
        return;
      }
      const targetId = Number(modal.dataset.target);
      const target = state.queue.find((row) => row.id === targetId);
      state.queue = state.queue.filter((row) => row.id !== targetId);
      modal.hidden = true;
      updateQueue();
      adminToast(`已驳回：${target ? target.title : ""}`, "danger");
    }
  };
}

function bindWorkbench() {
  document.querySelectorAll("#range-switch button").forEach((btn) => {
    btn.addEventListener("click", () => setRange(btn.dataset.range));
  });

  document.querySelector("#export-btn")?.addEventListener("click", () => {
    adminToast("已生成今日运营数据（演示）", "success");
  });

  document.querySelector("#queue-body")?.addEventListener("click", (event) => {
    const approve = event.target.closest("[data-approve]");
    if (approve) {
      openApproveModal(Number(approve.dataset.approve));
      return;
    }
    const reject = event.target.closest("[data-reject]");
    if (reject) {
      openRejectModal(Number(reject.dataset.reject));
      return;
    }

    // 点行内其余位置进入审核详情
    const row = event.target.closest("tr[data-row]");
    if (row) window.location.href = `./review-detail.html?id=${row.dataset.row}`;
  });

  document.querySelector("#sort-toggle")?.addEventListener("click", () => {
    state.sort = state.sort === "desc" ? "asc" : "desc";
    state.scrollTop = 0;
    syncSortButton();
    const scroll = document.querySelector(".a-queue__scroll");
    if (scroll) scroll.scrollTop = 0;
    updateQueue();
    adminToast(state.sort === "desc" ? "已按提交时间从新到旧排列" : "已按提交时间从旧到新排列", "info");
  });

  // 只渲染窗口内的行：滚动时按位置重画，滚动条长度由占位行撑起
  const scrollBox = document.querySelector(".a-queue__scroll");
  if (scrollBox) {
    let raf = 0;
    scrollBox.addEventListener("scroll", () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        state.scrollTop = scrollBox.scrollTop;
        const holder = document.querySelector("#queue-body");
        if (!holder || !state.queue.length) return;

        // 只有跨过一整行才需要重画，行内滚动不触碰 DOM
        const nextStart = Math.min(
          state.queue.length,
          Math.max(0, Math.floor((state.scrollTop - HEAD_H) / ROW_H)),
        );
        if (nextStart === state.startIndex) return;

        const keep = scrollBox.scrollTop;
        holder.innerHTML = queueBodyTemplate();
        scrollBox.scrollTop = keep;
      });
    });
  }

  document.querySelector("#reload-queue")?.addEventListener("click", () => {
    const body = document.querySelector("#queue-body");
    if (body) {
      body.innerHTML = Array.from(
        { length: 4 },
        () => '<tr><td colspan="4"><div class="a-skeleton" style="width: 100%; height: 34px"></div></td></tr>',
      ).join("");
    }

    window.setTimeout(() => {
      state.queue = ADMIN_QUEUE.map((item) => ({ ...item }));
      state.scrollTop = 0;
      const scroll = document.querySelector(".a-queue__scroll");
      if (scroll) scroll.scrollTop = 0;
      updateQueue();
      adminToast("已重新加载待审核队列", "info");
    }, 420);
  });

  document.querySelector("#admin-search")?.addEventListener("input", (event) => {
    const keyword = event.target.value.trim();
    if (!keyword) {
      state.queue = ADMIN_QUEUE.filter((item) =>
        state.queue.some((row) => row.id === item.id) || !state.handled?.has(item.id),
      );
      updateQueue();
      return;
    }
    const pool = ADMIN_QUEUE.filter(
      (item) =>
        item.title.includes(keyword) || item.submitter.includes(keyword) || item.category.includes(keyword),
    );
    state.queue = pool;
    updateQueue();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    document.querySelector("#approve-modal")?.setAttribute("hidden", "");
    document.querySelector("#reject-modal")?.setAttribute("hidden", "");
  });

  window.addEventListener("resize", () => {
    if (trendChart) trendChart.resize();
  });
}

/* ---------------- 启动 ---------------- */

state.queue = ADMIN_QUEUE.map((item) => ({ ...item }));

mountWithSkeleton(
  { active: "workbench", title: "工作台", trail: [{ label: "今日概览" }], variant: "dashboard" },
  render,
);
