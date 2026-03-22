module.exports = async function(page) {
  let score = 0;

  const buttonExists = await page.$('button') !== null;
  if (buttonExists) score += 10;

  const result = await page.evaluate(() => {
    const btn = document.querySelector('button');
    if (!btn) return null;
    btn.click();
    return document.querySelector('#output')?.innerText || null;
  });
  if (result === "Hello World") score += 20;

  return score;
};