import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'landing',
  mark: '✦',
  title: { zh: '产品官网', en: 'Product Site' },
  tagline: { zh: '把想法讲清楚，让访客愿意留下', en: 'Tell the story, turn visitors into believers' },
  color: '#1d4ed8',
  defaults: { search: false, seed: false },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const T = (z, e) => tx(lang, z, e);
  const title = ctx.title;

  const strings = {
    navFeatures: T('功能', 'Features'),
    navPricing: T('定价', 'Pricing'),
    navFaq: T('常见问题', 'FAQ'),
    navCta: T('免费开始', 'Get started'),
    heroBadge: T('✦ 全新上线 · v2.0', '✦ New · v2.0'),
    heroTitle1: T('让想法，', 'Ship your idea,'),
    heroTitleEm: T('更快上线。', 'beautifully fast.'),
    heroSub: T('从一句描述到一个真正可用的产品页面，只需要几分钟。清晰、克制、为转化而生。', 'From a single sentence to a page that works — clear, focused and built to convert.'),
    heroCta1: T('免费开始 →', 'Start free →'),
    heroCta2: T('了解功能', 'Explore features'),
    proof1: T('分钟即可上线', 'min to launch'),
    proof2: T('无需写代码', 'code required'),
    proof3: T('稳定在线率', 'uptime'),
    mockLabel: T('本周增长', 'Weekly growth'),
    mockTask1: T('新访客注册', 'New signups'),
    mockTask2: T('转化率提升', 'Conversion lift'),
    mockLive: T('实时', 'Live'),
    mockFloat: T('已发布上线', 'Published & live'),
    mockFloatSub: T('平均 2 分钟完成部署', 'Deployed in 2 min on average'),
    featKicker: T('功能', 'Features'),
    featTitle: T('把复杂留给我们，把简单留给你', 'We take the complexity, you take the credit'),
    featSub: T('每一个细节都为速度和清晰度而设计。', 'Every detail tuned for speed and clarity.'),
    f1Title: T('极速搭建', 'Fast by default'),
    f1Body: T('从想法到上线只需几步，页面轻量、加载飞快，访客无需等待。', 'Go from idea to live in a few steps. Lightweight pages that load instantly.'),
    f2Title: T('专注转化', 'Built to convert'),
    f2Body: T('清晰的信息层级与行动引导，把每一位访客带到你想让他去的地方。', 'Clear hierarchy and focused calls to action guide every visitor to the next step.'),
    f3Title: T('安心可靠', 'Calm and reliable'),
    f3Body: T('自动化检查与版本记录，每次修改都有迹可循，随时回到最好的版本。', 'Automatic checks and version history mean every change is traceable and reversible.'),
    priceKicker: T('定价', 'Pricing'),
    priceTitle: T('简单透明的价格', 'Simple, honest pricing'),
    priceSub: T('随时升级或取消，没有隐藏费用。', 'Upgrade or cancel anytime. No hidden fees.'),
    monthly: T('月付', 'Monthly'),
    yearly: T('年付', 'Yearly'),
    saveBadge: T('省 16%', 'save 16%'),
    perMonth: T('每月', '/mo'),
    popular: T('最受欢迎', 'Most popular'),
    plan1: T('基础版', 'Starter'),
    plan1Desc: T('适合个人项目与初次尝试', 'For personal projects and first tries'),
    plan2: T('专业版', 'Pro'),
    plan2Desc: T('适合成长中的团队与产品', 'For growing teams and products'),
    plan3: T('团队版', 'Studio'),
    plan3Desc: T('适合需要更多协作的团队', 'For teams that need more'),
    planCta: T('开始使用', 'Get started'),
    p1f1: T('1 个应用', '1 app'),
    p1f2: T('基础模板', 'Core templates'),
    p1f3: T('本地数据存储', 'Local data'),
    p2f1: T('无限应用', 'Unlimited apps'),
    p2f2: T('全部生成能力', 'All generation features'),
    p2f3: T('版本历史与分享', 'Versions & sharing'),
    p3f1: T('包含专业版全部功能', 'Everything in Pro'),
    p3f2: T('团队协作空间', 'Team workspace'),
    p3f3: T('优先支持', 'Priority support'),
    faqKicker: T('常见问题', 'FAQ'),
    faqTitle: T('你可能想知道的', 'Questions, answered'),
    q1: T('这个页面是用来做什么的？', 'What is this page for?'),
    a1: T('它是一个产品介绍与获客落地页：讲清楚价值、展示方案，并收集潜在客户的联系方式。', 'It introduces the product, explains the value and collects contact details from interested visitors.'),
    q2: T('联系表单的数据保存在哪里？', 'Where do contact form submissions go?'),
    a2: T('在这个 Demo 中，提交内容保存在你自己的浏览器本地（下方本地收件箱可以看到），不会离开这台设备。', 'In this demo, submissions stay in your own browser — you can see them in the local inbox below. They never leave this device.'),
    q3: T('可以随时更改定价或文案吗？', 'Can I change pricing or copy anytime?'),
    a3: T('可以。回到对话里直接描述修改，例如“加上年付优惠”或“改成暗色主题”，会生成新的版本。', 'Yes. Describe the change in the chat — e.g. “change the accent color” or “switch to a dark theme” — and a new version is created.'),
    q4: T('支持哪些设备？', 'Which devices are supported?'),
    a4: T('布局完全响应式，桌面、平板和手机都能获得清晰顺手的浏览体验。', 'The layout is fully responsive and feels clear on desktop, tablet and phone.'),
    contactKicker: T('联系我们', 'Contact'),
    contactTitle: T('开始你的下一步', 'Start your next step'),
    contactSub: T('留下联系方式，我们会尽快与你联系。', 'Leave your details and we will get back to you shortly.'),
    name: T('姓名', 'Name'),
    namePh: T('你的名字', 'Your name'),
    email: T('邮箱', 'Email'),
    emailPh: T('you@example.com', 'you@example.com'),
    plan: T('感兴趣的方案', 'Interested plan'),
    msg: T('想说的话', 'Message'),
    msgPh: T('简单介绍一下你的想法…', 'Tell us a little about your idea…'),
    send: T('发送消息', 'Send message'),
    errName: T('请填写姓名', 'Please enter your name'),
    errEmail: T('请填写有效的邮箱地址', 'Please enter a valid email address'),
    success: T('已收到，我们会尽快联系你。', 'Thanks — we will be in touch soon.'),
    inboxTitle: T('本地收件箱', 'Local inbox'),
    inboxEmpty: T('还没有提交记录', 'No submissions yet'),
    inboxClear: T('清空记录', 'Clear records'),
    inboxClearConfirm: T('确定清空本地收件箱吗？', 'Clear all local submissions?'),
    leadSaved: T('已保存在本地', 'Saved locally'),
    footer: T('由 Atoms Lab 生成', 'Built with Atoms Lab'),
  };

  const body = `
<nav class="landing-nav">
  <div class="nav-links">
    <a href="#features">${strings.navFeatures}</a>
    <a href="#pricing">${strings.navPricing}</a>
    <a href="#faq">${strings.navFaq}</a>
  </div>
  <a href="#contact" class="btn primary sm">${strings.navCta}</a>
</nav>

<section class="hero">
  <div class="hero-copy">
    <span class="chip accent">${strings.heroBadge}</span>
    <h1>${strings.heroTitle1}<em>${strings.heroTitleEm}</em></h1>
    <p class="hero-sub">${strings.heroSub}</p>
    <div class="hero-cta">
      <a href="#contact" class="btn primary big">${strings.heroCta1}</a>
      <a href="#features" class="btn ghost big">${strings.heroCta2}</a>
    </div>
    <div class="hero-proof">
      <div><strong>2 min</strong><span>${strings.proof1}</span></div>
      <div><strong>0</strong><span>${strings.proof2}</span></div>
      <div><strong>99.9%</strong><span>${strings.proof3}</span></div>
    </div>
  </div>
  <div class="hero-visual" aria-hidden="true">
    <div class="mock card">
      <div class="mock-top"><span class="mock-dots">● ● ●</span><span class="chip ok">${strings.mockLive}</span></div>
      <div class="mock-label">${strings.mockLabel}</div>
      <div class="mock-chart">
        <i style="height:36%"></i><i style="height:54%"></i><i style="height:44%"></i><i style="height:72%"></i><i style="height:62%"></i><i style="height:88%"></i><i style="height:100%"></i>
      </div>
      <div class="mock-row"><span class="mock-avatar"></span><div class="grow"><b>${strings.mockTask1}</b><span class="mock-line"></span></div><span class="chip accent">+24%</span></div>
      <div class="mock-row"><span class="mock-avatar alt"></span><div class="grow"><b>${strings.mockTask2}</b><span class="mock-line short"></span></div><span class="chip ok">+12%</span></div>
    </div>
    <div class="mock-float card"><span class="ok-dot">✓</span><div><b>${strings.mockFloat}</b><span>${strings.mockFloatSub}</span></div></div>
  </div>
</section>

<section id="features" class="section">
  <div class="sec-head">
    <span class="kicker">${strings.featKicker}</span>
    <h2>${strings.featTitle}</h2>
    <p>${strings.featSub}</p>
  </div>
  <div class="feature-grid">
    <article class="card feature-card"><div class="feature-icon">⚡</div><h3>${strings.f1Title}</h3><p>${strings.f1Body}</p></article>
    <article class="card feature-card"><div class="feature-icon">◎</div><h3>${strings.f2Title}</h3><p>${strings.f2Body}</p></article>
    <article class="card feature-card"><div class="feature-icon">✓</div><h3>${strings.f3Title}</h3><p>${strings.f3Body}</p></article>
  </div>
</section>

<section id="pricing" class="section">
  <div class="sec-head center">
    <span class="kicker">${strings.priceKicker}</span>
    <h2>${strings.priceTitle}</h2>
    <p>${strings.priceSub}</p>
  </div>
  <div class="price-toggle-wrap">
    <div class="pill-tabs" id="billing-toggle">
      <button type="button" data-billing="monthly" class="on">${strings.monthly}</button>
      <button type="button" data-billing="yearly">${strings.yearly} · ${strings.saveBadge}</button>
    </div>
  </div>
  <div class="price-grid">
    <article class="card plan-card">
      <h3>${strings.plan1}</h3>
      <p class="plan-desc">${strings.plan1Desc}</p>
      <div class="plan-price"><span class="price-num" data-monthly="0" data-yearly="0">0</span><span class="price-cur">${lang === 'zh' ? '¥' : '$'}</span><span class="price-per">${strings.perMonth}</span></div>
      <ul class="plan-list"><li>${strings.p1f1}</li><li>${strings.p1f2}</li><li>${strings.p1f3}</li></ul>
      <button type="button" class="btn plan-cta" data-plan="${strings.plan1}">${strings.planCta}</button>
    </article>
    <article class="card plan-card featured">
      <span class="chip accent plan-badge">${strings.popular}</span>
      <h3>${strings.plan2}</h3>
      <p class="plan-desc">${strings.plan2Desc}</p>
      <div class="plan-price"><span class="price-num" data-monthly="18" data-yearly="15">18</span><span class="price-cur">${lang === 'zh' ? '¥' : '$'}</span><span class="price-per">${strings.perMonth}</span></div>
      <ul class="plan-list"><li>${strings.p2f1}</li><li>${strings.p2f2}</li><li>${strings.p2f3}</li></ul>
      <button type="button" class="btn primary plan-cta" data-plan="${strings.plan2}">${strings.planCta}</button>
    </article>
    <article class="card plan-card">
      <h3>${strings.plan3}</h3>
      <p class="plan-desc">${strings.plan3Desc}</p>
      <div class="plan-price"><span class="price-num" data-monthly="48" data-yearly="40">48</span><span class="price-cur">${lang === 'zh' ? '¥' : '$'}</span><span class="price-per">${strings.perMonth}</span></div>
      <ul class="plan-list"><li>${strings.p3f1}</li><li>${strings.p3f2}</li><li>${strings.p3f3}</li></ul>
      <button type="button" class="btn plan-cta" data-plan="${strings.plan3}">${strings.planCta}</button>
    </article>
  </div>
</section>

<section id="faq" class="section narrow">
  <div class="sec-head center">
    <span class="kicker">${strings.faqKicker}</span>
    <h2>${strings.faqTitle}</h2>
  </div>
  <div class="faq-list">
    <details class="card faq-item"><summary>${strings.q1}</summary><p>${strings.a1}</p></details>
    <details class="card faq-item"><summary>${strings.q2}</summary><p>${strings.a2}</p></details>
    <details class="card faq-item"><summary>${strings.q3}</summary><p>${strings.a3}</p></details>
    <details class="card faq-item"><summary>${strings.q4}</summary><p>${strings.a4}</p></details>
  </div>
</section>

<section id="contact" class="section narrow">
  <div class="card contact-card">
    <div class="contact-copy">
      <span class="kicker">${strings.contactKicker}</span>
      <h2>${strings.contactTitle}</h2>
      <p>${strings.contactSub}</p>
    </div>
    <form id="lead-form" class="lead-form" novalidate autocomplete="off">
      <div class="lead-row">
        <label class="field">${strings.name}
          <input id="lead-name" class="input" placeholder="${strings.namePh}" maxlength="60">
        </label>
        <label class="field">${strings.email}
          <input id="lead-email" class="input" type="email" placeholder="${strings.emailPh}" maxlength="100">
        </label>
      </div>
      <label class="field">${strings.plan}
        <select id="lead-plan" class="input">
          <option value="${strings.plan1}">${strings.plan1}</option>
          <option value="${strings.plan2}">${strings.plan2}</option>
          <option value="${strings.plan3}">${strings.plan3}</option>
        </select>
      </label>
      <label class="field">${strings.msg}
        <textarea id="lead-msg" class="input" rows="3" placeholder="${strings.msgPh}" maxlength="500"></textarea>
      </label>
      <div id="lead-error" class="form-error" hidden></div>
      <button type="submit" class="btn primary">${strings.send}</button>
      <div id="lead-success" class="form-success" hidden>✓ ${strings.success}</div>
    </form>
  </div>
  <details class="inbox-card card" id="inbox-card">
    <summary>${strings.inboxTitle} <span id="inbox-count" class="muted">(0)</span></summary>
    <div id="inbox-list" class="inbox-list"></div>
    <button id="inbox-clear" type="button" class="btn danger sm">${strings.inboxClear}</button>
  </details>
</section>
`;

  const css = `
.landing-nav{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:28px;padding:9px 12px;border:1px solid var(--line);border-radius:999px;background:color-mix(in srgb,var(--card) 75%,transparent);backdrop-filter:blur(10px);position:sticky;top:10px;z-index:5}
.nav-links{display:flex;gap:4px}
.nav-links a{text-decoration:none;color:var(--ink-2);font-size:13px;font-weight:600;padding:6px 11px;border-radius:999px}
.nav-links a:hover{background:var(--accent-tint);color:var(--ink)}
.hero{display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:center;padding:24px 0 40px}
.hero-copy h1{font-size:clamp(36px,5.6vw,60px);line-height:1.06;letter-spacing:-.03em;margin:14px 0 16px;font-weight:650}
.hero-copy h1 em{display:block;font-style:italic;color:var(--accent);font-weight:600}
.hero-sub{color:var(--ink-2);font-size:16px;max-width:460px;line-height:1.65}
.hero-cta{display:flex;gap:10px;margin:22px 0 22px;flex-wrap:wrap}
.btn.big{padding:12px 22px;font-size:14.5px;border-radius:999px;text-decoration:none}
.hero-proof{display:flex;gap:26px;padding-top:18px;border-top:1px solid var(--line)}
.hero-proof div{display:flex;flex-direction:column;gap:1px}
.hero-proof strong{font-family:var(--font-head);font-size:22px;font-weight:650}
.hero-proof span{font-size:12px;color:var(--ink-3)}
.hero-visual{position:relative;padding:10px 4px 24px}
.mock{padding:18px;position:relative;z-index:2}
.mock-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.mock-dots{font-size:9px;color:var(--ink-3);letter-spacing:2px}
.mock-label{font-size:12px;color:var(--ink-3);font-weight:600;margin-bottom:8px}
.mock-chart{display:flex;align-items:flex-end;gap:7px;height:104px;padding:10px 4px 0;margin-bottom:14px;border-bottom:1px solid var(--line)}
.mock-chart i{flex:1;background:linear-gradient(to top,var(--accent),color-mix(in srgb,var(--accent) 35%,transparent));border-radius:6px 6px 2px 2px;opacity:.85}
.mock-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line)}
.mock-row b{display:block;font-size:12.5px;font-weight:650}
.mock-line{display:block;width:62%;height:5px;border-radius:99px;background:color-mix(in srgb,var(--ink) 10%,transparent);margin-top:5px}
.mock-line.short{width:40%}
.mock-avatar{width:28px;height:28px;border-radius:9px;background:var(--accent-soft);flex:0 0 auto}
.mock-avatar.alt{background:color-mix(in srgb,#16a34a 16%,transparent)}
.mock-float{position:absolute;right:-6px;bottom:0;display:flex;align-items:center;gap:10px;padding:11px 14px;z-index:3;box-shadow:0 20px 40px -24px rgba(0,0,0,.35)}
.mock-float b{display:block;font-size:12.5px;font-weight:650}
.mock-float span:not(.ok-dot){font-size:11px;color:var(--ink-3)}
.ok-dot{width:28px;height:28px;border-radius:50%;background:#16a34a;color:#fff;display:grid;place-items:center;font-size:13px;flex:0 0 auto}
.section{padding:44px 0 8px}
.section.narrow{max-width:760px;margin:0 auto}
.sec-head{margin-bottom:22px;max-width:560px}
.sec-head.center{text-align:center;margin-left:auto;margin-right:auto}
.kicker{display:inline-block;font-size:11.5px;font-weight:700;letter-spacing:.12em;color:var(--accent);margin-bottom:8px}
.sec-head h2{font-size:clamp(26px,3.6vw,36px);letter-spacing:-.02em}
.sec-head p{color:var(--ink-2);margin-top:9px;font-size:14.5px}
.feature-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.feature-card{padding:20px}
.feature-icon{width:40px;height:40px;border-radius:12px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;font-size:18px;margin-bottom:14px}
.feature-card h3{font-size:16px;margin-bottom:7px}
.feature-card p{color:var(--ink-2);font-size:13.5px;line-height:1.65}
.price-toggle-wrap{display:flex;justify-content:center;margin-bottom:18px}
.price-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;align-items:stretch}
.plan-card{padding:22px 20px;display:flex;flex-direction:column;gap:8px;position:relative}
.plan-card.featured{border-color:var(--accent);box-shadow:0 18px 44px -30px var(--accent)}
.plan-badge{position:absolute;top:-11px;left:50%;transform:translateX(-50%)}
.plan-card h3{font-size:16px}
.plan-desc{font-size:12.5px;color:var(--ink-3)}
.plan-price{display:flex;align-items:baseline;gap:3px;margin:6px 0 4px}
.price-num{font-family:var(--font-head);font-size:38px;font-weight:680;line-height:1;font-variant-numeric:tabular-nums}
.price-cur{font-size:17px;font-weight:650}
.price-per{font-size:12px;color:var(--ink-3);margin-left:2px}
.plan-list{list-style:none;margin:10px 0 16px;padding:0;display:flex;flex-direction:column;gap:7px;font-size:13px;color:var(--ink-2);flex:1}
.plan-list li{display:flex;align-items:center;gap:8px}
.plan-list li::before{content:'✓';color:var(--accent);font-weight:700;font-size:12px}
.plan-card .plan-cta{width:100%;text-decoration:none}
.faq-list{display:flex;flex-direction:column;gap:9px}
.faq-item{padding:0;overflow:hidden}
.faq-item summary{cursor:pointer;padding:15px 18px;font-weight:650;font-size:14px;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px}
.faq-item summary::-webkit-details-marker{display:none}
.faq-item summary::after{content:'+';color:var(--ink-3);font-size:18px;line-height:1;transition:transform .15s}
.faq-item[open] summary::after{transform:rotate(45deg)}
.faq-item p{padding:0 18px 16px;color:var(--ink-2);font-size:13.5px;line-height:1.7;margin:0}
.contact-card{padding:26px;display:grid;grid-template-columns:.8fr 1.2fr;gap:28px;align-items:start}
.contact-copy h2{font-size:26px;margin:4px 0 8px}
.contact-copy p{color:var(--ink-2);font-size:13.5px;line-height:1.7}
.lead-form{display:flex;flex-direction:column;gap:11px}
.lead-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.form-error{font-size:12.5px;color:#dc2626;background:color-mix(in srgb,#dc2626 10%,transparent);padding:7px 10px;border-radius:8px}
.form-success{font-size:13px;color:#15803d;background:color-mix(in srgb,#16a34a 12%,transparent);padding:9px 12px;border-radius:10px;font-weight:600}
.inbox-card{margin-top:14px;padding:0;overflow:hidden}
.inbox-card summary{cursor:pointer;padding:12px 16px;font-size:13px;font-weight:650;list-style:none;display:flex;align-items:center;gap:6px}
.inbox-card summary::-webkit-details-marker{display:none}
.inbox-card summary::after{content:'▾';margin-left:auto;color:var(--ink-3)}
.inbox-card[open] summary::after{transform:rotate(180deg)}
.inbox-list{padding:0 16px}
.inbox-empty{padding:14px 0;color:var(--ink-3);font-size:12.5px}
.inbox-item{padding:10px 0;border-top:1px solid var(--line);font-size:12.5px}
.inbox-item .ii-top{display:flex;gap:8px;align-items:center;font-weight:650}
.inbox-item .ii-top span{font-weight:500;color:var(--ink-3)}
.inbox-item .ii-msg{color:var(--ink-2);margin-top:3px;line-height:1.55}
.inbox-card .btn{margin:6px 16px 14px}
@media (max-width:860px){
  .hero{grid-template-columns:1fr;gap:18px;padding-top:10px}
  .hero-visual{max-width:520px}
  .feature-grid,.price-grid{grid-template-columns:1fr}
  .plan-card.featured{order:-1}
  .contact-card{grid-template-columns:1fr;gap:18px;padding:20px}
}
@media (max-width:640px){
  .landing-nav{position:static;padding:7px 10px}
  .nav-links{gap:0}
  .nav-links a{padding:6px 8px;font-size:12.5px}
  .hero-proof{gap:16px}
  .lead-row{grid-template-columns:1fr}
  .mock-float{right:0}
}
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), '')}
let data = loadData();
function ensureData(){
  if(!data || !Array.isArray(data.leads)) data = { leads: [] };
}
ensureData();
let billing = 'monthly';

function renderPricing(){
  $all('#billing-toggle button').forEach(function(b){
    b.classList.toggle('on', b.getAttribute('data-billing') === billing);
  });
  $all('.price-num').forEach(function(el){
    const v = el.getAttribute(billing === 'yearly' ? 'data-yearly' : 'data-monthly');
    if(v != null) el.textContent = v;
  });
}
$all('#billing-toggle button').forEach(function(btn){
  btn.addEventListener('click', function(){
    billing = btn.getAttribute('data-billing');
    renderPricing();
  });
});
$all('.plan-cta').forEach(function(btn){
  btn.addEventListener('click', function(){
    const plan = btn.getAttribute('data-plan');
    const sel = $('#lead-plan');
    if(sel && plan){
      for(let i = 0; i < sel.options.length; i++){
        if(sel.options[i].value === plan){ sel.selectedIndex = i; break; }
      }
    }
    const contact = $('#contact');
    if(contact) contact.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const name = $('#lead-name');
    if(name) setTimeout(function(){ name.focus(); }, 350);
  });
});

function renderInbox(){
  const list = $('#inbox-list');
  const count = $('#inbox-count');
  const clear = $('#inbox-clear');
  if(!list) return;
  const leads = data.leads.slice().sort(function(a, b){ return b.ts - a.ts; });
  if(count) count.textContent = '(' + leads.length + ')';
  if(clear) clear.style.display = leads.length ? '' : 'none';
  if(!leads.length){
    list.innerHTML = '<div class="inbox-empty">' + esc(STR.inboxEmpty) + '</div>';
    return;
  }
  list.innerHTML = leads.map(function(l){
    return '<div class="inbox-item">' +
      '<div class="ii-top">' + esc(l.name) + '<span>' + esc(l.email) + ' · ' + esc(l.plan || '') + '</span></div>' +
      (l.message ? '<div class="ii-msg">' + esc(l.message) + '</div>' : '') +
    '</div>';
  }).join('');
}
function validEmail(v){
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(String(v || '').trim());
}
$('#lead-form').addEventListener('submit', function(e){
  e.preventDefault();
  const nameEl = $('#lead-name');
  const emailEl = $('#lead-email');
  const msgEl = $('#lead-msg');
  const planEl = $('#lead-plan');
  const errEl = $('#lead-error');
  const okEl = $('#lead-success');
  const name = nameEl.value.trim();
  const email = emailEl.value.trim();
  if(!name){ errEl.textContent = STR.errName; errEl.hidden = false; nameEl.focus(); return; }
  if(!validEmail(email)){ errEl.textContent = STR.errEmail; errEl.hidden = false; emailEl.focus(); return; }
  errEl.hidden = true;
  data.leads.push({
    id: uid(), name: name, email: email,
    plan: planEl ? planEl.value : '',
    message: msgEl.value.trim(),
    ts: Date.now()
  });
  saveData(data);
  nameEl.value = ''; emailEl.value = ''; msgEl.value = '';
  okEl.hidden = false;
  renderInbox();
  showToast(STR.leadSaved);
  setTimeout(function(){ okEl.hidden = true; }, 4200);
});
$('#inbox-clear').addEventListener('click', function(){
  if(!data.leads.length) return;
  if(!window.confirm(STR.inboxClearConfirm)) return;
  data.leads = [];
  saveData(data);
  renderInbox();
});

initChrome(function(){
  data = { leads: [] };
  saveData(data);
  billing = 'monthly';
  renderPricing();
  renderInbox();
});
renderPricing();
renderInbox();
`;

  return { body, css: css + appFootCss(), js };
}
