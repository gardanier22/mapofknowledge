// Builds the map files and the place list from Natural Earth data.
// Run with: npm run build:map
//
// Outputs:
//   public/maps/world.topo.json      world map shapes (one per country/territory)
//   public/maps/us-states.topo.json  US state shapes
//   prisma/data/places.json          every place, used by the database seed

import fs from "node:fs/promises";
import path from "node:path";
import mapshaper from "mapshaper";

const RAW_DIR = "data/raw";
const SOURCE_URL =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson";
const FILES = {
  mapUnits: "ne_50m_admin_0_map_units.geojson",
  countries: "ne_50m_admin_0_countries.geojson",
  states: "ne_50m_admin_1_states_provinces.geojson",
};

// Places where Natural Earth's classification is overridden.
const TYPE_OVERRIDES = { PSE: "COUNTRY", KAS: "TERRITORY" };

// Friendlier display names than Natural Earth's formal ones.
const NAME_OVERRIDES = {
  BRN: "Brunei",
  CPV: "Cape Verde",
  FLK: "Falkland Islands",
  FRO: "Faroe Islands",
  HMD: "Heard Island and McDonald Islands",
  KOR: "South Korea",
  LAO: "Laos",
  PRK: "North Korea",
  RUS: "Russia",
  SWZ: "Eswatini",
};

async function download(file) {
  const dest = path.join(RAW_DIR, file);
  try {
    await fs.access(dest);
  } catch {
    console.log(`Downloading ${file}...`);
    const res = await fetch(`${SOURCE_URL}/${file}`);
    if (!res.ok) throw new Error(`Download failed for ${file}: ${res.status}`);
    await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
  }
  return JSON.parse(await fs.readFile(dest, "utf8"));
}

// ISO alpha-3 where it exists; Natural Earth's own code for the few
// places without one (Kosovo, Somaliland, N. Cyprus, Siachen Glacier).
function placeCode(p) {
  return p.ISO_A3_EH && p.ISO_A3_EH !== "-99" ? p.ISO_A3_EH : p.ADM0_A3;
}

// Natural Earth puts small ocean islands in "Seven seas"; use their UN region.
function continentOf(p) {
  if (p.CONTINENT !== "Seven seas (open ocean)") return p.CONTINENT;
  return p.REGION_UN === "Americas" ? "South America" : p.REGION_UN;
}

async function toTopoJson(geojson, layerName, simplify) {
  const out = await mapshaper.applyCommands(
    `-i input.json name=${layerName} ` +
      `-dissolve code copy-fields=name ` +
      `-simplify ${simplify} keep-shapes ` +
      `-o output.json format=topojson quantization=100000`,
    { "input.json": geojson },
  );
  return out["output.json"];
}

async function main() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.mkdir("public/maps", { recursive: true });
  await fs.mkdir("prisma/data", { recursive: true });

  const mapUnits = await download(FILES.mapUnits);
  const countries = await download(FILES.countries);
  const states = await download(FILES.states);

  // Names: prefer the map unit that IS the place, then the countries file.
  const countryNames = new Map();
  for (const f of countries.features) {
    const p = f.properties;
    const code = placeCode(p);
    if (!countryNames.has(code) || p.ADM0_A3 === code) countryNames.set(code, p.NAME_LONG);
  }

  // Group map-unit features by place code. Several units can share a
  // code (England, Scotland, Wales, N. Ireland -> GBR); they get merged.
  const groups = new Map();
  for (const f of mapUnits.features) {
    const code = placeCode(f.properties);
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code).push(f.properties);
  }

  // Sovereign name -> code, taken from each sovereign's home part
  // (e.g. "France" -> FRA, not French Guiana, which is also ADMIN "France").
  const sovereignCodes = new Map();
  for (const [code, members] of groups) {
    const home = members.find((p) => p.HOMEPART === 1 && p.ADMIN === p.SOVEREIGNT);
    if (home) sovereignCodes.set(home.SOVEREIGNT, code);
  }

  const places = [];
  for (const [code, members] of groups) {
    const main = members.find((p) => p.HOMEPART === 1) ?? members.find((p) => p.GU_A3 === code) ?? members[0];
    const name =
      NAME_OVERRIDES[code] ??
      members.find((p) => p.GU_A3 === code)?.NAME_LONG ??
      (members.length === 1 ? main.NAME_LONG : countryNames.get(code)) ??
      main.ADMIN;
    // A territory belongs to a sovereign state other than itself.
    const sovereign = sovereignCodes.get(main.SOVEREIGNT);
    const type = TYPE_OVERRIDES[code] ?? (sovereign && sovereign !== code ? "TERRITORY" : "COUNTRY");
    places.push({
      code,
      name,
      type,
      parentCode: null,
      sovereignCode: type === "TERRITORY" && sovereign !== code ? sovereign ?? null : null,
      continent: continentOf(main),
      region: main.REGION_UN,
      subregion: main.SUBREGION,
    });
  }

  const usStates = states.features.filter((f) => f.properties.adm0_a3 === "USA");
  for (const f of usStates) {
    places.push({
      code: f.properties.iso_3166_2,
      name: f.properties.name,
      type: "SUBDIVISION",
      parentCode: "USA",
      sovereignCode: null,
      continent: "North America",
      region: "Americas",
      subregion: "Northern America",
    });
  }

  // Slim the shapes down to just the properties the map needs.
  const nameByCode = new Map(places.map((p) => [p.code, p.name]));
  const slim = (features, codeOf) => ({
    type: "FeatureCollection",
    features: features.map((f) => {
      const code = codeOf(f.properties);
      return { type: "Feature", geometry: f.geometry, properties: { code, name: nameByCode.get(code) } };
    }),
  });

  const worldTopo = await toTopoJson(slim(mapUnits.features, placeCode), "places", "15%");
  const statesTopo = await toTopoJson(slim(usStates, (p) => p.iso_3166_2), "states", "40%");

  places.sort((a, b) => a.code.localeCompare(b.code));
  await fs.writeFile("public/maps/world.topo.json", worldTopo);
  await fs.writeFile("public/maps/us-states.topo.json", statesTopo);
  await fs.writeFile("prisma/data/places.json", JSON.stringify(places, null, 2) + "\n");

  const count = (t) => places.filter((p) => p.type === t).length;
  console.log(
    `Built ${places.length} places: ${count("COUNTRY")} countries, ` +
      `${count("TERRITORY")} territories, ${count("SUBDIVISION")} US states/DC`,
  );
  console.log(`world.topo.json: ${(worldTopo.length / 1024).toFixed(0)} KB`);
  console.log(`us-states.topo.json: ${(statesTopo.length / 1024).toFixed(0)} KB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
