import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(process.cwd());
const packageJson = JSON.parse(await readFile(path.join(root, "package.json"), "utf8")) as { version: string };
const releaseRoot = path.join(root, "release");
const extensionRoot = path.join(releaseRoot, "extension", `Spectra-Recorder-v${packageJson.version}`);

await mkdir(releaseRoot, { recursive: true });
await rm(path.join(releaseRoot, "extension"), { recursive: true, force: true });
await mkdir(path.dirname(extensionRoot), { recursive: true });
await cp(path.join(root, "apps", "recorder-extension"), extensionRoot, { recursive: true });

const manifest = {
  product: "Spectra",
  version: packageJson.version,
  generatedAt: new Date().toISOString(),
  outputs: {
    installer: "release/installer",
    portable: "release/portable",
    extension: path.relative(root, extensionRoot)
  },
  commands: {
    installer: "npm run release:win:installer",
    portable: "npm run release:win:portable"
  }
};
await writeFile(path.join(releaseRoot, "release-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(`Release workspace ready: ${releaseRoot}`);
console.log(`Recorder extension copied: ${extensionRoot}`);
