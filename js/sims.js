// Mỗi sim: ctl (điều khiển), init, tick (tùy chọn, mỗi `ms` một lần), view(state, width) trả về HTML.
// Nhãn dạng [quán phở, hệ thống] đổi theo góc nhìn.
let lens = 0;
const L = a => Array.isArray(a) ? a[lens] : a;
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {maximumFractionDigits: d});
const kpi = list => `<div class="kpi">${list.map(([v, l, c]) => `<div><b class="${c || ''}">${v}</b><span>${L(l)}</span></div>`).join('')}</div>`;
const say = t => `<p class="say">${t}</p>`;
const SHIRTS = ['var(--red)', 'var(--blue)', 'var(--mid)', 'var(--soft)'];
const man = c => `<svg viewBox="0 0 20 32" aria-hidden="true"><circle cx="10" cy="8" r="6" fill="#e7ab7c"/><path d="M4 8a6 6 0 0 1 12 0c-3-3-8-3-12 0z" fill="#33211c"/><path d="M1 32V23q0-8 9-8t9 8v9z" fill="${c}"/></svg>`;
const crowd = (n, max = 36) => `<div class="q">${Array.from({length: Math.min(n, max)}, (_, i) => man(SHIRTS[i * 7 % 4])).join('')}${n > max ? `<b class="bad">+${vn(n - max)}</b>` : ''}</div>`;
const rand = () => Math.random();
const poisson = m => { let k = 0, p = rand(); const e = Math.exp(-m); while (p > e) { k++; p *= rand(); } return k; };

const SIMS = [
/* 1. M/M/c */
{
  ctl: [
    {k:'lam', t:'range', min:1, max:24, step:.5, v:5.5, l:['Khách mỗi phút','Request rate (λ)'], u:'/phút'},
    {k:'mu', t:'range', min:6, max:12, step:1, v:6, l:['Cỡ nồi: bát mỗi phút','Vertical: tốc độ mỗi server (μ)'], u:'/phút'},
    {k:'c', t:'range', min:1, max:4, step:1, v:1, l:['Số bếp','Horizontal: số server'], u:''}],
  init(s) { s.q ??= 0; s.busy = Array.from({length: s.c}, (_, i) => s.busy?.[i] || false); },
  tick(s) {
    const dt = 1 / 30;
    s.q = Math.min(400, s.q + poisson(s.lam * dt));
    s.busy = s.busy.map(b => { if (b && rand() < 1 - Math.exp(-s.mu * dt)) b = false; if (!b && s.q) { s.q--; b = true; } return b; });
  },
  wait(lam, mu, c) { // Erlang C, trả về phút
    const a = lam / mu, r = a / c; if (r >= 1) return Infinity;
    let sum = 0, t = 1; for (let k = 0; k < c; k++) { sum += t; t *= a / (k + 1); }
    const pw = t / (1 - r) / (sum + t / (1 - r)); return pw / (c * mu - lam) + 1 / mu;
  },
  view(s, w) {
    const rho = s.lam / s.mu / s.c, W = this.wait(s.lam, s.mu, s.c), h = 170, x0 = 8, x1 = w - 8, top = 24, bot = h - 24;
    const ymax = 12 / s.mu, X = r => x0 + (x1 - x0) * r, Y = v => bot - (bot - top) * Math.min(1, v / ymax);
    let d = ''; for (let r = .01; r < .995; r += .01) { const v = this.wait(r * s.mu * s.c, s.mu, s.c); if (v > ymax) break; d += `${d ? 'L' : 'M'}${X(r).toFixed(1)} ${Y(v).toFixed(1)}`; }
    return kpi([[vn(rho * 100) + '%', ['bếp bận','utilization'], rho > .85 ? 'bad' : ''], [W < 1e6 ? (W < 1 ? vn(W * 60) + ' giây' : vn(W, 1) + ' phút') : 'Vô hạn', ['chờ trung bình về lâu dài','latency trung bình (lý thuyết)'], W > 1 ? 'bad' : ''], [vn(s.q), ['người đang xếp hàng','request đang chờ']]])
    + `<div class="pots">${s.busy.map((b, i) => `<div class="pot ${b ? 'on' : ''}"><strong>${L(['Bếp','Server'])} ${i + 1}</strong>${b ? L(['đang nấu','busy']) : L(['rảnh','idle'])}</div>`).join('')}</div>${crowd(s.q, 30)}
    <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Latency tăng dựng đứng khi utilization tiến tới 100%"><path d="M${x0} ${bot}H${x1}" stroke="var(--soft)"/><path d="${d}" fill="none" stroke="var(--blue)" stroke-width="4"/>
    <circle cx="${X(Math.min(rho, 1))}" cy="${Y(W)}" r="8" fill="var(--red)"/><text x="${x0}" y="14">${L(['Thời gian chờ','Latency'])}</text><text x="${x0}" y="${h - 6}">0%</text><text x="${x1}" y="${h - 6}" text-anchor="end">100% ${L(['bận','utilization'])}</text></svg>`
    + say(rho >= 1 ? L(['Khách đến nhanh hơn bếp nấu. Hàng dài mãi, không bao giờ hết.','λ ≥ cμ: hệ thống không ổn định, queue tăng vô hạn.']) : rho > .8 ? L(['Bếp vẫn kịp, nhưng chỉ cần vài khách đến dồn là hàng dài ra.','Vẫn dưới 100% nhưng đã vào đoạn dốc. Một burst nhỏ cũng đẩy latency lên cao.']) : L(['Còn khoảng trống để gỡ hàng sau mỗi đợt khách dồn.','Đủ headroom để hấp thụ burst.']));
  }
},
/* 2. Load balancer */
{
  ctl: [
    {k:'algo', t:'seg', v:'rr', l:['Hiền chỉ khách thế nào?','Thuật toán'], o:[['rr',['Lần lượt từng bếp','Round robin']],['lc',['Hàng ngắn nhất','Least requests']],['p2',['Nhìn 2 bếp bất kỳ, chọn ngắn hơn','Power of two choices']]]},
    {k:'lam', t:'range', min:3, max:20, step:1, v:11, l:['Khách mỗi phút','Request rate'], u:'/phút'},
    {k:'slow', t:'tog', v:true, l:['Bếp 2 yếu gas','Server 2 chậm 3 lần']},
    {k:'dead', t:'tog', v:false, l:['Bếp 3 tắt, đuổi khách ngay','Server 3 trả lỗi 500 tức thì']},
    {k:'hc', t:'tog', v:false, l:['Đi hỏi từng bếp','Health check']}],
  init(s) { s.n = s.n || [[], [], []]; if (s.dead) s.n[2] = []; s.done = []; s.fail = 0; s.all = 0; s.i ??= 0; s.t ??= 0; },
  tick(s) {
    const dt = 1 / 30; s.t += dt;
    for (let k = poisson(s.lam * dt); k--;) {
      const up = [0, 1, 2].filter(i => !(s.hc && s.dead && i === 2)); let j;
      if (s.algo === 'rr') j = up[s.i++ % up.length];
      else {
        let pick = [...up]; if (s.algo === 'p2') while (pick.length > 2) pick.splice(rand() * pick.length | 0, 1);
        const m = Math.min(...pick.map(i => s.n[i].length)); pick = pick.filter(i => s.n[i].length === m); j = pick[rand() * pick.length | 0];
      }
      s.all++; if (j === 2 && s.dead) s.fail++; else if (s.n[j].length < 300) s.n[j].push(s.t);
    }
    s.n.forEach((q, i) => { if (q.length && rand() < 1 - Math.exp(-(i === 1 && s.slow ? 2 : 6) * dt)) { s.done.push(s.t - q.shift()); if (s.done.length > 300) s.done.shift(); } });
  },
  view(s) {
    const d = [...s.done, ...s.n.flat().map(t => s.t - t)].sort((a, b) => a - b), p = f => d.length ? d[Math.floor(f * (d.length - 1))] : 0, f = s.all ? s.fail / s.all : 0;
    const cap = 6 + (s.slow ? 2 : 6) + (s.dead ? 0 : 6);
    const msg = s.dead && !s.hc ? (s.algo === 'rr' ? L(['Một phần ba số khách bị chỉ vào bếp đã tắt.','1/3 request đi vào server chết.']) : L(['Bếp tắt luôn vắng nên càng được chỉ khách vào.','Black hole: server lỗi nhanh nên trông rảnh nhất và hút nhiều traffic hơn.']))
      : s.lam >= cap ? L(['Tổng sức của các bếp còn sống không đủ. Chia khéo mấy cũng vậy.','Tải vượt tổng capacity. Load balancing không thay được scaling.'])
      : s.algo === 'rr' && s.slow && s.lam / (s.dead ? 2 : 3) >= 2 ? L(['Chia đều số người, nhưng bếp yếu gas nhận nhiều hơn sức nó.','Round robin không biết server 2 chậm, nên queue ở đó dài dần.']) : L(['Các hàng đang cân bằng.','Các queue đang cân bằng.']);
    return kpi([[vn(p(.5), 1) + ' phút', ['nửa số khách chờ dưới mức này','latency p50']], [vn(p(.99), 1) + ' phút', ['1% khách chờ lâu hơn, tính cả người còn xếp hàng','latency p99, tính cả request còn chờ'], p(.99) > 2 ? 'bad' : ''], [vn(f * 100) + '%', ['khách bị đuổi về','error rate'], f > 0 ? 'bad' : '']])
    + `<div class="rows">${s.n.map((q, i) => { const dead = i === 2 && s.dead, slow = i === 1 && s.slow; return `<div class="row"><div class="pot ${dead ? 'dead' : slow ? 'slow' : q.length ? 'on' : ''}"><strong>${L(['Bếp','Server'])} ${i + 1}</strong>${dead ? L(['đã tắt','500']) : slow ? '2/phút' : '6/phút'}</div>${crowd(q.length, 24)}</div>`; }).join('')}</div>` + say(msg);
  }
},
/* 3. Cache */
{
  ctl: [
    {k:'ttl', t:'range', min:0, max:100, step:5, v:20, l:['Hạn dùng của khay','TTL'], u:' giây'},
    {k:'lam', t:'range', min:5, max:40, step:5, v:20, l:['Khách gọi tái mỗi giây','Request rate (một key)'], u:'/giây'},
    {k:'sf', t:'tog', v:false, l:['Chỉ một người xuống kho','Single-flight']},
    {k:'inv', t:'tog', v:false, l:['Đổi hàng thì dọn khay','Invalidate on write']}],
  init(s) { if (s.ready) return; Object.assign(s, {ready:1, t:0, ver:0, exp:-1, cv:0, load:[], h:[]}); },
  tick(s) {
    const D = 3, t = ++s.t; if (t % 40 === 0) { s.ver++; if (s.inv) { s.exp = -1; s.load.forEach(x => x.old = 1); } }
    if (s.exp > t + s.ttl) s.exp = t + s.ttl;
    s.load = s.load.filter(x => { if (x.at + D > t) return true; if (!x.old && s.ttl && s.exp <= t) { s.exp = t + s.ttl; s.cv = x.ver; } return false; });
    const c = {hit:0, stale:0, db:0, wait:0, ch: t % 40 === 0};
    if (s.ttl && t < s.exp) c[s.cv === s.ver ? 'hit' : 'stale'] = s.lam;
    else if (s.sf && s.ttl) { if (!s.load.some(x => !x.old)) { s.load.push({at:t, ver:s.ver, n:1}); c.db = 1; } c.wait = s.lam - c.db; }
    else { s.load.push({at:t, ver:s.ver, n:s.lam}); c.db = s.lam; }
    c.conc = s.load.reduce((a, x) => a + x.n, 0); s.h.push(c); if (s.h.length > 120) s.h.shift();
  },
  view(s, w) {
    const sum = k => s.h.reduce((a, c) => a + c[k], 0), tot = sum('hit') + sum('stale') + sum('db') + sum('wait') || 1, conc = Math.max(0, ...s.h.map(c => c.conc)), h = 190, bot = 166, bw = w / 120, u = 130 / 40;
    const bars = s.h.map((c, i) => { let y = bot, o = ''; for (const [k, col] of [['hit','var(--blue)'],['stale','var(--mid)'],['wait','var(--idle)'],['db','var(--red)']]) if (c[k]) { const H = Math.max(3, c[k] * u); y -= H; o += `<rect x="${(i * bw).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * .8).toFixed(1)}" height="${H.toFixed(1)}" fill="${col}"/>`; } return o + (c.ch ? `<path d="M${i * bw} 22V${bot}" stroke="var(--ink)" stroke-dasharray="3 3"/>` : ''); }).join('');
    return kpi([[vn((sum('hit') + sum('stale')) / tot * 100) + '%', ['lấy ngay từ khay','hit ratio'], 'ok'], [vn(conc), ['người cùng ở trong kho, lúc đông nhất','query DB đồng thời, đỉnh'], conc > 20 ? 'bad' : ''], [vn(sum('stale') / tot * 100) + '%', ['khách nhận hàng cũ (cột vàng)','response bị stale (cột vàng)']]])
    + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Request mỗi giây trong 120 giây gần nhất">${bars}<path d="M0 ${bot}H${w}" stroke="var(--soft)"/><text x="0" y="13">${L(['Vạch đứt: đổi hàng. Đỏ: chạy xuống kho','Vạch đứt: dữ liệu đổi. Đỏ: query DB'])}</text><text x="0" y="${h - 6}">120 giây trước</text><text x="${w}" y="${h - 6}" text-anchor="end">bây giờ</text></svg>`
    + say(!s.ttl ? L(['Không có khay, ai cũng phải xuống kho.','TTL = 0: không có cache, toàn bộ tải dồn vào DB.']) : !s.sf ? L(['Mỗi lần khay hết hạn, mọi người cùng lao xuống kho trong 3 giây.','Mỗi lần hết hạn là một stampede kéo dài 3 giây, bằng thời gian của một query.']) : s.inv ? L(['Một người đi lấy, và khách không bao giờ nhận hàng cũ từ khay.','Một query mỗi lần rebuild, không còn stale. Đổi lại là phải invalidate đúng ở mọi chỗ ghi.']) : L(['Chỉ một người xuống kho, những người khác (cột xám) chờ chung.','Một query mỗi lần hết hạn. Request khác (cột xám) chờ cùng kết quả.']));
  }, ms: 200
},
/* 4. Queue */
{
  ctl: [
    {k:'mode', t:'seg', v:'q', l:['Quầy và bếp nối với nhau thế nào?','Kiến trúc'], o:[['s',['Đứng chờ ở cửa bếp','Gọi đồng bộ']],['q',['Kẹp đơn lên dây','Message queue']]]},
    {k:'peak', t:'range', min:8, max:50, step:2, v:30, l:['Đơn mỗi phút lúc cao điểm','Peak rate'], u:'/phút'},
    {k:'c', t:'range', min:1, max:10, step:1, v:3, l:['Số bếp (4 đơn/phút mỗi bếp)','Consumer (4 msg/phút)'], u:''},
    {k:'lim', t:'range', min:50, max:1000, step:50, v:1000, l:['Nút đỏ trên dây','Giới hạn queue'], u:''}],
  init() {},
  view(s, w) {
    const T = 240, cap = s.c * 4, a = [], q = []; let b = 0, lost = 0, mq = 0, all = 0, drain = 0;
    for (let m = 0; m < T; m++) {
      const x = m >= 30 && m < 60 ? s.peak : 6; a.push(x); all += x; b += x;
      b = Math.max(0, b - cap); const lim = s.mode === 's' ? 0 : s.lim; if (b > lim) { lost += b - lim; b = lim; }
      q.push(b); mq = Math.max(mq, b); if (b && m >= 60) drain = m - 58;
    }
    const h = 230, top = 26, bot = h - 24, Y = (v, M) => bot - (bot - top) * v / M, M = Math.max(100, mq * 1.1), X = m => w * m / T, line = (d, Mx) => d.map((v, m) => `${m ? 'L' : 'M'}${X(m).toFixed(1)} ${Y(v, Mx).toFixed(1)}`).join(''), wait = mq / cap;
    const never = b > 0 && cap <= 6;
    return kpi([[vn(lost), ['đơn bị từ chối','request bị từ chối'], lost ? 'bad' : 'ok'], [vn(mq), ['tờ trên dây lúc nhiều nhất','queue depth lớn nhất']], [vn(wait) + ' phút', ['đơn xui nhất phải chờ','thời gian chờ dài nhất'], wait > 30 ? 'bad' : '']])
    + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Độ dài queue trong bốn giờ"><rect x="${X(30)}" y="${top}" width="${X(30)}" height="${bot - top}" fill="var(--panel)"/><text x="${X(30) + 4}" y="16">${L(['Giờ cao điểm','Burst'])}, ${s.peak}/phút</text>
    <path d="${line(q, M)}L${w} ${bot}L0 ${bot}Z" fill="var(--blue)"/>${s.mode === 'q' && s.lim <= M ? `<path d="M0 ${Y(s.lim, M)}H${w}" stroke="var(--red)" stroke-width="3" stroke-dasharray="7 5"/>` : ''}<path d="M0 ${bot}H${w}" stroke="var(--soft)"/><text x="0" y="${h - 6}">11:30</text><text x="${w}" y="${h - 6}" text-anchor="end">15:30</text>${mq ? `<text x="${w}" y="16" text-anchor="end">${L(['Số tờ trên dây','Queue depth'])}</text>` : `<text x="${w / 2}" y="${h / 2}" text-anchor="middle">${L(['Không có tờ nào phải chờ','Không có backlog'])}</text>`}</svg>`
    + say(s.mode === 's' ? (lost ? L([`Quầy nghẽn theo bếp: mất ${vn(lost / all * 100)}% số đơn trong bốn giờ.`,`Producer bị chặn theo consumer: ${vn(lost / all * 100)}% request bị từ chối.`]) : L(['Bếp đủ sức cho cả giờ cao điểm, nhưng thừa người suốt phần còn lại.','Đủ capacity cho peak nên không cần queue, nhưng tài nguyên thừa phần lớn thời gian.'])) : never ? L(['Bếp không kịp cả lúc vắng. Dây sẽ không bao giờ hết đơn.','Tải trung bình vượt throughput của consumer. Queue không cứu được.']) : (lost ? L(['Đầy dây thì từ chối sớm, đổi lại người đã đặt không phải chờ quá lâu. ','Bounded queue: từ chối sớm để giới hạn thời gian chờ. ']) : L(['Không mất đơn nào. ','Không mất request nào. '])) + (b ? 'Sau 15:30 vẫn chưa xử lý hết.' : drain ? `Cần thêm ${drain} phút sau cao điểm để xử lý hết.` : 'Hết việc ngay khi cao điểm kết thúc.'));
  }
},
/* 5. Idempotency */
{
  ctl: [
    {k:'lost', t:'seg', v:'res', l:['Mất sóng ở chiều nào?','Mạng làm mất gì?'], o:[['req',['Chiều đi: quán chưa nhận được','Request']],['res',['Chiều về: quán đã trừ tiền','Response']]]},
    {k:'key', t:'tog', v:false, l:['Mỗi lần thanh toán có số vé','Idempotency key']},
    {k:'next', t:'btn', l:'Bước tiếp theo', go(s) { s.step = s.step >= SIMS[4].steps(s).length ? 1 : s.step + 1; }}],
  init(s) { s.step = 3; },
  steps(s) {
    const k = s.key ? L([' (vé 57)',' (key: 57)']) : '', me = L(['Khách','Client']), sv = L(['Quán','Server']);
    const first = s.lost === 'req' ? [['x', `${me} → gửi “trả 50.000đ”${k}. Mất sóng giữa đường.`, 0]] : [['', `${me} → gửi “trả 50.000đ”${k}`, 0], ['r', `${sv}: trừ 50.000đ${s.key ? L([', ghi sổ vé 57',', lưu key 57 cùng transaction']) : ''}`, 50], ['r x2', `${sv} → “Đã trả xong”. Mất sóng giữa đường.`, 0]];
    return [...first, ['', `${me}: ${L(['chờ mãi không thấy trả lời','timeout'])}, ${L(['bấm lại','retry'])}${k}`, 0],
      s.lost === 'res' && s.key ? ['r', `${sv}: ${L(['vé 57 có trong sổ rồi, không trừ nữa','key 57 trùng unique constraint, không trừ nữa'])}`, 0] : ['r', `${sv}: ${s.key ? '' : L(['thấy một yêu cầu mới, ','coi như request mới, '])}trừ 50.000đ`, 50],
      ['r', `${sv} → “Đã trả xong”${s.lost === 'res' && s.key ? L([', đọc lại câu cũ',', trả response đã lưu']) : ''}`, 0]];
  },
  view(s) {
    const st = this.steps(s), paid = st.slice(0, s.step).reduce((a, x) => a + x[2], 0), end = s.step >= st.length;
    return kpi([[vn(paid) + '.000đ'.slice(paid ? 0 : 4), ['đã trừ của khách','tổng tiền bị trừ'], paid > 50 ? 'bad' : ''], ['50.000đ', ['giá một bát phở','số tiền đúng']], [`${s.step}/${st.length}`, 'bước']])
    + `<ol class="seq">${st.map(([c, t], i) => `<li class="${c.replace('x2', 'x').replace(c === 'r x2' ? 'r ' : '\0', '')} ${i >= s.step ? 'f' : ''}"${c === 'r x2' ? ' style="margin-left:auto"' : ''}>${t}</li>`).join('')}</ol>`
    + say(!end ? L(['Bấm “Bước tiếp theo”. Để ý: phía khách chỉ thấy im lặng, dù sóng mất ở chiều nào.','Bấm “Bước tiếp theo”. Client chỉ thấy timeout, dù mất request hay response.']) : paid > 50 ? L(['Khách mất 100.000đ cho một bát phở.','Double charge: retry đúng, server đúng, kết quả sai.']) : s.key ? L(['Đúng một lần trừ tiền, dù gửi lại bao nhiêu lần.','At-least-once delivery + idempotent = hiệu lực đúng một lần.']) : L(['Lần này gửi lại là đúng. Nhưng khách không thể biết đây là trường hợp nào.','Ở đây retry an toàn, nhưng client không phân biệt được với trường hợp mất response.']));
  }
},
/* 6. Replication */
{
  ctl: [
    {k:'mode', t:'seg', v:'a', l:['Khi nào coi là sửa xong?','Replication'], o:[['a',['Ghi sổ gốc là xong, chép sau','Async']],['s',['Chép đủ hai cuốn mới xong','Sync (chờ mọi replica)']]]},
    {k:'read', t:'seg', v:'r', l:['Cô Mây hỏi giá ở đâu?','Đọc từ'], o:[['r',['Quầy ngoài','Replica 2']],['y',['Vừa sửa thì xem sổ gốc','Read-your-writes']]]},
    {k:'lag', t:'range', min:1, max:8, step:1, v:4, l:['Thời gian đi chép','Replication lag'], u:' giây'},
    {k:'cut', t:'tog', v:false, l:['Đường ra quầy ngoài bị ngập','Network partition tới Replica 2']},
    {k:'w', t:'btn', l:['Sửa giá, tăng 5 nghìn','Ghi: price += 5'], go(s) {
      if (s.pend) return SIMS[5].add(s, L(['Đang chép dở, chờ chút.','Write trước còn đang chờ commit.']));
      const v = s.v[0] + 5; // want: giá mới nhất đã commit
      if (s.mode === 's') { if (s.cut) { s.want = s.v[0]; return SIMS[5].add(s, L(['Không cho sửa: không chép được ra quầy ngoài.','Write bị từ chối: Replica 2 không ACK (chọn C).']), 1); } s.pend = {v, at: s.t + s.lag}; return SIMS[5].add(s, L(['Đang chép sang hai cuốn…','Chờ ACK từ mọi replica…'])); }
      s.v[0] = s.want = v; s.job.push({i:1, v, at: s.t + Math.max(.5, s.lag / 2)}, {i:2, v, at: s.t + s.lag}); SIMS[5].add(s, L([`Sửa xong sổ gốc: ${v} nghìn.`,`Commit ở leader: ${v}.`])); }},
    {k:'r', t:'btn', alt:1, l:['Hỏi giá','Đọc giá'], go(s) {
      const main = s.read === 'y' && s.v[2] < s.want, i = main ? 0 : 2, v = s.v[i], bad = v < s.want;
      SIMS[5].add(s, `${L(main ? ['Sổ gốc','Leader'] : ['Quầy ngoài','Replica 2'])}: ${v} ${L(['nghìn','' ])}${bad ? L([', giá cũ!',', stale read']) : s.pend ? L([', đúng, vì giá mới chưa sửa xong.',', đúng, write mới chưa commit.']) : L([', đúng.',', đúng.'])}`, bad); }}],
  add(s, t, bad) { s.log.unshift([t, bad]); s.log.length = Math.min(4, s.log.length); },
  init(s) { if (!s.v) Object.assign(s, {v:[45, 45, 40], want:45, t:0, job:[{i:2, v:45, at:4}], log:[[L(['Sửa xong sổ gốc: 45 nghìn. Hỏi giá thử ngay đi.','Commit ở leader: 45. Đọc thử ngay đi.']), 0]], pend:null}); },
  tick(s) {
    s.t += .125;
    if (s.pend) { if (s.cut) { s.pend = null; s.want = s.v[0]; this.add(s, L(['Đường ngập giữa chừng, hủy lần sửa.','Mất ACK, rollback.']), 1); } else if (s.t >= s.pend.at) { s.v = [s.pend.v, s.pend.v, s.pend.v]; s.want = s.pend.v; s.job = []; this.add(s, L(['Cả ba cuốn đã khớp, sửa xong.','Đủ ACK, commit.'])); s.pend = null; } }
    s.job = s.job.filter(j => { if (j.i === 2 && s.cut) { j.at = Math.max(j.at, s.t + s.lag); return true; } if (s.t < j.at) return true; s.v[j.i] = Math.max(s.v[j.i], j.v); return false; });
  },
  view(s) {
    const n = [['Sổ gốc','Leader'],['Quầy trong','Replica 1'],['Quầy ngoài','Replica 2']];
    return `<div class="st">${n.map((x, i) => `<div class="pot ${i === 2 && s.cut ? 'dead' : s.v[i] < s.v[0] ? 'slow' : 'on'}"><strong>${L(x)}</strong><span style="font:400 clamp(26px,5vw,44px)/1.2 'Paytone One',sans-serif">${s.v[i]}k</span><br>${i === 2 && s.cut ? L(['bị cô lập','partitioned']) : s.v[i] < s.v[0] ? L(['đang chờ chép','lagging']) : L(['khớp','in sync'])}</div>`).join('')}</div><ul class="log">${s.log.map(([t, b]) => `<li class="${b ? 'bad' : ''}">${t}</li>`).join('')}</ul>`
    + say(s.cut ? (s.mode === 's' ? L(['Hai quầy luôn khớp nhau, nhưng hiện không sửa được gì.','Chọn consistency: write mất availability khi có partition.']) : L(['Vẫn sửa được, nhưng quầy ngoài nói giá cũ đến khi hết ngập.','Chọn availability: Replica 2 phục vụ dữ liệu cũ đến khi hết partition.'])) : s.mode === 's' ? L([`Không ai thấy giá lệch, nhưng mỗi lần sửa mất ${s.lag} giây.`,`Không mất dữ liệu khi leader chết, nhưng mỗi write tốn ${s.lag} giây.`]) : L(['Bấm sửa giá rồi hỏi giá ngay để thấy khoảng lệch.','Ghi rồi đọc ngay để thấy replication lag.']));
  }
},
/* 7. Consistent hashing */
{
  ctl: [
    {k:'mode', t:'seg', v:'mod', l:['Tìm ngăn cho hồ sơ thế nào?','Cách chọn shard'], o:[['mod',['Chia lấy dư','hash % N']],['ring',['Đứng quanh vòng tròn','Consistent hashing']]]},
    {k:'n', t:'range', min:2, max:7, step:1, v:4, l:['Số ngăn hiện có','Số shard hiện có'], u:''},
    {k:'vn', t:'range', min:1, max:100, step:1, v:1, l:['Số vị trí mỗi ngăn đứng (vòng tròn)','Virtual node (chỉ cho ring)'], u:''}],
  init() {},
  hash(x) { let h = 2166136261; for (const c of String(x)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; },
  ring(n, v) { const r = []; for (let i = 0; i < n; i++) for (let j = 0; j < v; j++) r.push([this.hash(`shard-${i}#${j}`), i]); return r.sort((a, b) => a[0] - b[0]); },
  own(r, h) { return (r.find(p => p[0] >= h) || r[0])[1]; },
  view(s, w) {
    const K = 600, C = ['#1d4fc4','#e8a200','#0f8b8d','#8a4fc9','#e06a9a','#7a8a1e','#8b5a35','#d3261f'], N = s.n + 1, mod = s.mode === 'mod', r0 = this.ring(s.n, s.vn), r1 = this.ring(N, s.vn), load = Array(N).fill(0); let moved = 0;
    const z = Math.min(w, 300), c = z / 2, R = c - 26, P = (h, r) => { const a = h / 2 ** 32 * 2 * Math.PI - Math.PI / 2; return [(c + r * Math.cos(a)).toFixed(1), (c + r * Math.sin(a)).toFixed(1)]; }; let dots = '', arcs = '';
    for (let i = 0; i < K; i++) { const h = this.hash('khach-' + i), a = mod ? h % s.n : this.own(r0, h), b = mod ? h % N : this.own(r1, h); load[b]++; if (a !== b) moved++;
      if (i < 200) { const [x, y] = P(h, a !== b ? R + 17 : R); dots += `<circle cx="${x}" cy="${y}" r="${a !== b ? 4.5 : 3.5}" fill="${C[b]}"/>`; } }
    if (!mod) r1.forEach(([h, i], k) => { const p = k ? r1[k - 1][0] : r1.at(-1)[0] - 2 ** 32, A = P(p, R - 20), B = P(h, R - 20); arcs += `<path d="M${A}A${R - 20} ${R - 20} 0 ${h - p > 2 ** 31 ? 1 : 0} 1 ${B}" fill="none" stroke="${C[i]}" stroke-width="14"/>`; });
    const pct = moved / K * 100, mx = Math.max(...load), avg = K / N;
    return kpi([[vn(pct) + '%', [`hồ sơ phải chuyển khi thêm ngăn thứ ${N}`,`key phải di chuyển khi N: ${s.n} → ${N}`], pct > 40 ? 'bad' : 'ok'], [vn(100 / N) + '%', ['mức chuyển ít nhất có thể','tối thiểu lý thuyết, 1/(N+1)']], [vn(mx / avg, 1) + '×', ['ngăn đầy nhất so với trung bình','shard nặng nhất / trung bình'], mx / avg > 1.5 ? 'bad' : '']])
    + `<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:center"><svg width="${z}" height="${z}" viewBox="0 0 ${z} ${z}" role="img" aria-label="Key trên vòng hash, key bị chuyển nằm phía ngoài">${arcs}${dots}<text x="${c}" y="${c - 4}" text-anchor="middle">${L(['Hồ sơ bật ra ngoài','Key bật ra ngoài'])}</text><text x="${c}" y="${c + 14}" text-anchor="middle">là phải chuyển</text></svg><div style="flex:1 1 210px;font-size:14px">${load.map((l, i) => `<div class="row" style="grid-template-columns:78px minmax(0,1fr) 34px;gap:8px;margin-bottom:7px"><span>${L(['Ngăn','Shard'])} ${i + 1}${i === s.n ? ' mới' : ''}</span><div class="track"><i style="width:${l / mx * 100}%;background:${C[i]}"></i></div><span>${l}</span></div>`).join('')}</div></div>`
    + say(mod ? L(['Thêm một ngăn mà gần như phải xếp lại cả tủ. Đổi sang vòng tròn để so sánh.','Đổi N làm gần như mọi key đổi shard. Chuyển sang consistent hashing để so sánh.']) : s.vn < 20 ? L(['Ít hồ sơ phải chuyển hơn, nhưng các ngăn lệch nhau. Tăng số vị trí mỗi ngăn đứng.','Ít key di chuyển, nhưng tải lệch. Tăng virtual node.']) : L(['Chuyển rất ít, và các ngăn khá đều nhau.','Di chuyển gần mức tối thiểu, tải khá đều nhờ virtual node.']));
  }
},
/* 8. Circuit breaker */
{
  ctl: [
    {k:'down', t:'tog', v:true, l:['Lò bánh phở không nhấc máy','Downstream bị treo']},
    {k:'to', t:'range', min:1, max:30, step:1, v:15, l:['Chờ tối đa','Timeout'], u:' giây'},
    {k:'cb', t:'tog', v:false, l:['Treo biển Tạm hết phở','Circuit breaker']}],
  ms: 350,
  init(s) { s.seats ??= Array(20).fill(null); s.h ??= []; if (!s.cb || !s.st) Object.assign(s, {st:'closed', bad:0, until:0}); s.t ??= 0; },
  tick(s) {
    const t = ++s.t; 
    s.seats = s.seats.map(x => {
      if (!x) return x;
      if (x.k === 'r') return null;
      const good = !s.down, out = t - x.at >= s.to; if (!good && !out) return x;
      if (s.cb) { if (good) { s.bad = 0; if (x.probe) s.st = 'closed'; } else { s.bad++; if (x.probe || (s.st === 'closed' && s.bad >= 5)) { s.st = 'open'; s.until = t + 10; } } }
      return null;
    });
    if (s.st === 'open' && t >= s.until) s.st = 'half';
    const o = {ok:0, no:0};
    for (const k of ['r', 'p', 'r', 'p', 'r', 'p']) {
      let probe = false;
      if (k === 'p' && s.cb) { if (s.st === 'open') continue; if (s.st === 'half') { if (s.seats.some(x => x?.probe)) continue; probe = true; } }
      const i = s.seats.indexOf(null); if (i < 0) { if (k === 'r') o.no++; continue; }
      s.seats[i] = {k, at:t, probe}; if (k === 'r') o.ok++;
    }
    s.h.push(o); if (s.h.length > 20) s.h.shift();
  },
  view(s) {
    const ok = s.h.reduce((a, x) => a + x.ok, 0), no = s.h.reduce((a, x) => a + x.no, 0), p = ok / (ok + no || 1) * 100, stuck = s.seats.filter(x => x?.k === 'p').length;
    const S = [['closed',['Gọi bình thường','Closed']],['open',['Treo biển hết phở','Open']],['half',['Cử một người thử','Half-open']]];
    return kpi([[vn(p) + '%', ['khách cơm rang được phục vụ (20 giây qua)','request không liên quan vẫn thành công'], p < 95 ? 'bad' : 'ok'], [`${stuck}/20`, ['nhân viên đang gọi lò','thread đang gọi downstream'], stuck > 14 ? 'bad' : ''], [s.st === 'open' ? Math.max(0, s.until - s.t) + ' giây' : '–', ['nữa sẽ gọi thử lại (khi đang treo biển)','trước khi half-open (khi đang open)']]])
    + `<div class="seats" role="img" aria-label="20 thread, ${stuck} đang gọi downstream">${s.seats.map(x => `<i class="${x ? x.k === 'p' ? 'b' : 'a' : ''}"></i>`).join('')}</div>`
    + `<p style="font-size:14px;margin:0 0 14px">${L(['Mỗi ô là một nhân viên. Đỏ: đang gọi lò. Xanh: làm cơm rang. Xám: rảnh.','Mỗi ô là một thread. Đỏ: gọi downstream. Xanh: request khác. Xám: idle.'])}</p>`
    + (s.cb ? `<div class="st">${S.map(([k, l]) => `<div class="pot ${s.st === k ? k === 'closed' ? 'on' : 'slow' : ''}"><strong>${L(l)}</strong></div>`).join('')}</div>` : '')
    + say(!s.down ? L(['Lò nhấc máy ngay, nhân viên rảnh tay liên tục.','Downstream khỏe, thread được trả về ngay.']) : s.cb && p < 95 ? (s.st === 'closed' ? L(['Biển chưa treo: phải gọi hỏng đủ năm lần đã. Chờ càng lâu mới cúp máy thì treo càng muộn.','Breaker còn closed, cần đủ 5 lỗi liên tiếp. Timeout càng dài thì mở càng muộn.']) : L(['Biển đã treo, người cầm máy đang rảnh dần. Đợi thêm vài giây.','Breaker đã mở, các thread bị giữ đang được trả về. Đợi thêm vài giây.'])) : s.cb ? L(['Lò vẫn hỏng, nhưng quán không chờ nữa. Cơm rang bán bình thường.','Downstream vẫn treo nhưng ta fail fast. Mỗi lần half-open chỉ một thread bị giữ.']) : 3 * s.to >= 17 ? L([`Mỗi giây thêm 3 người cầm máy chờ ${s.to} giây. Hai mươi người không đủ.`,`3 rps × ${s.to} giây = ${3 * s.to} thread bị giữ, trong khi pool chỉ có 20.`]) : L(['Cúp máy sớm nên vẫn còn người làm cơm rang, nhưng ai gọi phở cũng phải chờ vô ích.',`3 rps × ${s.to} giây = ${3 * s.to} thread. Pool còn chỗ, nhưng mỗi request vẫn tốn trọn timeout.`]));
  }
},
/* 9. Row vs column */
{
  ctl: [
    {k:'ask', t:'seg', v:'sum', l:['Câu hỏi là gì?','Loại query'], o:[['sum',['Tổng doanh thu mọi đơn','Aggregate toàn bảng']],['one',['Xem trọn đơn số 214','Lấy một dòng theo key']]]},
    {k:'m', t:'range', min:10, max:500, step:10, v:100, l:['Số hóa đơn','Số dòng'], u:' triệu'},
    {k:'k', t:'range', min:1, max:20, step:1, v:3, l:['Số cột báo cáo cần (trên 20)','Cột trong SELECT (trên 20)'], u:''}],
  init() {},
  view(s) {
    const one = s.ask === 'one', col = 20, B = 10, row = s.m * 1e6 * col * B / 1e9, cs = s.m * 1e6 * s.k * B / 4 / 1e9, f = g => g >= 1000 ? vn(g / 1000, 1) + ' TB' : vn(g, 1) + ' GB', sec = g => { const x = g / .5; return x >= 60 ? vn(x / 60, 1) + ' phút' : vn(x, 1) + ' giây'; };
    const grid = cls => `<div class="tb" style="grid-template-columns:repeat(20,minmax(0,1fr))" role="img" aria-label="Ô được tô màu là dữ liệu phải đọc">${Array.from({length: 200}, (_, i) => `<i class="${cls(i / 20 | 0, i % 20)}"></i>`).join('')}</div>`;
    return kpi(one ? [['1 lần đọc', ['sổ xếp theo đơn','row store: một page, sau khi đi qua index'], 'ok'], ['20 lần đọc', ['sổ xếp theo cột: ghép từ 20 chỗ','column store: ghép lại từ 20 cột'], 'bad'], ['1 dòng', ['cần lấy','kết quả']]] : [[f(row), ['phải lật trong sổ theo đơn','row store phải scan'], 'bad'], [f(cs), ['phải lật trong sổ theo cột','column store phải scan'], 'ok'], [vn(row / cs) + '×', ['chênh lệch','giảm I/O']]])
    + `<strong>${L(['Sổ bán hàng, xếp theo đơn','Row store (OLTP)'])}</strong>${one ? '' : `, đọc mất ${sec(row)}`}${grid((r, c) => one ? r === 4 ? 'z' : '' : 'y')}<strong>${L(['Sổ chị Thu, xếp theo cột','Column store (OLAP)'])}</strong>${one ? '' : `, đọc mất ${sec(cs)}`}${grid((r, c) => one ? r === 4 ? 'y' : '' : c < s.k ? 'z' : '')}`
    + `<p style="font-size:14px;margin:0">Giả định: 10 byte mỗi ô, cột nén 4 lần, đọc tuần tự 500 MB/giây, một máy.</p>`
    + say(one ? L(['Tìm một đơn thì sổ bán hàng thắng. Đừng bỏ nó đi, hãy có cả hai.','Point lookup là sân của row store. Vì vậy cần cả hai, nối bằng CDC.']) : s.k > 15 ? L(['Cần gần hết các cột thì lợi thế chỉ còn nhờ nén.','SELECT * gần như xóa lợi thế của column store, chỉ còn phần nén.']) : L([`Chỉ cần ${s.k} cột, nhưng sổ theo đơn vẫn bắt lật đủ 20 cột.`,`Chỉ đọc ${s.k}/20 cột. Row store không có index phù hợp phải kéo cả dòng lên.`]));
  }
}];
