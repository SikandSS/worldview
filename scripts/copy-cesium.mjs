import { cpSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const sourceRoot = join("node_modules", "cesium", "Build", "Cesium");
const destRoot = join("public", "cesium");
const assetDirs = ["Workers", "ThirdParty", "Assets", "Widgets"];

rmSync(destRoot, { recursive: true, force: true });
mkdirSync(destRoot, { recursive: true });

for (const dir of assetDirs) {
  cpSync(join(sourceRoot, dir), join(destRoot, dir), { recursive: true });
}

console.log(`Copied Cesium assets to ${destRoot}`);
