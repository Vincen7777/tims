const { execSync } = require("child_process");
const path = require("path");

const distPath = path.join(__dirname, "..", "frontend", "dist");
console.log(`Serving frontend from: ${distPath}`);

// Use npx to run serve
execSync(`npx serve "${distPath}" -l 3000 --cors`, {
  stdio: "inherit",
  cwd: __dirname,
});
