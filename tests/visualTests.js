const fs = require('fs');
const pixelmatch = require('pixelmatch');
const { PNG } = require('pngjs');

module.exports = async function(page, studentName) {
  let score = 0;

  await page.screenshot({ path: `results/${studentName}-student.png` });

  const img1 = PNG.sync.read(fs.readFileSync(`results/${studentName}-student.png`));
  const img2 = PNG.sync.read(fs.readFileSync(`reference.png`)); // your ideal solution screenshot
  const { width, height } = img1;
  const diff = new PNG({ width, height });

  const mismatches = pixelmatch(img1.data, img2.data, diff.data, width, height, { threshold: 0.1 });
  fs.writeFileSync(`results/${studentName}-diff.png`, PNG.sync.write(diff));

  if (mismatches < 100) score += 30;

  return score;
};