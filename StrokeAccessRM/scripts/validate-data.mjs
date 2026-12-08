import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(import.meta.dirname, '..');

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function read(relativePath) {
  const fullPath = path.join(root, relativePath);
  assert(fs.existsSync(fullPath), `Missing file: ${relativePath}`);
  return fs.readFileSync(fullPath, 'utf8');
}

function parseDataFile(relativePath, variableName) {
  const text = read(relativePath).trim();
  const prefix = `window.${variableName}=`;
  assert(text.startsWith(prefix), `${relativePath} must start with ${prefix}`);
  assert(text.endsWith(';'), `${relativePath} must end with a semicolon`);

  const jsonText = text.slice(prefix.length, -1);
  let data;
  try {
    data = JSON.parse(jsonText);
  } catch (error) {
    fail(`${relativePath} contains invalid JSON: ${error.message}`);
    return { type: null, features: [] };
  }

  assert(data.type === 'FeatureCollection', `${relativePath} must be a GeoJSON FeatureCollection`);
  assert(Array.isArray(data.features), `${relativePath} must contain a features array`);
  return data;
}

// data/censo2024.js is not GeoJSON: it holds one plain object with the 2024 Census counts
function parseObjectFile(relativePath, variableName) {
  const text = read(relativePath).trim();
  const prefix = `window.${variableName}=`;
  assert(text.startsWith(prefix), `${relativePath} must start with ${prefix}`);
  assert(text.endsWith(';'), `${relativePath} must end with a semicolon`);
  try {
    return JSON.parse(text.slice(prefix.length, -1));
  } catch (error) {
    fail(`${relativePath} contains invalid JSON: ${error.message}`);
    return null;
  }
}

function validateProperties(data, requiredKeys, label) {
  for (const [index, feature] of data.features.entries()) {
    assert(feature?.type === 'Feature', `${label} feature ${index} is not a GeoJSON Feature`);
    assert(feature?.geometry, `${label} feature ${index} has no geometry`);
    assert(feature?.properties, `${label} feature ${index} has no properties`);
    for (const key of requiredKeys) {
      assert(Object.hasOwn(feature.properties, key), `${label} feature ${index} is missing property ${key}`);
    }
  }
}

const index = read('index.html');
for (const asset of [
  'lib/leaflet.css',
  'lib/MarkerCluster.css',
  'lib/MarkerCluster.Default.css',
  'lib/leaflet.js',
  'lib/leaflet.markercluster.js',
  'data/comunas.js',
  'data/resultados.js',
  'data/isocronas.js',
  'data/hospitales.js',
  'data/censo2024.js',
  'img/logo-diinf.png',
  'lib/fonts/atkinson-next-400.woff2',
  'lib/fonts/atkinson-next-400-italic.woff2',
  'lib/fonts/atkinson-next-700.woff2',
  'lib/fonts/atkinson-next-800.woff2',
]) {
  assert(index.includes(asset), `index.html does not reference ${asset}`);
  assert(fs.existsSync(path.join(root, asset)), `Referenced asset does not exist: ${asset}`);
}

const zones = parseDataFile('data/resultados.js', 'DATA_RESULTADOS');
const municipalities = parseDataFile('data/comunas.js', 'DATA_COMUNAS');
const isochrones = parseDataFile('data/isocronas.js', 'DATA_ISOCRONAS');
const facilities = parseDataFile('data/hospitales.js', 'DATA_HOSPITALES');

assert(zones.features.length === 2371, `Expected 2,371 census zones, found ${zones.features.length}`);
assert(municipalities.features.length === 52, `Expected 52 municipalities, found ${municipalities.features.length}`);
assert(isochrones.features.length === 3, `Expected 3 isochrones, found ${isochrones.features.length}`);
assert(facilities.features.length === 119, `Expected 119 facilities, found ${facilities.features.length}`);

validateProperties(zones, [
  'geocodigo', 'nom_comuna', 'codigo_com', 'P_AB', 'P_DB_Diabe', 'P_HT',
  'FonasaAoB', 'Diabetes', 'Hipertensi', 'POB_30_MAS', 'POB_60_MAS',
  'TASA_ADULT', 'minutos_vi', 'cluster',
], 'Census zone');

validateProperties(municipalities, ['NOM_COMUNA', 'CUT', 'NOM_PROVIN'], 'Municipality');
validateProperties(isochrones, ['contour'], 'Isochrone');
validateProperties(facilities, ['nombre', 'tipo', 'comuna', 'acv'], 'Facility');
for (const [index, feature] of facilities.features.entries()) {
  // las 21 de la base GRD traen sus egresos; las demás con ACV vienen de StrokeAccessCL y no los tienen
  if (Boolean(feature.properties.acv) && Object.hasOwn(feature.properties, 'fprom')) {
    for (const key of ['f2019', 'f2020', 'f2021', 'fprom']) {
      assert(Object.hasOwn(feature.properties, key), `Stroke facility feature ${index} is missing property ${key}`);
    }
  }
}

const contours = [...new Set(isochrones.features.map((feature) => Number(feature.properties.contour)))].sort((a, b) => a - b);
assert(JSON.stringify(contours) === JSON.stringify([30, 45, 60]), `Unexpected isochrone intervals: ${contours.join(', ')}`);

const facilityTypes = new Set(facilities.features.map((feature) => feature.properties.tipo));
for (const expectedType of ['Hospital', 'Clínica', 'Instituto']) {
  assert(facilityTypes.has(expectedType), `Missing facility type: ${expectedType}`);
}

const strokeHospitals = facilities.features.filter((feature) => Boolean(feature.properties.acv)).length;
assert(strokeHospitals === 40, `Expected 40 stroke facilities, found ${strokeHospitals}`);
const grdHospitals = facilities.features.filter((feature) => Boolean(feature.properties.acv) && Object.hasOwn(feature.properties, 'fprom')).length;
assert(grdHospitals === 21, `Expected 21 stroke facilities with GRD discharges, found ${grdHospitals}`);

// 2024 Census by travel time: per and p60 are people and people aged 60+ in census blocks,
// c and a the same within 30, 45 and 60 minutes (cumulative), pob the inhabitants
const census = parseObjectFile('data/censo2024.js', 'DATA_CENSO2024');
let censusZones = 0;
if (census) {
  assert(JSON.stringify(census.bandas) === JSON.stringify([30, 45, 60]), `Unexpected census bands: ${census.bandas}`);
  const checkRecord = (record, label) => {
    for (const key of ['pob', 'per', 'p60']) {
      assert(Number.isInteger(record?.[key]) && record[key] >= 0, `${label}: ${key} must be a non-negative integer`);
    }
    assert(record.per <= record.pob, `${label}: people in census blocks exceed the inhabitants`);
    assert(record.p60 <= record.per, `${label}: people aged 60+ exceed the people in census blocks`);
    for (const [values, total, name] of [[record.c, record.per, 'c'], [record.a, record.p60, 'a']]) {
      assert(Array.isArray(values) && values.length === 3, `${label}: ${name} must have 3 values`);
      for (let i = 0; i < census.bandas.length; i += 1) {
        assert(Number.isInteger(values[i]) && values[i] >= 0 && values[i] <= total, `${label}: ${name}[${i}] must be between 0 and its total`);
        if (i) assert(values[i] >= values[i - 1], `${label}: ${name} must not decrease from one band to the next`);
      }
    }
  };
  checkRecord(census.rm, 'Census RM');
  const cuts = new Set(municipalities.features.map((feature) => String(feature.properties.CUT)));
  const keys = Object.keys(census.comunas ?? {});
  assert(keys.length === 52 && keys.every((key) => cuts.has(key)), 'data/censo2024.js must hold the 52 municipalities of data/comunas.js');
  for (const key of keys) checkRecord(census.comunas[key], `Census municipality ${key}`);
  for (const field of ['pob', 'per', 'p60']) {
    const sum = keys.reduce((total, key) => total + census.comunas[key][field], 0);
    assert(sum === census.rm[field], `Census RM ${field} (${census.rm[field]}) is not the sum of the municipalities (${sum})`);
  }
  // c and a are rounded per municipality, so their sum may differ from the RM total by rounding only
  for (const field of ['c', 'a']) {
    for (let i = 0; i < census.bandas.length; i += 1) {
      const sum = keys.reduce((total, key) => total + census.comunas[key][field][i], 0);
      assert(Math.abs(sum - census.rm[field][i]) <= keys.length, `Census RM ${field}[${i}] differs from the municipality sum by more than rounding`);
    }
  }
  const geocodes = new Set(zones.features.map((feature) => feature.properties.geocodigo));
  const zoneKeys = Object.keys(census.zonas ?? {});
  censusZones = zoneKeys.length;
  for (const key of zoneKeys) {
    const [people, older] = census.zonas[key];
    assert(geocodes.has(key), `Census zone ${key} does not exist in data/resultados.js`);
    assert(Number.isInteger(people) && Number.isInteger(older) && people >= 1 && older >= 0 && older <= people, `Census zone ${key} has invalid counts`);
  }
}

if (process.exitCode) {
  console.error('Validation failed.');
  process.exit(process.exitCode);
}

console.log('Validation passed:');
console.log(`- ${zones.features.length.toLocaleString('en-US')} census zones`);
console.log(`- ${municipalities.features.length} municipalities`);
console.log(`- ${isochrones.features.length} isochrone intervals`);
console.log(`- ${facilities.features.length} healthcare facilities`);
console.log(`- ${strokeHospitals} facilities with stroke care (21 with GRD discharges)`);
if (census) {
  console.log(`- 2024 Census: ${census.rm.per.toLocaleString('en-US')} of ${census.rm.pob.toLocaleString('en-US')} inhabitants in census blocks, 52 municipalities, ${censusZones.toLocaleString('en-US')} census zones with people`);
}
