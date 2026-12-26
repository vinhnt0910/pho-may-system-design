// Kiểm nhanh trước khi deploy: cú pháp, mỗi chương có đủ phần và có mô phỏng đi kèm.
const fs = require('fs'), path = require('path'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, 'js', f), 'utf8');
new Function(read('app.js'));
const {CHAPTERS, SIMS, QUIZ, READING} = new Function(['chapters.js', 'chapters-2.js', 'chapters-3.js', 'quiz.js', 'reading.js', 'sims.js', 'sims-2.js', 'sims-3.js'].map(read).join('\n') + '\nreturn {CHAPTERS, SIMS, QUIZ, READING};')();
assert.equal(CHAPTERS.length, SIMS.length, 'Số chương và số mô phỏng phải bằng nhau');
CHAPTERS.forEach((c, i) => {
  for (const k of ['title', 'tech', 'hook', 'story', 'simTitle', 'map', 'points', 'file', 'code']) assert(c[k]?.length, `Chương ${i + 1} thiếu ${k}`);
  assert(READING[i]?.length >= 2 && READING[i].every(r => r.length === 3 && r[0].startsWith('https://')), `Chương ${i + 1} thiếu nguồn đọc`);
  assert.equal(QUIZ[i]?.length, 3, `Chương ${i + 1} cần 3 câu quiz`);
  const s = {}; SIMS[i].ctl.forEach(x => { if ('v' in x) s[x.k] = x.v; }); SIMS[i].init(s);
  for (let k = 0; SIMS[i].tick && k < 100; k++) SIMS[i].tick(s);
  assert(!/NaN|undefined/.test(SIMS[i].view(s, 600)), `Mô phỏng ${i + 1} trả về giá trị hỏng`);
});
// Quiz không được đoán ra nhờ độ dài hay vị trí đáp án
const all = QUIZ.flat(), len = all.map(([, a]) => a.map(x => x.length));
all.forEach(([q, a, e], i) => { assert(a.length === 3 && e, q); assert(Math.max(...len[i]) - Math.min(...len[i]) <= 12, `Đáp án lệch độ dài: ${q} ${len[i]}`); });
const longest = len.filter(l => l[0] > l[1] && l[0] > l[2]).length, shortest = len.filter(l => l[0] < l[1] && l[0] < l[2]).length;
const rule = read('app.js').match(/const PERM[\s\S]*?% 6\];/)[0], order = new Function(rule + 'return order')();
const pos = [0, 0, 0]; QUIZ.forEach((qs, i) => qs.forEach((_, j) => pos[order(i, j).indexOf(0)]++));
assert(longest <= all.length * .45 && shortest <= all.length * .45, `Đáp án đúng dài nhất ${longest}, ngắn nhất ${shortest} trên ${all.length} câu`);
assert(Math.min(...pos) >= all.length * .25, `Vị trí đáp án đúng lệch: ${pos}`);
console.log(`Quiz: ${all.length} câu, vị trí A/B/C ${pos.join('/')}, đáp án đúng dài nhất ở ${longest} câu`);
console.log(`OK: ${CHAPTERS.length} chương`);
