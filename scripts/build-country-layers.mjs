import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import simplify from "@turf/simplify";
import polygonToLine from "@turf/polygon-to-line";

const root = process.cwd();
const input = join(root, "public/data/countries.geojson");
const outlineOut = join(root, "public/data/countries-outline.geojson");
const simpleOut = join(root, "public/data/countries-simple.geojson");

const raw = JSON.parse(readFileSync(input, "utf8"));

const simplified = simplify(raw, { tolerance: 0.04, highQuality: false });
writeFileSync(simpleOut, JSON.stringify(simplified));

const lineFeatures = [];
for (const feature of simplified.features) {
  try {
    const line = polygonToLine(feature);
    if (line.type === "FeatureCollection") {
      lineFeatures.push(...line.features);
    } else {
      lineFeatures.push(line);
    }
  } catch (e) {
    console.warn("skip", feature.properties?.ADMIN, e.message);
  }
}

writeFileSync(
  outlineOut,
  JSON.stringify({ type: "FeatureCollection", features: lineFeatures }),
);

console.log("Wrote", simpleOut, "and", outlineOut, `(${lineFeatures.length} lines)`);
