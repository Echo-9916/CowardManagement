(function () {
// 游客不能直接进入签署页：先引导登录（该页不展示页脚）
if (!isAuthed()) {
  renderAuthGate({
    title: "登录后签署认购协议",
    copy: "签署《众筹项目意向认购协议》需要使用你的账号信息，并与项目发起方一一对应。",
    withFooter: false,
  });
  return;
}

const app = document.querySelector("#app");

const requestedId = Number(new URLSearchParams(window.location.search).get("id"));
const project = projects.find((item) => item.id === requestedId) || projects[0];

const CREATOR = project.creator;
const INVESTOR = { name: "林知远", email: "lin@backer.com" };

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const contractNo = `CF-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-0001`;

// 甲方在发布项目时即完成电子确认，日期用项目发布时间
const [publishYear, publishMonth, publishDay] = project.createTime.split("-").map(Number);
const publishDateText = `${publishYear}年${publishMonth}月${publishDay}日`;

// 金额转人民币大写（支持角、分）
function toChineseAmount(value) {
  const DIGITS = "零壹贰叁肆伍陆柒捌玖";
  const UNITS = ["", "拾", "佰", "仟"];
  const BIG = ["", "万", "亿", "万亿"];

  const num = Math.round(Number(value) * 100) / 100;
  if (!Number.isFinite(num) || num <= 0) return "";

  const yuan = Math.floor(num);
  const rest = Math.round((num - yuan) * 100);
  const jiao = Math.floor(rest / 10);
  const fen = rest % 10;

  let out = "";

  if (yuan > 0) {
    const groups = [];
    let remaining = yuan;
    do {
      groups.unshift(remaining % 10000);
      remaining = Math.floor(remaining / 10000);
    } while (remaining > 0);

    groups.forEach((group, index) => {
      const bigIndex = groups.length - 1 - index;
      if (group === 0) {
        const hasLater = groups.slice(index + 1).some((g) => g > 0);
        if (out && hasLater && !out.endsWith("零")) out += "零";
        return;
      }

      const str = String(group).padStart(4, "0");
      let segment = "";
      let pendingZero = false;

      for (let i = 0; i < 4; i += 1) {
        const digit = Number(str[i]);
        const unitIndex = 3 - i;
        if (digit === 0) {
          pendingZero = true;
          continue;
        }
        if (pendingZero && segment) segment += "零";
        pendingZero = false;
        segment += DIGITS[digit] + UNITS[unitIndex];
      }

      if (str[0] === "0" && out && !out.endsWith("零")) out += "零";
      out += segment + BIG[bigIndex];
    });

    out += "元";
  } else {
    out = "零元";
  }

  if (jiao === 0 && fen === 0) return `${out}整`;
  if (fen === 0) return `${out}${DIGITS[jiao]}角整`;
  if (jiao === 0) return `${out}零${DIGITS[fen]}分`;
  return `${out}${DIGITS[jiao]}角${DIGITS[fen]}分`;
}

function amountText(value) {
  return value.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// 合同按「块」排版：一块不会再被拆到两页
function contractBlocks() {
  const blocks = [];

  blocks.push({
    cls: "head",
    html: `
     <header class="contract-head">
      <p class="contract-no">合同编号：${contractNo}</p>
      <h1 class="contract-title">众筹项目意向认购协议</h1>
     </header>`,
  });

  blocks.push({
    cls: "parties",
    html: `
     <div class="contract-parties">
      <div class="party-row">
       <span>甲方（项目发起人）</span>
       <b>${CREATOR.name}</b>
       <em>${CREATOR.email}</em>
      </div>
      <div class="party-row">
       <span>乙方（意向认购人）</span>
       <b>${INVESTOR.name}</b>
       <em>${INVESTOR.email}</em>
      </div>
      <div class="party-row">
       <span>丙方（平台服务方）</span>
       <b>国家双创众筹管理系统</b>
       <em>crowd.gov.demo</em>
      </div>
     </div>`,
  });

  blocks.push({
    cls: "preamble",
    html: `
     <p class="contract-preamble">
      鉴于甲方在丙方运营的众筹平台上依法发布了“${project.title}”创业项目，乙方在充分阅读并理解该项目商业计划书、演示文稿及音视频材料后，自愿参与该项目的众筹认购。甲、乙双方经友好协商，达成如下意向认购协议：
     </p>`,
  });

  blocks.push({
    cls: "section",
    html: `
     <h2 class="clause-title">第一条 认购标的与金额</h2>
     <p class="clause-text">1.1 乙方自愿认购甲方发起的“${project.title}”项目份额。</p>`,
  });

  blocks.push({
    cls: "",
    html: `
     <p class="clause-text">1.2 本次意向认购总金额为：</p>
     <div class="contract-amount">
      <div class="amount-line">
       <span>人民币（小写）</span>
       <b>￥<span id="contract-amount-lower">——</span> 元</b>
      </div>
      <div class="amount-line">
       <span>人民币（大写）</span>
       <b id="contract-amount-upper">待填写</b>
      </div>
     </div>`,
  });

  const clauses = [
    {
      title: "第二条 认购意向与资金交割约定",
      items: [
        "2.1 本协议为双方达成的正式众筹意向认购契约。乙方签署本协议即代表其具有真实的认购意愿与资金履约能力。",
        "2.2 双方确认，本协议签署后，具体资金交割、股权登记或产品回报交付事宜由甲、乙双方依据本协议确定的金额另行办理线下结算与交接手续，丙方仅提供信息撮合与电子契约存证服务。",
      ],
    },
    {
      title: "第三条 甲方的权利与义务",
      items: [
        "3.1 甲方保证所发布的项目信息、商业计划书、演示文稿及音视频材料真实、合法、有效，不存在虚假陈述或侵犯第三方知识产权的情形。",
        "3.2 甲方应严格按照项目公示的资金目标与推进计划使用筹集资金，并定期向乙方披露项目研发、生产及运营进度。",
        "3.3 若项目在众筹期满后未能达到设定的最低资金目标，甲方有义务无条件解除本意向协议，不得要求乙方继续履行出资义务。",
      ],
    },
    {
      title: "第四条 乙方的权利与义务",
      items: [
        "4.1 乙方有权通过丙方平台提供的即时通讯工具向甲方咨询项目细节，并要求甲方提供必要的项目说明。",
        "4.2 乙方承诺用于本次认购的资金来源合法，且具备相应的风险识别与承受能力。",
        "4.3 乙方签署本协议后，不得无故单方面撤销认购意向，否则需承担由此给甲方项目筹备造成的直接信誉损失。",
      ],
    },
    {
      title: "第五条 创业投资风险提示与免责声明",
      items: [
        "5.1 乙方已充分知晓，早期创业项目受市场环境、技术研发、政策调整及团队运营能力影响，存在众筹失败、产品延期交付或项目终止的客观商业风险。",
        "5.2 丙方作为信息展示与电子合同存证平台，不对甲方的商业信誉及项目最终盈利能力作任何形式的担保。因项目本身引发的商业纠纷由甲、乙双方自行协商解决。",
      ],
    },
    {
      title: "第六条 违约责任与争议解决",
      items: [
        "6.1 任何一方违反本协议第三条或第四条之约定，均构成违约，守约方有权依据本电子合同追究违约方的相应法律责任。",
        "6.2 因履行本协议发生的任何争议，双方应首先通过友好协商解决；协商不成的，任何一方均有权向甲方所在地人民法院提起诉讼。",
      ],
    },
    {
      title: "第七条 协议生效与电子存证",
      items: [
        "7.1 本协议自乙方在丙方平台确认签署、并取得本协议编号与签署时间之时起正式生效。",
        "7.2 本协议以电子文本形式由丙方保存，与纸质手写签字合同具有同等的契约约束力。",
      ],
    },
  ];

  clauses.forEach((clause) => {
    // 每一条条款作为一个整体，不会被拆到两页
    blocks.push({
      cls: "section",
      html: `<h2 class="clause-title">${clause.title}</h2>${clause.items
        .map((text) => `<p class="clause-text">${text}</p>`)
        .join("")}`,
    });
  });

  blocks.push({
    cls: "end",
    html: `
     <p class="contract-end">（以下无正文）</p>
     <div class="contract-signature">
      <div class="sign-party">
       <p class="sign-party-label">甲方（盖章）</p>
       <div class="sign-area">
        <div class="sign-stamp">
         <p class="sign-party-name">${CREATOR.name}</p>
         <div class="sign-seal" data-seal aria-hidden="true"></div>
        </div>
       </div>
       <p class="sign-party-date">签署日期：<span>${publishDateText}</span></p>
      </div>
      <div class="sign-party">
       <p class="sign-party-label">乙方（签字）</p>
       <div class="sign-area">
        <p class="sign-hand">${INVESTOR.name}</p>
       </div>
       <p class="sign-party-date">签署日期：<span data-sign-date>——</span></p>
       <p class="sign-party-agree">${icon("ri-checkbox-circle-fill")}<span>已阅读并同意上述全部条款</span></p>
      </div>
      <p class="sign-time" data-sign-time hidden>签署时间：——</p>
     </div>`,
  });

  return blocks;
}

function pageTemplate() {
  return `
   <div id="top" class="relative min-h-screen">
    <div class="lg-ambient" aria-hidden="true"></div>
    ${headerTemplate({ active: "hall", hallHref: "./index.html#hall", homeHref: "./index.html" })}

    <div class="detail-crumb">
     <nav class="detail-crumb-inner mx-auto max-w-[1440px] px-4 md:px-10" aria-label="面包屑">
      <a class="crumb-link" href="./index.html#hall">项目大厅</a>
      ${icon("ri-arrow-right-s-line", "crumb-sep")}
      <a class="crumb-link" href="./project.html?id=${project.id}">项目详情</a>
      ${icon("ri-arrow-right-s-line", "crumb-sep")}
      <a class="crumb-link crumb-title" href="./project.html?id=${project.id}">${project.title}</a>
      ${icon("ri-arrow-right-s-line", "crumb-sep")}
      <span class="crumb-current" aria-current="page">合同签署</span>
     </nav>
    </div>

    <main class="detail-page mx-auto max-w-[1440px] px-4 md:px-10">
     <div class="contract-layout">
      <div id="contract-pages" class="contract-pages"></div>

      <aside class="sign-panel">
       <p class="sign-eyebrow">合同信息</p>
       <h2 class="sign-title">认购金额</h2>
       <div class="sign-input">
        <span>￥</span>
        <input
         id="sign-amount"
         type="number"
         inputmode="decimal"
         min="0"
         step="0.01"
         max="${project.limit}"
         placeholder="0.00"
        />
       </div>
       <p class="sign-hint">单人限额 ¥${project.limit.toLocaleString("zh-CN")}</p>
       <p class="sign-error" id="sign-error" hidden></p>
       <div class="sign-upper">
        <span>人民币（大写）</span>
        <b id="sign-upper">待填写</b>
       </div>
       <label class="sign-agree">
        <input type="checkbox" id="sign-agree" />
        <span>我已阅读并同意《众筹项目意向认购协议》</span>
       </label>
       <button type="button" class="sign-submit" id="sign-submit" disabled>确认并签署</button>
      </aside>
     </div>
    </main>
   </div>
  `;
}

app.innerHTML = pageTemplate();
document.title = `合同签署 · ${project.title} · 双创众筹管理系统`;

bindNavState();
bindDemoLinks();

// ---- A4 分页：按可用高度把块依次塞进每一页，塞不下就换页 ----
const pageHost = document.querySelector("#contract-pages");

function createPage() {
  const page = document.createElement("article");
  page.className = "contract-page";
  page.innerHTML = `
   <div class="page-body"></div>
   <footer class="page-foot">
    <span>合同编号：${contractNo}</span>
    <span class="page-no"></span>
   </footer>
  `;
  pageHost.appendChild(page);
  return page;
}

function paginate() {
  const blocks = contractBlocks();
  let page = createPage();
  let body = page.querySelector(".page-body");

  blocks.forEach((block) => {
    const node = document.createElement("div");
    node.className = `contract-block${block.cls ? ` ${block.cls}` : ""}`;
    node.innerHTML = block.html;
    body.appendChild(node);

    const overflow = body.scrollHeight > body.clientHeight + 1;
    if (overflow && body.children.length > 1) {
      body.removeChild(node);
      page = createPage();
      body = page.querySelector(".page-body");
      body.appendChild(node);
    }
  });

  // 末页若太空，把上一页末尾的块挪下去，避免只剩一枚印章的"孤页"
  const pages = Array.from(pageHost.querySelectorAll(".contract-page"));
  const capacity = pages[0].querySelector(".page-body").clientHeight;

  // 内容实际高度：clientHeight 在内容不足时会等于容器高度，不能用 scrollHeight 判断
  const filledHeight = (body) => {
    const kids = body.children;
    if (!kids.length) return 0;
    const top = body.getBoundingClientRect().top;
    const bottom = kids[kids.length - 1].getBoundingClientRect().bottom;
    return bottom - top;
  };

  if (pages.length > 1) {
    const lastBody = pages[pages.length - 1].querySelector(".page-body");
    const prevBody = pages[pages.length - 2].querySelector(".page-body");

    while (filledHeight(lastBody) < capacity * 0.3 && prevBody.children.length > 2) {
      const moved = prevBody.lastElementChild;
      prevBody.removeChild(moved);
      lastBody.insertBefore(moved, lastBody.firstChild);
    }
  }

  pages.forEach((item, index) => {
    item.querySelector(".page-no").textContent = `第 ${index + 1} 页 / 共 ${pages.length} 页`;
  });
}

paginate();

// 电子印章用 SVG 图形绘制：压在名称之上，但不产生重叠的文字节点
function stampSeal() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<circle cx="50" cy="50" r="47" fill="none" stroke="#b4362e" stroke-width="2.4"/>
<circle cx="50" cy="50" r="40.5" fill="none" stroke="#b4362e" stroke-width="0.7"/>
<text x="50" y="45" text-anchor="middle" font-family="SimSun, serif" font-size="12" fill="#b4362e">${CREATOR.name}</text>
<text x="50" y="64" text-anchor="middle" font-family="SimSun, serif" font-size="9" letter-spacing="1.4" fill="#b4362e">电子确认</text>
<text x="50" y="78" text-anchor="middle" font-family="SimSun, serif" font-size="5.4" letter-spacing="1" fill="#b4362e">DIGITAL SEAL</text>
</svg>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  document.querySelectorAll("[data-seal]").forEach((node) => {
    node.style.backgroundImage = url;
  });
}

stampSeal();

// ---- 金额与签署 ----
const amountInput = document.querySelector("#sign-amount");
const agreeInput = document.querySelector("#sign-agree");
const submitButton = document.querySelector("#sign-submit");
const errorText = document.querySelector("#sign-error");
const upperText = document.querySelector("#sign-upper");
const contractLower = document.querySelector("#contract-amount-lower");
const contractUpper = document.querySelector("#contract-amount-upper");

// 输入框里最多保留两位小数
function limitDecimals(raw) {
  const dot = raw.indexOf(".");
  if (dot === -1) return raw;
  return raw.length - dot - 1 > 2 ? raw.slice(0, dot + 3) : raw;
}

function refresh() {
  const raw = limitDecimals(amountInput.value.trim());
  if (raw !== amountInput.value) amountInput.value = raw;

  const value = Number(raw);
  const hasValue = raw !== "" && Number.isFinite(value) && value > 0;
  const overLimit = hasValue && value > project.limit;

  if (hasValue && !overLimit) {
    upperText.textContent = toChineseAmount(value);
    contractLower.textContent = amountText(value);
    contractUpper.textContent = toChineseAmount(value);
  } else {
    upperText.textContent = "待填写";
    contractLower.textContent = "——";
    contractUpper.textContent = "待填写";
  }

  errorText.hidden = !overLimit;
  if (overLimit) {
    errorText.textContent = `超出单人限额 ¥${project.limit.toLocaleString("zh-CN")}，请调整认购金额。`;
  }

  submitButton.disabled = !(hasValue && !overLimit && agreeInput.checked);
}

amountInput.addEventListener("input", refresh);
agreeInput.addEventListener("change", refresh);

// 签署记录：盖章、日期、金额与签署时间在确认后一次写入
function buildSignedRecord(amount) {
  const at = new Date();
  const dateText = `${at.getFullYear()}年${at.getMonth() + 1}月${at.getDate()}日`;
  const timeText = `${dateText} ${pad(at.getHours())}:${pad(at.getMinutes())}:${pad(at.getSeconds())}`;

  const investorEmail = readUser()?.email;
  return { amount, contractNo, investorEmail, dateText, timeText, signedAt: at.toISOString() };
}

function applySignedRecord(record) {
  document.querySelectorAll("[data-sign-date]").forEach((item) => {
    item.textContent = record.dateText;
  });

  const timeNode = document.querySelector("[data-sign-time]");
  if (timeNode) {
    timeNode.textContent = `签署时间：${record.timeText}`;
    timeNode.hidden = false;
  }

  if (record.amount > 0) {
    contractLower.textContent = amountText(record.amount);
    contractUpper.textContent = toChineseAmount(record.amount);
    upperText.textContent = toChineseAmount(record.amount);
  }

  amountInput.value = record.amount > 0 ? String(record.amount) : "";
  amountInput.disabled = true;
  agreeInput.checked = true;
  agreeInput.disabled = true;
  errorText.hidden = true;
  submitButton.textContent = "已签署";
  submitButton.disabled = true;
}

// 签署成功弹窗：5 秒倒计时返回详情页，可手动返回或留下继续看
const dialog = document.createElement("div");
dialog.className = "sign-dialog";
dialog.hidden = true;
dialog.innerHTML = `
 <div class="sign-dialog-card" role="dialog" aria-modal="true" aria-labelledby="sign-dialog-title">
  <span class="sign-dialog-icon">${icon("ri-checkbox-circle-fill")}</span>
  <h2 class="sign-dialog-title" id="sign-dialog-title">签署成功</h2>
  <p class="sign-dialog-copy"><span id="sign-countdown">5</span> 秒后返回项目详情页</p>
  <div class="sign-dialog-actions">
   <button type="button" class="sign-dialog-btn is-ghost" id="sign-stay">再看看</button>
   <button type="button" class="sign-dialog-btn is-primary" id="sign-back">返回项目详情</button>
  </div>
 </div>
`;
document.body.appendChild(dialog);

let countdownTimer = null;
let secondsLeft = 5;

const countdownNode = dialog.querySelector("#sign-countdown");

function goToProject() {
  window.clearInterval(countdownTimer);
  window.location.href = `./project.html?id=${project.id}&signed=1`;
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
      goToProject();
    }
  }, 1000);
}

function openDialog() {
  dialog.hidden = false;
  dialog.querySelector("#sign-back").focus();
  startCountdown();
}

dialog.querySelector("#sign-back").addEventListener("click", goToProject);

dialog.querySelector("#sign-stay").addEventListener("click", () => {
  window.clearInterval(countdownTimer);
  dialog.hidden = true;
});

submitButton.addEventListener("click", () => {
  const record = buildSignedRecord(Number(amountInput.value) || 0);
  writeSigned(project.id, record);
  applySignedRecord(record);
  openDialog();
});

// 只有当前登录用户自己的签署凭证才回显；未登录或其他用户的旧凭证一律重新填写
const storedRecord = signedRecord(project.id);
const signedOwner = readUser();
const ownedRecord =
  storedRecord &&
  signedOwner &&
  storedRecord.investorEmail &&
  storedRecord.investorEmail === signedOwner.email
    ? storedRecord
    : null;
if (ownedRecord) {
  applySignedRecord(ownedRecord);
} else {
  refresh();
}
})();
