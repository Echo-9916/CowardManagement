// 平台统计：核心指标 → 趋势 → 分类 / 状态 / 融资分布
// 口径说明：金额均为「意向认购金额」，系统为线下资金交割，不代表平台实际到账
const root = document.querySelector("#admin-root");

const RANGE_MONTHS = { "6": 6, "12": 12 };
const state = { range: "6" };

const STATUS_COLORS = {
  0: "#c98a00", // 审核中
  1: "#005ce8", // 众筹中
  2: "#0faf62", // 筹款成功
  3: "#959fa3", // 筹款失败
  4: "#e84646", // 已驳回
};

const TARGET_BUCKETS = [
  { label: "10 万以下", test: (t) => t < 10 },
  { label: "10-20 万", test: (t) => t >= 10 && t < 20 },
  { label: "20-30 万", test: (t) => t >= 20 && t < 30 },
  { label: "30-50 万", test: (t) => t >= 30 && t < 50 },
  { label: "50 万以上", test: (t) => t >= 50 },
];

const RATE_BUCKETS = [
  { label: "20% 以下", test: (r) => r < 20 },
  { label: "20-40%", test: (r) => r >= 20 && r < 40 },
  { label: "40-60%", test: (r) => r >= 40 && r < 60 },
  { label: "60-80%", test: (r) => r >= 60 && r < 80 },
  { label: "80-100%", test: (r) => r >= 80 && r < 100 },
  { label: "100% 及以上", test: (r) => r >= 100 },
];

let charts = [];

/* 数据 ───────────────────────────────────────────────── */
function pad2(n) {
  return String(n).padStart(2, "0");
}

// 最近 N 个月的月份键与显示名
function recentMonths(months) {
  const list = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    list.push({
      key: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`,
      label: `${d.getMonth() + 1} 月`,
      year: d.getFullYear(),
    });
  }
  return list;
}

function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

function scopedProjects() {
  const keys = new Set(recentMonths(RANGE_MONTHS[state.range]).map((m) => m.key));
  return ADMIN_PROJECTS.filter((item) => keys.has(monthKey(item.createdAt)));
}

function sum(list, pick) {
  return list.reduce((total, item) => total + pick(item), 0);
}

function rateOf(item) {
  return item.target ? (item.raised / item.target) * 100 : 0;
}

function statsSummary(list) {
  const ended = list.filter((item) => item.status === 2 || item.status === 3);
  const success = list.filter((item) => item.status === 2).length;
  const failed = list.filter((item) => item.status === 3).length;

  return {
    total: list.length,
    target: sum(list, (item) => item.target),
    raised: sum(list, (item) => item.raised),
    ended: ended.length,
    success,
    failed,
    successRate: ended.length ? Math.round((success / ended.length) * 100) : 0,
  };
}

/* 模板 ───────────────────────────────────────────────── */
function kpiTemplate(summary) {
  const cards = [
    {
      label: "项目总数",
      value: String(summary.total),
      unit: "个",
      note: `统计范围内发布的项目`,
      icon: "ph-folder-open",
      tone: "neutral",
    },
    {
      label: "累计目标融资金额",
      value: `¥${summary.target.toFixed(1)}`,
      unit: "万",
      note: "所有项目目标金额之和",
      icon: "ph-target",
      tone: "neutral",
    },
    {
      label: "累计意向认购金额",
      value: `¥${summary.raised.toFixed(1)}`,
      unit: "万",
      note: "线下交割，不代表实际到账",
      icon: "ph-hand-coins",
      tone: "neutral",
    },
    {
      label: "项目成功率",
      value: `${summary.successRate}`,
      unit: "%",
      note: `已结束 ${summary.ended} 个：成功 ${summary.success} · 失败 ${summary.failed}`,
      icon: "ph-seal-check",
      tone: "neutral",
    },
  ];

  return cards
    .map(
      (item) => `
   <article class="a-kpi a-col-3">
    <p class="a-kpi__label">${item.label}${icon(item.icon)}</p>
    <p class="a-kpi__value">${item.value}<small>${item.unit}</small></p>
    <p class="a-kpi__note">${item.note}</p>
   </article>
  `,
    )
    .join("");
}

function pageTemplate() {
  const summary = statsSummary(scopedProjects());
  const months = RANGE_MONTHS[state.range];

  return `
   ${sidebarTemplate("stats")}

   <div class="a-main">
    ${topnavTemplate()}

    <main class="a-content">
     ${pageheadTemplate({
       title: "平台统计",
       trail: [{ label: "数据概览" }],
       actions: `
        <div class="a-segmented" id="range-switch" role="group" aria-label="统计范围">
         <button type="button" data-range="6" ${state.range === "6" ? 'class="is-active"' : ""}>近 6 个月</button>
         <button type="button" data-range="12" ${state.range === "12" ? 'class="is-active"' : ""}>近 12 个月</button>
        </div>
       `,
     })}

     <div class="a-grid" id="kpi-row">${kpiTemplate(summary)}</div>

     <div class="a-grid a-section-gap">
      <section class="a-card a-card--bordered a-col-8">
       <div class="a-card__head">
        <div>
         <h2 class="a-card__title">项目发布与意向认购趋势</h2>
         <p class="a-card__meta">按项目发布月份归集 · 近 ${months} 个月</p>
        </div>
       </div>
       <div class="a-chart" id="chart-trend"></div>
      </section>

      <section class="a-card a-card--bordered a-col-4">
       <div class="a-card__head">
        <div>
         <h2 class="a-card__title">项目状态分布</h2>
         <p class="a-card__meta">共 ${summary.total} 个项目</p>
        </div>
       </div>
       <div class="a-chart" id="chart-status"></div>
      </section>
     </div>

     <div class="a-grid a-section-gap">
      <section class="a-card a-card--bordered a-col-8">
       <div class="a-card__head">
        <div>
         <h2 class="a-card__title">分类目标金额与意向认购对比</h2>
         <p class="a-card__meta">括号内为该分类项目数 · 单位万元</p>
        </div>
       </div>
       <div class="a-chart a-chart--tall" id="chart-category"></div>
      </section>

      <section class="a-card a-card--bordered a-col-4">
       <div class="a-card__head">
        <div>
         <h2 class="a-card__title">目标金额区间</h2>
         <p class="a-card__meta">项目数分布</p>
        </div>
       </div>
       <div class="a-chart a-chart--tall" id="chart-target"></div>
      </section>
     </div>

     <div class="a-grid a-section-gap">
      <section class="a-card a-card--bordered a-col-8">
       <div class="a-card__head">
        <div>
         <h2 class="a-card__title">筹款完成率分布</h2>
         <p class="a-card__meta">仅统计已进入募集的项目（众筹中与已结束）</p>
        </div>
       </div>
       <div class="a-chart" id="chart-rate"></div>
      </section>

      <section class="a-card a-card--bordered a-col-4">
       <div class="a-card__head"><h2 class="a-card__title">统计口径</h2></div>
       <div class="a-notes">
        <p class="a-notes__row">${icon("ph-info")}<span>项目成功率 = 筹款成功项目数 ÷（筹款成功 + 筹款失败），审核中与众筹中的项目不计入分母。</span></p>
        <p class="a-notes__row">${icon("ph-info")}<span>意向认购金额为支持者已签署认购协议的金额，系统采用线下资金交割，不代表实际到账。</span></p>
        <p class="a-notes__row">${icon("ph-info")}<span>趋势图按项目发布月份归集，切换时间范围后上方指标同步刷新。</span></p>
       </div>
      </section>
     </div>
    </main>
   </div>
  `;
}

/* 图表 ───────────────────────────────────────────────── */
const axisLabel = { color: "#626c70", fontSize: 11 };
const splitLine = { lineStyle: { color: "#f1f2f3" } };
const tooltipStyle = {
  backgroundColor: "#1f2530",
  borderWidth: 0,
  textStyle: { color: "#fff", fontSize: 12 },
};

function disposeCharts() {
  charts.forEach((chart) => {
    if (chart && !chart.isDisposed()) chart.dispose();
  });
  charts = [];
}

function mountChart(id, option) {
  const host = document.querySelector(`#${id}`);
  if (!host || typeof echarts === "undefined") return;
  const chart = echarts.init(host);
  chart.setOption({ animationDuration: 420, ...option });
  charts.push(chart);
}

function renderTrend(list) {
  const months = recentMonths(RANGE_MONTHS[state.range]);
  const counts = months.map((m) => list.filter((item) => monthKey(item.createdAt) === m.key).length);
  const amounts = months.map((m) =>
    Number(
      list
        .filter((item) => monthKey(item.createdAt) === m.key)
        .reduce((total, item) => total + item.raised, 0)
        .toFixed(1),
    ),
  );

  mountChart("chart-trend", {
    grid: { top: 32, left: 8, right: 8, bottom: 8, containLabel: true },
    tooltip: { trigger: "axis", ...tooltipStyle },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: "#626c70", fontSize: 12 },
      data: ["新增项目数", "意向认购金额"],
    },
    xAxis: {
      type: "category",
      data: months.map((m) => m.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: "#e5e7e8" } },
      axisLabel,
    },
    yAxis: [
      {
        type: "value",
        name: "项目数",
        nameTextStyle: { color: "#959fa3", fontSize: 11 },
        splitLine,
        axisLabel,
      },
      {
        type: "value",
        name: "万元",
        nameTextStyle: { color: "#959fa3", fontSize: 11 },
        splitLine: { show: false },
        axisLabel,
      },
    ],
    series: [
      {
        name: "新增项目数",
        type: "bar",
        barWidth: 18,
        itemStyle: { color: "#9fbfF0", borderRadius: [3, 3, 0, 0] },
        data: counts,
      },
      {
        name: "意向认购金额",
        type: "line",
        yAxisIndex: 1,
        smooth: true,
        symbol: "circle",
        symbolSize: 6,
        lineStyle: { color: "#005ce8", width: 2 },
        itemStyle: { color: "#005ce8" },
        areaStyle: { color: "rgba(0, 92, 232, 0.08)" },
        data: amounts,
      },
    ],
  });
}

function renderStatus(list) {
  const items = [0, 1, 2, 3, 4]
    .map((status) => ({
      status,
      name: PROJECT_STATUS[status].label,
      value: list.filter((item) => item.status === status).length,
    }))
    .filter((item) => item.value > 0);

  mountChart("chart-status", {
    tooltip: { trigger: "item", ...tooltipStyle, formatter: "{b}：{c} 个（{d}%）" },
    legend: {
      orient: "vertical",
      right: 8,
      top: "middle",
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 12,
      textStyle: { color: "#626c70", fontSize: 12 },
    },
    series: [
      {
        type: "pie",
        radius: ["52%", "74%"],
        center: ["34%", "50%"],
        avoidLabelOverlap: true,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: "#fff", borderWidth: 2 },
        data: items.map((item) => ({
          name: item.name,
          value: item.value,
          itemStyle: { color: STATUS_COLORS[item.status] },
        })),
      },
    ],
    graphic: {
      type: "text",
      left: "26%",
      top: "44%",
      style: { text: `${list.length}\n个项目`, textAlign: "center", fill: "#191b1c", fontSize: 14, lineHeight: 20 },
    },
  });
}

function renderCategory(list) {
  const names = ADMIN_CATEGORIES.map((item) => item.name);
  const rows = names.map((name) => {
    const scoped = list.filter((item) => item.category === name);
    return {
      name,
      count: scoped.length,
      target: Number(sum(scoped, (item) => item.target).toFixed(1)),
      raised: Number(sum(scoped, (item) => item.raised).toFixed(1)),
    };
  });

  mountChart("chart-category", {
    grid: { top: 20, left: 8, right: 24, bottom: 8, containLabel: true },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      ...tooltipStyle,
      formatter: (items) => {
        const row = rows[items[0].dataIndex];
        return `${row.name}（${row.count} 个项目）<br/>目标金额 ${row.target} 万<br/>意向认购 ${row.raised} 万`;
      },
    },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: "#626c70", fontSize: 12 },
    },
    xAxis: { type: "value", splitLine, axisLabel },
    yAxis: {
      type: "category",
      inverse: true,
      data: rows.map((row) => `${row.name}（${row.count}）`),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: "#e5e7e8" } },
      axisLabel: { color: "#191b1c", fontSize: 12 },
    },
    series: [
      {
        name: "目标金额",
        type: "bar",
        barWidth: 10,
        itemStyle: { color: "#d8dcde", borderRadius: [0, 3, 3, 0] },
        data: rows.map((row) => row.target),
      },
      {
        name: "意向认购",
        type: "bar",
        barWidth: 10,
        itemStyle: { color: "#005ce8", borderRadius: [0, 3, 3, 0] },
        data: rows.map((row) => row.raised),
      },
    ],
  });
}

function renderTargetBuckets(list) {
  const counts = TARGET_BUCKETS.map(
    (bucket) => list.filter((item) => bucket.test(item.target)).length,
  );

  mountChart("chart-target", {
    grid: { top: 16, left: 8, right: 12, bottom: 8, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, ...tooltipStyle, formatter: "{b}<br/>{c} 个项目" },
    xAxis: {
      type: "category",
      data: TARGET_BUCKETS.map((bucket) => bucket.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: "#e5e7e8" } },
      axisLabel: { ...axisLabel, interval: 0, fontSize: 10 },
    },
    yAxis: { type: "value", minInterval: 1, splitLine, axisLabel },
    series: [
      {
        type: "bar",
        barWidth: 20,
        itemStyle: { color: "#005ce8", borderRadius: [3, 3, 0, 0] },
        data: counts,
      },
    ],
  });
}

function renderRateBuckets(list) {
  const funded = list.filter((item) => item.status === 1 || item.status === 2 || item.status === 3);
  const counts = RATE_BUCKETS.map(
    (bucket) => funded.filter((item) => bucket.test(rateOf(item))).length,
  );

  mountChart("chart-rate", {
    grid: { top: 16, left: 8, right: 16, bottom: 8, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, ...tooltipStyle, formatter: "{b}<br/>{c} 个项目" },
    xAxis: {
      type: "category",
      data: RATE_BUCKETS.map((bucket) => bucket.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: "#e5e7e8" } },
      axisLabel: { ...axisLabel, interval: 0 },
    },
    yAxis: { type: "value", minInterval: 1, splitLine, axisLabel },
    series: [
      {
        type: "bar",
        barWidth: 28,
        itemStyle: {
          borderRadius: [3, 3, 0, 0],
          color: (params) => (params.dataIndex === RATE_BUCKETS.length - 1 ? "#0faf62" : "#005ce8"),
        },
        data: counts,
      },
    ],
  });
}

/* 渲染 ───────────────────────────────────────────────── */
function renderCharts() {
  disposeCharts();
  const list = scopedProjects();
  renderTrend(list);
  renderStatus(list);
  renderCategory(list);
  renderTargetBuckets(list);
  renderRateBuckets(list);
}

function render() {
  disposeCharts();
  root.innerHTML = pageTemplate();
  bindShellInteractions();
  bindRange();
  renderCharts();

  window.setTimeout(() => {
    charts.forEach((chart) => chart.resize());
  }, 80);
}

function bindRange() {
  document.querySelector("#range-switch")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-range]");
    if (!btn) return;
    state.range = btn.dataset.range;
    render();
  });

  window.addEventListener("resize", () => {
    charts.forEach((chart) => chart.resize());
  });
}

mountWithSkeleton(
  { active: "stats", title: "平台统计", trail: [{ label: "数据概览" }], variant: "dashboard" },
  render,
);
