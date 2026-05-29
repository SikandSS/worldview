import simplify from "@turf/simplify";
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from "geojson";

export function simplifyCountryFeature(
  feature: Feature<Polygon | MultiPolygon>,
  tolerance = 0.06,
): Feature<Polygon | MultiPolygon> {
  return simplify(feature, {
    tolerance,
    highQuality: false,
  }) as Feature<Polygon | MultiPolygon>;
}
