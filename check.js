// Kiểm nhanh trước khi deploy: cú pháp, mỗi chương có đủ phần và có mô phỏng đi kèm.
const fs = require('fs'), path = require('path'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, 'js', f), 'utf8');
new Function(read('app.js'));
const {CHAPTERS, SIMS} = new Function(['chapters.js', 'chapters-2.js', 'sims.js', 'sims-2.js'].map(read).join('\n') + '\nreturn {CHAPTERS, SIMS};')();
assert.equal(CHAPTERS.length, SIMS.length, 'Số chương và số mô phỏng phải bằng nhau');
CHAPTERS.forEach((c, i) => {
  for (const k of ['title', 'tech', 'hook', 'story', 'simTitle', 'map', 'points', 'file', 'code', 'quiz']) assert(c[k]?.length, `Chương ${i + 1} thiếu ${k}`);
  assert(c.quiz[0].a[c.quiz[0].c], `Chương ${i + 1}: đáp án quiz không hợp lệ`);
  const s = {}; SIMS[i].ctl.forEach(x => { if ('v' in x) s[x.k] = x.v; }); SIMS[i].init(s);
  for (let k = 0; SIMS[i].tick && k < 100; k++) SIMS[i].tick(s);
  assert(!/NaN|undefined/.test(SIMS[i].view(s, 600)), `Mô phỏng ${i + 1} trả về giá trị hỏng`);
});
console.log(`OK: ${CHAPTERS.length} chương`);
