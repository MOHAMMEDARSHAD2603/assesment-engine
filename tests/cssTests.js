module.exports = async function(page) {
  let score = 0;

  const color = await page.evaluate(() => {
    const el = document.querySelector('h1');
    return el ? window.getComputedStyle(el).color : null;
  });

  if (color === "rgb(255, 0, 0)") score += 10;

  return score;
};