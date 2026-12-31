import { createHash } from "node:crypto";
import {versionLocalAsset,versionHtmlAssets,versionModuleAssets} from "./version-public-assets.mjs";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const inventoryJson = "library/component-inventory.json";
const maxAssetBytes = 25 * 1024 * 1024;

const ownedWorkflowMedia = ["assets/media/chicago-aerial.mp4", "assets/media/simulator-native-canvas-background.mp4", "assets/media/simulator-native-studio-18ccb67f96c0.mp4", "assets/media/simulator-native-studio-b4e1249d7b44.en.vtt"];
const publicFile = path => ownedWorkflowMedia.includes(path) || ["index.html", "app.js", "styles.css", "product-shell.css", "manifest.webmanifest", "app-icon-192.png", "app-icon-512.png", "robots.txt", "sitemap.xml", "_headers", "CNAME", ".well-known/hb-product.json"].includes(path)
  || /^(assets|js|library|examples)\//.test(path)
    && !path.split("/").some(part => part.startsWith("."))
    && /\.(m?js|json|svg|png|jpe?g|webp|ico|woff2?|ttf|md|txt|csv|gbr|drl|ino|asm|c|cpp|h|hex|bin|pdf)$/i.test(path);

// Read committed objects only: untracked files and working-copy secrets cannot enter the artifact.
export async function buildPages({ repository, output }) {
  const git = (...args) => execFileSync("git", ["-C", repository, ...args], { maxBuffer: 32 * 1024 * 1024 });
  const commit = git("rev-parse", "HEAD").toString().trim();
  const entries = git("ls-tree", "-r", "-z", "HEAD").toString().split("\0").filter(Boolean).map(line => {
    const [, mode, type, sha, path] = /^(\d+) (\w+) ([a-f0-9]+)\t([\s\S]+)$/.exec(line);
    return { mode, type, sha, path };
  }).filter(entry => publicFile(entry.path));
  for (const entry of entries) if (entry.type !== "blob" || !["100644", "100755"].includes(entry.mode)) throw new Error(`Unsupported public file mode: ${entry.path}`);
  for (const path of ["index.html", "app.js", "styles.css", "CNAME", "js/core.mjs", "examples/manifest.json", "library/parts-ledger.json"]) {
    if (!entries.some(entry => entry.path === path)) throw new Error(`Missing required public asset: ${path}`);
  }
  // Every committed public blob contributes to one deterministic module-graph version.
  // Shared mutable modules must never load twice under mixed versioned/unversioned URLs.
  const version=createHash("sha256").update(entries.map(entry=>`${entry.path}:${entry.sha}`).join("\n")).update(buildPages.toString()).update(publicFile.toString()).update(versionLocalAsset.toString()).update(versionHtmlAssets.toString()).update(versionModuleAssets.toString()).digest("hex").slice(0,20);
  // Refuse an existing destination; never delete or overwrite prior artifacts.
  await mkdir(output);
  for (const entry of entries) {
    const destination = join(output, entry.path);
    const committed = git("cat-file", "blob", entry.sha);
    // Keep the tracked inventory readable while publishing the same records within the Workers asset limit.
    let bytes = entry.path === inventoryJson
      ? Buffer.from(JSON.stringify(JSON.parse(committed.toString("utf8"))) + "\n")
      : committed;
    if(entry.path==="index.html") bytes=Buffer.from(versionHtmlAssets(bytes.toString("utf8"),version));
    else if(/\.m?js$/.test(entry.path) && (entry.path==="app.js"||entry.path.startsWith("js/") && !entry.path.startsWith("js/vendor/"))) bytes=Buffer.from(versionModuleAssets(bytes.toString("utf8"),version));
    if (bytes.length > maxAssetBytes) throw new Error(`Public asset exceeds the 25 MiB Workers limit: ${entry.path}`);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, bytes, { flag: "wx" });
  }
  await writeFile(join(output, ".nojekyll"), "", { flag: "wx" });
  await writeFile(join(output, "release.json"), JSON.stringify({ commit, fileCount: entries.length, assetVersion:version }, null, 2) + "\n", { flag: "wx" });
  return { commit, fileCount: entries.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error("Pass a new output directory outside the publication source.");
  console.log(JSON.stringify(await buildPages({ repository: fileURLToPath(new URL("..", import.meta.url)), output: resolve(process.argv[2]) })));
}
