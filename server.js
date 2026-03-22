const express = require("express");
const fs = require("fs");
const path = require("path");

const grader = require("./engine");

const app = express();

app.use(express.json());
app.use(express.static("public"));

// ✅ Serve results folder so diff.png and screenshots are accessible
app.use("/results", express.static(path.join(__dirname, "results")));

app.post("/submit", async (req, res) => {
  try {
    const { code, student } = req.body;
    if (!code) {
      return res.json({ success: false, error: "No code submitted" });
    }

    // ✅ Allow dynamic student name, fallback to student1
    const studentName = student || "student1";
    const folder = path.join(__dirname, "submissions", studentName);
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });

    const filePath = path.join(folder, "index.html");
    fs.writeFileSync(filePath, code);

    // ✅ Run grading engine
    const result = await grader.runTest(filePath, studentName);

    // ✅ Build unified response schema
    const response = {
      success: true,
      student: studentName,
      score: result.score,
      diffPixels: result.diffPixels,
      studentPath: `/results/${studentName}/student.png`,
      diffPath: `/results/${studentName}/diff.png`,
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (err) {
    console.error("Error grading submission:", err);
    res.json({ success: false, error: err.message });
  }
});

// ✅ Flexible port for deployment
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});