function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const CLAUSES = [
  {
    title: '第二条 认购意向与资金交割约定',
    items: [
      '2.1 本协议为双方达成的正式众筹意向认购契约。乙方签署本协议即代表其具有真实的认购意愿与资金履约能力。',
      '2.2 双方确认，本协议签署后，具体资金交割、股权登记或产品回报交付事宜由甲、乙双方依据本协议确定的金额另行办理线下结算与交接手续，丙方仅提供信息撮合与电子契约存证服务。',
    ],
  },
  {
    title: '第三条 甲方的权利与义务',
    items: [
      '3.1 甲方保证所发布的项目信息、商业计划书、演示文稿及音视频材料真实、合法、有效，不存在虚假陈述或侵犯第三方知识产权的情形。',
      '3.2 甲方应严格按照项目公示的资金目标与推进计划使用筹集资金，并定期向乙方披露项目研发、生产及运营进度。',
      '3.3 若项目在众筹期满后未能达到设定的最低资金目标，甲方有义务无条件解除本意向协议，不得要求乙方继续履行出资义务。',
    ],
  },
  {
    title: '第四条 乙方的权利与义务',
    items: [
      '4.1 乙方有权通过丙方平台提供的即时通讯工具向甲方咨询项目细节，并要求甲方提供必要的项目说明。',
      '4.2 乙方承诺用于本次认购的资金来源合法，且具备相应的风险识别与承受能力。',
      '4.3 乙方签署本协议后，不得无故单方面撤销认购意向，否则需承担由此给甲方项目筹备造成的直接信誉损失。',
    ],
  },
  {
    title: '第五条 创业投资风险提示与免责声明',
    items: [
      '5.1 乙方已充分知晓，早期创业项目受市场环境、技术研发、政策调整及团队运营能力影响，存在众筹失败、产品延期交付或项目终止的客观商业风险。',
      '5.2 丙方作为信息展示与电子合同存证平台，不对甲方的商业信誉及项目最终盈利能力作任何形式的担保。因项目本身引发的商业纠纷由甲、乙双方自行协商解决。',
    ],
  },
  {
    title: '第六条 违约责任与争议解决',
    items: [
      '6.1 任何一方违反本协议第三条或第四条之约定，均构成违约，守约方有权依据本电子合同追究违约方的相应法律责任。',
      '6.2 因履行本协议发生的任何争议，双方应首先通过友好协商解决；协商不成的，任何一方均有权向甲方所在地人民法院提起诉讼。',
    ],
  },
  {
    title: '第七条 协议生效与电子存证',
    items: [
      '7.1 本协议自乙方在丙方平台确认签署、并取得本协议编号与签署时间之时起正式生效。',
      '7.2 本协议以电子文本形式由丙方保存，与纸质手写签字合同具有同等的契约约束力。',
    ],
  },
]

export function buildContractBlocks(data) {
  const {
    contractNo,
    projectTitle,
    creatorName,
    creatorEmail,
    investorName,
    investorEmail,
    publishDateText,
    signedDateText,
    signedTimeText,
    signed,
  } = data

  const blocks = []

  blocks.push({
    cls: 'head',
    html: `
      <header class="contract-head">
        <p class="contract-no">合同编号：${escapeHtml(contractNo)}</p>
        <h1 class="contract-title">众筹项目意向认购协议</h1>
      </header>`,
  })

  blocks.push({
    cls: 'parties',
    html: `
      <div class="contract-parties">
        <div class="party-row">
          <span>甲方（项目发起人）</span>
          <b>${escapeHtml(creatorName)}</b>
          <em>${escapeHtml(creatorEmail)}</em>
        </div>
        <div class="party-row">
          <span>乙方（意向认购人）</span>
          <b>${escapeHtml(investorName)}</b>
          <em>${escapeHtml(investorEmail)}</em>
        </div>
        <div class="party-row">
          <span>丙方（平台服务方）</span>
          <b>国家双创众筹管理系统</b>
          <em>crowd.gov.demo</em>
        </div>
      </div>`,
  })

  blocks.push({
    cls: 'preamble',
    html: `
      <p class="contract-preamble">
        鉴于甲方在丙方运营的众筹平台上依法发布了“${escapeHtml(projectTitle)}”创业项目，乙方在充分阅读并理解该项目商业计划书、演示文稿及音视频材料后，自愿参与该项目的众筹认购。甲、乙双方经友好协商，达成如下意向认购协议：
      </p>`,
  })

  blocks.push({
    cls: 'section',
    html: `
      <h2 class="clause-title">第一条 认购标的与金额</h2>
      <p class="clause-text">1.1 乙方自愿认购甲方发起的“${escapeHtml(projectTitle)}”项目份额。</p>`,
  })

  blocks.push({
    cls: '',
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
  })

  CLAUSES.forEach((clause) => {
    blocks.push({
      cls: 'section',
      html: `<h2 class="clause-title">${clause.title}</h2>${clause.items
        .map((text) => `<p class="clause-text">${text}</p>`)
        .join('')}`,
    })
  })

  blocks.push({
    cls: 'end',
    html: `
      <p class="contract-end">（以下无正文）</p>
      <div class="contract-signature">
        <div class="sign-party">
          <p class="sign-party-label">甲方（盖章）</p>
          <div class="sign-area">
            <div class="sign-stamp">
              <p class="sign-party-name">${escapeHtml(creatorName)}</p>
              <div class="sign-seal" data-seal aria-hidden="true"></div>
            </div>
          </div>
          <p class="sign-party-date">签署日期：<span>${escapeHtml(publishDateText)}</span></p>
        </div>
        <div class="sign-party">
          <p class="sign-party-label">乙方（签字）</p>
          <div class="sign-area">
            <p class="sign-hand">${escapeHtml(investorName)}</p>
          </div>
          <p class="sign-party-date">签署日期：<span data-sign-date>${signed ? escapeHtml(signedDateText) : '——'}</span></p>
          <p class="sign-party-agree"><i class="ri-checkbox-circle-fill"></i><span>已阅读并同意上述全部条款</span></p>
        </div>
        <p class="sign-time" data-sign-time ${signed ? '' : 'hidden'}>签署时间：${signed ? escapeHtml(signedTimeText) : '——'}</p>
      </div>`,
  })

  return blocks
}
