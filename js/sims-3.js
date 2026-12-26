// Mô phỏng chương 16 đến 19, cùng thứ tự với chapters-3.js
SIMS.push(
/* 16. Quorum */
{
  ctl: [
    {k:'n', t:'range', min:2, max:7, step:1, v:2, l:['Số người giữ sổ','Số node'], u:''},
    {k:'left', t:'range', min:1, max:6, step:1, v:1, l:['Số người còn liên lạc được với cô Mây (kể cả cô)','Số node cùng phía với leader cũ'], u:''},
    {k:'mode', t:'seg', v:'self', l:['Khi không thấy người giữ sổ','Điều kiện lên làm leader'], o:[['self',['Ai nhanh tay thì lên thay','Tự phong khi hết timeout']],['maj',['Phải được quá nửa đồng ý','Cần đa số (quorum)']]]},
    {k:'fence', t:'tog', v:false, l:['Bếp kiểm tra số nhiệm kỳ trên con dấu','Storage kiểm tra fencing token']}],
  init(s) { s.left = Math.min(s.left, s.n); },
  calc(s) {
    const a = s.left, b = s.n - a, need = Math.floor(s.n / 2) + 1, maj = s.mode === 'maj';
    const A = maj ? a >= need : true, B = b > 0 && (maj ? b >= need : true);
    return {a, b, need, A, B, leaders: A + B, tol: Math.floor((s.n - 1) / 2)};
  },
  view(s) {
    const c = this.calc(s), side = (n, lead, title, term) => `<div style="flex:1 1 200px;padding:14px;border-radius:12px;background:var(--panel)"><strong>${title}</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">${Array.from({length: n}, (_, i) => `<div style="text-align:center;width:44px">${man(i || !lead ? 'var(--soft)' : 'var(--red)').replace('<svg', '<svg width="40" height="64"')}</div>`).join('') || '–'}</div>${lead ? `<div class="pot on">${L(['Có người giữ sổ gốc','Có leader'])}, ${L(['nhiệm kỳ','epoch'])} ${term}</div>` : `<div class="pot">${n ? L(['Gấp sổ, chỉ cho xem','Không có leader, chỉ đọc']) : L(['Không có ai','Không có node'])}</div>`}</div>`;
    const late = c.B && c.b > 0;
    return kpi([[c.leaders, ['người đang giữ sổ gốc','leader cùng lúc'], c.leaders === 1 ? 'ok' : 'bad'], [c.need + '/' + s.n, ['cần đồng ý thì mới quá nửa','quorum'], ''], [c.tol, ['người vắng mà quán vẫn ghi được','node chết mà vẫn đủ quorum'], c.tol ? '' : 'bad']])
    + `<div style="display:flex;flex-wrap:wrap;gap:14px">${side(c.a, c.A, L(['Phía cô Mây','Phía leader cũ']), 1)}${side(c.b, c.B, L(['Phía ở quán','Phía bên kia']), 2)}</div>
    <p style="margin:16px 0 0;font-size:15px">${late ? (s.fence ? L(['Tờ lệnh cũ của cô Mây (nhiệm kỳ 1) đến bếp muộn: <b class="ok">bếp trả lại</b>, vì đã thấy dấu nhiệm kỳ 2.','Write cũ (epoch 1) đến muộn: <b class="ok">bị từ chối</b>, vì storage đã thấy epoch 2.']) : L(['Tờ lệnh cũ của cô Mây đến bếp muộn: <b class="bad">bếp vẫn làm theo</b>, đè lên lệnh mới.','Write cũ (epoch 1) đến muộn: <b class="bad">vẫn được nhận</b>, ghi đè dữ liệu mới.'])) : L(['Không có người mới lên thay nên không có lệnh cũ, lệnh mới.','Không có leader mới nên không có write lỗi thời.'])}</p>`
    + say(!c.b ? L(['Đường dây không đứt, mọi người vẫn cùng một phía. Kéo thanh thứ hai xuống để cắt.','Chưa có partition. Giảm số node cùng phía leader để cắt mạng.']) : c.leaders === 2 ? L(['Hai cuốn sổ gốc cùng nhận tiệc. Đây là chuyện bảy mươi khách, bốn mươi ghế.','Split-brain: hai leader cùng nhận write, dữ liệu rẽ làm hai nhánh.']) : c.leaders === 0 ? L(['Không bên nào quá nửa nên không ai được ghi. Số lẻ thì tránh được cảnh chia đôi này.','Chia đôi đều nhau, không bên nào đủ quorum, hệ thống ngừng ghi. Đó là lý do nên dùng số lẻ.']) : L(['Chỉ một phía quá nửa, nên chỉ có một người giữ sổ.','Hai phía không thể cùng có đa số, nên luôn chỉ có tối đa một leader ghi được.']));
  }
},
/* 17. Rate limit */
{
  ctl: [
    {k:'algo', t:'seg', v:'fix', l:['Đếm thế nào?','Thuật toán'], o:[['none',['Không giới hạn','Không giới hạn']],['fix',['Sổ đếm, mỗi phút xóa một lần: 60 lượt','Fixed window: 60/phút']],['tok',['Lọ xu: chứa 10, mỗi giây thêm 1','Token bucket: burst 10, nạp 1/giây']]]},
    {k:'key', t:'seg', v:'all', l:['Đếm chung hay đếm riêng?','Partition key'], o:[['all',['Chung cả quán','Toàn cục']],['user',['Riêng từng tài khoản','Theo user']]]},
    {k:'bot', t:'range', min:1, max:20, step:1, v:10, l:['Bot bấm mỗi giây','Tốc độ của bot'], u:' lần'},
    {k:'srv', t:'range', min:1, max:4, step:1, v:1, l:['Số quầy, mỗi quầy đếm riêng','Số instance, mỗi instance đếm riêng'], u:''}],
  init() {},
  calc(s) {
    // 180 giây. Bot bấm từ giây 50 đến 110. 15 khách thật, mỗi người 20 giây bấm một lần: 45 lượt/phút, dưới giới hạn chung
    const st = {}, out = [];
    const take = (who, t, srv) => {
      if (s.algo === 'none') return true;
      const k = (s.key === 'all' ? 'all' : who) + '|' + srv, b = st[k] ??= s.algo === 'fix' ? {w: -1, n: 0} : {x: 10, t: 0};
      if (s.algo === 'fix') { const w = Math.floor(t / 60); if (b.w !== w) { b.w = w; b.n = 0; } return b.n < 60 && ++b.n > 0; }
      b.x = Math.min(10, b.x + t - b.t); b.t = t; return b.x >= 1 && (b.x--, true);
    };
    let r = 0;
    for (let t = 0; t < 180; t++) {
      const o = {bot: 0, botNo: 0, ok: 0, no: 0};
      if (t >= 50 && t < 110) for (let i = 0; i < s.bot; i++) o[take('bot', t, r++ % s.srv) ? 'bot' : 'botNo']++;
      for (let u = 0; u < 15; u++) if (t % 20 === u) o[take('u' + u, t, r++ % s.srv) ? 'ok' : 'no']++;
      out.push(o);
    }
    return out;
  },
  view(s, w) {
    const D = this.calc(s), sum = k => D.reduce((a, o) => a + o[k], 0), no = sum('no') / (sum('ok') + sum('no')) * 100;
    let peak = 0; for (let i = 0; i + 15 <= 180; i++) peak = Math.max(peak, D.slice(i, i + 15).reduce((a, o) => a + o.bot, 0));
    const h = 220, top = 26, bot = h - 24, M = Math.max(12, s.bot + 4), bw = w / 180, H = v => (bot - top) * v / M;
    return kpi([[vn(no) + '%', ['lượt của khách thật bị từ chối','request hợp lệ bị 429'], no ? 'bad' : 'ok'], [vn(peak), ['lượt bot lọt qua trong 15 giây dồn dập nhất','request của bot lọt qua, đỉnh 15 giây'], peak > 60 ? 'bad' : ''], [vn(sum('botNo') / (sum('bot') + sum('botNo')) * 100) + '%', ['lượt của bot bị chặn','request của bot bị chặn']]])
    + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Số lượt mỗi giây trong ba phút">${D.map((o, i) => { let y = bot, x = ''; for (const [k, c] of [['ok','var(--blue)'],['no','var(--mid)'],['bot','var(--red)'],['botNo','var(--idle)']]) if (o[k]) { y -= H(o[k]); x += `<rect x="${(i * bw).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw * .85).toFixed(1)}" height="${H(o[k]).toFixed(1)}" fill="${c}"/>`; } return x; }).join('')}${[60, 120].map(t => `<path d="M${t * bw} ${top}V${bot}" stroke="var(--ink)" stroke-dasharray="4 4"/>`).join('')}<path d="M0 ${bot}H${w}" stroke="var(--soft)"/><text x="0" y="14">${L(['Lượt mỗi giây, vạch đứt là lúc sang phút mới','Request mỗi giây, vạch đứt: ranh giới phút'])}</text><text x="0" y="${h - 6}">0</text><text x="${w}" y="${h - 6}" text-anchor="end">3 phút</text></svg>
    <p style="font-size:14px;margin:10px 0 0">Xanh: khách thật được phục vụ. Vàng: khách thật bị từ chối. Đỏ: bot lọt qua. Xám: bot bị chặn.</p>`
    + say(s.algo === 'none' ? L(['Con bot chiếm hết quán.','Không có giới hạn, bot chiếm gần hết capacity.']) : !sum('botNo') && !no ? L(['Bot bấm chậm nên chưa ai chạm giới hạn. Kéo thanh tốc độ của bot lên.','Chưa ai chạm giới hạn. Tăng tốc độ của bot.']) : s.key === 'all' && !no ? L(['Lần này khách thật may mắn chưa bị chặn, nhưng họ vẫn dùng chung phần với bot.','User thật chưa bị 429, nhưng vẫn chung quota với bot.']) : s.key === 'all' ? L(['Bot tiêu hết phần chung, khách thật bị từ chối oan. Đổi sang đếm riêng.','Bot dùng hết quota chung nên user thật bị 429. Đổi partition key.']) : s.srv > 1 ? L([`Mỗi quầy một sổ riêng, nên bot được gấp ${s.srv} lần phần của nó.`,`Đếm riêng trên ${s.srv} instance: giới hạn thật gấp ${s.srv} lần.`]) : s.algo === 'fix' ? L(['Khách thật ổn, nhưng nhìn cột đỏ: hết lượt, sang phút mới bot lại được trọn sáu mươi lượt nữa.','User thật ổn, nhưng bot dồn được hai lần quota quanh ranh giới cửa sổ.']) : L(['Khách thật không hề biết có bot. Bot chỉ được mười lượt đầu, rồi mỗi giây một lượt.','User thật không bị ảnh hưởng. Bot bị ép về đúng tốc độ nạp sau burst đầu tiên.']));
  }
},
/* 18. SLO, trace */
{
  ctl: [
    {k:'p', t:'range', min:0, max:10, step:.5, v:2, l:['Tỉ lệ khách bị chậm','Tỉ lệ request chậm'], u:'%'},
    {k:'slow', t:'range', min:12, max:60, step:4, v:40, l:['Khách chậm phải chờ','Latency của request chậm'], u:' phút'},
    {k:'slo', t:'seg', v:99, l:['Hứa bao nhiêu khách có phở trong 10 phút?','SLO: latency dưới 10 phút'], o:[[95,'95%'],[99,'99%'],[99.9,'99,9%']]},
    {k:'tr', t:'tog', v:false, l:['Kẹp phiếu theo từng bát','Bật distributed tracing']}],
  init() {},
  view(s) {
    const N = 1000, k = Math.round(s.p * 10), a = Array.from({length: N}, (_, i) => i < N - k ? 2.2 + 3.2 * i / (N - k) : s.slow * (.95 + .1 * (i - N + k) / Math.max(1, k))), mean = a.reduce((x, y) => x + y, 0) / N, q = p => a[Math.ceil(p * N) - 1], burn = s.p / (100 - s.slo), days = 30 / burn;
    const f = x => vn(x, 1) + ' phút', row = (l, v, col) => `<div class="row"><span><strong>${l}</strong><br>${f(v)}</span><div class="track"><i style="width:${Math.min(100, v / 63 * 100)}%;background:${col}"></i></div></div>`;
    const oven = s.slow - 4, sp = [[['Xếp hàng','queue'], 0, .5], [['Thái thịt','prep'], .5, 1], [['Chờ lò bánh','GET supplier/stock'], 1.5, oven], [['Nấu và bưng ra','cook'], 1.5 + oven, 2.5]];
    return kpi([[f(mean), ['trung bình','mean'], ''], [f(q(.99)), ['1% khách chờ ít nhất chừng này','p99'], q(.99) > 10 ? 'bad' : 'ok'], [!s.p ? 'Còn đủ' : days >= 30 ? 'Đủ tháng' : days < 1 ? vn(days * 24) + ' giờ' : vn(days, 1) + ' ngày', ['là tiêu hết số lần được trễ của cả tháng','là hết error budget 30 ngày'], burn > 1 ? 'bad' : 'ok']])
    + `<div class="rows">${row(L(['Trung bình','Mean']), mean, 'var(--blue)')}${row('p50', q(.5), 'var(--blue)')}${row('p95', q(.95), q(.95) > 10 ? 'var(--red)' : 'var(--blue)')}${row('p99', q(.99), q(.99) > 10 ? 'var(--red)' : 'var(--blue)')}</div>`
    + (s.tr ? `<p style="margin:20px 0 8px"><strong>${L(['Phiếu của một bát chậm','Trace của một request chậm'])}</strong></p><div class="rows">${sp.map(([l, x, d]) => `<div class="row"><span>${L(l)}<br>${f(d)}</span><div class="track"><i style="margin-left:${x / s.slow * 100}%;width:${Math.max(1, d / s.slow * 100)}%;background:${d === oven ? 'var(--red)' : 'var(--blue)'}"></i></div></div>`).join('')}</div>` : `<p style="margin:18px 0 0;font-size:15px">${L(['Chưa có phiếu nên không biết bát chậm bị kẹt ở chặng nào.','Chưa có trace nên không biết request chậm nằm ở service nào.'])}</p>`)
    + say(!s.p ? L(['Không ai bị chậm. Kéo thanh đầu tiên lên.','Không có request chậm.']) : burn >= 14.4 ? L([`Tiêu nhanh gấp ${vn(burn, 1)} lần mức cho phép. Đánh thức người trực ngay.`,`Burn rate ${vn(burn, 1)}×, vượt 14,4: page ngay.`]) : burn >= 6 ? L([`Tiêu nhanh gấp ${vn(burn, 1)} lần mức cho phép. Kéo dài vài giờ là phải gọi người.`,`Burn rate ${vn(burn, 1)}×: page nếu kéo dài khoảng 6 giờ.`]) : burn > 1 ? L([`Tiêu nhanh gấp ${vn(burn, 1)} lần mức cho phép. Để sáng mai sửa, không cần đánh thức ai.`,`Burn rate ${vn(burn, 1)}×: tạo ticket, xử lý trong giờ làm.`]) : L(['Vẫn trong mức đã hứa. Không cần chuông nào kêu cả.','Trong error budget, không cần alert.']));
  }
},
/* 19. Bài thiết kế */
{
  ctl: [
    {k:'page', t:'seg', v:'db', l:'Trang mở bán', o:[['db','Đọc thẳng database'],['cdn','CDN, còn hàng cache 2 giây']]},
    {k:'in', t:'seg', v:'now', l:'Lượt bấm đặt', o:[['now','Xử lý ngay tất cả'],['wait','Phòng chờ, thả vào dần']]},
    {k:'stock', t:'seg', v:'rw', l:'Trừ kho', o:[['rw','SELECT rồi UPDATE'],['atom','UPDATE ... WHERE Remaining > 0']]},
    {k:'idem', t:'tog', v:false, l:'Idempotency key'},
    {k:'pay', t:'seg', v:'tx', l:'Thanh toán', o:[['tx','Gọi cổng ngay trong transaction'],['hold','Giữ chỗ 10 phút, trả sau']]},
    {k:'db', t:'seg', v:'one', l:'Database', o:[['one','Một máy, backup mỗi đêm'],['ha','Sync replica, tự failover']]},
    {k:'shard', t:'tog', v:false, l:'Chia 8 shard'}],
  init() {},
  tests(s) { return [
    [s.page === 'cdn', '20:00, 16.700 request mỗi giây tải trang', 'CDN và cache đỡ gần hết, database chỉ thấy vài query.', 'Database nhận cả đợt sóng và sập trước khi bán được suất nào.', 'chương 3'],
    [s.in === 'wait', '3.300 lượt bấm đặt mỗi giây', 'Phòng chờ thả vào vừa sức, mỗi người thấy số thứ tự của mình.', 'Mọi lượt cùng tranh một dòng kho, hàng chờ khóa dài ra rồi timeout.', 'chương 4 và 17'],
    [s.stock === 'atom', 'Hai người bấm cùng lúc vào suất cuối', 'Database khóa dòng, đúng một người được.', 'Cả hai cùng đọc thấy còn 1. Bán ra 10.001 suất.', 'chương 5'],
    [s.idem, 'Mạng chập chờn, app gửi lại lượt đặt', 'Trả lại đúng chỗ đã giữ, không trừ kho thêm.', 'Một người giữ hai suất, và bị trừ tiền hai lần.', 'chương 5'],
    [s.pay === 'hold', 'Cổng thanh toán treo 30 giây', 'Transaction đã đóng từ trước, người khác vẫn đặt bình thường.', 'Transaction giữ khóa dòng kho suốt 30 giây, cả hệ thống đứng lại.', 'chương 8'],
    [s.db === 'ha', '20:05, máy database cháy ổ cứng', 'Replica lên thay sau ít giây, không mất chỗ nào.', 'Khôi phục từ bản backup đêm qua: mất toàn bộ đơn vừa bán.', 'chương 6 và 16']]; },
  view(s) {
    const T = this.tests(s), ok = T.filter(t => t[0]).length;
    return kpi([[ok + '/6', 'sự cố vượt qua', ok === 6 ? 'ok' : 'bad'], ['16.700', 'request mỗi giây lúc mở bán'], ['10 MB', 'dữ liệu đơn hàng cả đêm']])
    + `<div style="display:grid;gap:8px">${T.map(([p, t, y, n, c]) => `<div style="padding:10px 14px;border-radius:10px;background:var(--panel);font-size:15px;line-height:1.5"><b class="${p ? 'ok' : 'bad'}">${p ? 'Vượt qua' : 'Vỡ trận'}.</b> <b>${t}</b><br>${p ? y : `${n} Xem lại ${c}.`}</div>`).join('')}</div>`
    + say((ok === 6 ? 'Thiết kế trụ được cả đêm. ' : `Còn ${6 - ok} chỗ sẽ vỡ. `) + (s.shard ? 'Nhưng 8 shard cho 10 MB dữ liệu thì thừa: thêm việc vận hành mà không ngăn được sự cố nào.' : ok === 6 ? 'Và không có thứ gì thừa. Cô Mây sẽ hài lòng.' : ''));
  }
});
