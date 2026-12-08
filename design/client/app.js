const app = document.querySelector("#app");

const state = {
 category: "全部",
 time: "all",
 amount: "all",
 rate: "all",
 keyword: "",
 page: 1,
};

const filterDefinitions = [
 {
  key: "time",
  label: "发布时间",
  options: [
   { value: "all", label: "不限" },
   { value: "30", label: "近 30 天" },
   { value: "90", label: "近 90 天" },
   { value: "180", label: "近半年" },
  ],
 },
 {
  key: "amount",
  label: "众筹额度",
  options: [
   { value: "all", label: "不限" },
   { value: "lt10", label: "10 万以下" },
   { value: "10to30", label: "10 - 30 万" },
   { value: "gt30", label: "30 万以上" },
  ],
 },
 {
  key: "rate",
  label: "当前成功率",
  options: [
   { value: "all", label: "不限" },
   { value: "lt50", label: "低于 50%" },
   { value: "50to100", label: "50% - 99%" },
   { value: "gte100", label: "已达成 100%" },
  ],
 },
];

const steps = [
 {
  icon: "ri-file-upload-line",
  title: "提交项目",
  description: "填写资金目标、单人限额，上传商业计划书与音视频材料",
 },
 {
  icon: "ri-shield-check-line",
  title: "平台审核",
  description: "管理员人工审核材料，通过后进入「众筹中」公开展示",
 },
 {
  icon: "ri-quill-pen-line",
  title: "签署意向协议",
  description: "支持者在限额内认购，在线签署《众筹项目意向认购协议》",
 },
 {
  icon: "ri-line-chart-line",
  title: "追踪进度",
  description: "实时累计意向认购金额，按分类与成功率统计融资情况",
 },
];

const safeguards = [
 {
  icon: "ri-shield-check-line",
  title: "实名与资质核验",
  description: "发起人须完成实名认证，企业类项目额外提交营业执照与相关资质文件。",
  category: "IDENTITY",
  accent: "cobalt",
  visual: "identity",
  result: "身份信息与企业资质双重核验",
  tags: ["实名认证", "资质文件"],
 },
 {
  icon: "ri-file-search-line",
  title: "项目人工审核",
  description: "商业计划书、演示文稿与音视频材料由平台运营逐项人工审核，通过后才公开展示。",
  category: "REVIEW",
  accent: "teal",
  visual: "review",
  result: "材料审核通过后才进入公开展示",
  tags: ["人工审核", "公开准入"],
 },
 {
  icon: "ri-quill-pen-line",
  title: "电子合同存证",
  description: "认购协议带有唯一编号与签署时间，双方电子确认后留痕可查。",
  category: "CONTRACT",
  accent: "amber",
  visual: "contract",
  result: "合同编号与签署时间全程留痕",
  tags: ["唯一编号", "签署时间"],
 },
 {
  icon: "ri-line-chart-line",
  title: "资金流向公示",
  description: "意向认购金额、达成率与支持人次实时更新，众筹期满后按公示规则统一结算。",
  category: "FUNDS",
  accent: "graphite",
  visual: "funds",
  result: "金额、达成率与支持人次实时公示",
  tags: ["实时更新", "统一结算"],
 },
];

function safeguardVisual(type) {
 const visuals = {
  identity: `
   <div class="safeguard-visual" data-visual="identity" aria-hidden="true">
    <span class="safeguard-visual-label">核验链路</span>
    <div class="safeguard-identity-flow">
     <span class="safeguard-identity-node">${icon("ri-user-line")}<b>实名主体</b></span>
     <span class="safeguard-identity-line"><i></i></span>
     <span class="safeguard-identity-node is-verified">${icon("ri-shield-check-line")}<b>核验通过</b></span>
    </div>
    <div class="safeguard-visual-meta"><span>身份认证</span><span>企业资质</span></div>
   </div>
  `,
  review: `
   <div class="safeguard-visual" data-visual="review" aria-hidden="true">
    <span class="safeguard-visual-label">材料清单</span>
    <div class="safeguard-review-list">
     <div class="safeguard-review-row"><span>主体信息</span><em>核验项</em></div>
     <div class="safeguard-review-row"><span>商业计划</span><em>审核项</em></div>
     <div class="safeguard-review-row"><span>展示材料</span><em>复核项</em></div>
    </div>
    <div class="safeguard-review-track"><span></span></div>
   </div>
  `,
  contract: `
   <div class="safeguard-visual" data-visual="contract" aria-hidden="true">
    <span class="safeguard-visual-label">存证结构</span>
    <div class="safeguard-contract-sheet">
     <span>CONTRACT ID</span>
     <strong>SC / 2026 / ••••</strong>
     <i></i>
     <span>SIGNED AT</span>
     <strong>精确到秒</strong>
    </div>
    <div class="safeguard-contract-hash">${icon("ri-lock-2-line")}全程留痕</div>
   </div>
  `,
  funds: `
   <div class="safeguard-visual" data-visual="funds" aria-hidden="true">
    <span class="safeguard-visual-label">资金进度</span>
    <div class="safeguard-funds-chart">
     <span class="safeguard-funds-bar is-low"></span>
     <span class="safeguard-funds-bar is-mid"></span>
     <span class="safeguard-funds-bar is-high"></span>
     <span class="safeguard-funds-bar is-full"></span>
    </div>
    <div class="safeguard-funds-meta"><span>意向认购金额</span><span>目标</span><span>支持人次</span></div>
   </div>
  `,
 };

 return visuals[type] || "";
}

const faqs = [

 {
  question: "参与众筹需要满足什么条件？",
  answer:
   "完成注册即可浏览全部公开项目。参与认购需在项目详情页填写金额并签署《众筹项目意向认购协议》，金额不得超过该项目公示的单人限额。",
 },
 {
  question: "电子认购协议有法律效力吗？",
  answer:
   "有。您点击“确认并签署”之后，会得到一份带唯一编号与签署时间的电子协议，与纸质手写签字合同具有同等契约约束力，可随时在个人中心查阅。",
 },
 {
  question: "项目众筹失败，我的意向认购怎么办？",
  answer:
   "众筹期满未达到设定的最低资金目标时，甲方有义务无条件解除本意向协议，不得要求乙方继续履行出资义务。平台会同步把项目状态更新为“筹款失败”并停止接收新的认购。",
 },
 {
  question: "早期项目有哪些风险需要我注意？",
  answer:
   "早期创业项目受市场环境、技术研发、政策调整与团队运营能力影响，存在众筹失败、产品延期交付甚至项目终止的客观商业风险。平台仅提供信息展示与电子契约存证，不对项目收益作任何形式的担保。",
 },
 {
  question: "为什么每个项目都有单人限额？",
  answer:
   "单人限额用于控制单个支持者的风险敞口。额度由项目发起人在发布时设定，认购金额不得超过该上限，超出时无法提交签署。",
 },
];

let openFilter = null;
let openFaq = 4;

function heroTemplate() {
 return `
  <section id="hero" class="hero-section relative h-[560px] w-full overflow-hidden bg-black">
   <img
    alt="双创众筹"
    class="absolute inset-0 h-full w-full object-cover object-top opacity-90"
    fetchpriority="high"
    src="./assets/images/hero.jpg"
   />
   <div class="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/75"></div>
   <div class="relative mx-auto flex h-full w-full max-w-[980px] flex-col items-center justify-center px-4 pb-20 text-center md:pb-24">
    <span class="lg-glass-dark anim-fade-up flex items-center gap-2 rounded-pill px-4 py-1.5 text-caption uppercase tracking-[0.16em] text-white/70">
     ${icon("ri-sparkling-line", "text-caption text-white/80")}National Innovation &amp; Entrepreneurship
    </span>
    <h1 class="anim-fade-up mt-6 text-hero font-semibold leading-[1.07] tracking-tightest text-white">让好想法，遇见同行者。</h1>
    <p class="anim-fade-up mt-4 max-w-xl text-lead leading-relaxed text-white/70 md:mt-5">发布创业项目、签署电子意向认购协议、实时追踪融资进度。</p>
    <div class="anim-fade-up mt-8 flex flex-col items-center gap-3 sm:flex-row">
     <a href="#hall" class="lg-sheen relative cursor-pointer overflow-hidden whitespace-nowrap rounded-pill bg-primary-500 px-6 py-2.5 text-body text-white transition-colors hover:bg-primary-600">浏览众筹项目</a>
     <a class="lg-glass-dark cursor-pointer whitespace-nowrap rounded-pill px-6 py-2.5 text-body text-white transition-colors hover:bg-white/10" href="#" data-demo-link>发起我的项目 ${icon("ri-arrow-right-s-line", "align-middle")}</a>
    </div>
   </div>
  </section>
 `;
}

// 首页统计条：全部由项目数据现算，不写死
// 对应 SQL：SUM(CURRENT_AMOUNT) / COUNT(FUNDING_CONTRACT) / COUNT(STATUS=1) / 成功率
function hallStats() {
 const total = projects.reduce((sum, project) => sum + project.current, 0);
 const supporters = projects.reduce((sum, project) => sum + project.supporters, 0);
 const live = projects.filter((project) => project.status === 1).length;
 const success = projects.filter((project) => project.status === 2).length;
 const failed = projects.filter((project) => project.status === 3).length;
 const finished = success + failed;
 const rate = finished > 0 ? Math.round((success / finished) * 100) : 0;

 return { total, supporters, live, rate };
}

function statsTemplate() {
 const stats = hallStats();
 const items = [
  { value: `¥${formatWan(stats.total)}`, label: "累计意向认购", extra: "" },
  {
   value: stats.supporters.toLocaleString("zh-CN"),
   label: "参与支持人次",
   extra: "border-l border-foreground-950/[0.06]",
  },
  {
   value: String(stats.live),
   label: "在筹项目",
   extra: "border-t border-foreground-950/[0.06] md:border-t-0 md:border-l",
  },
  {
   value: `${stats.rate}%`,
   label: "历史成功率",
   extra:
    "border-l border-foreground-950/[0.06] border-t border-foreground-950/[0.06] md:border-t-0 md:border-l",
  },
 ];

 return `
  <div class="relative z-10 mx-auto -mt-16 w-full max-w-[1200px] px-4 md:-top-[17px] md:-mt-20 md:px-10">
   <div class="lg-glass lg-sheen anim-fade-up grid grid-cols-2 overflow-hidden rounded-lg md:grid-cols-4">
    ${items
     .map(
      (stat) => `
       <div class="px-4 py-7 text-center md:py-9 ${stat.extra}">
        <p class="text-stat font-semibold tracking-tight text-foreground-950">${stat.value}</p>
        <p class="mt-1.5 text-caption text-foreground-600">${stat.label}</p>
       </div>
      `,
     )
     .join("")}
   </div>
  </div>
 `;
}

function filterDropdownTemplate(filter) {
 const selected =
  filter.options.find((option) => option.value === state[filter.key]) ?? filter.options[0];
 const isOpen = openFilter === filter.key;

 const buttonClass = isOpen
  ? "border-primary-300 bg-background-50/85"
  : "hover:bg-background-50/70";

 const menu = isOpen
  ? `
   <div role="listbox" class="lg-glass-strong anim-drop absolute left-0 top-[calc(100%+6px)] z-40 w-max min-w-full overflow-hidden rounded-md p-1">
    ${filter.options
     .map((option) => {
      const selectedOption = option.value === state[filter.key];
      return `
       <button
        type="button"
        role="option"
        aria-selected="${selectedOption}"
        data-filter-option="${option.value}"
        class="flex w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-sm px-3 py-2 text-body transition-colors duration-200 ${
         selectedOption
          ? "bg-background-200/70 font-medium text-foreground-950"
          : "text-foreground-700 hover:bg-background-100/80"
        }"
       >
        ${option.label}
        ${icon("ri-check-line", `text-body text-primary-500 ${selectedOption ? "" : "invisible"}`)}
       </button>
      `;
     })
     .join("")}
   </div>
  `
  : "";

 return `
  <div class="relative min-w-0" data-filter-container="${filter.key}">
   <button
    type="button"
    aria-haspopup="listbox"
    aria-expanded="${isOpen}"
    data-filter-toggle="${filter.key}"
    class="lg-lens flex w-full cursor-pointer items-center justify-between gap-2 rounded-pill px-4 py-2.5 text-left transition-colors duration-300 ${buttonClass}"
   >
    <span class="flex min-w-0 items-baseline gap-1.5">
     <span class="whitespace-nowrap text-caption text-foreground-500">${filter.label}</span>
     <span class="truncate text-body font-medium text-foreground-950">${selected.label}</span>
    </span>
    ${icon(
     "ri-arrow-down-s-line",
     `shrink-0 text-body text-foreground-500 transition-transform duration-300 ${
      isOpen ? "rotate-180" : ""
     }`,
    )}
   </button>
   ${menu}
  </div>
 `;
}

function hallTemplate() {
 return `
  <section id="hall" class="mx-auto max-w-[1440px] scroll-mt-24 px-4 py-14 md:px-10 md:py-20">
   <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7">
    <div>
     <h2 class="text-section font-semibold leading-[1.1] tracking-tightest">项目大厅</h2>
     <p class="mt-2 text-body text-foreground-600">按分类、发布时间、众筹额度与成功率组合查询</p>
    </div>
    <span class="text-body text-foreground-500">共 <b id="project-count" class="text-foreground-950 font-semibold">9</b> 个项目</span>
   </div>
   <div class="lg-glass lg-sheen relative rounded-lg p-4 md:p-6">
    <div id="category-filters" class="flex flex-wrap items-center gap-2">
     ${["全部", ...categories]
      .map(
       (category) => `
        <button
         type="button"
         data-category="${category}"
         class="cursor-pointer whitespace-nowrap rounded-pill px-4 py-1.5 text-body transition-all duration-300 ${
          category === "全部"
           ? "bg-primary-500 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)]"
           : "lg-lens text-foreground-700 hover:text-foreground-950"
         }"
        >${category}</button>
       `,
      )
      .join("")}
    </div>
    <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
     <div class="relative min-w-0 lg:col-span-2">
      ${icon("ri-search-line", "absolute left-4 top-1/2 -translate-y-1/2 text-body text-foreground-500")}
      <input
       id="project-search"
       autocomplete="off"
       placeholder="搜索项目名称"
       class="lg-lens w-full box-border rounded-pill py-2.5 pl-10 pr-4 text-body text-foreground-950 outline-none transition-colors placeholder:text-foreground-500 focus:border-primary-300 focus:bg-background-50/80"
       value=""
      />
     </div>
     ${filterDefinitions.map((filter) => filterDropdownTemplate(filter)).join("")}
    </div>
    <div class="mt-3 flex justify-end">
     <button id="reset-filters" type="button" class="flex cursor-pointer items-center gap-1 whitespace-nowrap text-caption text-foreground-500 transition-colors hover:text-primary-500">
      ${icon("ri-refresh-line")}重置筛选
     </button>
    </div>
   </div>
   <div id="query-progress" class="query-progress" hidden aria-hidden="true"><span></span></div>
   <div id="project-grid" class="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"></div>
   <div id="project-pagination" class="mt-8 flex flex-wrap items-center justify-end gap-3"></div>
  </section>
 `;
}

function howItWorksTemplate() {
 return `
  <section class="bg-accent-500 text-white">
   <div class="max-w-[1440px] mx-auto px-4 md:px-10 py-20 md:py-24">
    <div class="text-center max-w-2xl mx-auto">
     <p class="text-caption tracking-[0.16em] text-white/55 uppercase">How it works</p>
     <h2 class="mt-3 text-section font-semibold leading-[1.1] tracking-tightest">众筹如何进行</h2>
     <p class="mt-3 text-lead text-white/55 leading-relaxed">四步完成从想法到资金意向的全过程</p>
    </div>
    <div class="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
     ${steps
      .map(
       (step, index) => `
        <div class="lg-glass-dark lg-sheen relative overflow-hidden rounded-lg p-7 md:p-8">
         <div class="flex items-start justify-between">
          <span class="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/[0.06] text-lead text-white/85">${icon(step.icon)}</span>
          <span class="text-heading font-semibold text-white/10 leading-none">0${index + 1}</span>
         </div>
         <h3 class="mt-6 text-lead font-semibold">${step.title}</h3>
         <p class="mt-2 text-body text-white/50 leading-relaxed">${step.description}</p>
        </div>
       `,
      )
      .join("")}
    </div>
   </div>
  </section>
 `;
}

function safeguardsTemplate() {
 return `
  <section id="safeguards" class="safeguards-section">
   <div class="safeguards-shell mx-auto max-w-[1440px] px-4 md:px-10">
    <div class="safeguards-heading">
     <div class="safeguards-heading-copy">
      <p class="text-caption uppercase tracking-[0.18em] text-foreground-500">Trust &amp; Compliance</p>
      <h2 class="mt-3 text-section font-semibold leading-[1.1] tracking-tightest">平台保障机制</h2>
      <p class="mt-3 text-body leading-relaxed text-foreground-600">从提交、审核到签约与结算，每个环节都有明确的规则与留痕。</p>
     </div>
    </div>
    <div id="safeguards-grid" class="safeguards-grid mt-10 grid md:mt-12">
     ${safeguards
      .map(
       (item, index) => `
        <div class="safeguard-card" data-accent="${item.accent}">
         <div class="safeguard-card-top">
          <span class="safeguard-kicker"><i></i>${item.category}</span>
          <span class="safeguard-step">0${index + 1}</span>
         </div>
         <div class="safeguard-card-body">
          <div class="safeguard-copy">
           <div class="safeguard-title-row">
            <span class="safeguard-icon">${icon(item.icon)}</span>
            <h3>${item.title}</h3>
           </div>
           <p class="safeguard-description">${item.description}</p>
           <div class="safeguard-result">${icon("ri-checkbox-circle-fill")}<span>${item.result}</span></div>
           <div class="safeguard-tags">${item.tags.map((tag) => `<span>${tag}</span>`).join("")}</div>
          </div>
          ${safeguardVisual(item.visual)}
         </div>
        </div>
       `,
      )
      .join("")}
    </div>
   </div>
  </section>
 `;
}

function faqTemplate() {
 return `
  <section class="bg-foreground-950">
   <div class="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
    <div class="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-16">
     <div class="h-fit lg:sticky lg:top-28 lg:col-span-4">
      <p class="text-caption uppercase tracking-[0.18em] text-background-50/55">FAQ</p>
      <h2 class="mt-3 text-section font-semibold leading-[1.1] tracking-tightest text-background-50">常见问题</h2>
      <p class="mt-3 text-body leading-relaxed text-background-50/55">关于认购流程、电子协议效力与风险提示的说明。</p>
      <div class="mt-6 inline-flex items-center gap-2 rounded-pill border border-white/12 bg-white/[0.06] px-4 py-2 text-caption text-background-50/70 backdrop-blur-md">
       ${icon("ri-customer-service-2-line", "text-body")}仍有疑问？可在项目详情页联系负责人
      </div>
     </div>
     <div class="lg:col-span-8">
      <div class="lg-glass-dark overflow-hidden rounded-lg">
       ${faqs
        .map((item, index) => {
         const isOpen = index === openFaq;
         return `
          <div class="${index === 0 ? "" : "border-t border-white/10"}" data-faq-item="${index}">
           <button
            type="button"
            aria-expanded="${isOpen}"
            data-faq-toggle="${index}"
            class="flex w-full cursor-pointer items-center justify-between gap-6 px-5 py-5 text-left transition-colors duration-300 hover:bg-white/[0.03] md:px-7"
           >
            <span class="text-body font-medium transition-colors duration-300 ${
             isOpen ? "text-background-50" : "text-background-50/65"
            }">${item.question}</span>
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-body transition-colors duration-300 ${
             isOpen
              ? "border-background-50 bg-background-50 text-foreground-950"
              : "border-white/15 text-background-50/70"
            }">
             ${icon(isOpen ? "ri-subtract-line" : "ri-add-line")}
            </span>
           </button>
           <div class="grid transition-all duration-500 ease-out ${
            isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
           }">
            <div class="overflow-hidden">
             <p class="faq-answer px-5 pb-6 pr-12 text-body leading-[1.85] text-background-50/55 md:px-7 md:pr-16">${item.answer}</p>
            </div>
           </div>
          </div>
         `;
        })
        .join("")}
      </div>
      <p class="mt-4 flex items-start gap-1.5 text-caption leading-relaxed text-background-50/55">
       ${icon("ri-information-line", "mt-0.5 shrink-0")}以上内容为平台规则摘要，具体权利义务以您签署的《众筹项目意向认购协议》正文为准。
      </p>
     </div>
    </div>
   </div>
  </section>
 `;
}

function rootTemplate() {
 return `
  <div id="top" class="relative min-h-screen">
   <div class="lg-ambient" aria-hidden="true"></div>
   ${headerTemplate()}
   <main>
    ${heroTemplate()}
    ${statsTemplate()}
    ${hallTemplate()}
    ${howItWorksTemplate()}
    ${safeguardsTemplate()}
    ${faqTemplate()}
   </main>
   ${footerTemplate()}
  </div>
 `;
}

function filteredProjects() {
 return projects.filter((project) => {
  const rate = rateOf(project);

  return !(
   (state.category !== "全部" && project.category !== state.category) ||
   (state.keyword && !project.title.includes(state.keyword)) ||
   (state.time !== "all" &&
    (referenceDate - new Date(project.createTime).getTime()) / 86400000 > Number(state.time)) ||
   (state.amount === "lt10" && project.target >= 100000) ||
   (state.amount === "10to30" && (project.target < 100000 || project.target > 300000)) ||
   (state.amount === "gt30" && project.target <= 300000) ||
   (state.rate === "lt50" && rate >= 50) ||
   (state.rate === "50to100" && (rate < 50 || rate >= 100)) ||
   (state.rate === "gte100" && rate < 100)
  );
 });
}

function projectCardTemplate(project, index) {
 const status = statusMeta(project.status);
 const rate = Math.round(rateOf(project));
 const progress = Math.min(100, Math.round(rateOf(project)));

 return `
  <div class="anim-fade-up" style="animation-delay: ${index * 55}ms">
   <a
    class="lg-sheen group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-lg border border-background-300 bg-background-50 transition-all duration-500 hover:-translate-y-1 hover:border-foreground-400"
    href="./project.html?id=${project.id}"
   >
    <div class="w-full h-44 overflow-hidden relative bg-background-200">
     <img
      alt="${project.title}"
      title="${project.title}"
      class="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
      src="${project.coverage}"
     />
     <span class="absolute top-3 left-3 px-2.5 py-1 rounded-pill text-caption tracking-tight ${status.className}">${status.label}</span>
    </div>
    <div class="flex flex-col flex-1 p-6">
     <span class="text-caption tracking-tight text-foreground-500">${project.category}</span>
     <h3 class="mt-1.5 line-clamp-1 text-lead font-semibold leading-snug">${project.title}</h3>
     <p class="mt-2 text-body leading-[1.47] text-foreground-600" data-card-summary>${project.description}</p>
     <div class="project-card-bottom">
      <div class="project-card-progress overflow-hidden rounded-pill bg-background-200" data-card-progress>
       <div class="h-full rounded-pill bg-primary-500" style="width: ${progress}%;"></div>
      </div>
      <div class="mt-3 flex items-end justify-between gap-3">
       <span class="text-subhead font-semibold leading-none text-foreground-950" data-card-rate>${rate}%</span>
       <span class="whitespace-nowrap text-caption text-foreground-500" data-card-amount>${project.amountLabel}</span>
      </div>
      <div class="mt-4 flex items-center justify-between gap-3 text-caption text-foreground-500">
       <span>${project.supporters} 人已认购</span>
       <span>${deadlineLabel(project)}</span>
      </div>
      <div class="mt-4 flex items-center justify-end" data-card-action>
       <span class="inline-flex items-center gap-1 text-body text-primary-500 group-hover:underline">查看项目 ${icon("ri-arrow-right-s-line")}</span>
      </div>
     </div>
    </div>
   </a>
  </div>
 `;
}

function updateCategoryFilters() {
 document.querySelectorAll("[data-category]").forEach((button) => {
  const active = button.dataset.category === state.category;
  button.className = `cursor-pointer whitespace-nowrap rounded-pill px-4 py-1.5 text-body transition-all duration-300 ${
   active
    ? "bg-primary-500 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)]"
    : "lg-lens text-foreground-700 hover:text-foreground-950"
  }`;
 });
}

function updateDropdown(filter) {
 const container = document.querySelector(`[data-filter-container="${filter.key}"]`);
 if (!container) return;

 container.outerHTML = filterDropdownTemplate(filter);
}

const PAGE_COLUMNS = 4;
const PAGE_ROWS = 3;
const PAGE_SIZE = PAGE_COLUMNS * PAGE_ROWS;
const MIN_SLOTS = PAGE_COLUMNS * 2;
// 5 个及以上时，最后一行不足 4 个是否用占位卡补齐（false = 保持留空）
const PAD_LAST_ROW = false;

function placeholderCardTemplate(index) {
 return `
  <div class="anim-fade-up" style="animation-delay: ${index * 55}ms">
   <div class="placeholder-card flex h-full flex-col items-center justify-center gap-2 rounded-lg px-6 text-center">
    ${icon("ri-seedling-line", "placeholder-card-icon text-heading")}
    <p class="text-body font-medium text-foreground-500">敬请期待</p>
    <p class="text-caption text-foreground-400">更多优质项目正在入驻</p>
   </div>
  </div>
 `;
}

function paginationTemplate(page, totalPages) {
 const button = (dir, label, disabled) => `
  <button type="button" class="page-btn" data-page="${dir}" ${disabled ? "disabled" : ""}>
   ${dir === "prev" ? icon("ri-arrow-left-s-line") : ""}
   <span>${label}</span>
   ${dir === "next" ? icon("ri-arrow-right-s-line") : ""}
  </button>
 `;

 return `
  ${button("prev", "上一页", page <= 1)}
  <span class="text-body whitespace-nowrap text-foreground-500">第 <b class="text-foreground-950">${page}</b> / ${totalPages} 页</span>
  ${button("next", "下一页", page >= totalPages)}
 `;
}

// —— 模拟一次查询：首次加载出骨架屏，之后用一条细进度条 ——
let queryTimer = null;
let hasLoadedOnce = false;

function skeletonCardTemplate() {
 return `
  <div class="sk-card" aria-hidden="true">
   <div class="sk-block sk-cover"></div>
   <div class="sk-body">
    <div class="sk-line" style="width:34%"></div>
    <div class="sk-line sk-line-lg" style="width:76%"></div>
    <div class="sk-line" style="width:94%"></div>
    <div class="sk-line" style="width:62%"></div>
    <div class="sk-bar"></div>
    <div class="sk-foot">
     <div class="sk-line" style="width:22%"></div>
     <div class="sk-line" style="width:30%"></div>
    </div>
   </div>
  </div>
 `;
}

function showGridSkeleton(grid) {
 grid.className = "mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6";
 grid.setAttribute("aria-busy", "true");
 grid.innerHTML = Array.from({ length: 8 }, skeletonCardTemplate).join("");
}

// 简介行数随标题让位：标题 2 行时简介 2 行，标题 1 行时简介 3 行，保证卡片总高一致。
// 用法：先按全文渲染，再二分裁剪到允许行数，超出补「…」。
function cardSummaryLines(title) {
 const style = getComputedStyle(title);
 const lineHeight = parseFloat(style.lineHeight) || 24;
 const lines = Math.round(title.getBoundingClientRect().height / lineHeight);
 return lines >= 2 ? 2 : 3;
}

function fitCardSummaries() {
 document.querySelectorAll("[data-card-summary]").forEach((node) => {
  const full = node.dataset.fullText || node.textContent.trim();
  node.dataset.fullText = full;

  const title = node.parentElement.querySelector("h3");
  const allowed = title ? cardSummaryLines(title) : 3;
  const lineHeight = parseFloat(getComputedStyle(node).lineHeight) || 20.6;
  const maxHeight = lineHeight * allowed + 1;

  node.textContent = full;
  if (node.scrollHeight <= maxHeight) return;

  let lo = 0;
  let hi = full.length;
  while (lo < hi) {
   const mid = Math.ceil((lo + hi) / 2);
   node.textContent = full.slice(0, mid) + "…";
   if (node.scrollHeight <= maxHeight) lo = mid;
   else hi = mid - 1;
  }
  node.textContent = full.slice(0, lo) + "…";
 });
}

function renderProjectGrid() {
 const items = filteredProjects();
 const total = items.length;
 const count = document.querySelector("#project-count");
 const grid = document.querySelector("#project-grid");
 const pager = document.querySelector("#project-pagination");

 if (count) count.textContent = String(total);

 if (!grid) return;

 if (total === 0) {
  grid.className = "mt-10";
  grid.innerHTML = `
   <div class="py-20 text-center text-body text-foreground-500">
    ${icon("ri-search-eye-line", "text-heading text-foreground-400")}
    <p class="mt-3">没有符合条件的项目，试试调整筛选条件</p>
   </div>
  `;
  if (pager) pager.innerHTML = "";
  return;
 }

 const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
 const page = Math.min(Math.max(1, state.page), totalPages);
 state.page = page;

 const start = (page - 1) * PAGE_SIZE;
 const pageItems = items.slice(start, start + PAGE_SIZE);
 const fillers =
  total <= PAGE_COLUMNS
   ? Math.max(0, MIN_SLOTS - pageItems.length)
   : PAD_LAST_ROW
     ? (PAGE_COLUMNS - (pageItems.length % PAGE_COLUMNS)) % PAGE_COLUMNS
     : 0;

 grid.className = "mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6";
 grid.innerHTML =
  pageItems.map((project, index) => projectCardTemplate(project, index)).join("") +
  Array.from({ length: fillers }, (_, index) =>
   placeholderCardTemplate(pageItems.length + index),
  ).join("");

 if (pager) pager.innerHTML = paginationTemplate(page, totalPages);

 fitCardSummaries();
}

// 字体加载完成 / 窗口缩放后重新按行数裁剪
if (document.fonts && document.fonts.ready) {
 document.fonts.ready.then(fitCardSummaries);
}
window.addEventListener("resize", fitCardSummaries);

function updateProjectGrid() {
 const grid = document.querySelector("#project-grid");
 const progress = document.querySelector("#query-progress");
 if (!grid) return;

 window.clearTimeout(queryTimer);

 const finish = () => {
  renderProjectGrid();
  grid.removeAttribute("aria-busy");
  if (progress) progress.hidden = true;
 };

 // 首屏：骨架屏；之后的筛选 / 翻页：保留旧内容 + 顶部细进度条
 if (!hasLoadedOnce) {
  hasLoadedOnce = true;
  showGridSkeleton(grid);
  queryTimer = window.setTimeout(finish, 850);
  return;
 }

 if (progress) progress.hidden = false;
 queryTimer = window.setTimeout(finish, 320);
}

function updateHall() {
 updateCategoryFilters();
 updateProjectGrid();
}

function resetFilters() {
 Object.assign(state, {
  category: "全部",
  time: "all",
  amount: "all",
  rate: "all",
  keyword: "",
  page: 1,
 });
 openFilter = null;

 const search = document.querySelector("#project-search");
 if (search) search.value = "";

 filterDefinitions.forEach(updateDropdown);
 updateHall();
}

function toggleFilter(key) {
 openFilter = openFilter === key ? null : key;
 filterDefinitions.forEach(updateDropdown);
}

function selectFilter(key, value) {
 state[key] = value;
 state.page = 1;
 openFilter = null;
 filterDefinitions.forEach(updateDropdown);
 updateProjectGrid();
}

function updateFaq(nextIndex) {
 openFaq = nextIndex;

 document.querySelectorAll("[data-faq-item]").forEach((item, index) => {
  const isOpen = index === openFaq;
  const button = item.querySelector("[data-faq-toggle]");
  const buttonText = button?.querySelector("span:first-child");
  const iconWrap = button?.querySelector("span:last-child");
  const iconElement = iconWrap?.querySelector("i");
  const content = item.querySelector(".grid.transition-all");

  if (!button || !buttonText || !iconWrap || !iconElement || !content) return;

  button.setAttribute("aria-expanded", String(isOpen));
  buttonText.className = `text-body font-medium transition-colors duration-300 ${
   isOpen ? "text-background-50" : "text-background-50/65"
  }`;
  iconWrap.className = `flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-body transition-colors duration-300 ${
   isOpen
    ? "border-background-50 bg-background-50 text-foreground-950"
    : "border-white/15 text-background-50/70"
  }`;
  iconElement.className = isOpen ? "ri-subtract-line" : "ri-add-line";
  content.className = `grid transition-all duration-500 ease-out ${
   isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
  }`;
 });
}

function flashDemoClick(link) {
 link.classList.remove("route-press");
 void link.offsetWidth;
 link.classList.add("route-press");
 window.setTimeout(() => link.classList.remove("route-press"), 340);
}

let scrollAnimationFrame = 0;
let scrollBehaviorBeforeAnimation = null;

function stopScrollAnimation() {
 window.cancelAnimationFrame(scrollAnimationFrame);
 scrollAnimationFrame = 0;
 if (scrollBehaviorBeforeAnimation !== null) {
  document.documentElement.style.scrollBehavior = scrollBehaviorBeforeAnimation;
  scrollBehaviorBeforeAnimation = null;
 }
}

function smoothScrollTo(targetY, duration = 850) {
 const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
 const destination = Math.max(0, Math.min(maxScroll, targetY));
 const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

 stopScrollAnimation();
 if (reduceMotion || duration <= 0) {
  window.scrollTo(0, destination);
  return;
 }

 const root = document.documentElement;
 const startY = window.scrollY;
 const startedAt = performance.now();
 scrollBehaviorBeforeAnimation = root.style.scrollBehavior;
 root.style.scrollBehavior = "auto";

 const step = (now) => {
  const progress = Math.min(1, (now - startedAt) / duration);
  const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
  window.scrollTo(0, startY + (destination - startY) * eased);

  if (progress < 1) {
   scrollAnimationFrame = window.requestAnimationFrame(step);
   return;
  }

  window.scrollTo(0, destination);
  root.style.scrollBehavior = scrollBehaviorBeforeAnimation;
  scrollBehaviorBeforeAnimation = null;
  scrollAnimationFrame = 0;
 };

 scrollAnimationFrame = window.requestAnimationFrame(step);
}

function scrollToHall() {
 const hall = document.querySelector("#hall");
 if (!hall) return;
 const targetY = hall.getBoundingClientRect().top + window.scrollY - 96;
 smoothScrollTo(targetY);
 window.history.replaceState(null, "", "#hall");
}

app.innerHTML = rootTemplate();
updateProjectGrid();

const mainNav = document.querySelector("#main-nav");
const syncHeader = () => {
 if (!mainNav) return;
 const isScrolled = window.scrollY > 16;
 mainNav.dataset.navState = isScrolled ? "scrolled" : "top";
};

syncHeader();
window.addEventListener("scroll", syncHeader, { passive: true });

app.addEventListener("click", (event) => {
 const hallLink = event.target.closest('a[href="#hall"]');
 if (hallLink) {
  event.preventDefault();
  flashDemoClick(hallLink);
  scrollToHall();
  return;
 }

 const categoryButton = event.target.closest("[data-category]");
 if (categoryButton) {
  state.category = categoryButton.dataset.category;
  state.page = 1;
  updateHall();
  return;
 }

 const pageButton = event.target.closest("[data-page]");
 if (pageButton && !pageButton.disabled) {
  state.page += pageButton.dataset.page === "next" ? 1 : -1;
  updateProjectGrid();
  return;
 }
 const filterToggle = event.target.closest("[data-filter-toggle]");
 if (filterToggle) {
  event.stopPropagation();
  toggleFilter(filterToggle.dataset.filterToggle);
  return;
 }

 const filterOption = event.target.closest("[data-filter-option]");
 if (filterOption) {
  const container = filterOption.closest("[data-filter-container]");
  if (container) selectFilter(container.dataset.filterContainer, filterOption.dataset.filterOption);
  return;
 }

 const resetButton = event.target.closest("#reset-filters");
 if (resetButton) {
  resetFilters();
  return;
 }

 const faqButton = event.target.closest("[data-faq-toggle]");
 if (faqButton) {
  const index = Number(faqButton.dataset.faqToggle);
  updateFaq(openFaq === index ? -1 : index);
  return;
 }

 const demoLink = event.target.closest("a[data-demo-link]");
 if (demoLink) {
  event.preventDefault();
  flashDemoClick(demoLink);
 }
});

app.addEventListener("input", (event) => {
 if (event.target.id !== "project-search") return;
 state.keyword = event.target.value;
 state.page = 1;
 updateProjectGrid();
});

document.addEventListener("click", (event) => {
 if (openFilter !== null && !event.target.closest("[data-filter-container]")) {
  openFilter = null;
  filterDefinitions.forEach(updateDropdown);
 }
});

document.addEventListener("keydown", (event) => {
 if (event.key !== "Escape" || openFilter === null) return;
 openFilter = null;
 filterDefinitions.forEach(updateDropdown);
});
