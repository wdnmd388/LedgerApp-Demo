/* ==========================================================================
   LedgerApp 交互原型 · 逻辑
   - 纯原生 JS，无依赖、无网络请求；所有账单均为程序生成的虚构数据。
   - 数据结构参考 docs/wireframes.md §7（UI 需求示意），正式类型以 Codex 契约为准。
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- 基础工具 ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NOW = new Date(2026, 11, 31, 14, 20); // 原型固定"现在"，保证演示一致
  const DATA_START = new Date(2026, 0, 1).getTime();
  const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- 图标（lucide 风格线性图标，实现时替换为 lucide-react） ---------- */
  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
    receipt: '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    chart: '<path d="M3 20h18"/><path d="M6.5 16v-5M11 16V6M15.5 16v-8M20 16v-3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4V8Z"/><circle cx="12" cy="13.5" r="3.5"/>',
    clip: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h4"/>',
    wave: '<path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5.5 5h13L21 13v6H3v-6l2.5-8Z"/>',
    // 分类
    utensils: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 3c-1.7 0-3 2.2-3 5.5S15.3 13 17 13v8"/>',
    car: '<path d="M4 17v-4.5L6 7h12l2 5.5V17z"/><path d="M4 12.5h16"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
    bag: '<path d="M5 8h14l-1 12.5H6L5 8Z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
    box: '<path d="M3 8 12 3l9 5v8l-9 5-9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5-6-3.5Z"/>',
    house: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9S9.5 5.6 12 3Z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    dots: '<circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/>',
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
  const spinner = () => '<span class="spinner" aria-hidden="true"></span>';

  /* ---------- 分类与币种 ---------- */
  const CATS = {
    餐饮: { c: '#FF9F0A', i: 'utensils' }, 交通: { c: '#0A84FF', i: 'car' }, 购物: { c: '#FF375F', i: 'bag' },
    日用: { c: '#30B0C7', i: 'box' }, 娱乐: { c: '#BF5AF2', i: 'play' }, 居住: { c: '#AC8E68', i: 'house' },
    医疗: { c: '#FF453A', i: 'heart' }, 学习: { c: '#5E5CE6', i: 'book' }, 旅行: { c: '#32ADE6', i: 'globe' },
    工资: { c: '#30D158', i: 'briefcase' }, 理财: { c: '#00C7BE', i: 'trend' }, 其他: { c: '#8E8E93', i: 'dots' },
  };
  const EXPENSE_CATS = ['餐饮', '交通', '购物', '日用', '娱乐', '居住', '医疗', '学习', '旅行', '其他'];
  const INCOME_CATS = ['工资', '理财', '其他'];
  const CURRENCIES = { CNY: '人民币', USD: '美元', HKD: '港币', JPY: '日元', EUR: '欧元' };
  const catIcon = (name, size = 36) => { const c = CATS[name] || CATS.其他; return `<span class="ci" style="--c:${c.c};--s:${size}px">${icon(c.i)}</span>`; };

  /* ---------- 金额格式化 ---------- */
  const nfCache = {};
  const nf = (cur) => (nfCache[cur] ||= new Intl.NumberFormat('zh-CN', { style: 'currency', currency: cur }));
  const fmt = (amount, cur) => nf(cur).format(amount);
  function parts(amount, cur) {
    let sym = '', int = '', frac = '';
    for (const p of nf(cur).formatToParts(Math.abs(amount))) {
      if (p.type === 'currency') sym += p.value;
      else if (p.type === 'integer' || p.type === 'group') int += p.value;
      else if (p.type === 'decimal' || p.type === 'fraction') frac += p.value;
    }
    return { sym: sym.trim(), int, frac };
  }
  const symOf = (cur) => parts(0, cur).sym;
  function moneyBig(amount, cur, cls = 'display', sign = '') {
    const { sym, int, frac } = parts(amount, cur);
    return `<span class="money ${cls}">${sign ? `<span class="sign">${sign}</span>` : ''}<span class="sym">${esc(sym)}</span><span class="int">${int}</span><span class="frac">${frac}</span></span>`;
  }
  const defCur = () => state.settings.defaultCurrency || 'CNY';
  function moneyRow(t) {
    const s = t.type === 'income' ? '+' : '';
    return `<span class="amt num ${t.type}">${s}${esc(fmt(t.amount, t.currency))}${t.currency !== defCur() ? `<span class="code">${t.currency}</span>` : ''}</span>`;
  }

  /* ---------- 日期 ---------- */
  const sod = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dayDiff = (t) => Math.round((sod(NOW) - sod(t)) / 86400000);
  const hm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const md = (t) => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日`; };
  const dayLabel = (t) => { const n = dayDiff(t); return n === 0 ? '今天' : n === 1 ? '昨天' : md(t); };
  const relTime = (t) => `${dayLabel(t)} ${hm(t)}`;
  const dateLabel = t => [0, 1].includes(dayDiff(t)) ? dayLabel(t) : toLocalInput(t).slice(0, 10);
  const displayWhen = (t) => t.dateOnly ? dayLabel(t.at) : relTime(t.at);
  const fullTime = (t) => { const d = new Date(t); return `${d.getFullYear()}年${md(t)} ${WEEK[d.getDay()]} ${hm(t)}`; };
  const groupLabel = (t) => { const n = dayDiff(t); const s = `${md(t)} ${WEEK[new Date(t).getDay()]}`; return n === 0 ? `今天 · ${s}` : n === 1 ? `昨天 · ${s}` : s; };
  const toLocalInput = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${hm(t)}`; };
  const at = (y, m, d, h = 0, mi = 0) => new Date(y, m, d, h, mi).getTime();

  /* ---------- 虚构数据生成（固定种子，结果稳定） ---------- */
  function mulberry32(a) {
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function seed() {
    const r = mulberry32(20261231);
    const rnd = (a, b) => a + r() * (b - a);
    const amt = (a, b, step = 0.5) => Math.round(rnd(a, b) / step) * step;
    const rint = (a, b) => Math.floor(rnd(a, b + 1));
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const list = []; let id = 1;
    const add = (y, m, d, h, mi, type, amount, currency, merchant, category, source = 'manual', extra = {}) =>
      list.push({ id: `t${id++}`, type, amount: Math.round(amount * 100) / 100, currency, merchant, category, at: at(y, m, d, h, mi), note: '', source, original: null, discount: null, ...extra });

    for (let day = new Date(2026, 0, 1); day < new Date(2026, 11, 30); day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) {
      const y = day.getFullYear(), m = day.getMonth(), d = day.getDate(), dow = day.getDay();
      const A = (h, mi, ...rest) => add(y, m, d, h, mi, ...rest);
      if (m === 11 && d >= 17 && d <= 20) { // 12 月旅行：美元消费
        if (d === 17) A(15, 0, 'expense', 189, 'USD', '城市酒店', '旅行', 'screenshot');
        A(9, rint(0, 40), 'expense', amt(4.5, 7.5, 0.05), 'USD', '街角咖啡', '餐饮', 'screenshot');
        A(13, rint(0, 40), 'expense', amt(12, 24, 0.05), 'USD', '午餐小馆', '餐饮');
        if (r() < 0.7) A(18, rint(0, 50), 'expense', amt(14, 32, 0.05), 'USD', '网约车', '交通', 'voice');
        if (r() < 0.5) A(16, rint(0, 50), 'expense', amt(20, 90, 0.05), 'USD', '纪念品商店', '购物');
        continue;
      }
      if (d === 1) A(9, 0, 'expense', 4500, 'CNY', '房租', '居住');
      if (d === 10) A(10, 0, 'income', 18000, 'CNY', '示例科技有限公司', '工资');
      if (d === 15) A(20, 0, 'expense', amt(150, 260, 0.1), 'CNY', '水电燃气', '居住');
      if (d === 28 && r() < 0.8) A(9, 30, 'income', amt(80, 260, 0.01), 'CNY', '理财收益', '理财');
      if (dow > 0 && dow < 6 && r() < 0.85) { A(8, rint(30, 58), 'expense', 4, 'CNY', '地铁', '交通'); A(18, rint(10, 50), 'expense', 4, 'CNY', '地铁', '交通'); }
      if (r() < 0.9) A(12, rint(0, 45), 'expense', amt(22, 48), 'CNY', pick(['外卖平台', '食堂', '面馆', '轻食店']), '餐饮', pick(['voice', 'screenshot', 'manual']));
      if (r() < 0.4) A(10, rint(0, 50), 'expense', amt(16, 34), 'CNY', '咖啡馆', '餐饮', pick(['voice', 'manual']));
      if (r() < 0.35) A(19, rint(0, 50), 'expense', amt(35, 120), 'CNY', pick(['家常菜馆', '火锅店', '外卖平台']), '餐饮');
      if (r() < 0.14) A(20, rint(0, 50), 'expense', amt(40, 220, 0.1), 'CNY', '社区超市', '日用', 'screenshot');
      if (r() < 0.12) A(21, rint(0, 50), 'expense', amt(16, 48, 0.1), 'CNY', '网约车', '交通');
      if (r() < 0.07) A(15, rint(0, 50), 'expense', amt(80, 520, 1), 'CNY', pick(['服饰店', '数码商城', '网购平台']), '购物', 'screenshot');
      if (r() < 0.05) A(19, 30, 'expense', amt(45, 90, 1), 'CNY', '电影院', '娱乐');
      if (r() < 0.02) A(11, 0, 'expense', amt(30, 180, 0.1), 'CNY', '社区药房', '医疗');
      if (r() < 0.025) A(16, 0, 'expense', amt(39, 128, 1), 'CNY', '书店', '学习');
    }
    // 最近两天：手写，便于演示
    add(2026, 11, 30, 8, 46, 'expense', 4, 'CNY', '地铁', '交通');
    add(2026, 11, 30, 19, 32, 'expense', 156.8, 'CNY', '社区超市', '日用', 'screenshot');
    add(2026, 11, 30, 21, 10, 'expense', 25, 'CNY', '视频会员', '娱乐');
    add(2026, 11, 31, 8, 52, 'expense', 4, 'CNY', '地铁', '交通');
    add(2026, 11, 31, 10, 15, 'expense', 28, 'CNY', '咖啡馆', '餐饮', 'voice');
    add(2026, 11, 31, 11, 48, 'expense', 23.5, 'CNY', '便利店', '日用', 'screenshot');
    return list;
  }

  /* ---------- 识别演示场景（模拟 AI 返回） ---------- */
  const VOICE = [
    { id: 'lunch', text: '昨天午饭花了 35 元人民币', draft: () => ({ type: 'expense', amount: 35, currency: 'CNY', category: '餐饮', at: at(2026, 11, 30), dateOnly: true, note: '午饭' }) },
    { id: 'coffee', text: '咖啡六块', draft: () => ({ type: 'expense', amount: 6, currency: state.settings.defaultCurrency || null, category: '餐饮', note: '咖啡', at: sod(NOW), dateOnly: true }) },
    { id: 'salary', text: '上周五工资到账一万二', draft: () => ({ type: 'income', amount: 12000, currency: state.settings.defaultCurrency || null, category: '工资', at: at(2026, 11, 25), dateOnly: true, note: '工资' }) },
    { id: 'fail', text: '嗯……那个……', fail: true },
  ];
  const SHOTS = [
    { id: 'takeout', title: '外卖订单', app: '外卖平台', merchant: '外卖平台', category: '餐饮', currency: 'CNY', paid: 42, original: 50, discount: 8, at: at(2026, 11, 31, 12, 31),
      lines: [['商品原价', '¥50.00'], ['满减优惠', '-¥8.00'], ['实付', '¥42.00']], foot: '2026-12-31 12:31' },
    { id: 'store', title: '便利店小票', app: '便利店', merchant: '便利店', category: '日用', currency: 'CNY', paid: 23.5, at: at(2026, 11, 31, 11, 48),
      lines: [['饮用水 ×2', '¥7.00'], ['面包', '¥9.50'], ['合计', '¥23.50']], foot: '2026-12-31 11:48 · 已入账过' },
    { id: 'usd', title: '英文小票', app: 'Corner Coffee', merchant: '街角咖啡', category: '餐饮', currency: 'USD', paid: 6.45, at: at(2026, 11, 19, 9, 12),
      lines: [['Latte', '$5.50'], ['Tax', '$0.45'], ['Total', '$6.45']], foot: 'Dec 19, 2026 09:12' },
  ];

  /* ---------- 状态 ---------- */
  const TX_PAGE_SIZE = 100;
  const txFilters = (cur = 'all') => ({ dir: 'all', cur, cat: 'all', q: '', range: null, limit: TX_PAGE_SIZE });
  const state = {
    tab: 'home',
    month: { y: 2026, m: 11 },
    homeCur: 'CNY',
    tx: txFilters(),
    stats: { period: 'month', offset: 0, cur: 'CNY', sel: -1 },
    settings: { defaultCurrency: 'CNY', theme: 'system', cloud: true, askEach: false, consented: false, fabMode: 'voice' },
    transactions: seed(),
    capture: null,
    draft: null,
    sheets: [],
    pending: null,
    undo: null,
    timers: [],
  };
  let sheetSeq = 0;
  let lastHero = null;

  /* ---------- 数据查询 ---------- */
  const monthBounds = (y, m) => [new Date(y, m, 1).getTime(), new Date(y, m + 1, 1).getTime()];
  const listIn = (a, b) => state.transactions.filter((t) => t.at >= a && t.at < b);
  const sum = (list, type, cur) => list.reduce((s, t) => (t.type === type && t.currency === cur ? s + t.amount : s), 0);
  function cursOf(list) {
    const d = defCur();
    return [...new Set(list.map((t) => t.currency))].sort((a, b) => (a === d ? -1 : b === d ? 1 : a.localeCompare(b)));
  }
  function catAgg(list) {
    const m = new Map();
    for (const t of list) m.set(t.category, (m.get(t.category) || 0) + t.amount);
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    return { total, items: [...m.entries()].map(([k, v]) => ({ k, v, p: total ? v / total : 0 })).sort((a, b) => b.v - a.v) };
  }
  const isCurrentMonth = ({ y, m }) => y === NOW.getFullYear() && m === NOW.getMonth();
  const isFirstMonth = ({ y, m }) => y === 2026 && m === 0;

  /* ---------- 通用片段 ---------- */
  function seg(options, value, act, cls = '') {
    return `<div class="seg ${cls}" role="tablist">${options.map((o) => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      return `<button type="button" role="tab" aria-selected="${v === value}" class="${v === value ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`;
    }).join('')}</div>`;
  }
  function barsHTML(vals, { active = -1, avg = null, act = '', labels = [], showLabel = () => true, dense = false } = {}) {
    const max = Math.max(...vals, avg || 0) || 1;
    const avgLine = avg ? `<div class="avg" style="bottom:${(avg / max) * 100}%"><span>均</span></div>` : '';
    const bars = vals.map((v, i) => `<button type="button" class="bar ${i === active ? 'on' : ''} ${v === 0 ? 'zero' : ''}" style="--h:${v > 0 ? Math.max((v / max) * 100, 3) : 0}%" ${act ? `data-act="${act}" data-i="${i}"` : 'tabindex="-1"'} aria-label="${esc(labels[i] || '')}"><i></i></button>`).join('');
    const lab = labels.length ? `<div class="bar-labels ${dense ? 'dense' : ''}">${labels.map((l, i) => `<span class="${i === active ? 'on' : ''}">${showLabel(i) ? esc(l) : ''}</span>`).join('')}</div>` : '';
    return `<div class="bars ${dense ? 'dense' : ''}">${avgLine}${bars}</div>${lab}`;
  }
  function txRow(t, { swipe = false, timeOnly = false } = {}) {
    const src = t.source === 'voice' ? ' · 语音' : t.source === 'screenshot' ? ' · 截图' : '';
    const row = `<button type="button" class="tx" data-act="tx-open" data-id="${t.id}">${catIcon(t.category)}<span class="meta"><span class="title">${esc(t.merchant || t.note || t.category)}</span><span class="sub">${t.category} · ${timeOnly && !t.dateOnly ? hm(t.at) : displayWhen(t)}${src}</span></span>${moneyRow(t)}</button>`;
    return swipe ? `<div class="tx-wrap" data-id="${t.id}"><button type="button" class="tx-del" data-act="tx-delete" data-id="${t.id}" tabindex="-1">${icon('trash')}<span>删除</span></button>${row}</div>` : row;
  }
  const emptyState = (title, desc, ic = 'inbox') => `<div class="empty">${icon(ic)}<b>${title}</b><span>${desc}</span></div>`;
  function monthNav() {
    const mo = state.month;
    return `<div class="month-nav"><button type="button" class="icon-btn sm" data-act="month" data-d="-1" ${isFirstMonth(mo) ? 'disabled' : ''} aria-label="上个月">${icon('left')}</button><span>${mo.y}年${mo.m + 1}月</span><button type="button" class="icon-btn sm" data-act="month" data-d="1" ${isCurrentMonth(mo) ? 'disabled' : ''} aria-label="下个月">${icon('right')}</button></div>`;
  }

  /* ======================================================================
     01 首页
     ====================================================================== */
  function renderHome() {
    const mo = state.month;
    const [a, b] = monthBounds(mo.y, mo.m);
    const list = listIn(a, b);
    const cs = cursOf(list);
    const cur = cs.includes(state.homeCur) ? state.homeCur : cs[0] || defCur();
    const exp = sum(list, 'expense', cur), inc = sum(list, 'income', cur), bal = inc - exp;
    const isCur = isCurrentMonth(mo);

    // 近 7 天
    const end = isCur ? new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate()) : new Date(mo.y, mo.m + 1, 0);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const s = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
      const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1);
      days.push({ label: i === 0 && isCur ? '今天' : WEEK[s.getDay()].slice(1), full: md(s.getTime()), v: sum(listIn(s.getTime(), e.getTime()), 'expense', cur) });
    }
    const avg = days.reduce((s, d) => s + d.v, 0) / 7;

    const cats = catAgg(list.filter((t) => t.type === 'expense' && t.currency === cur));
    const top = cats.items.slice(0, 4);
    const rest = cats.items.slice(4).reduce((s, x) => s + x.v, 0);
    const stackItems = [...top.map((x) => ({ name: x.k, c: (CATS[x.k] || CATS.其他).c, p: x.p })), ...(rest ? [{ name: '其余', c: '#8E8E93', p: rest / cats.total }] : [])];

    const recent = list.filter((t) => t.currency === cur).sort((p, q) => q.at - p.at).slice(0, 5);

    return `<div class="page">
      <div class="home-head">
        <div>
          <div class="overline">${mo.y}年 · 今天 ${md(NOW.getTime())} ${WEEK[NOW.getDay()]}</div>
          <div class="title-row"><h1 class="lt">${mo.m + 1}月</h1>
            <div class="navs"><button type="button" class="icon-btn sm" data-act="month" data-d="-1" ${isFirstMonth(mo) ? 'disabled' : ''} aria-label="上个月">${icon('left')}</button><button type="button" class="icon-btn sm" data-act="month" data-d="1" ${isCur ? 'disabled' : ''} aria-label="下个月">${icon('right')}</button></div>
          </div>
        </div>
        <button type="button" class="avatar" data-act="tab" data-v="me" aria-label="我的">示</button>
      </div>

      <div class="home-grid">
        <div class="col">
          <section class="card hero" aria-label="本月概览">
            <div class="hero-top"><span class="label">${isCur ? '本月支出' : `${mo.m + 1}月支出`}</span>${cs.length > 1 ? seg(cs, cur, 'homecur', 'sm') : ''}</div>
            <div class="hero-amt" id="heroAmt" data-v="${exp}" data-cur="${cur}">${moneyBig(exp, cur)}</div>
            <div class="hero-sub">
              <div><span class="label">收入</span><div class="v ${inc > 0 ? 'income' : ''}">${moneyBig(inc, cur, 'title3', inc > 0 ? '+' : '')}</div></div>
              <div><span class="label">结余</span><div class="v">${moneyBig(Math.abs(bal), cur, 'title3', bal < 0 ? '-' : '')}</div></div>
            </div>
          </section>

          <div class="sec-h"><h2>近 7 天</h2><span class="label">日均 ${esc(fmt(avg, cur))}</span></div>
          <section class="card chart-card">${barsHTML(days.map((d) => d.v), { active: 6, avg, labels: days.map((d) => d.label) })}</section>
        </div>

        <div class="col">
          <div class="sec-h"><h2>支出构成</h2><button type="button" class="link" data-act="home-link" data-cur="${cur}" data-v="stats">统计${icon('right', 'xs')}</button></div>
          <section class="card pad">
            ${cats.total ? `<div class="stack">${stackItems.map((s) => `<i style="width:${s.p * 100}%;background:${s.c}"></i>`).join('')}</div>
            <div class="legend">${stackItems.map((s) => `<span style="--c:${s.c}">${s.name} <b>${Math.round(s.p * 100)}%</b></span>`).join('')}</div>` : '<span class="label">本月暂无支出</span>'}
          </section>

          <div class="sec-h"><h2>最近账单</h2><button type="button" class="link" data-act="home-link" data-cur="${cur}" data-v="tx">全部${icon('right', 'xs')}</button></div>
          <section class="card list">${recent.length ? recent.map((t) => txRow(t)).join('') : emptyState('还没有账单', '点击下方 ＋ 说一句话，就能记下第一笔')}</section>
        </div>
      </div>
    </div>`;
  }

  /* ======================================================================
     02 账单
     ====================================================================== */
  function renderTx() {
    const f = state.tx;
    const allCurs = cursOf(state.transactions);
    if (f.cur !== 'all' && !allCurs.includes(f.cur)) allCurs.push(f.cur);
    const allCats = [...EXPENSE_CATS, ...INCOME_CATS.filter((c) => c !== '其他')];
    return `<div class="page narrow">
      ${f.range ? `<div class="range-actions">
        <button type="button" class="link" data-act="tab" data-v="stats">${icon('left', 'xs')}返回统计</button>
        <button type="button" class="link" data-act="tx-reset">清除筛选</button>
      </div>` : ''}
      <h1 class="lt">账单</h1>
      <label class="search">${icon('search')}<input id="q" type="search" placeholder="搜索商家、备注、金额" value="${esc(f.q)}" autocomplete="off" enterkeyhint="search"></label>
      <div class="chips" role="toolbar" aria-label="筛选">
        ${[['all', '全部'], ['expense', '支出'], ['income', '收入']].map(([v, l]) => `<button type="button" class="chip ${f.dir === v ? 'on' : ''}" data-act="txdir" data-v="${v}">${l}</button>`).join('')}
        <span class="chip-sep"></span>
        <label class="chip ${f.cur !== 'all' ? 'on' : ''}">${f.cur === 'all' ? '币种' : f.cur}${icon('down', 'xs')}<select data-change="txcur" aria-label="币种筛选">${['all', ...allCurs].map((c) => `<option value="${c}" ${c === f.cur ? 'selected' : ''}>${c === 'all' ? '全部币种' : `${c} ${CURRENCIES[c] || ''}`}</option>`).join('')}</select></label>
        <label class="chip ${f.cat !== 'all' ? 'on' : ''}">${f.cat === 'all' ? '分类' : f.cat}${icon('down', 'xs')}<select data-change="txcat" aria-label="分类筛选">${['all', ...allCats].map((c) => `<option value="${c}" ${c === f.cat ? 'selected' : ''}>${c === 'all' ? '全部分类' : c}</option>`).join('')}</select></label>
      </div>
      <div id="txlist">${renderTxList()}</div>
    </div>`;
  }
  function renderTxList() {
    const f = state.tx;
    const q = f.q.trim().toLowerCase();
    const amount = /^\d+(?:\.\d+)?$/.test(q) ? Number(q) : null;
    let list;
    if (f.range) list = listIn(f.range.start, f.range.end);
    else if (q) list = state.transactions;
    else { const [a, b] = monthBounds(state.month.y, state.month.m); list = listIn(a, b); }
    list = list.filter((t) => (f.dir === 'all' || t.type === f.dir) && (f.cur === 'all' || t.currency === f.cur) && (f.cat === 'all' || t.category === f.cat)
      && (!q || `${t.merchant} ${t.note} ${t.category}`.toLowerCase().includes(q) || t.amount === amount))
      .sort((a, b) => b.at - a.at);

    const header = f.range
      ? `<div class="month-nav"><span>${f.range.title}</span><span class="label">${list.length} 笔</span></div>`
      : q ? `<div class="month-nav"><span>搜索结果 · ${list.length} 笔</span></div>` : monthNav();
    const summary = `<div class="sum-lines">${cursOf(list).map((c) => {
      const e = sum(list, 'expense', c), i = sum(list, 'income', c);
      return `<div class="sum-line"><span class="code-strong">${c}</span>${e ? `<span>支出 <b class="num">${esc(fmt(e, c))}</b></span>` : ''}${i ? `<span>收入 <b class="num income">+${esc(fmt(i, c))}</b></span>` : ''}</div>`;
    }).join('')}</div>`;

    if (!list.length) {
      const filtered = f.range || q || f.dir !== 'all' || f.cur !== 'all' || f.cat !== 'all';
      return header + `<div class="card empty-result" style="margin-top:12px">${filtered ? emptyState('没有找到相关账单', '换个关键词或清除筛选试试', 'search') : emptyState('这个月还没有账单', '点击 ＋ 说一句话或选一张截图即可记账')}${filtered && !f.range ? '<button class="link" data-act="tx-reset">清除筛选</button>' : ''}</div>`;
    }

    const groups = new Map();
    // Keep the last day complete so its subtotal never depends on pagination.
    let shown = 0;
    for (const t of list) {
      const k = sod(t.at);
      if (shown >= f.limit && !groups.has(k)) break;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(t);
      shown++;
    }
    const body = [...groups.entries()].map(([k, g]) => {
      const totals = cursOf(g).flatMap((c) => {
        const e = sum(g, 'expense', c), i = sum(g, 'income', c);
        return [e ? fmt(e, c) : null, i ? `+${fmt(i, c)}` : null].filter(Boolean);
      }).join(' · ');
      return `<div class="day-h"><span>${groupLabel(k)}</span><span class="num">${esc(totals)}</span></div><div class="card list">${g.map((t) => txRow(t, { swipe: true, timeOnly: !q })).join('')}</div>`;
    }).join('');
    const more = shown < list.length
      ? `<button type="button" class="btn btn-secondary" data-act="tx-more">加载更多（已显示 ${shown} / ${list.length} 笔）</button>`
      : '';
    return header + summary + body + more;
  }

  /* ======================================================================
     05 统计
     ====================================================================== */
  function statsRange() {
    const { period, offset } = state.stats;
    const B = [];
    let start, end, prevStart, prevEnd, title, prevLabel, avgLabel = '日均';
    if (period === 'week') {
      const sinceMonday = (NOW.getDay() + 6) % 7;
      start = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - sinceMonday + offset * 7);
      end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
      for (let i = 0; i < 7; i++) {
        const s = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1);
        B.push({ s: s.getTime(), e: e.getTime(), short: WEEK[s.getDay()].slice(1), full: `${md(s.getTime())} ${WEEK[s.getDay()]}` });
      }
      prevStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7); prevEnd = start;
      const last = new Date(end.getTime() - 1);
      const crossYear = start.getFullYear() !== last.getFullYear();
      title = crossYear
        ? `${toLocalInput(start).slice(0, 10)} – ${toLocalInput(last).slice(0, 10)}`
        : `${md(start)} – ${md(last)}`;
      prevLabel = '上周';
    } else if (period === 'month') {
      start = new Date(NOW.getFullYear(), NOW.getMonth() + offset, 1);
      end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      const n = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
      for (let i = 1; i <= n; i++) {
        const s = new Date(start.getFullYear(), start.getMonth(), i);
        B.push({ s: s.getTime(), e: new Date(start.getFullYear(), start.getMonth(), i + 1).getTime(), short: `${i}日`, full: `${md(s.getTime())} ${WEEK[s.getDay()]}` });
      }
      prevStart = new Date(start.getFullYear(), start.getMonth() - 1, 1); prevEnd = start;
      title = `${start.getFullYear()}年${start.getMonth() + 1}月`; prevLabel = '上月';
    } else {
      const y = NOW.getFullYear() + offset;
      start = new Date(y, 0, 1); end = new Date(y + 1, 0, 1);
      for (let i = 0; i < 12; i++) B.push({ s: new Date(y, i, 1).getTime(), e: new Date(y, i + 1, 1).getTime(), short: `${i + 1}`, full: `${y}年${i + 1}月` });
      prevStart = new Date(y - 1, 0, 1); prevEnd = start;
      title = `${y}年`; prevLabel = '去年'; avgLabel = '月均';
    }
    return { start: start.getTime(), end: end.getTime(), prevStart: prevStart.getTime(), prevEnd: prevEnd.getTime(), buckets: B, title, prevLabel, avgLabel,
      canPrev: start.getTime() > DATA_START, canNext: offset < 0 };
  }
  function renderStats() {
    const R = statsRange();
    const list = listIn(R.start, R.end);
    const cur = state.stats.cur;
    const cs = cursOf(state.transactions);
    if (!cs.includes(cur)) cs.push(cur);
    const exps = list.filter((t) => t.type === 'expense' && t.currency === cur);
    const total = sum(exps, 'expense', cur), inc = sum(list, 'income', cur);
    const prevTotal = sum(listIn(R.prevStart, R.prevEnd), 'expense', cur);
    const vals = R.buckets.map((b) => sum(exps.filter((t) => t.at >= b.s && t.at < b.e), 'expense', cur));
    const elapsed = R.buckets.filter((b) => b.s <= NOW.getTime()).length || 1;
    const avg = total / elapsed;
    const sel = state.stats.sel;
    const n = R.buckets.length;
    const showLabel = state.stats.period === 'month' ? (i) => i === 0 || i === 9 || i === 19 || i === n - 1 : () => true;

    let delta = '<span class="delta">暂无对比</span>';
    if (prevTotal > 0) {
      const p = Math.round(((total - prevTotal) / prevTotal) * 100);
      delta = p === 0 ? `<span class="delta">与${R.prevLabel}持平</span>` : `<span class="delta ${p < 0 ? 'good' : ''}">${icon(p < 0 ? 'arrowDown' : 'arrowUp')}比${R.prevLabel}${p < 0 ? '少' : '多'}花 ${Math.abs(p)}%</span>`;
    }

    const cats = catAgg(exps);
    const byMerchant = new Map();
    for (const t of exps) {
      if (!t.merchant) continue;
      const entry = byMerchant.get(t.merchant) || { n: 0, v: 0 };
      entry.n++;
      entry.v += t.amount;
      byMerchant.set(t.merchant, entry);
    }
    const merchants = [...byMerchant]
      .sort((a, b) => b[1].n - a[1].n || b[1].v - a[1].v).slice(0, 5);
    const maxIE = Math.max(inc, total) || 1;
    const bal = inc - total;

    return `<div class="page">
      <div class="stats-head"><h1 class="lt">统计</h1>
        <label class="chip" style="margin-bottom:16px">${cur}${icon('down', 'xs')}<select data-change="statscur" aria-label="币种">${cs.map((c) => `<option value="${c}" ${c === cur ? 'selected' : ''}>${c} ${CURRENCIES[c] || ''}</option>`).join('')}</select></label>
      </div>
      ${seg([['week', '周'], ['month', '月'], ['year', '年']], state.stats.period, 'statsperiod', 'lg')}
      <div class="month-nav"><button type="button" class="icon-btn sm" data-act="statsnav" data-d="-1" ${R.canPrev ? '' : 'disabled'} aria-label="上一周期">${icon('left')}</button><span>${R.title}</span><button type="button" class="icon-btn sm" data-act="statsnav" data-d="1" ${R.canNext ? '' : 'disabled'} aria-label="下一周期">${icon('right')}</button></div>

      <div class="stats-total"><span class="label">总支出</span><div>${moneyBig(total, cur, 'title1')}</div></div>
      ${delta}

      <section class="card chart-card" style="margin-top:16px">
        <div class="chart-head">${sel >= 0 && R.buckets[sel] ? `<span class="t">${R.buckets[sel].full}</span><span class="s num">${esc(fmt(vals[sel], cur))}</span>` : `<span class="t">${R.avgLabel}</span><span class="s num">${esc(fmt(avg, cur))}</span>`}</div>
        ${barsHTML(vals, { active: sel, avg: total ? avg : null, act: 'statsbar', labels: R.buckets.map((b) => b.short), showLabel, dense: n > 12 })}
      </section>

      <div class="stats-grid">
        <div>
          <div class="sec-h"><h2>分类排行</h2></div>
          <section class="card list">${cats.items.length ? cats.items.map((x) => `<button type="button" class="cat-row" data-act="statscat" data-v="${x.k}" data-cur="${cur}">${catIcon(x.k)}<span class="body"><span class="top"><span>${x.k}</span><span class="num">${esc(fmt(x.v, cur))} · ${Math.round(x.p * 100)}%</span></span><span class="track" style="display:block"><i style="width:${x.p * 100}%;--c:${(CATS[x.k] || CATS.其他).c}"></i></span></span></button>`).join('') : emptyState('暂无支出', '这个周期还没有支出记录', 'chart')}</section>
        </div>
        <div>
          <div class="sec-h"><h2>收支对比</h2></div>
          <section class="card pad">
            <div class="cmp">
              <span>收入</span><span class="track"><i style="width:${(inc / maxIE) * 100}%;--c:var(--income)"></i></span><span class="cmp-v num">+${esc(fmt(inc, cur))}</span>
              <span>支出</span><span class="track"><i style="width:${(total / maxIE) * 100}%;--c:var(--foreground)"></i></span><span class="cmp-v num">${esc(fmt(total, cur))}</span>
            </div>
            <div class="cmp-bal"><span>结余</span><b class="num">${bal < 0 ? '-' : ''}${esc(fmt(Math.abs(bal), cur))}</b></div>
          </section>
        </div>
        <div>
          <div class="sec-h"><h2>常去商家</h2></div>
          <section class="card list merchant-list">${merchants.length ? merchants.map(([k, o], i) => `<div class="merchant-row"><span class="rank">${i + 1}</span><span class="n">${esc(k)}</span><span class="c">${o.n} 笔</span><span class="num">${esc(fmt(o.v, cur))}</span></div>`).join('') : emptyState('暂无数据', '记几笔后再来看看', 'chart')}</section>
        </div>
      </div>
    </div>`;
  }

  /* ======================================================================
     06 我的
     ====================================================================== */
  const srowLink = (k, v, act) => `<button type="button" class="srow" data-act="${act}"><span class="k">${k}</span>${v ? `<span class="v">${v}</span>` : ''}${icon('right', 'chev')}</button>`;
  const srowSelect = (k, v, change, opts, value) => `<label class="srow"><span class="k">${k}</span><span class="v">${v}</span>${icon('right', 'chev')}<select data-change="${change}" aria-label="${k}">${opts.map(([ov, ol]) => `<option value="${ov}" ${ov === value ? 'selected' : ''}>${ol}</option>`).join('')}</select></label>`;
  const srowSwitch = (k, key, on) => `<button type="button" class="srow" data-act="toggle" data-k="${key}" role="switch" aria-checked="${on}"><span class="k">${k}</span><span class="switch ${on ? 'on' : ''}"></span></button>`;
  function renderSettings() {
    const s = state.settings;
    const fabLabel = { voice: '语音', shot: '截图', manual: '手动' }[s.fabMode];
    return `<div class="page narrow">
      <h1 class="lt">我的</h1>
      <button type="button" class="card profile" data-act="soon" style="width:100%"><span class="avatar lg">示</span><span style="text-align:left"><div class="t">示例用户</div><div class="s">本地账本 · 已记 ${state.transactions.length} 笔</div></span>${icon('right')}</button>

      <h3 class="grp-h">记账</h3>
      <div class="card group">
        ${srowSelect('默认币种', s.defaultCurrency ? `${s.defaultCurrency} ${esc(symOf(s.defaultCurrency))}` : '未设置', 'defcur', [['', '未设置'], ...Object.entries(CURRENCIES).map(([c, n]) => [c, `${c} ${n}`])], s.defaultCurrency)}
        ${srowLink('常用币种', 'CNY、USD、HKD', 'soon')}
        ${srowLink('分类管理', `${Object.keys(CATS).length} 个`, 'soon')}
        ${srowSelect('＋ 按钮默认', fabLabel, 'fabmode', [['voice', '语音'], ['shot', '截图'], ['manual', '手动']], s.fabMode)}
      </div>
      <p class="grp-f">未设置默认币种时，没有说明币种的账单（如"咖啡六块"）需要手动确认币种。</p>

      <h3 class="grp-h">外观</h3>
      <div class="card pad">${seg([['system', '跟随系统'], ['light', '浅色'], ['dark', '深色']], s.theme, 'theme', 'lg')}</div>

      <h3 class="grp-h">AI 与隐私</h3>
      <div class="card group">
        ${srowSwitch('云端识别', 'cloud', s.cloud)}
        ${srowSwitch('每次识别前询问', 'askEach', s.askEach)}
        ${srowLink('了解我们如何处理数据', '', 'privacy')}
      </div>
      <p class="grp-f">默认不保存原始录音和截图，也不记录识别原文日志。关闭云端识别后，仅可手动记账。</p>

      <h3 class="grp-h">数据</h3>
      <div class="card group">
        ${srowLink('导出 CSV', '', 'export')}
        <button type="button" class="srow danger" data-act="clear"><span class="k">清除所有数据</span></button>
      </div>

      <h3 class="grp-h">原型</h3>
      <div class="card group">
        <button type="button" class="srow" data-act="restore"><span class="k">恢复示例数据</span></button>
        <button type="button" class="srow" data-act="reset-consent"><span class="k">重置隐私授权（再次演示首次授权）</span></button>
      </div>
      <p class="grp-f center">LedgerApp 0.1.0 · 交互原型 · 所有数据均为虚构</p>
    </div>`;
  }

  /* ======================================================================
     渲染：页面与导航
     ====================================================================== */
  const TABS = [['home', '首页', 'home'], ['tx', '账单', 'receipt'], ['stats', '统计', 'chart'], ['me', '我的', 'user']];
  function renderNav() {
    const tab = ([id, label, ic]) => `<button type="button" class="tab ${state.tab === id ? 'active' : ''}" data-act="tab" data-v="${id}" ${state.tab === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></button>`;
    $('#tabbar').innerHTML = tab(TABS[0]) + tab(TABS[1]) + `<div class="fab-wrap"><button type="button" class="fab" data-act="fab-key" aria-label="记一笔（长按直接说话）">${icon('plus')}</button></div>` + tab(TABS[2]) + tab(TABS[3]);
    $('#sidebar').innerHTML = `<div class="brand"><span class="mark">L</span>LedgerApp</div>
      <button type="button" class="btn btn-primary side-new" data-act="capture">${icon('plus', 'sm')}记一笔<kbd>N</kbd></button>
      <nav>${TABS.map(([id, l, ic]) => `<button type="button" class="snav ${state.tab === id ? 'on' : ''}" data-act="tab" data-v="${id}">${icon(ic)}${l}</button>`).join('')}</nav>
      <div class="side-foot">交互原型 · 虚构数据</div>`;
  }
  function render() {
    const main = $('#main');
    const switched = main.dataset.tab !== state.tab;
    main.dataset.tab = state.tab;
    main.innerHTML = { home: renderHome, tx: renderTx, stats: renderStats, me: renderSettings }[state.tab]();
    if (switched && !reduceMotion && main.firstElementChild.animate) main.firstElementChild.animate(
      [{ opacity: .5, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
      { duration: 180, easing: 'ease-out' });
    renderNav();
    if (state.tab === 'home') animateHero();
  }
  function animateHero() {
    const el = $('#heroAmt');
    if (!el) return;
    const v = parseFloat(el.dataset.v), cur = el.dataset.cur;
    const prev = lastHero;
    lastHero = { v, cur };
    if (!prev || prev.cur !== cur || Math.abs(prev.v - v) < 0.005 || reduceMotion) return;
    const t0 = performance.now(), dur = 520;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.innerHTML = moneyBig(prev.v + (v - prev.v) * e, cur);
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* 原型工具栏（不属于 App） */
  function renderProtoBar() {
    const frame = $('#stage').dataset.frame;
    $('#protoBar').innerHTML = `<div class="pb-group"><b>LedgerApp 交互原型 v0.1</b><span>虚构数据 · 无网络请求</span></div>
      <div class="pb-group"><span>预览</span>${seg([['phone', 'iPhone'], ['desktop', '桌面']], frame, 'frame')}</div>
      <div class="pb-group"><span>主题</span>${seg([['system', '系统'], ['light', '浅色'], ['dark', '深色']], state.settings.theme, 'theme')}</div>`;
  }
  function applyTheme() {
    const t = state.settings.theme, root = document.documentElement;
    if (t === 'system') delete root.dataset.theme; else root.dataset.theme = t;
    const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    $('meta[name="theme-color"]').setAttribute('content', dark ? '#000000' : '#F2F2F7');
    renderProtoBar();
  }

  /* ======================================================================
     Sheet 管理
     ====================================================================== */
  const sheetByType = (type) => state.sheets.find((s) => s.type === type);
  const topSheet = () => state.sheets[state.sheets.length - 1];
  function openSheet(type, data = {}) {
    if (sheetByType(type)) { sheetByType(type).data = data; renderSheet(type); return; }
    const item = { key: `s${++sheetSeq}`, type, data };
    const previous = topSheet();
    if (previous) $('.sheet[data-key="' + previous.key + '"]').inert = true;
    else { $('.shell').inert = true; $('#tabbar').inert = true; }
    state.sheets.push(item);
    const layer = $('#sheets');
    const bd = document.createElement('div');
    bd.className = 'backdrop'; bd.dataset.key = item.key; bd.dataset.act = 'backdrop';
    const sh = document.createElement('div');
    sh.className = `sheet ${isFull(type) ? 'full' : ''}`; sh.dataset.key = item.key;
    sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
    sh.innerHTML = sheetContent(item);
    layer.append(bd, sh);
    requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('open'); sh.classList.add('open'); }));
  }
  const isFull = (type) => type === 'capture' || type === 'edit';
  function renderSheet(type) {
    const item = sheetByType(type);
    if (!item) return;
    const el = $(`.sheet[data-key="${item.key}"]`);
    const body = el.querySelector('.sheet-body');
    const st = body ? body.scrollTop : 0;
    el.innerHTML = sheetContent(item);
    const nb = el.querySelector('.sheet-body');
    if (nb) nb.scrollTop = st;
  }
  function closeSheet(type) {
    const i = type ? state.sheets.findIndex((s) => s.type === type) : state.sheets.length - 1;
    if (i < 0) return;
    const [item] = state.sheets.splice(i, 1);
    const current = topSheet();
    if (current) $('.sheet[data-key="' + current.key + '"]').inert = false;
    else { $('.shell').inert = false; $('#tabbar').inert = false; }
    const els = $$(`[data-key="${item.key}"]`);
    els.forEach((el) => {
      el.inert = true;
      el.classList.remove('open');
      el.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    });
    setTimeout(() => els.forEach((el) => el.remove()), 360);
    if (item.type === 'capture') { clearTimers(); state.capture = null; state.draft = null; }
    if (item.type === 'edit') state.draft = null;
    if (item.type === 'consent') state.pending = null;
  }
  function dismissTop() {
    const top = topSheet();
    if (!top) return;
    if ((top.type === 'capture' && state.capture?.view === 'review') || top.type === 'edit') { openSheet('discard', { edit: top.type === 'edit' }); return; }
    if (top.type === 'capture' && state.capture?.phase === 'processing') return;
    closeSheet();
  }
  function sheetContent(item) {
    switch (item.type) {
      case 'capture': return captureHTML();
      case 'edit': return reviewHTML();
      case 'consent': return consentHTML(item.data);
      case 'currency': return currencyPickerHTML();
      case 'category': return categoryPickerHTML();
      case 'duplicate': return duplicateHTML(item.data);
      case 'discard': return discardHTML(item.data);
      case 'detail': return detailHTML(item.data);
      case 'clear': return clearHTML();
      default: return '';
    }
  }

  /* ======================================================================
     03 Capture
     ====================================================================== */
  function captureHTML() {
    const c = state.capture;
    if (c.view === 'review') return reviewHTML();
    return `<div class="grabber"></div>
      <div class="sheet-head"><button type="button" class="icon-btn" data-act="capture-close" aria-label="关闭">${icon('x')}</button><h2 class="sheet-title">记一笔</h2><span class="icon-btn ghost"></span></div>
      <div style="padding:0 16px 8px;">${seg([['voice', '语音'], ['shot', '截图'], ['manual', '手动']], c.mode, 'capmode', 'capmode lg')}</div>
      <div class="sheet-body cap">${c.mode === 'shot' ? shotHTML() : voiceHTML()}</div>`;
  }
  const cloudOff = () => `<div class="cap-stage"><div class="cap-off">${icon('lock')}<p>云端识别已关闭</p><span>可在「我的 › AI 与隐私」中开启，<br>或改用手动记账。</span><button type="button" class="btn btn-secondary sm" data-act="capmode" data-v="manual">手动记一笔</button></div></div>`;
  function voiceHTML() {
    if (!state.settings.cloud) return cloudOff();
    const c = state.capture, ph = c.phase;
    let center;
    if (ph === 'idle') {
      center = `<p class="try">试试说</p><div class="examples">${VOICE.map((v) => `<button type="button" class="example" data-act="say" data-id="${v.id}">“${v.text}”${v.fail ? '<em>模拟识别失败</em>' : ''}</button>`).join('')}</div>`;
    } else {
      const bars = Array.from({ length: 28 }, (_, i) => `<i style="--a:${(0.3 + Math.abs(Math.sin(i * 1.7)) * 0.7).toFixed(2)};animation-delay:${(i * 0.06) % 1}s"></i>`).join('');
      center = `<div class="transcript ${ph === 'processing' ? 'done' : ''}" id="transcript" aria-live="polite">${esc(c.transcript)}<i class="caret"></i></div>
        ${ph === 'listening' ? `<div class="wave" aria-hidden="true">${bars}</div>` : `<div class="processing" role="status">${spinner()}正在识别…</div>`}`;
    }
    const recCls = ph === 'listening' ? 'listening' : ph === 'processing' ? 'busy' : '';
    const recIc = ph === 'listening' ? icon('stop') : ph === 'processing' ? spinner() : icon('mic');
    const hint = ph === 'listening' ? '点击结束' : ph === 'processing' ? '正在生成草稿' : '点击开始说话 · 长按 ＋ 可直接说';
    return `<div class="cap-stage">${center}</div>
      <div class="cap-bottom">
        <button type="button" class="rec ${recCls}" data-act="rec" aria-label="${ph === 'listening' ? '结束录音' : '开始录音'}" ${ph === 'processing' ? 'disabled style="opacity:1"' : ''}>${recIc}</button>
        <p class="rec-hint">${hint}</p>
        <p class="privacy">${icon('lock', 'xs')}不保存原始录音</p>
      </div>`;
  }
  function receipt(s) {
    return `<div class="receipt"><div class="r-app">${esc(s.app)}</div><div class="r-status">支付成功</div><div class="r-amt">${esc(fmt(s.paid, s.currency))}</div>
      <div class="r-lines">${s.lines.map(([a, b]) => `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}</div><div class="r-foot">${esc(s.foot)}</div></div>`;
  }
  function shotHTML() {
    if (!state.settings.cloud) return cloudOff();
    const c = state.capture;
    if (c.phase === 'processing') {
      if (c.shot === 'blur') return `<div class="scan-stage"><div class="processing" role="status">${spinner()}正在检查图片清晰度…</div></div>`;
      const s = SHOTS.find((x) => x.id === c.shot);
      return `<div class="scan-stage"><div class="shot big">${receipt(s)}<i class="scanline"></i></div>
        <div class="skel" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="processing" role="status">${spinner()}正在识别截图…</div></div>`;
    }
    return `<button type="button" class="picker" data-act="pick-real">${icon('image')}<b>选择账单截图</b><span>支持支付记录、外卖订单、购物小票</span></button>
      <div class="pick-actions">
        <button type="button" class="chip" data-act="pick-real">${icon('image', 'xs')}相册</button>
        <button type="button" class="chip" data-act="pick-real">${icon('camera', 'xs')}拍照</button>
        <button type="button" class="chip" data-act="pick-real">${icon('clip', 'xs')}粘贴</button>
      </div>
      <h4 class="mini-h">示例截图（虚构）</h4>
      <div class="shots">${SHOTS.map((s) => `<div><button type="button" class="shot" data-act="pick-shot" data-id="${s.id}" aria-label="${s.title}" style="width:100%">${receipt(s)}</button><span class="shot-cap">${s.title}</span></div>`).join('')}</div>
      <button type="button" class="link sample-fail" data-act="pick-shot" data-id="blur">试试模糊截图</button>
      <p class="privacy" style="justify-content:center;width:100%;margin-top:20px">${icon('lock', 'xs')}截图仅用于本次识别，不会保存</p>`;
  }

  function clearTimers() { state.timers.forEach((t) => clearTimeout(t)); state.timers = []; }
  const later = (fn, ms) => state.timers.push(setTimeout(fn, ms));

  function openCapture(mode = state.settings.fabMode) {
    if (sheetByType('capture')) return;
    if (!state.settings.cloud) mode = 'manual';
    state.capture = { view: 'capture', mode: mode === 'manual' ? 'voice' : mode, phase: 'idle', transcript: '', scenario: null, shot: null };
    state.draft = null;
    if (mode === 'manual') { state.draft = makeDraft({}); state.capture.view = 'review'; }
    openSheet('capture');
    if (mode === 'manual') focusAmount();
  }
  function requireConsent(kind, fn) {
    const s = state.settings;
    if (!s.cloud) { toast('云端识别已关闭'); return; }
    if (!s.consented || s.askEach) { openSheet('consent', { kind }); state.pending = fn; return; }
    fn();
  }
  function startListening(id) {
    const c = state.capture;
    if (!c || c.view !== 'capture') return;
    const sc = VOICE.find((v) => v.id === id) || VOICE[0];
    clearTimers();
    Object.assign(c, { mode: 'voice', phase: 'listening', scenario: sc.id, transcript: '' });
    renderSheet('capture');
    const chars = [...sc.text];
    let i = 0;
    const tick = () => {
      if (!state.capture || c.phase !== 'listening') return;
      if (i < chars.length) {
        c.transcript += chars[i++];
        const el = $('#transcript');
        if (el) el.innerHTML = `${esc(c.transcript)}<i class="caret"></i>`;
        later(tick, 90);
      } else later(stopListening, 800);
    };
    later(tick, 450);
  }
  function stopListening() {
    const c = state.capture;
    if (!c || c.phase !== 'listening') return;
    clearTimers();
    const sc = VOICE.find((v) => v.id === c.scenario);
    c.transcript = sc.text; c.phase = 'processing';
    renderSheet('capture');
    later(() => {
      if (sc.fail) startDraft(makeDraft({ notice: '没有听清，请再说一次或直接手填。' }), true);
      else startDraft(makeDraft({ ...sc.draft(), source: { type: 'voice', text: sc.text } }));
    }, 1100);
  }
  function pickShot(id) {
    const s = SHOTS.find((x) => x.id === id);
    const c = state.capture;
    if (!c || c.view !== 'capture') return;
    clearTimers();
    Object.assign(c, { mode: 'shot', phase: 'processing', shot: id });
    renderSheet('capture');
    if (id === 'blur') {
      later(() => startDraft(makeDraft({ notice: '图片太模糊，请重新选图或直接手填。' })), 900);
      return;
    }
    later(() => startDraft(makeDraft({ type: 'expense', amount: s.paid, currency: s.currency, merchant: s.merchant, category: s.category, at: s.at,
      original: s.original || null, discount: s.discount || null, source: { type: 'screenshot', text: `${s.title} · ${s.app}` } })), 1500);
  }
  function makeDraft(o) {
    const d = { mode: 'new', id: null, type: 'expense', amount: null, currency: state.settings.defaultCurrency || null, merchant: '', category: '其他', at: NOW.getTime(),
      note: '', source: { type: 'manual' }, original: null, discount: null, notice: null, setDefault: false, ...o };
    d.clock = d.dateOnly ? '' : hm(d.at);
    d.amountText = d.amount != null ? d.amount.toFixed(d.currency === 'JPY' ? 0 : 2) : '';
    return d;
  }
  function startDraft(d, focus = false) {
    if (!state.capture) return;
    state.draft = d;
    Object.assign(state.capture, { view: 'review', phase: 'idle' });
    renderSheet('capture');
    $('#f-amount').closest('.sheet-body').scrollTop = 0;
    if (focus) focusAmount();
  }
  function focusAmount() {
    const el = $('#amt');
    if (el && !el.closest('[inert]')) el.focus({ preventScroll: true });
  }

  /* ======================================================================
     04 Review
     ====================================================================== */
  function amountError(d) {
    const v = d.amountText;
    if (!v) return '请填写金额';
    if (!/^(?:\d+|\d*\.\d+)$/.test(v) || !(d.amount > 0)) return '请输入大于零的金额';
    const digits = d.currency === 'JPY' ? 0 : 2;
    const [whole, fraction = ''] = v.split('.');
    if (fraction.length > digits) return digits ? '最多保留两位小数' : '日元金额须为整数';
    const minor = Number(whole + fraction.padEnd(digits, '0'));
    if (!Number.isSafeInteger(minor) || Math.round(d.amount * 10 ** digits) !== minor) return '金额过大，请核对';
    return '';
  }
  const validAmount = d => !amountError(d);
  function clearBreakdown(d) {
    d.original = d.discount = null;
    $('.breakdown')?.remove();
  }
  function draftIssues(d) {
    const r = { date: !Number.isFinite(d.at), amount: !validAmount(d), currency: !d.currency, type: !d.type };
    r.count = Number(r.date) + (r.amount ? 1 : 0) + (r.currency ? 1 : 0) + (r.type ? 1 : 0);
    return r;
  }
  const amountWidth = (txt) => `${Math.max(1, (txt || '0.00').length) + 0.4}ch`;
  function reviewHTML() {
    const d = state.draft;
    const edit = d.mode === 'edit';
    const iss = draftIssues(d);
    const aiTag = (field) => (!edit && d.source.type !== 'manual' && d.aiFields?.includes(field) ? `<span class="src-mark">识别</span>` : '');
    const srcIcon = d.source.type === 'voice' ? 'wave' : 'image';
    return `<div class="grabber"></div>
      <div class="sheet-head">
        ${edit ? `<button type="button" class="icon-btn" data-act="discard" aria-label="关闭">${icon('x')}</button>` : `<button type="button" class="icon-btn" data-act="review-back" aria-label="返回">${icon('left')}</button>`}
        <h2 class="sheet-title">${edit ? '编辑账单' : '确认账单'}</h2>
        ${edit ? '<span class="badge ok">已入账</span>' : '<span class="badge draft">草稿 · 未入账</span>'}
      </div>
      <div class="sheet-body">
        ${d.notice ? `<div class="notice" role="status">${icon('info')}<span>${esc(d.notice)}</span><button type="button" class="link" data-act="review-back">${state.capture?.mode === 'shot' ? '重新选图' : '再说一次'}</button></div>` : ''}
        ${d.source.type !== 'manual' && d.source.text && !edit ? `<div class="source"><span class="src-tag">${icon(srcIcon, 'xs')}${d.source.type === 'voice' ? '语音' : '截图'}</span><span class="src-text">${d.source.type === 'voice' ? `“${esc(d.source.text)}”` : esc(d.source.text)}</span></div>` : ''}

        ${seg([['expense', '支出'], ['income', '收入']], d.type, 'd-type', 'dir-seg')}

        <div class="amount-block ${iss.amount ? 'warn' : ''}" id="f-amount">
          <label class="amount-line"><span class="a-sym" id="aSym">${d.currency ? esc(symOf(d.currency)) : ''}</span><input id="amt" ${d.amountText.length > 8 ? 'data-long' : ''} aria-describedby="amountHint" aria-invalid="${iss.amount}" enterkeyhint="done" class="amount-input" type="text" inputmode="decimal" autocomplete="off" placeholder="${d.currency === 'JPY' ? '0' : '0.00'}" value="${esc(d.amountText)}" style="width:${amountWidth(d.amountText)}" aria-label="金额" data-bind="amount"></label>
          <div><button type="button" class="cur-pill ${d.currency ? '' : 'warn'}" data-act="pick-cur">${d.currency ? `${d.currency} · ${CURRENCIES[d.currency] || ''}` : '选择币种'}${icon('down', 'xs')}</button></div>
          <small id="amountHint" role="status" ${!d.amountText || validAmount(d) ? 'hidden' : ''}>${amountError(d)}</small>
          ${d.original && d.currency ? `<p class="breakdown">原价 <s>${esc(fmt(d.original, d.currency))}</s> · 优惠 -${esc(fmt(d.discount, d.currency))} · <b>已按实付金额记录</b></p>` : ''}
        </div>

        ${iss.currency ? `<div class="warn-block" id="f-currency">
          <div class="wb-title">${icon('alert')}未识别出币种，请选择</div>
          <div class="choice">${['CNY', 'USD', 'HKD'].map((c) => `<button type="button" class="chip" data-act="d-cur" data-v="${c}">${c} ${esc(symOf(c))}</button>`).join('')}<button type="button" class="chip" data-act="pick-cur">更多…</button></div>
          ${!state.settings.defaultCurrency ? `<label class="check"><input type="checkbox" data-change="setDefault" ${d.setDefault ? 'checked' : ''}>同时设为默认币种</label>` : ''}
        </div>` : ''}

        <div class="card group fields">
          <button type="button" class="field" data-act="pick-cat"><span class="k">分类</span><span class="v fg">${aiTag('category')}${catIcon(d.category, 26)}${d.category}</span>${icon('right', 'chev')}</button>
          <label class="field"><span class="k">商家</span><input type="text" maxlength="120" data-bind="merchant" value="${esc(d.merchant)}" placeholder="添加商家（可选）" autocomplete="off"></label>
          <label id="f-date" class="field has-picker"><span class="k">日期</span>
            <span class="v fg" id="atLabel">${iss.date ? '请选择日期' : dateLabel(d.at)}</span>${icon('right', 'chev')}
            <input class="dt-input" type="date" data-bind="date" aria-label="日期" value="${iss.date ? '' : toLocalInput(d.at).slice(0, 10)}"></label>
          <div class="field"><span class="k">时间</span>
            <input type="time" data-bind="time" aria-label="时间（选填）" value="${d.clock}">
            <button type="button" class="link no-time" data-act="no-time">不指定</button></div>
          <label class="field"><span class="k">备注</span><input type="text" maxlength="500" data-bind="note" value="${esc(d.note)}" placeholder="添加备注" autocomplete="off"></label>
        </div>
        ${edit ? `<p class="grp-f">来源：${{ voice: '语音识别', screenshot: '截图识别', manual: '手动记账' }[d.source.type] || '手动记账'}</p>` : ''}
      </div>
      <div class="sheet-foot">
        <button type="button" class="btn btn-secondary" data-act="discard">${edit ? '取消' : '放弃'}</button>
        <button type="button" class="btn btn-primary grow ${iss.count ? 'is-disabled' : ''}" id="confirmBtn" data-act="confirm" aria-disabled="${!!iss.count}">${confirmLabel(d, iss)}</button>
      </div>`;
  }
  const confirmLabel = (d, iss) => (iss.count ? `还有 ${iss.count} 项需确认` : d.mode === 'edit' ? '保存修改' : '确认入账');
  function updateConfirm() {
    const d = state.draft, btn = $('#confirmBtn');
    if (!d || !btn) return;
    const iss = draftIssues(d);
    btn.textContent = confirmLabel(d, iss);
    btn.classList.toggle('is-disabled', !!iss.count);
    btn.setAttribute('aria-disabled', String(!!iss.count));
  }
  const reviewSheetType = () => (sheetByType('edit') ? 'edit' : 'capture');
  const refreshReview = () => renderSheet(reviewSheetType());

  function confirmDraft() {
    const d = state.draft;
    if (!d) return;
    const iss = draftIssues(d);
    if (iss.count) {
      const target = iss.amount ? $('#f-amount') : iss.currency ? $('#f-currency') || $('#f-amount') : $('#f-date');
      if (target) {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        target.classList.remove('shake'); void target.offsetWidth; target.classList.add('shake');
      }
      if (iss.amount) {
        $('#amountHint').hidden = false;
        $('#amt')?.focus({ preventScroll: true });
      }
      return;
    }
    const o = d.mode === 'edit' && state.transactions.find((t) => t.id === d.id);
    if (o) {
      const changed = o.type !== d.type || !!o.dateOnly !== !!d.dateOnly || o.amount !== d.amount || o.currency !== d.currency || o.merchant !== d.merchant.trim() || o.at !== d.at;
      if (!changed) return commit();
    }
    const dups = findDuplicates(d).sort((a, b) => Math.abs(a.at - d.at) - Math.abs(b.at - d.at));
    if (dups.length) return openSheet('duplicate', { dups });
    commit();
  }
  function findDuplicates(d) {
    const m = d.merchant.trim().toLowerCase();
    if (!m) return [];
    return state.transactions.filter((t) => t.id !== d.id && t.type === d.type && t.currency === d.currency && Math.abs(t.amount - d.amount) < 0.005
      && t.merchant.trim().toLowerCase() === m && (t.dateOnly || d.dateOnly ? sod(t.at) === sod(d.at) : Math.abs(t.at - d.at) <= 15 * 60 * 1000));
  }
  function commit() {
    const d = state.draft;
    if (!d || draftIssues(d).count) return;
    if (d.setDefault && d.currency) state.settings.defaultCurrency = d.currency;
    const fields = { type: d.type, amount: d.amount, currency: d.currency, merchant: d.merchant.trim(), category: d.category, at: d.at, dateOnly: !!d.dateOnly, note: d.note.trim(), original: d.original, discount: d.discount };
    if (d.mode === 'edit') {
      const t = state.transactions.find((x) => x.id === d.id);
      if (t) Object.assign(t, fields);
      closeSheet('edit');
      render();
      toast('已更新');
      return;
    }
    const t = { id: `n${Date.now()}`, ...fields, source: d.source.type };
    state.transactions.push(t);
    closeSheet('capture');
    render();
    toast(`已入账 ${t.type === 'income' ? '+' : ''}${fmt(t.amount, t.currency)}`, () => {
      state.transactions = state.transactions.filter((x) => x !== t);
      render();
      toast('已撤销，未入账');
    });
  }

  /* 选择器、二级弹层 */
  function currencyPickerHTML() {
    const d = state.draft;
    return `<div class="grabber"></div>
      <div class="sheet-head"><span class="icon-btn ghost"></span><h2 class="sheet-title">选择币种</h2><button type="button" class="icon-btn" data-act="sheet-close" aria-label="关闭">${icon('x')}</button></div>
      <div class="sheet-body"><div class="card group">${Object.entries(CURRENCIES).map(([c, n]) => `<button type="button" class="srow opt-row" data-act="d-cur" data-v="${c}"><span class="k">${c} · ${n}</span><span class="v">${esc(symOf(c))}</span>${d && d.currency === c ? icon('check', 'check-ic') : '<span style="width:18px"></span>'}</button>`).join('')}</div></div>`;
  }
  function categoryPickerHTML() {
    const d = state.draft;
    const categories = d.type === 'income' ? INCOME_CATS : EXPENSE_CATS;
    const recent = state.transactions.filter(t => t.type === d.type).sort((a, b) => b.at - a.at).map(t => t.category);
    const list = [...new Set([d.category, ...recent, ...categories])].filter(c => categories.includes(c));
    return `<div class="grabber"></div>
      <div class="sheet-head"><span class="icon-btn ghost"></span><h2 class="sheet-title">选择分类</h2><button type="button" class="icon-btn" data-act="sheet-close" aria-label="关闭">${icon('x')}</button></div>
      <div class="sheet-body"><div class="cat-grid">${list.map((c) => `<button type="button" class="cat-opt ${c === d.category ? 'on' : ''}" data-act="d-cat" aria-pressed="${d.category === c}" data-v="${c}">${catIcon(c, 48)}<span>${c}</span></button>`).join('')}</div></div>`;
  }
  function duplicateHTML({ dups }) {
    const d = state.draft;
    const item = (k, v, tag = '') => `<div class="dup-item"><div class="k">${k}</div><div class="v">${v}${tag}</div></div>`;
    const same = '<span class="same">相同</span>';
    const srcName = (s) => ({ voice: '语音', screenshot: '截图', manual: '手动' }[s] || '手动');
    const column = (t, title, draft, other) => `<div class="dup-col ${draft ? 'draft' : ''}">
      <h4>${title}</h4>
      ${item('金额', esc(fmt(t.amount, t.currency)), draft ? same : '')}
      ${item('商家', esc(t.merchant.trim()), draft ? same : '')}
      ${item('时间', displayWhen(t), draft ? '<span class="same">' +
        (t.dateOnly || other.dateOnly ? '同日' : t.at === other.at ? '相同' : '相近') + '</span>' : '')}
      ${item('分类 · 来源', esc(t.category) + ' · ' + srcName(draft ? t.source.type : t.source))}
      ${t.note ? item('备注', esc(t.note)) : ''}
    </div>`;
    const pair = (o, i) => `<div class="dup-grid">
      ${column(d, '本次草稿', true, o)}
      ${column(o, '已有记录 ' + (i + 1), false, d)}
    </div>`;
    return `<div class="grabber"></div>
      <div class="sheet-body dup">
        <div class="dup-ic">${icon('alert')}</div>
        <h2>可能已经记过这笔</h2>
        <p>找到 ${dups.length} 笔相似账单，金额、币种、收支方向和商家相同。</p>
        ${dups.slice(0, 2).map(pair).join('')}
        ${dups.length > 2 ? `<details class="dup-more"><summary>其余 ${dups.length - 2} 笔相似账单</summary>
          ${dups.slice(2).map((o, i) => pair(o, i + 2)).join('')}</details>` : ''}
      </div>
      <div class="sheet-foot col">
        <button type="button" class="btn btn-primary" data-act="dup-discard">不保存</button>
        <button type="button" class="btn btn-secondary" data-act="sheet-close">返回修改</button>
        <button type="button" class="btn-text" data-act="dup-force">不是重复，仍然保存</button>
      </div>`;
  }
  function discardHTML({ edit }) {
    return `<div class="grabber"></div>
      <div class="sheet-body center"><h2 class="sheet-title" style="font-size:20px">${edit ? '放弃修改？' : '放弃这条草稿？'}</h2><p>${edit ? '已入账的记录将保持不变。' : '草稿不会入账，识别结果也不会保存。'}</p></div>
      <div class="sheet-foot col"><button type="button" class="btn btn-danger" data-act="discard-yes">${edit ? '放弃修改' : '放弃草稿'}</button><button type="button" class="btn btn-secondary" data-act="sheet-close">继续编辑</button></div>`;
  }
  function consentHTML({ kind, info }) {
    const items = info ? [['wave', '语音转写后的文字'], ['image', '你选择的账单截图']] : kind === 'shot' ? [['image', '你选择的账单截图']] : [['wave', '语音转写后的文字']];
    return `<div class="grabber"></div>
      <div class="sheet-body consent">
        <div class="consent-ic">${icon('lock')}</div>
        <h2>${info ? '我们如何处理数据' : '使用云端识别'}</h2>
        <p>为了识别账单内容，以下内容会发送至识别服务：</p>
        <ul class="card group">${items.map(([ic, t]) => `<li class="srow">${icon(ic)}<span>${t}</span></li>`).join('')}</ul>
        <ul class="bullets">
          <li>${icon('check')}不会保存原始录音和截图</li>
          <li>${icon('check')}不会记录识别原文日志</li>
          <li>${icon('check')}识别结果只生成草稿，确认后才入账</li>
          <li>${icon('check')}可随时在「我的 › AI 与隐私」中关闭</li>
        </ul>
      </div>
      <div class="sheet-foot col">${info ? '<button type="button" class="btn btn-primary" data-act="sheet-close">知道了</button>'
        : '<button type="button" class="btn btn-primary" data-act="consent-yes">同意并继续</button><button type="button" class="btn btn-secondary" data-act="consent-manual">改为手动填写</button>'}</div>`;
  }
  function detailHTML({ id }) {
    const t = state.transactions.find((x) => x.id === id);
    if (!t) return '';
    const row = (k, v) => `<div class="srow"><span class="k">${k}</span><span class="v">${v}</span></div>`;
    return `<div class="grabber"></div>
      <div class="sheet-head"><button type="button" class="icon-btn" data-act="sheet-close" aria-label="关闭">${icon('x')}</button><span></span><button type="button" class="link" data-act="tx-edit" data-id="${t.id}" style="font-size:17px">编辑</button></div>
      <div class="sheet-body">
        <div class="detail-top">${catIcon(t.category, 52)}<div class="${t.type === 'income' ? 'income' : ''}">${moneyBig(t.amount, t.currency, 'title1', t.type === 'income' ? '+' : '')}</div><div class="sub">${esc(t.merchant || t.note || t.category)} · ${t.type === 'income' ? '收入' : '支出'}</div></div>
        <div class="card group detail-rows">
          ${row('分类', t.category)}
          ${row('时间', t.dateOnly ? groupLabel(t.at) : fullTime(t.at))}
          ${row('币种', `${t.currency} · ${CURRENCIES[t.currency] || ''}`)}
          ${t.original ? row('原价 / 优惠', `${esc(fmt(t.original, t.currency))} / -${esc(fmt(t.discount, t.currency))}`) : ''}
          ${row('备注', esc(t.note) || '<span class="muted">—</span>')}
          ${row('来源', { voice: '语音识别', screenshot: '截图识别', manual: '手动记账' }[t.source] || '手动记账')}
        </div>
        <button type="button" class="btn btn-danger-ghost block" data-act="tx-delete" data-id="${t.id}">删除这笔账单</button>
      </div>`;
  }
  function clearHTML() {
    return `<div class="grabber"></div>
      <div class="sheet-body center"><h2 class="sheet-title" style="font-size:20px">清除所有数据？</h2><p>账本中的 ${state.transactions.length} 笔账单将被删除，此操作无法撤销。</p></div>
      <div class="sheet-foot col"><button type="button" class="btn btn-danger" data-act="clear-yes">清除所有数据</button><button type="button" class="btn btn-secondary" data-act="sheet-close">取消</button></div>`;
  }

  /* ---------- 账单操作 ---------- */
  function deleteTx(id) {
    const t = state.transactions.find((x) => x.id === id);
    if (!t) return;
    state.transactions = state.transactions.filter((x) => x !== t);
    if (sheetByType('detail')) closeSheet('detail');
    render();
    toast('已删除', () => { state.transactions.push(t); render(); toast('已恢复'); });
  }
  function editTx(id) {
    const t = state.transactions.find((x) => x.id === id);
    if (!t) return;
    closeSheet('detail');
    state.draft = makeDraft({ mode: 'edit', id: t.id, type: t.type, amount: t.amount, currency: t.currency, merchant: t.merchant, category: t.category, at: t.at, dateOnly: t.dateOnly, note: t.note, source: { type: t.source }, original: t.original, discount: t.discount });
    setTimeout(() => openSheet('edit'), 120);
  }
  function exportCSV() {
    const rows = [['时间', '类型', '金额', '币种', '商家', '分类', '备注', '来源']].concat(
      [...state.transactions].sort((a, b) => a.at - b.at).map((t) => [t.dateOnly ? toLocalInput(t.at).slice(0, 10) : toLocalInput(t.at).replace('T', ' '), t.type === 'income' ? '收入' : '支出', t.amount.toFixed(2), t.currency, t.merchant, t.category, t.note, t.source]));
    const csv = '\ufeff' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'ledgerapp-demo.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('已导出 CSV（虚构数据）');
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(msg, undo) {
    const el = $('#toast');
    state.undo = undo || null;
    el.innerHTML = `<span class="msg">${icon('check')}${esc(msg)}</span>${undo ? '<button type="button" data-act="undo">撤销</button>' : ''}`;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.remove('show'); state.undo = null; }, undo ? 5000 : 2200);
  }

  /* ======================================================================
     事件
     ====================================================================== */
  let suppressClick = false;
  document.addEventListener('click', (e) => {
    if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
    const el = e.target.closest('[data-act]');
    // 点击其他位置时收起已左滑的账单
    const openSwipe = $('.tx-wrap.swiped');
    if (openSwipe && !e.target.closest('.tx-del')) { openSwipe.classList.remove('swiped'); if (el && el.closest('.tx-wrap') === openSwipe) return; }
    if (!el || el.closest('[inert]') || el.getAttribute('aria-disabled') === 'true' && el.dataset.act !== 'confirm') return;
    const { act, v } = el.dataset;
    const d = state.draft;
    switch (act) {
      /* 导航 */
      case 'home-link':
        if (v === 'stats') {
          const offset = (state.month.y - NOW.getFullYear()) * 12 + state.month.m - NOW.getMonth();
          state.stats = { period: 'month', offset, cur: el.dataset.cur, sel: -1 };
        } else state.tx = txFilters(el.dataset.cur);
        // Fall through to normal tab navigation.
      case 'tab':
        if (state.tab !== v) { state.tab = v; $('#main').scrollTop = 0; render(); }
        break;
      case 'month': {
        const n = new Date(state.month.y, state.month.m + Number(el.dataset.d), 1);
        state.month = { y: n.getFullYear(), m: n.getMonth() }; render(); break;
      }
      case 'homecur': state.homeCur = v; render(); break;
      case 'tx-reset':
        state.tx = txFilters(); render(); break;
      case 'tx-more':
        state.tx.limit += TX_PAGE_SIZE;
        $('#txlist').innerHTML = renderTxList(); break;
      case 'txdir': state.tx.dir = v; render(); break;
      case 'statsperiod': Object.assign(state.stats, { period: v, offset: 0, sel: -1 }); render(); break;
      case 'statsnav': state.stats.offset += Number(el.dataset.d); state.stats.sel = -1; render(); break;
      case 'statsbar': { const i = Number(el.dataset.i); state.stats.sel = state.stats.sel === i ? -1 : i; render(); break; }
      case 'statscat': {
        const { start, end, title } = statsRange();
        state.tx = { ...txFilters(el.dataset.cur), cat: v, dir: 'expense', range: { start, end, title } };
        state.tab = 'tx'; $('#main').scrollTop = 0; render(); break;
      }
      /* 原型工具栏 */
      case 'frame': $('#stage').dataset.frame = v; renderProtoBar(); break;
      case 'theme': state.settings.theme = v; applyTheme(); if (state.tab === 'me') render(); break;

      /* 记一笔 */
      case 'capture': openCapture(); break;
      case 'fab-key': if (e.detail === 0) openCapture(); break; // 键盘触发；指针由 pointer 事件处理
      case 'capture-close': closeSheet('capture'); break;
      case 'capmode':
        if (!state.capture) break;
        clearTimers();
        if (v === 'manual') { startDraft(makeDraft({}), true); break; }
        Object.assign(state.capture, { mode: v, phase: 'idle', transcript: '' });
        renderSheet('capture');
        break;
      case 'rec': {
        const c = state.capture;
        if (c.phase === 'listening') stopListening();
        else if (c.phase === 'idle') requireConsent('voice', () => startListening(c.scenario || 'lunch'));
        break;
      }
      case 'say': requireConsent('voice', () => startListening(el.dataset.id)); break;
      case 'pick-shot': { const id = el.dataset.id; requireConsent('shot', () => pickShot(id)); break; }
      case 'pick-real': toast('原型中请选择下方示例截图'); break;
      case 'consent-yes': {
        const fn = state.pending;
        state.settings.consented = true;
        state.pending = null;
        closeSheet('consent');
        if (fn) later(fn, 260);
        break;
      }
      case 'consent-manual': closeSheet('consent'); if (state.capture) startDraft(makeDraft({}), true); break;

      /* Review */
      case 'review-back':
        if (state.capture) { clearTimers(); state.draft = null; Object.assign(state.capture, { view: 'capture', phase: 'idle', scenario: null, mode: state.capture.mode === 'manual' ? 'voice' : state.capture.mode }); renderSheet('capture'); }
        break;
      case 'd-type':
        d.type = v;
        if (!(v === 'income' ? INCOME_CATS : EXPENSE_CATS).includes(d.category)) d.category = v === 'income' ? '工资' : '其他';
        refreshReview(); break;
      case 'pick-cur': openSheet('currency'); break;
      case 'no-time': {
        const time = $('[data-bind="time"]');
        time.value = '';
        time.dispatchEvent(new Event('input', { bubbles: true }));
        break;
      }
      case 'pick-cat': openSheet('category'); break;
      case 'd-cur':
        if (d.currency !== v) clearBreakdown(d);
        d.currency = v;
        if (v === 'JPY' && /^\d+\.0+$/.test(d.amountText) && Number.isSafeInteger(d.amount)) d.amountText = String(d.amount);
        if (sheetByType('currency')) closeSheet('currency');
        refreshReview(); break;
      case 'd-cat': d.category = v; closeSheet('category'); refreshReview(); break;
      case 'confirm': confirmDraft(); break;
      case 'discard': openSheet('discard', { edit: d?.mode === 'edit' }); break;
      case 'discard-yes': {
        const edit = sheetByType('edit');
        closeSheet('discard'); closeSheet(edit ? 'edit' : 'capture');
        toast(edit ? '已放弃修改' : '草稿未入账'); break;
      }
      case 'dup-discard': closeSheet('duplicate'); closeSheet(reviewSheetType()); toast('已放弃，账本未变化'); break;
      case 'dup-force': closeSheet('duplicate'); commit(); break;

      /* 账单 */
      case 'tx-open': openSheet('detail', { id: el.dataset.id }); break;
      case 'tx-edit': editTx(el.dataset.id); break;
      case 'tx-delete': deleteTx(el.dataset.id); break;

      /* 设置 */
      case 'toggle': {
        const k = el.dataset.k;
        state.settings[k] = !state.settings[k];
        if (k === 'cloud') state.settings.consented = false;
        render(); break;
      }
      case 'privacy': openSheet('consent', { info: true }); break;
      case 'export': exportCSV(); break;
      case 'clear': openSheet('clear'); break;
      case 'clear-yes': state.transactions = []; closeSheet('clear'); lastHero = null; render(); toast('已清除所有数据'); break;
      case 'restore': state.transactions = seed(); lastHero = null; render(); toast('已恢复示例数据'); break;
      case 'reset-consent': state.settings.consented = false; toast('下次识别前将再次请求授权'); break;

      /* 通用 */
      case 'sheet-close': closeSheet(); break;
      case 'backdrop': dismissTop(); break;
      case 'undo': { const fn = state.undo; state.undo = null; $('#toast').classList.remove('show'); if (fn) fn(); break; }
      case 'soon': toast('原型中暂未实现'); break;
      default: break;
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'q') { state.tx.q = t.value; state.tx.limit = TX_PAGE_SIZE; $('#txlist').innerHTML = renderTxList(); return; }
    const b = t.dataset.bind, d = state.draft;
    if (!b || !d) return;
    if (b === 'amount') {
      const v = t.value.trim().normalize('NFKC').replace('。', '.');
      if (!e.isComposing && v !== t.value) t.value = v;
      const amount = Number(v);
      if (d.amount !== amount && d.original != null) clearBreakdown(d);
      d.amountText = v; d.amount = amount;
      const error = amountError(d);
      $('#amountHint').textContent = error;
      $('#amountHint').hidden = !error;
      t.setAttribute('aria-invalid', String(!!error));
      t.toggleAttribute('data-long', v.length > 8);
      t.style.width = amountWidth(v);
      $('#f-amount')?.classList.toggle('warn', !!error);
    } else if (b === 'merchant' || b === 'note') d[b] = t.value;
    else if (b === 'date' || b === 'time') {
      const day = $('[data-bind="date"]').value;
      const clock = $('[data-bind="time"]').value;
      d.clock = clock;
      d.dateOnly = !clock;
      d.at = day ? new Date(day + 'T' + (clock || '00:00')).getTime() : NaN;
      $('#atLabel').textContent = Number.isFinite(d.at) ? dateLabel(d.at) : '请选择日期';
    }
    updateConfirm();
  });

  document.addEventListener('change', (e) => {
    const t = e.target, k = t.dataset.change;
    if (!k) return;
    const v = t.type === 'checkbox' ? t.checked : t.value;
    switch (k) {
      case 'txcur': state.tx.cur = v; render(); break;
      case 'txcat': state.tx.cat = v; render(); break;
      case 'statscur': state.stats.cur = v; state.stats.sel = -1; render(); break;
      case 'defcur': state.settings.defaultCurrency = v; render(); toast(v ? `默认币种已设为 ${v}` : '已取消默认币种'); break;
      case 'fabmode': state.settings.fabMode = v; render(); break;
      case 'setDefault': if (state.draft) state.draft.setDefault = v; break;
      default: break;
    }
  });

  /* 中央按钮：点击打开；长按直接开始说话，松手结束 */
  let fabTimer = null, fabLong = false;
  document.addEventListener('pointerdown', (e) => {
    const f = e.target.closest('.fab');
    if (!f || e.button > 0) return;
    f.classList.add('pressed');
    fabLong = false;
    fabTimer = setTimeout(() => {
      fabTimer = null; fabLong = true;
      openCapture('voice');
      if (!state.settings.cloud) return;
      requireConsent('voice', () => startListening('lunch'));
    }, 380);
  });
  const fabRelease = (e) => {
    const f = $('.fab.pressed');
    if (!f) return;
    f.classList.remove('pressed');
    if (fabTimer) { clearTimeout(fabTimer); fabTimer = null; if (e.type === 'pointerup' && e.target.closest('.fab')) openCapture(); }
    else if (fabLong) { fabLong = false; setTimeout(stopListening, 300); }
  };
  document.addEventListener('pointerup', fabRelease);
  document.addEventListener('pointercancel', fabRelease);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.fab')) e.preventDefault(); });

  /* 账单左滑删除 */
  let swipe = null;
  document.addEventListener('pointerdown', (e) => {
    const w = e.target.closest('.tx-wrap');
    if (!w || e.target.closest('.tx-del') || e.button > 0) return;
    swipe = { w, x: e.clientX, y: e.clientY, base: w.classList.contains('swiped') ? -84 : 0, dx: 0, active: false };
  });
  document.addEventListener('pointermove', (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (!swipe.active) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { swipe.active = true; swipe.w.classList.add('dragging'); $$('.tx-wrap.swiped').forEach((x) => x !== swipe.w && x.classList.remove('swiped')); }
      else if (Math.abs(dy) > 8) { swipe = null; return; }
      else return;
    }
    swipe.dx = Math.min(0, Math.max(-120, swipe.base + dx));
    swipe.w.querySelector('.tx').style.transform = `translateX(${swipe.dx}px)`;
  });
  document.addEventListener('pointerup', () => {
    if (!swipe) return;
    if (swipe.active) {
      const tx = swipe.w.querySelector('.tx');
      tx.style.transform = '';
      swipe.w.classList.remove('dragging');
      swipe.w.classList.toggle('swiped', swipe.dx < -42);
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 60);
    }
    swipe = null;
  });

  /* 键盘：N 记一笔，Esc 关闭弹层 */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'amt' && !e.isComposing) {
      e.preventDefault();
      e.target.blur();
      return;
    }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (e.key === 'Escape' && state.sheets.length) { e.preventDefault(); dismissTop(); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === 'n' || e.key === 'N') && !state.sheets.length) { e.preventDefault(); openCapture(); }
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

  /* ---------- 启动 ---------- */
  if (window.innerWidth >= 1280 && /[?&]desktop\b/.test(location.search)) $('#stage').dataset.frame = 'desktop';
  applyTheme();
  render();
})();
