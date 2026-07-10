import { spawnSync } from "node:child_process";
import { readdir } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(process.cwd());
const testRoot = path.join(root, "tests");
const priority = [
  "workflow-engine.test.ts",
  "locator-intelligence.test.ts",
  "runner.test.ts",
  "recorder-runner.test.ts",
  "debugger-control.test.ts"
];
const files = (await readdir(testRoot))
  .filter((name) => name.endsWith(".test.ts"))
  .sort((left, right) => {
    const leftIndex = priority.indexOf(left);
    const rightIndex = priority.indexOf(right);
    if (leftIndex >= 0 || rightIndex >= 0) {
      return (leftIndex >= 0 ? leftIndex : priority.length) - (rightIndex >= 0 ? rightIndex : priority.length);
    }
    return left.localeCompare(right);
  });

let passedFiles = 0;
for (const file of files) {
  let passed = false;
  let lastStatus = 1;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    console.log(`\n▶ ${file}${attempt > 1 ? " · retry" : ""}`);
    const result = spawnSync(
      process.execPath,
      ["--import", "tsx", "--test", path.join("tests", file)],
      {
        cwd: root,
        stdio: "inherit",
        env: process.env,
        timeout: 120_000
      }
    );

    lastStatus = result.status ?? 1;
    if (lastStatus === 0) {
      passed = true;
      break;
    }

    if (attempt === 1) {
      console.warn(`\n⚠ ${file} failed once; retrying in a fresh process.`);
    }
  }

  if (!passed) {
    console.error(`\n✖ ${file} failed after retry.`);
    process.exit(lastStatus);
  }

  passedFiles += 1;
}

console.log(`\n✓ ${passedFiles}/${files.length} test files passed.`);
