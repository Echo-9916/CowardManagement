const app = document.querySelector("#app");

// 统计口径：四个维度筛选 + 聚合，全部由项目数据现算
// 对应技能要求：按产品分类、时间段、众筹额度、成功率分类统计，图表用 ECharts
const today = (() => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
})();

const PERIODS = [
  { key: "all", label: "全部时间", days: 0 },
  { key: "30", label: "近 30 天", days: 30 },
  { key: "90", label: "近 90 天", days: 90 },
  { key: "180", label: "近半年", days: 180 },
];

const SCALES = [
  { key: "all", label: "全部额度", test: () => true },
  { key: "s", label: "10 万以内", test: (value) => value <= 100000 },
  { key: "m", label: "10–30 万", test: (value) => value > 100000 && value <= 300000 },
  { key: "l", label: "30–50 万", test: (value) => value > 300000 && value < 500000 },
  { key: "xl", label: "50 万及以上", test: (value) => value >= 500000 },
];

const RATES = [
  { key: "all", label: "全部成功率", test: () => true },
  { key: "low", label: "未达 50%", test: (rate) => rate < 50 },
  { key: "mid", label: "50%–99%", test: (rate) => rate >= 50 && rate < 100 },
  { key: "done", label: "已达成", test: (rate) => rate >= 100 },
];

const CATEGORY_COLORS = {
  科技: "#0b6be1",
  公益: "#4b9bf5",
  美食: "#e0a13a",
  家电: "#8a6ff0",
  文化: "#2fa59a",
  其他: "#6f7c8f",
};

const filters = { category: "全部", period: "all", scale: "all", rate: "all" };
const TOP_N = 5;

let sortMode = "amount";

function matchPeriod(project) {
  const period = PERIODS.find((item) => item.key === filters.period);
  if (!period || period.days === 0) return true;
  const created = new Date(`${project.createTime}T00:00:00+08:00`).getTime();
  return today - created <= period.days * 86400000;
}

function filteredProjects() {
  const scale = SCALES.find((item) => item.key === filters.scale) || SCALES[0];
  const rate = RATES.find((item) => item.key === filters.rate) || RATES[0];

  return projects.filter(
    (project) =>
      (filters.category === "全部" || project.category === filters.category) &&
      matchPeriod(project) &&
      scale.test(project.target) &&
      rate.test(rateOf(project)),
  );
}

function aggregate(list) {
  const total = list.reduce((sum, project) => sum + project.current, 0);
  const supporters = list.reduce((sum, project) => sum + project.supporters, 0);
  const live = list.filter((project) => project.status === 1).length;
  const finished = list.filter((project) => project.status === 2 || project.status === 3).length;
  const success = list.filter((project) => project.status === 2).length;

  return {
    total,
    supporters,
    live,
    count: list.length,
    rate: finished ? Math.round((success / finished) * 100) : 0,
  };
}

function categoryCounts(list) {
  const map = new Map();

  list.forEach((project) => {
    const row = map.get(project.category) || { name: project.category, count: 0, current: 0 };
    row.count += 1;
    row.current += project.current;
    map.set(project.category, row);
  });

  return [...map.values()].sort((a, b) => b.count - a.count);
}

// 下拉筛选：与项目大厅共用同一套视觉（lg-lens 药丸按钮 + 玻璃面板）
const FILTER_DEFS = [
  {
    key: "category",
    label: "分类",
    options: ["全部", ...categories].map((name) => ({ value: name, label: name })),
  },
  { key: "period", label: "时间段", options: PERIODS.map((item) => ({ value: item.key, label: item.label })) },
  { key: "scale", label: "众筹额度", options: SCALES.map((item) => ({ value: item.key, label: item.label })) },
  { key: "rate", label: "成功率", options: RATES.map((item) => ({ value: item.key, label: item.label })) },
];

let openFilter = null;

function filterDropdownTemplate(def) {
  const selected = def.options.find((option) => option.value === filters[def.key]) || def.options[0];
  const isOpen = openFilter === def.key;

  const buttonClass = isOpen
    ? "border-primary-300 bg-background-50/85"
    : "hover:bg-background-50/70";

  const menu = isOpen
    ? `
     <div role="listbox" class="lg-glass-strong anim-drop absolute left-0 top-[calc(100%+6px)] z-40 w-max min-w-full overflow-hidden rounded-md p-1">
      ${def.options
        .map((option) => {
          const active = option.value === filters[def.key];
          return `
       <button
        type="button"
        role="option"
        aria-selected="${active}"
        data-filter-option="${def.key}"
        data-filter-value="${option.value}"
        class="flex w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-sm px-3 py-2 text-body transition-colors duration-200 ${
          active
            ? "bg-background-200/70 font-medium text-foreground-950"
            : "text-foreground-700 hover:bg-background-100/80"
        }"
       >
        ${option.label}
        ${icon("ri-check-line", `text-body text-primary-500 ${active ? "" : "invisible"}`)}
       </button>
      `;
        })
        .join("")}
     </div>
    `
    : "";

  return `
   <div class="relative min-w-0" data-filter-container="${def.key}">
    <button
     type="button"
     aria-haspopup="listbox"
     aria-expanded="${isOpen}"
     data-filter-toggle="${def.key}"
     class="lg-lens flex w-full cursor-pointer items-center justify-between gap-2 rounded-pill px-4 py-2.5 text-left transition-colors duration-300 ${buttonClass}"
    >
     <span class="flex min-w-0 items-baseline gap-1.5">
      <span class="whitespace-nowrap text-caption text-foreground-500">${def.label}</span>
      <span class="truncate text-body font-medium text-foreground-950">${selected.label}</span>
     </span>
     ${icon(
       "ri-arrow-down-s-line",
       `shrink-0 text-body text-foreground-500 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`,
     )}
    </button>
    ${menu}
   </div>
  `;
}

function filterBarTemplate() {
  return `
   <div class="st-filters">
    ${FILTER_DEFS.map(filterDropdownTemplate).join("")}
    <button type="button" class="st-reset" id="st-reset">重置筛选</button>
   </div>
  `;
}

function refreshFilters() {
  const host = document.querySelector("#st-filters");
  if (host) host.innerHTML = filterBarTemplate();
}

function kpiTemplate(list) {
  const data = aggregate(list);
  const average = data.supporters ? Math.round(data.total / data.supporters) : 0;
  const items = [
    { label: "累计意向认购", value: `¥${formatWan(data.total)}`, icon: "ri-wallet-3-line" },
    { label: "参与支持人次", value: data.supporters.toLocaleString("zh-CN"), icon: "ri-user-heart-line" },
    {
      label: "平均单笔支持",
      value: `¥${average.toLocaleString("zh-CN")}`,
      icon: "ri-hand-coin-line",
      hint: "累计金额 ÷ 支持人次",
    },
    {
      label: "项目成功率",
      value: `${data.rate}%`,
      icon: "ri-pie-chart-line",
      hint: "已结束项目中达标的比例",
    },
  ];

  return items
    .map(
      (item) => `
   <div class="st-kpi">
    <span class="st-kpi-icon">${icon(item.icon)}</span>
    <span class="st-kpi-value">${item.value}</span>
    <span class="st-kpi-label">${item.label}</span>
    ${item.hint ? `<span class="st-kpi-hint">${item.hint}</span>` : ""}
   </div>
  `,
    )
    .join("");
}

function rankingHint(list) {
  const base =
    list.length > TOP_N
      ? `共 ${list.length} 个项目，按当前排序展示前 ${TOP_N} 个`
      : `共 ${list.length} 个项目`;
  return sortMode === "deadline" ? `${base} · 仅含仍在募集且尚未截止的项目` : base;
}

function rankingRows(list) {
  let rows = [...list];

  if (sortMode === "deadline") {
    // 即将截止：只保留仍在募集中、且还没到截止时间的项目
    rows = rows.filter((project) => project.status === 1 && daysLeft(project) > 0);
    rows.sort((a, b) => a.deadline.localeCompare(b.deadline));
  } else if (sortMode === "rate") {
    rows.sort((a, b) => rateOf(b) - rateOf(a));
  } else {
    rows.sort((a, b) => b.current - a.current);
  }

  return rows.slice(0, TOP_N);
}

function rankingTemplate(list) {
  const rows = rankingRows(list);

  if (!rows.length) {
    const hint =
      sortMode === "deadline"
        ? "当前没有仍在募集且尚未截止的项目"
        : "当前筛选条件下没有项目，换个组合试试";
    return `
   <tr>
    <td colspan="6" class="st-empty">${hint}</td>
   </tr>
  `;
  }

  return rows
    .map(
      (project, index) => `
   <tr>
    <td class="st-rank-index">${String(index + 1).padStart(2, "0")}</td>
    <td class="st-rank-project">
     <span class="st-rank-thumb"><img src="${project.coverage}" alt="" loading="lazy" /></span>
     <span class="st-rank-text">
      <a class="st-rank-title" href="./project.html?id=${project.id}">${project.title}</a>
      <span class="st-rank-category">${project.category} · ${statusMeta(project.status).label}</span>
     </span>
    </td>
    <td class="st-rank-num">¥ ${project.current.toLocaleString("zh-CN")}<em class="st-rank-goal">目标 ¥${formatWan(project.target)}</em></td>
    <td class="st-rank-rate">
     <span class="st-rank-rate-value">${Math.round(rateOf(project))}%</span>
     <span class="st-rank-rate-track"><em style="width: ${Math.min(100, rateOf(project))}%"></em></span>
    </td>
    <td class="st-rank-side">${deadlineLabel(project)}</td>
    <td class="st-rank-side st-num">¥ ${project.limit.toLocaleString("zh-CN")}</td>
   </tr>
  `,
    )
    .join("");
}

function bodyTemplate(list) {
  const empty = list.length === 0;

  return `
   <div class="st-kpis">${kpiTemplate(list)}</div>

   <div class="st-grid">
    <section class="st-card">
     <div class="st-card-head">
      <div>
       <h2 class="st-card-title">规模 × 完成率</h2>
       <p class="st-card-sub">横轴目标金额（万）、纵轴完成率，气泡越大意向认购越多</p>
      </div>
      <span class="st-card-tag">共 ${list.length} 个项目</span>
     </div>
     ${empty ? `<p class="st-empty-block">当前条件下没有数据</p>` : `<div class="st-chart" id="st-bubble"></div>`}
    </section>

    <section class="st-card">
     <div class="st-card-head">
      <div>
       <h2 class="st-card-title">分类项目数</h2>
       <p class="st-card-sub">扇形越大，该分类的项目越多</p>
      </div>
     </div>
     ${empty ? `<p class="st-empty-block">当前条件下没有数据</p>` : `<div class="st-chart" id="st-rose"></div>`}
    </section>
   </div>

   <section class="st-card">
    <div class="st-card-head">
     <div>
      <h2 class="st-card-title">项目排行</h2>
      <p class="st-card-sub">${rankingHint(list)}</p>
     </div>
     <div class="st-sort" role="group" aria-label="排序方式">
      <button type="button" class="st-sort-btn ${sortMode === "amount" ? "is-active" : ""}" data-sort="amount">按意向认购金额</button>
      <button type="button" class="st-sort-btn ${sortMode === "rate" ? "is-active" : ""}" data-sort="rate">按完成率</button>
      <button type="button" class="st-sort-btn ${sortMode === "deadline" ? "is-active" : ""}" data-sort="deadline">即将截止</button>
     </div>
    </div>
    <table class="st-table">
     <thead>
      <tr>
       <th class="st-rank-index">#</th>
       <th>项目</th>
       <th class="st-num">意向认购 / 目标</th>
       <th>完成率</th>
       <th>剩余</th>
       <th class="st-num">单人限额</th>
      </tr>
     </thead>
     <tbody>${rankingTemplate(list)}</tbody>
    </table>
   </section>
  `;
}

function pageTemplate() {
  return `
   <div id="top" class="relative min-h-screen">
    <div class="lg-ambient" aria-hidden="true"></div>
    ${headerTemplate({ active: "stats", hallHref: "./index.html#hall", homeHref: "./index.html" })}

    <main class="st-page mx-auto max-w-[1440px] px-4 md:px-10">
     <header class="st-head">
      <h1 class="st-title">融资统计</h1>
      <p class="st-sub">按分类、时间段、众筹额度与成功率组合筛选，图表随结果联动。</p>
     </header>

     <div id="st-filters">${filterBarTemplate()}</div>

     <div class="st-body" id="st-body"></div>
    </main>

    ${footerTemplate({ hallHref: "./index.html#hall" })}
   </div>
  `;
}

app.innerHTML = pageTemplate();
bindNavState();

let bubbleChart = null;
let roseChart = null;

// ECharts 不可用时的降级：用轻量的条状列表展示同样的数据
function fallbackBars(host, rows, format) {
  if (!host) return;
  const max = Math.max(...rows.map((row) => row.value), 1);
  host.classList.add("st-chart-fallback");
  host.innerHTML = rows
    .map(
      (row) => `
   <div class="st-fb-row">
    <span class="st-fb-name">${row.name}</span>
    <span class="st-fb-value">${format(row.value)}</span>
    <span class="st-fb-track"><em style="width: ${Math.max(3, (row.value / max) * 100)}%"></em></span>
   </div>
  `,
    )
    .join("");
}

function shortTitle(title) {
  return title.length > 9 ? `${title.slice(0, 9)}…` : title;
}

function initCharts(list) {
  const bubbleHost = document.querySelector("#st-bubble");
  const roseHost = document.querySelector("#st-rose");
  if (!bubbleHost || !roseHost) return;

  if (typeof echarts === "undefined") {
    fallbackBars(
      bubbleHost,
      list.map((project) => ({ name: project.title, value: project.current })),
      (value) => formatWan(value),
    );
    fallbackBars(
      roseHost,
      categoryCounts(list).map((row) => ({ name: row.name, value: row.count })),
      (value) => value + " 个",
    );
    return;
  }

  // 规模 × 完成率：一个项目一个气泡，颜色区分分类
  bubbleChart = echarts.init(bubbleHost);
  bubbleChart.setOption({
    grid: { top: 32, left: 8, right: 56, bottom: 28, containLabel: true },
    tooltip: {
      trigger: "item",
      formatter: (item) => {
        const project = item.data.project;
        return `${project.title}<br/>目标 ¥${formatWan(project.target)} · 意向认购 ¥${formatWan(project.current)}<br/>完成率 ${Math.round(rateOf(project))}% · ${project.category}`;
      },
    },
    xAxis: {
      type: "value",
      name: "目标金额 / 万元",
      nameTextStyle: { color: "#8b8c94", fontSize: 12 },
      nameLocation: "middle",
      nameGap: 30,
      min: 0,
      splitLine: { lineStyle: { color: "#f0f1f3" } },
      axisLabel: { color: "#8b8c94", fontSize: 12 },
    },
    yAxis: {
      type: "value",
      name: "完成率",
      min: 0,
      max: (value) => Math.max(120, Math.ceil(value.max / 20) * 20),
      nameTextStyle: { color: "#8b8c94", fontSize: 12 },
      splitLine: { lineStyle: { color: "#f0f1f3" } },
      axisLabel: { color: "#8b8c94", fontSize: 12, formatter: "{value}%" },
    },
    series: [
      {
        type: "scatter",
        emphasis: { scale: 1.12 },
        labelLayout: { hideOverlap: true },
        label: {
          show: true,
          position: "top",
          distance: 10,
          formatter: (item) => shortTitle(item.data.project.title),
          color: "#2a2b31",
          fontSize: 12,
          backgroundColor: "rgba(255, 255, 255, 0.9)",
          padding: [2, 6],
          borderRadius: 4,
        },
        data: list.map((project) => ({
          value: [Math.round(project.target / 10000), Math.round(rateOf(project))],
          symbolSize: 16 + Math.sqrt(project.current / 10000) * 7,
          itemStyle: {
            color: CATEGORY_COLORS[project.category] || "#0b6be1",
            opacity: 0.78,
            borderColor: "#ffffff",
            borderWidth: 2,
          },
          project,
        })),
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { color: "#b6b9c2", type: "dashed", width: 1 },
          label: { formatter: "达成线 100%", color: "#8b8c94", fontSize: 12, position: "insideStartTop" },
          data: [{ yAxis: 100 }],
        },
      },
    ],
  });

  // 分类项目数：玫瑰图，面积一眼可比
  roseChart = echarts.init(roseHost);
  roseChart.setOption({
    color: categoryCounts(list).map((row) => CATEGORY_COLORS[row.name] || "#0b6be1"),
    tooltip: {
      trigger: "item",
      formatter: (item) => `${item.name}<br/>${item.value} 个项目（${item.percent}%）`,
    },
    legend: {
      bottom: 0,
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: "#55565e", fontSize: 12 },
    },
    series: [
      {
        type: "pie",
        roseType: "radius",
        radius: ["26%", "68%"],
        center: ["50%", "44%"],
        itemStyle: { borderRadius: 6, borderColor: "#ffffff", borderWidth: 2 },
        label: { formatter: "{b}\n{c} 个", color: "#1c1d22", fontSize: 12, lineHeight: 16 },
        labelLine: { length: 8, length2: 6 },
        data: categoryCounts(list).map((row) => ({ name: row.name, value: row.count })),
      },
    ],
  });
}

function disposeCharts() {
  if (bubbleChart) {
    bubbleChart.dispose();
    bubbleChart = null;
  }
  if (roseChart) {
    roseChart.dispose();
    roseChart = null;
  }
}

function renderBody() {
  const host = document.querySelector("#st-body");
  if (!host) return;

  disposeCharts();
  const list = filteredProjects();
  host.innerHTML = bodyTemplate(list);

  try {
    initCharts(list);
  } catch (error) {
    // 图表异常时退回条状列表，页面不留空
    console.warn("图表渲染失败，已降级", error);
    fallbackBars(
      document.querySelector("#st-bubble"),
      list.map((project) => ({ name: project.title, value: project.current })),
      (value) => formatWan(value),
    );
    fallbackBars(
      document.querySelector("#st-rose"),
      categoryCounts(list).map((row) => ({ name: row.name, value: row.count })),
      (value) => value + " 个",
    );
  }
}

renderBody();

app.addEventListener("click", (event) => {
  // 展开 / 收起下拉
  const toggle = event.target.closest("[data-filter-toggle]");
  if (toggle) {
    openFilter = openFilter === toggle.dataset.filterToggle ? null : toggle.dataset.filterToggle;
    refreshFilters();
    return;
  }

  // 选择某一项
  const option = event.target.closest("[data-filter-option]");
  if (option) {
    filters[option.dataset.filterOption] = option.dataset.filterValue;
    openFilter = null;
    refreshFilters();
    renderBody();
    return;
  }

  if (event.target.closest("#st-reset")) {
    Object.assign(filters, { category: "全部", period: "all", scale: "all", rate: "all" });
    openFilter = null;
    refreshFilters();
    renderBody();
    return;
  }

  const sort = event.target.closest("[data-sort]");
  if (sort) {
    sortMode = sort.dataset.sort;
    renderBody();
    return;
  }

  // 点到别处收起下拉
  if (openFilter && !event.target.closest("[data-filter-container]")) {
    openFilter = null;
    refreshFilters();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !openFilter) return;
  openFilter = null;
  refreshFilters();
});

window.addEventListener("resize", () => {
  if (bubbleChart) bubbleChart.resize();
  if (roseChart) roseChart.resize();
});
