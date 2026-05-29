import type { Viewer, GeoJsonDataSource } from "cesium";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { configureStablePolygons } from "@/components/cesium/geoJsonLayer";

type CesiumModule = typeof import("cesium");

/** Full polygons — used for click detection (Turf), not rendered as filled meshes */
const COUNTRIES_GEOJSON_URL = "/data/countries.geojson";

/** Border lines only — avoids Cesium polygon tessellation crash on load */
const COUNTRIES_OUTLINE_URL = "/data/countries-outline.geojson";

const STATE_LINES_GEOJSON_URL =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_1_states_provinces_lines.geojson";

export type BorderLayers = {
  countries: GeoJsonDataSource;
  states: GeoJsonDataSource;
  countryFeatures: FeatureCollection<Polygon | MultiPolygon>;
};

function setSkyVisible(scene: Viewer["scene"], visible: boolean): void {
  if (scene.skyBox) {
    scene.skyBox.show = visible;
  }
  if (scene.sun) {
    scene.sun.show = visible;
  }
  if (scene.moon) {
    scene.moon.show = visible;
  }
  if (scene.skyAtmosphere) {
    scene.skyAtmosphere.show = visible;
  }
}

export async function loadBorderLayers(
  Cesium: CesiumModule,
  viewer: Viewer,
): Promise<BorderLayers> {
  const countriesResponse = await fetch(COUNTRIES_GEOJSON_URL);
  if (!countriesResponse.ok) {
    throw new Error(
      `Failed to load countries GeoJSON (${countriesResponse.status})`,
    );
  }
  const countryFeatures = (await countriesResponse.json()) as FeatureCollection<
    Polygon | MultiPolygon
  >;

  const [countries, states] = await Promise.all([
    Cesium.GeoJsonDataSource.load(COUNTRIES_OUTLINE_URL, {
      stroke: Cesium.Color.fromCssColorString("#3d4f61"),
      strokeWidth: 1.25,
    }),
    Cesium.GeoJsonDataSource.load(STATE_LINES_GEOJSON_URL, {
      stroke: Cesium.Color.fromCssColorString("#2a3544"),
      strokeWidth: 0.75,
    }),
  ]);

  configureStablePolygons(Cesium, countries);
  configureStablePolygons(Cesium, states);

  await viewer.dataSources.add(states);
  await viewer.dataSources.add(countries);

  return { countries, states, countryFeatures };
}

export async function applyViewMode(
  Cesium: CesiumModule,
  viewer: Viewer,
  mode: "cinematic" | "gis",
  borders: BorderLayers,
): Promise<void> {
  const { scene, imageryLayers } = viewer;
  const globe = scene.globe;

  imageryLayers.removeAll();

  if (mode === "cinematic") {
    viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();

    scene.backgroundColor = Cesium.Color.BLACK;
    setSkyVisible(scene, false);
    scene.fog.enabled = false;

    globe.baseColor = Cesium.Color.fromCssColorString("#0d1117");
    globe.enableLighting = false;
    globe.showGroundAtmosphere = false;

    borders.countries.show = true;
    borders.states.show = true;
    return;
  }

  const token = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN;
  if (token) {
    Cesium.Ion.defaultAccessToken = token;
    try {
      viewer.terrainProvider = await Cesium.CesiumTerrainProvider.fromIonAssetId(
        1,
      );
      imageryLayers.addImageryProvider(
        await Cesium.IonImageryProvider.fromAssetId(2),
      );
    } catch {
      viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();
    }
  } else {
    viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();
  }

  scene.backgroundColor = Cesium.Color.BLACK;
  setSkyVisible(scene, true);
  scene.fog.enabled = true;

  globe.enableLighting = true;
  globe.showGroundAtmosphere = true;

  borders.countries.show = true;
  borders.states.show = true;
}
