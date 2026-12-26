{
const $ = id => document.getElementById(id), KEY = 'pho-may-v1';
let save = {quiz: {}, qz: {}, notes: {}, lens: 0}; try { save = {...save, ...JSON.parse(localStorage.getItem(KEY))}; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
lens = save.lens ? 1 : 0;
let cur = -1, st, timer, playing, readTo;

/* ---------- Tranh trang chủ ---------- */
function person(x, y, k, shirt, hair, long) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="4" cy="152" rx="38" ry="7" fill="#1b1a2b" opacity=".22"/><path d="M-19 92h16v58h-16zM4 92h16v58H4z" fill="#2b2b44"/><path d="M-28 104V62q0-26 28-26t28 26v42z" fill="${shirt}"/><path d="M10 38q18 4 18 24v42H12z" fill="#1b1a2b" opacity=".16"/><path d="M-6 26h12v14q-6 6-12 0z" fill="#d1946a"/>${long ? `<path d="M-21 8q-4 32-8 40h58q-4-8-8-40z" fill="${hair}"/>` : ''}<circle cy="12" r="19" fill="#eab088"/><path d="M-21 13q-2-26 21-26t21 26q-8-12-19-13T-21 13z" fill="${hair}"/><path d="M-9 14h3M6 14h3" stroke="#1b1a2b" stroke-width="3" stroke-linecap="round"/><path d="M-5 22q5 4 10 0" fill="none" stroke="#8b4a35" stroke-width="2" stroke-linecap="round"/></g>`;
}
const stool = (x, y, c) => `<g transform="translate(${x} ${y})"><ellipse cx="2" cy="50" rx="38" ry="6" fill="#1b1a2b" opacity=".22"/><path d="M-24 6h48l8 44H20l-4-26h-32l-4 26h-12z" fill="${c}"/><path d="M4 6h20l8 44H20l-4-26H4z" fill="#1b1a2b" opacity=".2"/><rect x="-30" y="-4" width="60" height="12" rx="5" fill="${c}"/><rect x="-26" y="-3" width="50" height="3" rx="1.5" fill="#fff" opacity=".45"/></g>`;
const bowl = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-26 0h52q-3 24-17 25H-9Q-23 24-26 0z" fill="#fff"/><path d="M6 0h20q-3 24-17 25H2z" fill="#1d4fc4" opacity=".16"/><ellipse rx="26" ry="6" fill="#d98b2b"/><path d="M-14-1q7-5 13 0t13-1" stroke="#fff3cf" stroke-width="3" fill="none"/><path d="M-22 11q22 6 44 0" stroke="#1d4fc4" stroke-width="2.5" fill="none"/></g>`;
const shutter = x => `<g transform="translate(${x} 0)"><rect y="16" width="128" height="104" fill="#3a2a1a"/><path d="M0 16h58v104H0zM70 16h58v104H70z" fill="#1d4fc4"/><path d="M8 30h42M8 44h42M8 58h42M8 72h42M8 86h42M8 100h42M78 30h42M78 44h42M78 58h42M78 72h42M78 86h42M78 100h42" stroke="#123a99" stroke-width="5"/><path d="M-8 120h144v9H-8z" fill="#fff" opacity=".7"/></g>`;
const shirts = ['#d3261f','#fff','#1d4fc4','#0f8b8d','#e06a9a','#f4efe4'], hairs = ['#2a1c18','#1b1a2b','#5a3a28','#8d8a88'];
$('scene').innerHTML = `<svg viewBox="0 0 1200 480" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Quán Phở Mây với tường vàng, nồi nước dùng bốc khói và hàng khách kéo dài ra ngoài khung hình">
<defs><linearGradient id="gw" x2="0" y2="1"><stop style="stop-color:var(--wall)"/><stop offset="1" style="stop-color:var(--wall2)"/></linearGradient><linearGradient id="gs" x2="1"><stop stop-color="#eef2f5"/><stop offset=".45" stop-color="#b9c3cc"/><stop offset="1" stop-color="#7d8894"/></linearGradient><linearGradient id="gi" x2="0" y2="1"><stop stop-color="#5a2f1a"/><stop offset="1" stop-color="#8a4a22"/></linearGradient></defs>
<path d="M0 0h1200v480H0z" fill="url(#gw)"/>${shutter(50)}${shutter(870)}${shutter(1040)}
<path d="M0 400h1200v80H0z" fill="#b9aea0"/><path d="M0 400h1200v9H0z" fill="#8f8478"/><path d="M130 409L60 480M400 409l-30 71M670 409l10 71M940 409l50 71" stroke="#a3988b" stroke-width="3"/>
<path d="M232 150h560v250H232z" fill="url(#gi)"/><path d="M250 236h180M250 290h130" stroke="#3b1d10" stroke-width="8"/>
${[262,296,330,364,398].map(x => `<path d="M${x} 214h22l-3 18h-16z" fill="#fff"/>`).join('')}
<path d="M560 150v26" stroke="#1b1a2b" stroke-width="3"/><path d="M536 196q0-22 24-22t24 22z" fill="#d3261f"/><circle cx="560" cy="198" r="9" fill="#fff6c8"/>
${person(452, 208, 1.15, '#1d4fc4', '#2a1c18', true)}<path d="M428 262h48v80h-48z" fill="#fff"/>
${person(664, 212, 1.12, '#f4efe4', '#8d8a88')}
<path d="M250 330h530v70H250z" fill="#d7e0e6"/><path d="M250 330h530v10H250z" fill="#fff"/><path d="M382 340v60M514 340v60M646 340v60" stroke="#a9b5be" stroke-width="3"/>
<path d="M506 238h108v92H506z" fill="url(#gs)"/><ellipse cx="560" cy="238" rx="54" ry="12" fill="#6c3f16"/><ellipse cx="560" cy="238" rx="54" ry="12" fill="none" stroke="#eef2f5" stroke-width="5"/><path d="M494 262h12v20h-12M614 262h12v20h-12" fill="none" stroke="#7d8894" stroke-width="6"/>
<g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7"><path d="M536 218q-16-22 0-42t0-40"/><path d="M562 214q16-24 0-46t2-44"/><path d="M588 220q-12-20 2-38t0-34"/></g>
${bowl(300, 306)}${bowl(364, 306)}${bowl(722, 306)}
<path d="M206 120h612l24 52H182z" fill="#fff"/>${[0,1,2,3,4,5].map(i => `<path d="M${206 + i * 102} 120h51l${(i - 2.75) * 4 + 3} 52h-55z" fill="#d3261f"/>`).join('')}<path d="M182 172h660v10H182z" fill="#1b1a2b" opacity=".2"/>
<rect x="352" y="26" width="320" height="88" rx="8" fill="#d3261f"/><rect x="360" y="34" width="304" height="72" rx="4" fill="none" stroke="#fff" stroke-width="3"/><text x="512" y="90" text-anchor="middle" font-family="'Paytone One',sans-serif" font-size="54" fill="#fff">Phở Mây</text>
${Array.from({length: 8}, (_, i) => person(1180 - i * 48, 270 + (i % 2) * 8, 1.02, shirts[i * 5 % 6], hairs[i * 3 % 4], i % 3 === 1)).join('')}
<path d="M66 374h168l10 14H56z" fill="#1d4fc4"/><path d="M76 388h12v70H76zM212 388h12v70h-12z" fill="#123a99"/>${bowl(116, 352)}${bowl(186, 352)}
${stool(34, 414, '#d3261f')}${stool(150, 424, '#d3261f')}${stool(274, 416, '#1d4fc4')}${stool(420, 422, '#d3261f')}${stool(500, 418, '#1d4fc4')}${stool(620, 424, '#d3261f')}</svg>`;

/* ---------- Mục lục và sơ đồ ---------- */
const slug = i => '#chuong-' + (i + 1);
function menu() {
  const li = CHAPTERS.map((c, i) => `<li><a href="${slug(i)}"><b>${i + 1}</b><h3>${c.title}</h3><span>${c.tech}</span><i>${seen(i) ? (Object.keys(answers(i)).length ? `Đã đọc, quiz đúng ${right(i)}/${QUIZ[i].length}` : 'Đã đọc, chưa làm quiz') : c.hook}</i></a></li>`);
  $('menu').innerHTML = li.slice(0, 9).join(''); $('menu2').innerHTML = li.slice(9, 15).join(''); $('menu3').innerHTML = li.slice(15).join('');
  const next = CHAPTERS.findIndex((_, i) => !seen(i)), n = next < 0 ? 0 : next;
  $('start').href = slug(n); $('start').textContent = next < 0 ? 'Đọc lại từ đầu' : n ? `Đọc tiếp chương ${n + 1}` : 'Đọc từ chương 1';
}
function map() {
  const box = [[0,130,100,['Khách','Client'],0],[150,130,130,['Hiền xếp khách','Load balancer'],2],[330,130,130,['Các bếp','App servers'],1],[330,20,130,['Khay thịt','Cache'],3],[540,20,150,['Lò bánh phở','Dịch vụ ngoài'],8],[540,130,150,['Sổ gốc, sổ chép','Leader + replica'],6],[770,130,130,['Các ngăn tủ','Shards'],7],[330,250,130,['Dây kẹp order','Queue'],4],[540,250,150,['Sổ số vé','Idempotent worker'],5],[770,250,130,['Sổ chị Thu','Warehouse'],9]];
  const ar = [[100,155,150,155],[280,155,330,155],[380,130,380,70,'đọc trước',388,104],[460,142,540,55,'breaker',488,112,1],[460,155,540,155,'đọc/ghi',500,148],[690,155,770,155,'chia nhỏ',730,148],[380,180,380,250,'việc chậm',388,220],[460,275,540,275,'lấy việc',500,268],[615,250,615,180,'ghi',623,220],[690,172,770,258,'CDC',744,212,1]];
  diagram('map', '-4 6 912 304', 'Sơ đồ kiến trúc đầy đủ, mỗi khối dẫn tới một chương', box, ar);
  diagram('map2', '-4 -34 912 288', 'Dòng dữ liệu từ log thay đổi đến báo cáo và trợ lý', [
    [755,-30,150,['Hẹn giờ nửa đêm','Scheduler'],10],[0,60,134,['Nhật ký thay đổi','Transaction log'],0],[180,60,130,['Đợi tin muộn','Watermark'],11],[370,60,130,['Cái cân','Quality gate'],13],[560,60,130,['Kho hộp','Data lake'],12],[760,60,140,['Sổ chị Thu','Warehouse'],9],
    [0,200,120,['Sổ công thức','Tài liệu'],0],[180,200,130,['Cắt sổ','Chunking'],14],[370,200,130,['Hai người tìm','Hybrid search'],15],[560,200,130,['Trợ lý','LLM trả lời'],0]],
   [[830,20,830,60,'ghi mỗi đêm',782,44],[134,85,180,85,'CDC',156,78],[310,85,370,85],[500,85,560,85,'đạt',530,78],[690,85,760,85],[120,225,180,225],[310,225,370,225,'index',340,218],[500,225,560,225,'top-k',530,218]]);
}
function map3() {
  diagram('map3', '-4 -4 912 188', 'Rate limiter đứng trước hệ thống, trace đi xuyên qua, quorum chọn leader', [
    [0,20,120,['Khách','Client'],0],[190,20,140,['Lọ xu','Rate limiter'],17],[410,20,160,['Quán (phần 1)','Hệ thống phần 1'],0],[660,20,170,['Sổ gốc, sổ chép','Leader + replica'],6],[410,130,160,['Phiếu theo bát','Trace và SLO'],18],[660,130,170,['Bầu người giữ sổ','Quorum'],16]],
   [[120,45,190,45],[330,45,410,45,'còn xu',370,38],[570,45,660,45,'đọc/ghi',614,38],[490,70,490,130,'ghi giờ từng chặng',498,104,1],[745,130,745,70,'chọn leader',753,104,1]]);
}
function diagram(id, vb, label, box, ar) {
  $(id).innerHTML = `<svg viewBox="${vb}" role="img" aria-label="${label}"><defs><marker id="ah-${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0l8 4-8 4z" fill="var(--ink)"/></marker></defs>
  ${ar.map(([a, b, c, d, t, x, y, end]) => `<path d="M${a} ${b}L${c} ${d}" stroke="var(--ink)" stroke-width="2" marker-end="url(#ah-${id})"/>${t ? `<text x="${end ? x + 6 : x}" y="${y}" font-size="12" fill="var(--ink)" text-anchor="${x === 388 || x === 623 || end ? 'start' : 'middle'}" ${end ? 'style="paint-order:stroke;stroke:var(--panel);stroke-width:5px"' : ''}>${t}</text>` : ''}`).join('')}
  ${box.map(([x, y, w, l, n]) => { const g = `<rect x="${x}" y="${y}" width="${w}" height="50" rx="8" fill="${n ? 'var(--blue)' : 'var(--red)'}" stroke="var(--ink)" stroke-width="0"/><text x="${x + w / 2}" y="${y + (n ? 21 : 30)}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--onfill)">${L(l)}</text>${n ? `<text x="${x + w / 2}" y="${y + 39}" text-anchor="middle" font-size="12" fill="var(--onfill)">chương ${n}</text>` : ''}`; return n ? `<a href="${slug(n - 1)}">${g}</a>` : g; }).join('')}</svg>`;
}

/* ---------- Mô phỏng ---------- */
const show = c => c.f ? c.f(st[c.k]) : vn(st[c.k], 1) + c.u;
function controls() {
  const S = SIMS[cur];
  $('ctl').innerHTML = S.ctl.map(c => {
    if (c.t === 'range') return `<div><label for="c-${c.k}"><span>${L(c.l)}</span><output id="o-${c.k}">${show(c)}</output></label><input type="range" id="c-${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${st[c.k]}"></div>`;
    if (c.t === 'btn') return `<button class="btn ${c.alt ? 'alt' : ''}" data-go="${c.k}">${L(c.l)}</button>`;
    const o = c.t === 'tog' ? [[false, 'Không'], [true, 'Có']] : c.o;
    return `<div role="group" aria-label="${L(c.l)}"><div class="lb">${L(c.l)}</div><div class="seg" ${c.t === 'tog' ? 'style="display:inline-flex;flex-direction:row"' : ''}>${o.map(([v, l], i) => `<button data-k="${c.k}" data-i="${i}" ${c.t === 'tog' && i ? 'style="border-top:0"' : ''} aria-pressed="${st[c.k] === v}">${L(l)}</button>`).join('')}</div></div>`;
  }).join('') + (S.tick ? `<button class="btn alt" id="play">${playing ? 'Tạm dừng' : 'Chạy tiếp'}</button>` : '');
}
function draw() { const g = $('stage'); if (!g) return; const cs = getComputedStyle(g); g.innerHTML = SIMS[cur].view(st, Math.max(240, g.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))); }
function changed(focus) { SIMS[cur].init(st); draw(); // init có thể kéo một thanh về giới hạn, nên cập nhật lại thanh đó
  SIMS[cur].ctl.forEach(c => { const x = c.t === 'range' && $('c-' + c.k); if (x && +x.value !== st[c.k]) { x.value = st[c.k]; $('o-' + c.k).textContent = show(c); } });
  if (focus) { controls(); document.querySelector(focus)?.focus(); } }
function loop() { clearInterval(timer); const S = SIMS[cur]; if (S?.tick && playing) timer = setInterval(() => { if (document.hidden) return; S.tick(st); draw(); }, S.ms || 125); }

/* ---------- Trang chương ---------- */
const PERM = [[0,1,2],[1,2,0],[2,0,1],[1,0,2],[2,1,0],[0,2,1]];
const order = (i, j) => PERM[(i * 3 + j + 1) * 37 % 97 % 11 % 6]; // cố định theo câu, để tải lại trang không đổi chỗ
const answers = i => save.qz[i] || {};
const right = i => Object.values(answers(i)).filter(a => a === 0).length;
const seen = i => i in save.quiz || Object.keys(answers(i)).length > 0;
function quiz() {
  const A = answers(cur), n = Object.keys(A).length;
  $('quiz').innerHTML = QUIZ[cur].map(([q, a, e], j) => { const x = A[j], d = x !== undefined;
    return `<fieldset class="quiz"><legend>${q}</legend>${order(cur, j).map(k => `<button data-q="${j}" data-a="${k}" ${d ? 'disabled' : ''} class="${d ? k === 0 ? 'yes' : k === x ? 'no' : '' : ''}">${esc(a[k])}</button>`).join('')}<div aria-live="polite" tabindex="-1" id="why-${j}">${d ? `<p><b>${x === 0 ? 'Đúng.' : 'Chưa đúng.'}</b> ${esc(e)}</p>` : ''}</div></fieldset>`; }).join('')
    + (n === QUIZ[cur].length ? `<p><b>Đúng ${right(cur)}/${n} câu.</b></p>` : '') + (n ? '<button class="btn alt" id="again">Làm lại</button>' : '');
}
const steps = D => `<section class="band" style="padding-top:0"><div class="in"><h2>Tự thiết kế trước, xem gợi ý sau</h2><p style="margin:10px 0 0;max-width:66ch">Viết câu trả lời của bạn rồi mới mở gợi ý. Ghi chú lưu trong trình duyệt này.</p><ol class="steps">${D.map((d, j) => `<li><h3>${d.t}</h3><label for="note-${j}">${d.ask}</label><textarea id="note-${j}" data-note="${j}">${esc(save.notes[j] || '')}</textarea><details><summary>Gợi ý</summary><ul>${d.hints.map(h => `<li>${h}</li>`).join('')}</ul></details><details><summary>Một lời giải</summary><p>${d.sample}</p></details></li>`).join('')}</ol></div></section>`;
function chapter(i) {
  const c = CHAPTERS[i], S = SIMS[i]; cur = i; st = {};
  S.ctl.forEach(x => { if ('v' in x) st[x.k] = x.v; }); S.init(st);
  playing = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (S.tick && i !== 5) for (let k = 0; k < 150; k++) S.tick(st); // mở ra là đang giữa cuộc
  $('chapter').innerHTML = `
<section class="band" id="top"><div class="in"><div><h1 tabindex="-1">${c.title}</h1><p><b>${c.tech}.</b> ${c.hook}</p></div><div class="n" aria-hidden="true">${i + 1}</div></div></section>
<section class="band"><article class="story">${c.story}</article></section>
${c.design ? steps(c.design) : ''}<section class="band simband"><div class="in"><h2>${c.simTitle}</h2><div class="sim"><div class="ctl" id="ctl"></div><div class="stage" id="stage"></div></div></div></section>
<section class="band"><div class="in two"><div><h2>Từ quán phở ra hệ thống</h2><table><thead><tr><th>Quán phở</th><th>Hệ thống</th></tr></thead><tbody>${c.map.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div><div><h2>Điều cần nhớ khi thiết kế</h2><ul class="pts">${c.points.map(p => `<li>${p}</li>`).join('')}</ul></div></div></section>
<section class="band" style="padding-top:0"><div class="in"><h2>Viết ra code</h2><div class="code"><span class="fn">${c.file}</span><button class="cp" id="copy">Copy</button><pre tabindex="0"><code style="overflow-wrap:normal">${esc(c.code)}</code></pre></div></div></section>
<section class="band simband"><div class="in"><h2 style="margin-bottom:18px">Thử ba tình huống</h2><div id="quiz" style="max-width:760px"></div></div></section>
<section class="band"><div class="in"><h2>Đọc thêm</h2><ul class="read">${READING[i].map(([u, t, w]) => `<li><a href="${u}">${esc(t)}</a><span>${w}</span></li>`).join('')}</ul></div></section>
<section class="band" style="padding-top:0"><nav class="in nav" aria-label="Chuyển chương">${i ? `<a class="btn alt" href="${slug(i - 1)}">Chương ${i}: ${CHAPTERS[i - 1].title}</a>` : '<a class="btn alt" href="#muc-luc">Về thực đơn</a>'}${i < CHAPTERS.length - 1 ? `<a class="btn" href="${slug(i + 1)}">Chương ${i + 2}: ${CHAPTERS[i + 1].title}</a>` : '<a class="btn" href="#muc-luc">Về thực đơn</a>'}</nav></section>`;
  controls(); draw(); quiz(); loop();
  // Đọc tới phần quiz thì tính là đã đọc, không bắt làm quiz
  readTo?.disconnect(); readTo = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting) && !(i in save.quiz)) { save.quiz[i] = 1; keep(); } }); readTo.observe($('quiz'));
}
$('chapter').addEventListener('input', e => { if (e.target.dataset.note) { save.notes[e.target.dataset.note] = e.target.value; return keep(); } const k = e.target.id.slice(2), c = SIMS[cur].ctl.find(x => x.k === k); if (!c) return; st[k] = +e.target.value; $('o-' + k).textContent = show(c); changed(); });
$('chapter').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, S = SIMS[cur];
  if (d.k) { const c = S.ctl.find(x => x.k === d.k); st[d.k] = c.t === 'tog' ? d.i === '1' : c.o[d.i][0]; changed(`[data-k="${d.k}"][data-i="${d.i}"]`); }
  else if (d.go) { S.ctl.find(x => x.k === d.go).go(st); draw(); }
  else if (d.a) { save.qz[cur] = {...answers(cur), [d.q]: +d.a}; keep(); quiz(); $('why-' + d.q).focus({preventScroll: true}); }
  else if (b.id === 'again') { save.quiz[cur] = 0; delete save.qz[cur]; keep(); quiz(); }
  else if (b.id === 'play') { playing = !playing; b.textContent = playing ? 'Tạm dừng' : 'Chạy tiếp'; loop(); }
  else if (b.id === 'copy') navigator.clipboard.writeText(CHAPTERS[cur].code).then(() => b.textContent = 'Đã copy', () => b.textContent = 'Không copy được').then(() => setTimeout(() => b.textContent = 'Copy', 1600));
});

/* ---------- Góc nhìn và điều hướng ---------- */
function setLens(v) { lens = save.lens = v; keep(); [0, 1].forEach(i => $('lens' + i).setAttribute('aria-pressed', i === v)); map(); map3(); if (cur >= 0) { controls(); draw(); } }
[0, 1].forEach(i => $('lens' + i).onclick = () => setLens(i));
function route(first) {
  const m = /^#chuong-(\d+)$/.exec(location.hash), i = m ? m[1] - 1 : -1, on = !!CHAPTERS[i];
  document.title = on ? `${i + 1}. ${CHAPTERS[i].title} | Phở Mây` : 'Phở Mây system design'; $('home').hidden = on; $('chapter').hidden = !on;
  if (on) { chapter(i); scrollTo(0, 0); if (first !== true) $('chapter').querySelector('h1').focus({preventScroll: true}); }
  else { clearInterval(timer); readTo?.disconnect(); cur = -1; $('chapter').innerHTML = ''; menu(); if (location.hash === '#muc-luc') $('muc-luc').scrollIntoView(); }
}
addEventListener('hashchange', route);
const ro = new ResizeObserver(() => { if (cur >= 0) draw(); }); ro.observe(document.body);
setLens(lens); route(true);
}
