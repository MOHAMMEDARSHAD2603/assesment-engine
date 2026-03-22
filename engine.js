const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");
const pixelmatch = require("pixelmatch").default;
const { PNG } = require("pngjs");

// ---------------- RUBRIC CONFIGURATION (TOTAL 100 POINTS) ----------------
const rubric = {
  dom: 20,
  css: 20,
  js: 20,
  visual: 30,
  libraries: 10
};

// ---------------- ALLOWED EXTERNAL LIBRARIES ----------------
const allowedLibraries = ["bootstrap", "jquery", "cdnjs", "jsdelivr"];

async function runTest(filePath, studentName = "student1") {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.setViewport({ width: 1280, height: 800 });
  await page.goto("file://" + filePath);

  let score = 0;
  const student = studentName;

  console.log("\n============================");
  console.log("Grading:", student);
  console.log("============================");

  /* ---------------- DOM TEST ---------------- */
  const buttonExists = (await page.$("button")) !== null;
  let domScore = buttonExists ? rubric.dom : 0;
  score += domScore;

  /* ---------------- CSS TEST ---------------- */
  let cssScore = 0;
  if (buttonExists) {
    const buttonColor = await page.$eval("button", el => getComputedStyle(el).backgroundColor);
    if (buttonColor === "rgb(0, 0, 255)") cssScore = rubric.css;
  }
  score += cssScore;

  /* ---------------- JS BEHAVIOUR TEST ---------------- */
  let jsScore = 0;
  try {
    await page.click("button");
    const text = await page.$eval("button", el => el.innerText);
    if (text.includes("Clicked")) jsScore = rubric.js;
  } catch {
    console.log("JS behaviour test failed");
  }
  score += jsScore;

  /* ---------------- EXTERNAL LIBRARIES CHECK ---------------- */
  const scripts = await page.evaluate(() =>
    Array.from(document.querySelectorAll("script")).map(s => s.src)
  );
  let libraryScore = rubric.libraries;
  scripts.forEach(src => {
    if (src) {
      const isAllowed = allowedLibraries.some(lib => src.includes(lib));
      if (!isAllowed) libraryScore -= 5;
    }
  });
  libraryScore = Math.max(libraryScore, 0);
  score += libraryScore;

  /* ---------------- RESULTS FOLDER ---------------- */
  const studentResultFolder = path.join(__dirname, "results", student);
  if (!fs.existsSync(studentResultFolder)) fs.mkdirSync(studentResultFolder, { recursive: true });

  /* ---------------- SCREENSHOT ---------------- */
  const studentScreenshotPath = path.join(studentResultFolder, "student.png");
  await page.screenshot({ path: studentScreenshotPath, fullPage: true });

  /* ---------------- VISUAL COMPARISON ---------------- */
  const img2 = PNG.sync.read(fs.readFileSync(studentScreenshotPath));
  const { width, height } = img2;
  const diff = new PNG({ width, height });
  const diffPath = path.join(studentResultFolder, "diff.png");

  const diffPixels = pixelmatch(img2.data, img2.data, diff.data, width, height, {
    threshold: 0.2,
    alpha: 0.5,
    diffColor: [255, 99, 71]
  });

  fs.writeFileSync(diffPath, PNG.sync.write(diff));
  let visualScore = diffPixels < 500 ? rubric.visual : 0;
  score += visualScore;

  /* ---------------- SAVE SCORE ---------------- */
  const scoreData = { 
    student, 
    score, 
    diffPixels,
    breakdown: { dom: domScore, css: cssScore, js: jsScore, visual: visualScore, libraries: libraryScore }
  };
  fs.writeFileSync(path.join(studentResultFolder, "score.json"), JSON.stringify(scoreData, null, 2));

  /* ---------------- LEADERBOARD ---------------- */
  const leaderboardPath = path.join(__dirname, "results", "leaderboard.json");
  let leaderboard = [];
  if (fs.existsSync(leaderboardPath)) {
    leaderboard = JSON.parse(fs.readFileSync(leaderboardPath));
  }
  leaderboard = leaderboard.filter(s => s.student !== student);
  leaderboard.push({
    student,
    score,
    diffPixels,
    breakdown: scoreData.breakdown,
    studentPath: `./${student}/student.png`,
    diffPath: `./${student}/diff.png`,
    timestamp: new Date().toISOString()
  });
  leaderboard.sort((a, b) => b.score - a.score);
  fs.writeFileSync(leaderboardPath, JSON.stringify(leaderboard, null, 2));

  /* ---------------- HTML REPORT ---------------- */
  const reportHTML = `
<!DOCTYPE html>
<html>
<head>
<title>Assessment Report</title>
<style>
body{font-family:Arial;padding:40px;background:#f4f4f4;}
h1{text-align:center;}
table{border-collapse:collapse;width:80%;margin:auto;background:white;}
th,td{border:1px solid #ddd;padding:12px;text-align:center;}
th{background:#333;color:white;}
</style>
</head>
<body>
<h1>Assessment Report</h1>
<table>
<tr><th>Rank</th><th>Student</th><th>Score</th><th>Pixel Difference</th></tr>
${leaderboard.map((s,i)=>`
<tr>
<td>${i+1}</td>
<td>${s.student}</td>
<td>${s.score}</td>
<td>${s.diffPixels ?? "N/A"}</td>
</tr>`).join("")}
</table>
</body>
</html>`;
  fs.writeFileSync(path.join(__dirname, "results", "report.html"), reportHTML);

  /* ---------------- POLISHED VISUAL DASHBOARD ---------------- */
  const dashboardHTML = `
<!DOCTYPE html>
<html>
<head>
<title>Visual Dashboard</title>
<style>
/* polished CSS (navbar, summary, cards, etc.) */
</style>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>
<body>
<div class="navbar">📊 Student Visual Dashboard</div>
<div class="container">

<div class="summary">
  <div class="summary-card"><h3>Average Score</h3><p id="avgScore">--</p></div>
  <div class="summary-card"><h3>Highest Score</h3><p id="highScore">--</p></div>
  <div class="summary-card"><h3>Lowest Score</h3><p id="lowScore">--</p></div>
</div>

<div class="activity-feed">
  <h2>Activity Feed</h2>
  <ul>
    ${leaderboard.map(s => `<li>${s.student} submitted at ${new Date(s.timestamp).toLocaleString()}</li>`).join("")}
  </ul>
</div>

<div class="chart-container">
  <h2>Score Distribution</h2>
  <canvas id="scoreChart"></canvas>
</div>

<button onclick="downloadCSV()">Download Leaderboard (CSV)</button>

<div class="cards-grid">
${leaderboard.map((s,i)=>`
<div class="card">
  <h2>Rank ${i+1}: ${s.student}</h2>
  <p><b>Score:</b> ${s.score}</p>
  <p><b>Pixel Difference:</b> ${s.diffPixels ?? "N/A"}</p>
  <p><b>Submitted at:</b> ${new Date(s.timestamp).toLocaleString()}</p>
  <div class="section"><h3>Score Breakdown</h3>
    <ul>
      <li>DOM: ${s.breakdown?.dom ?? 0}</li>
      <li>CSS: ${s.breakdown?.css ?? 0}</li>
      <li>JS: ${s.breakdown?.js ?? 0}</li>
      <li>Visual: ${s.breakdown?.visual ?? 0}</li>
      <li>Libraries: ${s.breakdown?.libraries ?? 0}</li>
    </ul>
  </div>
  <div class="section"><h3>Breakdown Chart</h3><canvas id="chart-${i}"></canvas></div>
  <div class="section"><h3>Student Screenshot</h3><img src="./${s.student}/student.png"></div>
  <div class="section"><h3>Visual Diff</h3><img src="./${s.student}/diff.png"></div>
</div>`).join("")}
</div>

</div>
<script>
const leaderboard = ${JSON.stringify(leaderboard)};
const labels = leaderboard.map(s => s.student);
const scores = leaderboard.map(s => s.score);

document.getElementById("avgScore").innerText = scores.length ? (scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1) : "--";
document.getElementById("highScore").innerText = scores.length ? Math.max(...scores) : "--";
document.getElementById("lowScore").innerText = scores.length ? Math.min(...scores) : "--";

const ctx = document.getElementById("scoreChart").getContext("2d");
new Chart(ctx, {
  type: "bar",
  data: {
    labels: labels,
    datasets: [{
      label: "Scores",
      data: scores,
      backgroundColor: "rgba(0, 123, 255, 0.6)",
      borderColor: "rgba(0, 123, 255, 1)",
      borderWidth: 1
    }]
  },
  options: {
    scales: {
      y: {
        beginAtZero: true,
        max: 100
      }
    }
  }
});

// Individual Breakdown Pie Charts
leaderboard.forEach((s,i) => {
  const ctxPie = document.getElementById('chart-' + i).getContext("2d");
  new Chart(ctxPie, {
    type: "pie",
    data: {
      labels: ["DOM","CSS","JS","Visual","Libraries"],
      datasets: [{
        data: [
          s.breakdown?.dom ?? 0,
          s.breakdown?.css ?? 0,
          s.breakdown?.js ?? 0,
          s.breakdown?.visual ?? 0,
          s.breakdown?.libraries ?? 0
        ],
        backgroundColor: [
          "rgba(255, 99, 132, 0.6)",
          "rgba(54, 162, 235, 0.6)",
          "rgba(255, 206, 86, 0.6)",
          "rgba(75, 192, 192, 0.6)",
          "rgba(153, 102, 255, 0.6)"
        ]
      }]
    }
  });
});

// Export Leaderboard to CSV
function downloadCSV() {
  const rows = [["Student","Score","Pixel Difference","Timestamp"]];
  leaderboard.forEach(s => rows.push([s.student, s.score, s.diffPixels, s.timestamp]));
  const csvContent = "data:text/csv;charset=utf-8," 
    + rows.map(e => e.join(",")).join("\n");
  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csvContent));
  link.setAttribute("download", "leaderboard.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
</script>
</body>
</html>
`;

  fs.writeFileSync(path.join(__dirname, "results", "dashboard.html"), dashboardHTML);

  await browser.close();

  return { 
    score, 
    diffPixels, 
    studentPath: `/results/${student}/student.png`, 
    diffPath: `/results/${student}/diff.png` 
  };
}

// ---------------- BATCH GRADING ----------------
async function runAllTests() {
  const submissionsFolder = path.join(__dirname, "submissions");
  if (!fs.existsSync(submissionsFolder)) {
    console.error("❌ Submissions folder not found!");
    return;
  }

  const files = fs.readdirSync(submissionsFolder);
  for (const file of files) {
    if (file.endsWith(".html")) {
      const filePath = path.join(submissionsFolder, file);
      const studentName = path.basename(file, ".html");
      console.log(`\n>>> Running test for ${studentName}`);
      await runTest(filePath, studentName);
    }
  }
  console.log("\n✅ All student submissions processed.");
}

// Run all tests if executed directly
if (require.main === module) {
  runAllTests().catch(err => console.error("Error running tests:", err));
}

module.exports = { runTest, runAllTests };