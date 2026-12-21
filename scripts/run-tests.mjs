// scripts/run-tests.mjs
import esbuild from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const testFiles = ["tests/colorUtils.test.ts", "tests/store.test.ts"];
const outDir = mkdtempSync(path.join(tmpdir(), "stickytop-tests-"));

try {
  const outFiles = [];
  for (const file of testFiles) {
    const outFile = path.join(outDir, path.basename(file).replace(/\.ts$/, ".mjs"));
    await esbuild.build({
      entryPoints: [file],
      bundle: true,
      platform: "node",
      format: "esm",
      target: "node20",
      outfile: outFile,
      alias: {
        obsidian: path.resolve("tests/mocks/obsidian.ts"),
      },
      external: ["node:*"],
    });
    outFiles.push(outFile);
  }

  execFileSync(process.execPath, ["--test", ...outFiles], { stdio: "inherit" });
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
