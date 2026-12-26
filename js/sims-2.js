// Mô phỏng chương 10 đến 15, cùng thứ tự với chapters-2.js
const seeded = n => () => { n = n * 48271 % 2147483647; return n / 2147483647; };
const words = t => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
function bm25(docs, query) {
  const D = docs.map(words), avg = D.reduce((a, d) => a + d.length, 0) / D.length;
  return D.map(d => [...new Set(words(query))].reduce((s, q) => {
    const tf = d.filter(x => x === q).length, df = D.filter(x => x.includes(q)).length;
    return s + Math.log(1 + (D.length - df + .5) / (df + .5)) * tf * 2.2 / (tf + 1.2 * (.25 + .75 * d.length / avg));
  }, 0));
}
SIMS.push(
/* 10. Backfill */
{
  ctl: [
    {k:'mode', t:'seg', v:'app', l:['Khi chạy lại thì làm gì?','Cách ghi'], o:[['app',['Ghi thêm vào sổ','INSERT (append)']],['ow',['Xóa trang đó, viết lại','Overwrite partition']]]},
    {k:'clock', t:'seg', v:'arg', l:['Biết là ngày nào nhờ đâu?','Nguồn của ngày'], o:[['arg',['Ngày ghi trên tờ lệnh','Logical date từ scheduler']],['now',['Nhìn đồng hồ','now() trong task']]]},
    {k:'one', t:'btn', l:['Chạy lại ngày mùng 6','Retry partition ngày 6'], go(s) { SIMS[9].run(s, [6]); s.log = L(['Đã chạy lại ngày mùng 6.','Đã retry partition ngày 6.']); }},
    {k:'many', t:'btn', alt:1, l:['Tính lại từ mùng 3 đến mùng 9','Backfill ngày 3 đến 9'], go(s) { SIMS[9].run(s, [3,4,5,6,7,8,9]); s.log = 'Đã chạy lại 7 ngày.'; }},
    {k:'zero', t:'btn', alt:1, l:'Đặt lại từ đầu', go(s) { SIMS[9].init(s); }}],
  init(s) { s.r = Array(14).fill(1); s.r[5] = .5; s.log = L(['Job đêm mùng 6 chết giữa chừng, mới ghi được một nửa.','Run ngày 6 fail giữa chừng, đã ghi 50% số dòng.']); },
  run(s, days) { for (const d of days) { const i = s.clock === 'now' ? 13 : d - 1; s.r[i] = s.mode === 'app' ? s.r[i] + 1 : 1; } },
  view(s, w) {
    const bad = s.r.filter(x => x !== 1).length, tot = s.r.reduce((a, b) => a + b, 0) / 14 - 1, M = Math.max(2, ...s.r) * 1.05, h = 230, top = 24, bot = h - 24, bw = w / 14, Y = v => bot - (bot - top) * v / M;
    return kpi([[bad, ['trang sổ bị sai','partition sai'], bad ? 'bad' : 'ok'], [(tot > 0 ? '+' : '') + vn(tot * 100, 1) + '%', ['tổng doanh thu lệch','sai lệch tổng'], bad ? 'bad' : 'ok'], [vn(s.r[5] * 100) + '%', ['số đơn có trong trang mùng 6','số dòng ở partition 6 so với thật']]])
    + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Doanh thu ghi nhận từng ngày so với thực tế">${s.r.map((v, i) => `<rect x="${i * bw + 2}" y="${Y(v)}" width="${bw - 4}" height="${bot - Y(v)}" rx="3" fill="${v === 1 ? 'var(--blue)' : 'var(--red)'}"/><text x="${i * bw + bw / 2}" y="${h - 6}" text-anchor="middle">${i + 1}</text>`).join('')}<path d="M0 ${Y(1)}H${w}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/><text x="0" y="14">Vạch đứt: doanh thu thật mỗi ngày</text></svg>`
    + say(s.log + ' ' + (!bad ? L(['Cả sổ đều đúng. Bấm chạy lại thêm vài lần nữa xem có hỏng không.','Mọi partition đều đúng, và chạy lại nữa vẫn đúng.']) : s.clock === 'now' && s.r[5] < 1 && s.log.startsWith('Đã') ? L(['Nhưng script nhìn đồng hồ nên lại đi tính ngày 14. Trang mùng 6 vẫn hỏng.','Nhưng now() trỏ vào ngày 14, nên partition 6 vẫn hỏng.']) : s.r.some(x => x > 1) ? L(['Số cũ còn nguyên, số mới cộng thêm vào.','Append cộng dồn lên dữ liệu đã có.']) : L(['Thử chạy lại nó.','Thử retry.'])));
  }
},
/* 11. Watermark */
{
  ctl: [
    {k:'mode', t:'seg', v:'evt', l:['Đơn thuộc về giờ nào?','Gán cửa sổ theo'], o:[['proc',['Giờ quán nghe tin','Processing time']],['evt',['Giờ shipper giao','Event time']]]},
    {k:'late', t:'range', min:0, max:60, step:5, v:10, l:['Đợi thêm trước khi chốt','Allowed lateness'], u:' phút'}],
  init(s) {
    if (s.e) return; const r = seeded(77); s.e = [];
    for (let i = 0; i < 150; i++) { const t = r() * 120; let a = t - Math.log(1 - r()) * 1.2; if (r() < .07) a = t + 8 + r() * 22; s.e.push([t, a]); }
    for (let i = 0; i < 26; i++) { const t = 57 + r() * 27; s.e.push([t, 85 + r() * 1.5]); }
  },
  view(s, w) {
    const evt = s.mode === 'evt', win = x => Math.floor(x / 10), ok = ([t, a]) => evt ? a <= (win(t) + 1) * 10 + s.late : win(a) === win(t), bad = s.e.filter(e => !ok(e)).length;
    const h = 330, x0 = 44, x1 = w - 8, y0 = h - 40, y1 = 26, X = t => x0 + (x1 - x0) * t / 120, Y = a => y0 - (y0 - y1) * Math.min(a, 150) / 150, hm = m => `${11 + (m / 60 | 0)}:${String(m % 60).padStart(2, '0')}`;
    const steps = Array.from({length: 12}, (_, i) => evt ? `<rect x="${X(i * 10) + 1}" y="${Y((i + 1) * 10 + s.late)}" width="${X(10) - X(0) - 2}" height="${Y(i * 10) - Y((i + 1) * 10 + s.late)}" fill="var(--panel)"/>` : `<rect x="${X(i * 10) + 1}" y="${Y((i + 1) * 10)}" width="${X(10) - X(0) - 2}" height="${Y(0) - Y(10)}" fill="var(--panel)"/>`).join('');
    return kpi([[vn(bad / s.e.length * 100) + '%', evt ? ['đơn báo về sau khi đã chốt','event bị loại vì quá muộn'] : ['đơn bị tính nhầm giờ','event nằm sai cửa sổ'], bad ? 'bad' : 'ok'], [evt ? s.late + ' phút' : '0 phút', ['đợi sau khi hết ô mới có số chốt','độ trễ của kết quả cuối'], s.late > 30 && evt ? 'bad' : ''], [vn(s.e.length), ['đơn đã giao','event']]])
    + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Mỗi chấm là một đơn, trục ngang là giờ giao, trục dọc là giờ nghe tin">${steps}${[0, 60, 120].map(a => `<text x="0" y="${Y(a) + 4}">${hm(a)}</text>`).join('')}${[0, 60, 120].map(t => `<text x="${X(t)}" y="${y0 + 17}" text-anchor="${t ? t === 120 ? 'end' : 'middle' : 'start'}">${hm(t)}</text>`).join('')}<path d="M${X(0)} ${Y(0)}L${X(120)} ${Y(120)}" stroke="var(--soft)" stroke-dasharray="5 5"/>
    ${s.e.map(e => `<circle cx="${X(e[0]).toFixed(1)}" cy="${Y(e[1]).toFixed(1)}" r="4" fill="${ok(e) ? 'var(--blue)' : 'var(--red)'}"/>`).join('')}<text x="0" y="14">${L(['Giờ nghe tin','Processing time'])}</text><text x="${x1}" y="${h - 5}" text-anchor="end">${L(['Giờ giao hàng','Event time'])}</text></svg>`
    + say(!evt ? L(['Hàng chấm đỏ nằm ngang là lô đơn của anh Long, bị tính hết vào lúc anh có sóng lại.','Cụm đỏ nằm ngang là các event dồn lại khi client online trở lại, tạo ra một spike giả.']) : s.late < 30 ? L(['Vùng tô nền là thời gian còn nhận tin. Lô của anh Long rơi một phần ra ngoài.','Vùng tô nền là lúc cửa sổ còn mở. Một phần event muộn rơi ra ngoài.']) : L([`Gần như đủ đơn, nhưng số chốt nào cũng phải đợi thêm ${s.late} phút.`,`Gần như đầy đủ, đổi lại mọi cửa sổ chốt trễ ${s.late} phút và state lớn hơn.`]));
  }
},
/* 12. Partition */
{
  ctl: [
    {k:'part', t:'seg', v:'day', l:['Chia kho thế nào?','Partition by'], o:[['none',['Đổ một đống','Không partition']],['day',['Mỗi ngày một ngăn','order_date']],['cust',['Mỗi ngày mỗi khách một phong bì','order_date, customer_id']]]},
    {k:'size', t:'range', min:0, max:10, step:1, v:0, f:v => v === 10 ? '1 GB' : 2 ** v + ' MB', l:['Cỡ mỗi hộp','Cỡ file mục tiêu']}],
  init() {},
  calc(s) {
    const day = 2048, parts = s.part === 'cust' ? 20000 : 1, mb = s.part === 'none' ? day * 1095 : day, file = Math.min(2 ** s.size, day / parts), files = Math.max(1, Math.round(mb / file));
    const open = files * .05 / Math.min(32, files), read = mb / 100 / Math.min(32, Math.max(files, Math.ceil(mb / 128)));
    return {mb, file, files, open, read, all: open + read};
  },
  view(s) {
    const c = this.calc(s), sec = x => x >= 60 ? vn(x / 60, 1) + ' phút' : vn(x, 1) + ' giây', gb = m => m > 1e6 ? vn(m / 1024 / 1024, 1) + ' TB' : vn(m / 1024, 1) + ' GB', bar = (l, v, col) => `<div class="row"><span><strong>${L(l)}</strong><br>${sec(v)}</span><div class="track"><i style="width:${Math.max(.6, v / c.all * 100)}%;background:${col}"></i></div></div>`;
    return kpi([[sec(c.all), ['để trả lời “doanh thu ngày 20”','thời gian query một ngày'], c.all > 5 ? 'bad' : 'ok'], [gb(c.mb), ['giấy phải lật','dữ liệu phải quét'], c.mb > 1e5 ? 'bad' : ''], [vn(c.files), ['hộp phải mở','file phải mở'], c.files > 5000 ? 'bad' : '']])
    + `<strong style="font-size:15px">${L(['Tháng 10 trong kho: ô đỏ là ngăn phải mở','Partition tháng 10: ô đỏ là partition phải đọc'])}</strong><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:5px;margin:8px 0 20px">${Array.from({length: 31}, (_, i) => `<div class="pot ${s.part === 'none' || i === 19 ? 'hot' : ''}" style="padding:6px 0;text-align:center;font-size:14px;${s.part === 'none' || i === 19 ? 'background:var(--red);color:var(--onfill)' : ''}">${i + 1}</div>`).join('')}</div>
    <div class="rows">${bar(['Mở nắp hộp','Mở file'], c.open, 'var(--mid)')}${bar(['Đọc giấy','Đọc dữ liệu'], c.read, 'var(--blue)')}</div><p style="font-size:14px;margin:14px 0 0">Giả định: 3 năm, 2 GB mỗi ngày, 32 luồng đọc, 50 ms mỗi lần mở file, 100 MB/giây mỗi luồng, file lớn được đọc theo khúc 128 MB.</p>`
    + say(s.part === 'none' ? L(['Hỏi một ngày mà phải lật cả ba năm.','Không có pruning: quét cả bảng cho một ngày.']) : s.part === 'cust' ? L([`Mỗi phong bì chỉ ${vn(c.file, 1)} MB. Hầu hết thời gian là bóc phong bì, dù đặt cỡ hộp to đến đâu.`,`Partition quá mịn ép file xuống ${vn(c.file, 1)} MB. Tăng cỡ file mục tiêu cũng vô ích.`]) : c.open > c.read ? L(['Đúng ngăn rồi, nhưng hộp quá nhỏ: mở nắp lâu hơn đọc. Tăng cỡ hộp lên.','Pruning tốt, nhưng small files: mở file lâu hơn đọc. Tăng cỡ file lên.']) : L(['Đúng ngăn, và phần lớn thời gian là đọc thật.','Pruning tốt, phần lớn thời gian là đọc dữ liệu thật.']));
  }
},
/* 13. Quality gate */
{
  ctl: [
    {k:'err', t:'seg', v:'unit', l:['Hôm 17 có chuyện gì?','Lỗi ở ngày 17'], o:[['unit',['Đổi đơn vị giá, gấp 1.000 lần','Đổi đơn vị, ×1.000']],['dup',['Đơn bị chép hai lần','Trùng dữ liệu, ×2']],['half',['Mất một nửa số đơn','Thiếu file, ×0,5']]]},
    {k:'gate', t:'tog', v:true, l:['Đặt cân ở cửa kho','Quality gate']},
    {k:'thr', t:'range', min:5, max:100, step:5, v:30, l:['Lệch bao nhiêu thì réo','Ngưỡng lệch'], u:'%'},
    {k:'ref', t:'seg', v:'med', l:['So với cái gì?','Baseline'], o:[['med',['Mức giữa của 7 ngày gần nhất','Median 7 ngày']],['week',['Cùng thứ tuần trước','Cùng thứ tuần trước']]]}],
  init() {},
  calc(s) {
    const r = seeded(9), D = [];
    for (let i = 0; i < 28; i++) {
      let v = (i % 7 > 4 ? 160 : 100) * (.96 + r() * .08); if (i === 16) v *= {unit:1000, dup:2, half:.5}[s.err];
      const okd = D.filter(d => !d.stop), same = okd.filter(d => d.i % 7 === i % 7).at(-1), last = okd.slice(-7).map(d => d.v).sort((a, b) => a - b), ref = i < 7 ? null : s.ref === 'week' ? same?.v : last[last.length >> 1];
      D.push({i, v, bad: i === 16, stop: !!(s.gate && ref && Math.abs(v / ref - 1) > s.thr / 100)});
    }
    return D;
  },
  view(s, w) {
    const D = this.calc(s), leak = D.some(d => d.bad && !d.stop), fa = D.filter(d => !d.bad && d.stop).length, h = 230, top = 40, bot = h - 24, bw = w / 28, Y = v => bot - (bot - top) * Math.min(1, v / 230);
    return kpi([[leak ? 'Lọt' : 'Bị chặn', ['lỗi ngày 17','lỗi thật ở ngày 17'], leak ? 'bad' : 'ok'], [s.gate ? fa : '–', ['lần réo nhầm trong 3 tuần','false positive trong 21 ngày'], fa ? 'bad' : ''], [vn(D.filter(d => d.stop).length), ['ngày bị giữ lại ngoài sân','partition bị quarantine']]])
    + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Doanh thu 28 ngày, ngày bị chặn vẽ viền đứt">${D.map(d => `<rect x="${d.i * bw + 2}" y="${Y(d.v)}" width="${bw - 4}" height="${bot - Y(d.v)}" fill="${d.stop ? 'none' : d.bad ? 'var(--red)' : 'var(--blue)'}" ${d.stop ? `stroke="${d.bad ? 'var(--red)' : 'var(--mid)'}" stroke-width="2" stroke-dasharray="4 3"` : ''}/>${d.i % 7 === 0 ? `<text x="${d.i * bw + 2}" y="${h - 6}">${d.i + 1}</text>` : ''}`).join('')}<text x="${16.5 * bw}" y="32" text-anchor="middle">${{unit:'×1.000', dup:'×2', half:'×0,5'}[s.err]}</text><text x="0" y="14">Viền đứt: bị giữ lại. Viền vàng là giữ nhầm</text></svg>`
    + say(!s.gate ? L(['Không có cân, số sai vào thẳng bảng của chị Thu. Pipeline vẫn xanh.','Không có check: job thành công, dữ liệu sai.']) : leak ? L(['Cân quá dễ tính nên bỏ lọt lỗi thật.','Ngưỡng quá rộng, lỗi thật lọt qua.']) : fa ? L([`Bắt được lỗi, nhưng réo nhầm ${fa} lần. Chẳng mấy chốc không ai nghe nữa.`,`Bắt được lỗi nhưng có ${fa} false positive. Alert fatigue đang đến.`]) : L(['Bắt đúng lỗi thật và không réo nhầm lần nào.','Bắt đúng lỗi, không có false positive.']));
  }
},
/* 14. Chunking */
{
  doc: [['Nước dùng phở bò','Rửa xương ống, chần nước sôi năm phút rồi xả lạnh. Nướng gừng và hành khô đến khi thơm. Hầm xương lửa nhỏ trong mười hai tiếng, hớt bọt thường xuyên. Nêm muối và nước mắm vào cuối.'],
    ['Nước dùng phở gà','Dùng gà ta nguyên con, luộc lửa nhỏ. Vớt gà ra sau bốn mươi phút, ngâm nước lạnh cho da giòn. Hầm tiếp phần xương trong ba tiếng. Thả lá chanh trước khi tắt bếp.'],
    ['Cơm rang dưa bò','Dùng cơm nguội để qua đêm. Xào bò lửa lớn trong một phút rồi để riêng. Rang cơm với dưa chua đã vắt kiệt nước. Cho bò vào đảo lại trước khi bắc ra.'],
    ['Ghi chú dị ứng','Phở bò có nước mắm, khách dị ứng cá không dùng được. Cơm rang có thể thay nước mắm bằng xì dầu. Phở gà nêm muối thay nước mắm nếu khách dặn trước.']],
  ask: {bo: ['Phở bò hầm xương trong bao lâu?', 'phở bò', 'mười hai tiếng'], ga: ['Phở gà hầm xương trong bao lâu?', 'phở gà', 'ba tiếng'], cá: ['Khách dị ứng cá ăn phở bò được không?', 'phở bò', 'dị ứng cá không dùng được']},
  ctl: [
    {k:'q', t:'seg', v:'ga', l:['Đầu bếp hỏi gì?','Câu hỏi'], o:[['bo','Phở bò hầm xương trong bao lâu?'],['ga','Phở gà hầm xương trong bao lâu?'],['cá','Khách dị ứng cá ăn phở bò được không?']]},
    {k:'mode', t:'seg', v:'fix', l:['Cắt sổ thế nào?','Chiến lược chunking'], o:[['fix',['Cắt đều tay','Fixed-size']],['sec',['Theo từng món, kèm tên món','Theo heading, kèm heading']]]},
    {k:'n', t:'range', min:15, max:150, step:5, v:25, l:['Cỡ mỗi mẩu','Chunk size tối đa'], u:' chữ'},
    {k:'ov', t:'range', min:0, max:20, step:5, v:0, l:['Chờm lên nhau (cắt đều)','Overlap (fixed-size)'], u:' chữ'}],
  init() {},
  chunks(s) {
    const out = [];
    if (s.mode === 'fix') { const W = this.doc.flatMap(([h, b]) => `${h}. ${b}`.split(' ')), ov = Math.min(s.ov, s.n - 5); for (let i = 0; ; i += s.n - ov) { out.push(W.slice(i, i + s.n).join(' ')); if (i + s.n >= W.length) break; } return out; }
    for (const [h, b] of this.doc) { let buf = []; for (const x of b.split(/(?<=\.) /)) { if (buf.length && (h + ' ' + buf.join(' ') + ' ' + x).split(' ').length > s.n) { out.push(`${h}. ${buf.join(' ')}`); buf = []; } buf.push(x); } out.push(`${h}. ${buf.join(' ')}`); }
    return out;
  },
  pick(s) { const c = this.chunks(s), [q, who, ans] = this.ask[s.q], sc = bm25(c, q), i = sc.indexOf(Math.max(...sc)), t = c[i].toLowerCase(); return {c, i, name: t.includes(who), ans: t.includes(ans), ok: t.includes(who) && t.includes(ans)}; },
  view(s) {
    const {c, i, ok, name, ans} = this.pick(s), n = c[i].split(' ').length, tot = this.doc.flatMap(d => d.join(' ').split(' ')).length;
    return kpi([[ok ? 'Đủ ý' : ans ? 'Mất tên món' : 'Thiếu đáp án', ['mẩu tìm được','chunk top-1'], ok ? 'ok' : 'bad'], [vn(n), [`chữ phải đọc, cả sổ có ${tot}`,`từ đưa vào context, tài liệu có ${tot}`], n > 90 ? 'bad' : ''], [c.length, ['mẩu giấy','chunk']]])
    + `<div style="display:grid;gap:6px;max-height:430px;overflow-y:auto" tabindex="0" aria-label="Danh sách chunk">${c.map((t, k) => `<div style="font-size:14px;line-height:1.5;padding:8px 12px;border-radius:8px;${k === i ? 'background:var(--blue);color:var(--onfill)' : 'background:var(--panel)'}">${k === i ? `<b>${L(['Mẩu được chọn: ','Top-1: '])}</b>` : ''}${t}</div>`).join('')}</div>`
    + say(ok ? (n > 90 ? L(['Có đủ đáp án, nhưng lẫn với nhiều món khác và tốn công đọc.','Đáp án có đủ, nhưng context nhiều nhiễu và tốn token.']) : L(['Một mẩu có đủ cả tên món lẫn đáp án.','Chunk tự đứng được: có cả định danh lẫn đáp án.'])) : ans ? L(['Có con số, nhưng không biết của món nào. Trợ lý sẽ phải đoán.','Có đáp án nhưng mất ngữ cảnh. Model sẽ phải đoán.']) : name ? L(['Mẩu này nhắc đúng món nhưng không có đáp án: chỗ cần đọc nằm ở mẩu khác.','Đúng chủ đề nhưng đáp án nằm ở chunk khác.']) : L(['Tìm nhầm mẩu.','Retrieval lấy nhầm chunk.']))
    + '<p style="font-size:14px;margin:8px 0 0">Mô phỏng này tìm bằng BM25 thật, tính ngay trên các mẩu ở trên.</p>';
  }
},
/* 15. Hybrid search */
{
  docs: ['P01 Phở bò tái: 50.000đ','P02 Phở sốt vang: nước đậm, nhiều gừng và quế, 60.000đ','P07 Phở gà ta: có lá chanh, 55.000đ','C01 Cơm rang dưa bò: 50.000đ','N03 Trà đá: miễn phí','Giờ mở cửa: 6:00 đến 21:00, nghỉ mùng một Tết','Đổi món: miễn phí trong mười phút nếu bếp làm sai','Tích điểm: mỗi 10.000đ được một điểm'],
  // sim (vector) và rr (reranker) minh họa hành vi thường gặp, không phải số đo thật
  qs: {
    code: {q:'P07 giá bao nhiêu?', right:2, sim:[.66,.60,.63,.55,.44,.31,.33,.42], rr:[.12,.08,.97,.07,.03,.01,.02,.02], a:'P07 là phở gà ta, 55.000đ ạ.', w:'Dạ 50.000đ ạ.'},
    cold: {q:'Trời rét ăn gì cho ấm người?', right:1, sim:[.55,.68,.54,.47,.36,.29,.30,.22], rr:[.44,.91,.42,.30,.04,.01,.02,.01], a:'Mời anh chị thử phở sốt vang, nhiều gừng và quế ạ.', w:'Dạ quán có nhiều món lắm ạ.'},
    swap: {q:'Bếp làm sai món thì đổi được không?', right:6, sim:[.35,.33,.34,.36,.30,.38,.74,.33], rr:[.03,.02,.03,.04,.02,.05,.98,.03], a:'Quán đổi miễn phí trong mười phút nếu bếp làm sai ạ.', w:'Dạ quán không đổi ạ.'},
    park: {q:'Quán có chỗ gửi ô tô không?', right:-1, sim:[.27,.25,.26,.24,.31,.42,.33,.30], rr:[.02,.01,.02,.01,.03,.09,.04,.02], w:'Dạ có, quán có bãi xe rộng ạ!'}},
  ctl: [
    {k:'q', t:'seg', v:'code', l:['Khách hỏi gì?','Câu hỏi'], o:[['code','P07 giá bao nhiêu?'],['cold','Trời rét ăn gì cho ấm người?'],['swap','Bếp làm sai món thì đổi được không?'],['park','Quán có chỗ gửi ô tô không?']]},
    {k:'by', t:'seg', v:'vec', l:['Nhờ ai tìm?','Cách tìm'], o:[['bm',['Người dò đúng chữ','BM25']],['vec',['Người hiểu ý','Vector search']],['hy',['Cả hai, cộng thứ hạng','Hybrid (RRF)']]]},
    {k:'top', t:'range', min:1, max:5, step:1, v:1, l:['Số mẩu đưa cho trợ lý','Top-k'], u:''},
    {k:'abs', t:'tog', v:false, l:['Không chắc thì nói “để em hỏi lại”','Reranker loại chunk dưới 0,5']}],
  init() {},
  find(s) {
    const Q = this.qs[s.q], b = bm25(this.docs, Q.q), rank = a => a.map((v, i) => [i, v]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]), B = rank(b), V = rank(Q.sim), f = Array(8).fill(0);
    [B, V].forEach(R => R.forEach(([i], k) => f[i] += 1 / (61 + k)));
    return {Q, list: s.by === 'bm' ? B : s.by === 'vec' ? V : rank(f)};
  },
  view(s) {
    const {Q, list} = this.find(s), pick = list.slice(0, s.top), got = pick.filter(x => !s.abs || Q.rr[x[0]] >= .5), max = Math.max(0, ...pick.map(x => Q.rr[x[0]])), hit = got.some(x => x[0] === Q.right), pos = list.findIndex(x => x[0] === Q.right) + 1, no = s.abs && pick.length > 0 && !got.length, empty = !pick.length;
    const reply = no || empty ? 'Để em hỏi lại quán rồi báo mình ạ.' : hit ? Q.a : Q.w, good = Q.right < 0 ? no : hit, mx = list[0]?.[1] || 1;
    return kpi([[good ? 'Đúng' : empty ? 'Tay trắng' : no ? 'Từ chối' : 'Sai', ['câu trả lời','câu trả lời'], good ? 'ok' : 'bad'], [Q.right < 0 ? 'Không có' : pos ? 'Hạng ' + pos : 'Không thấy', ['mẩu đúng nằm ở','vị trí của tài liệu đúng'], pos === 1 ? 'ok' : ''], [vn(max, 2), ['mức liên quan của mẩu được đưa','điểm reranker cao nhất trong top-k'], max < .5 ? 'bad' : 'ok']])
    + `<div style="display:grid;gap:7px">${list.slice(0, 5).map(([i, v], k) => `<div style="font-size:14px;line-height:1.45;padding:8px 12px;border-radius:8px;background:var(--panel);${got.some(x => x[0] === i) ? `outline:3px solid ${i === Q.right ? 'var(--blue)' : 'var(--red)'};outline-offset:-3px` : 'opacity:.6'}"><b>${k + 1}.</b> ${this.docs[i]}<div class="track" style="height:6px;margin-top:5px;background:var(--line)"><i style="width:${v / mx * 100}%"></i></div></div>`).join('') || `<p>${L(['Không mẩu nào có chữ trùng với câu hỏi.','Không tài liệu nào khớp từ khóa.'])}</p>`}</div>
    <p style="margin:16px 0 0;font-size:17px"><b>Trợ lý:</b> “${reply}”</p>`
    + say(Q.right < 0 ? (no ? L(['Sổ không có đáp án, và trợ lý biết điều đó.','Reranker chấm mọi chunk dưới ngưỡng nên hệ thống từ chối. Đây là hành vi đúng.']) : L(['Sổ không có đáp án nhưng lúc nào cũng có một mẩu “gần nhất”. Bật nút từ chối thử xem.','Top-k luôn trả về thứ gì đó, kể cả khi không có gì liên quan.'])) : good ? (s.by === 'hy' ? L(['Cả hai người gộp lại thì che được điểm mù của nhau.','RRF gộp hai bảng xếp hạng mà không cần chuẩn hóa điểm.']) : L(['Đúng, nhưng thử câu khác với cùng cách tìm này xem.','Đúng ở câu này. Thử câu khác với cùng phương pháp.'])) : no ? L(['Mẩu lấy ra không liên quan, nên trợ lý hỏi lại thay vì nói sai giá. Vẫn tốt hơn là bịa.','Reranker loại chunk sai nên bot từ chối. Tốt hơn trả lời sai, nhưng gốc rễ vẫn là retrieval.']) : s.by === 'vec' ? L(['Người hiểu ý thấy P01 và P07 na ná nhau.','Embedding không phân biệt tốt các mã gần giống nhau.']) : L(['Người dò chữ không tìm được khi khách dùng từ khác.','BM25 cần từ trùng khớp, không hiểu diễn đạt khác.']))
    + '<p style="font-size:14px;margin:8px 0 0">BM25 và RRF được tính thật. Điểm vector, điểm reranker và câu trả lời là số liệu minh họa soạn sẵn.</p>';
  }
});
