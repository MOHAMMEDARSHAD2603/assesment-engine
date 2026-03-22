module.exports = async function(page) {
  let score = 0;

  // Check if Bootstrap is loaded
  const hasBootstrap = await page.evaluate(() => !!window.bootstrap);
  if (hasBootstrap) {
    console.log("Bootstrap detected");
    score += 5; // award partial marks
  }

  // Check if jQuery is loaded
  const hasJQuery = await page.evaluate(() => !!window.jQuery);
  if (hasJQuery) {
    console.log("jQuery detected");
    score += 5;
  }

  return score;
};