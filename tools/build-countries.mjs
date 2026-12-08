// Builds tools/data/countries.json from the open "world-countries" dataset
// (mledoze/countries, ODbL 1.0), plus hand-checked corrections listed below.
//
//   npm install            (installs the dataset as a dev dependency)
//   node tools/build-countries.mjs [path/to/countries.json]
//
// The generated file is committed, so the checker never needs the network.

import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const src = process.argv[2] || require.resolve('world-countries/countries.json');
const raw = JSON.parse(readFileSync(src, 'utf8'));

// Sovereign states: UN members, the two UN observer states, plus Kosovo and Taiwan.
const EXTRA = new Set(['VAT', 'PSE', 'UNK', 'TWN']);
const keep = raw.filter((c) => c.unMember || EXTRA.has(c.cca3));
const codes = new Set(keep.map((c) => c.cca3));

// Display names used on tiles, and other names a tile might use.
const NAME = {
  TUR: 'Turkey', CIV: 'Ivory Coast', COD: 'DR Congo', COG: 'Republic of the Congo',
  CZE: 'Czechia', UNK: 'Kosovo', STP: 'São Tomé and Príncipe', VAT: 'Vatican City',
  FSM: 'Micronesia', MMR: 'Myanmar', SWZ: 'Eswatini', CPV: 'Cape Verde', TLS: 'Timor-Leste',
  MKD: 'North Macedonia', GBR: 'United Kingdom', USA: 'United States',
};
const ALIASES = {
  TUR: ['Türkiye'], CIV: ["Côte d'Ivoire"], COD: ['Congo', 'Democratic Republic of the Congo', 'Zaire'],
  COG: ['Congo', 'Congo-Brazzaville'], CZE: ['Czech Republic'], MMR: ['Burma'], SWZ: ['Swaziland'],
  CPV: ['Cabo Verde'], TLS: ['East Timor'], MKD: ['Macedonia'], GBR: ['UK', 'Britain', 'Great Britain'],
  USA: ['USA', 'America'], NLD: ['Holland'], VAT: ['Vatican', 'Holy See'], LKA: ['Ceylon'],
  THA: ['Siam'], IRN: ['Persia'], BHS: ['The Bahamas'], GMB: ['The Gambia'], KOR: ['Korea'],
  PRK: ['Korea'], FSM: ['Federated States of Micronesia'], STP: ['São Tomé', 'Sao Tome'],
  SMR: ['San Marino'], DOM: ['Dominican Republic'], ARE: ['UAE'],
};

// Capital cities as a tile would show them. `alt` lists second or disputed capitals:
// capital-based categories treat those as ambiguous and refuse to use them.
const CAPITAL = {
  MNG: { name: 'Ulaanbaatar', aliases: ['Ulan Bator'] },
  ISL: { name: 'Reykjavík', aliases: ['Reykjavik'] },
  USA: { name: 'Washington', aliases: ['Washington, D.C.', 'Washington D.C.'] },
  SMR: { name: 'San Marino', aliases: ['City of San Marino'] },
  BOL: { name: 'Sucre', alt: ['La Paz'] },
  ZAF: { name: 'Pretoria', alt: ['Cape Town', 'Bloemfontein'] },
  SWZ: { name: 'Mbabane', alt: ['Lobamba'] },
  LKA: { name: 'Sri Jayawardenepura Kotte', alt: ['Colombo'] },
  BEN: { name: 'Porto-Novo', alt: ['Cotonou'] },
  CIV: { name: 'Yamoussoukro', alt: ['Abidjan'] },
  NLD: { name: 'Amsterdam', alt: ['The Hague'] },
  TZA: { name: 'Dodoma', alt: ['Dar es Salaam'] },
  BDI: { name: 'Gitega', alt: ['Bujumbura'] },
  MYS: { name: 'Kuala Lumpur', alt: ['Putrajaya'] },
  ISR: { name: 'Jerusalem', alt: ['Tel Aviv'], disputed: true },
  PSE: { name: 'Ramallah', alt: ['East Jerusalem'], disputed: true },
  KIR: { name: 'South Tarawa', aliases: ['Tarawa'] },
  NRU: { name: 'Yaren', disputed: true },
  MNE: { name: 'Podgorica', alt: ['Cetinje'] },
  CHL: { name: 'Santiago', alt: ['Valparaíso'] },
  IDN: { name: 'Jakarta', alt: ['Nusantara'] },
  MDV: { name: 'Malé', aliases: ['Male'] },
  TGO: { name: 'Lomé', aliases: ['Lome'] },
  PRY: { name: 'Asunción', aliases: ['Asuncion'] },
  COL: { name: 'Bogotá', aliases: ['Bogota'] },
  MDA: { name: 'Chișinău', aliases: ['Chisinau'] },
  STP: { name: 'São Tomé', aliases: ['Sao Tome'] },
  // Yemen's recognised government sits in Aden; Equatorial Guinea is moving to Ciudad de la Paz.
  YEM: { name: "Sana'a", aliases: ['Sanaa'], alt: ['Aden'], disputed: true },
  GNQ: { name: 'Malabo', alt: ['Ciudad de la Paz'], disputed: true },
  GRD: { name: "St George's", aliases: ["Saint George's"] },
  ATG: { name: "St John's", aliases: ["Saint John's"] },
  TTO: { name: 'Port of Spain', aliases: ['Port-of-Spain'] },
  KWT: { name: 'Kuwait City' },
  UKR: { name: 'Kyiv', aliases: ['Kiev'] },
  KAZ: { name: 'Astana' },
  CYP: { name: 'Nicosia', disputed: false },
};

// Land borders between sovereign states. The dataset lists borders with
// territories (French Guiana, Gibraltar...) separately; these fold them in.
const ADD_BORDERS = [
  ['FRA', 'BRA', 'via French Guiana'],
  ['FRA', 'SUR', 'via French Guiana'],
  ['FRA', 'NLD', 'on Saint Martin'],
  ['ESP', 'GBR', 'via Gibraltar'],
  ['CYP', 'GBR', 'via Akrotiri and Dhekelia'],
  ['CAN', 'DNK', 'on Hans Island, since 2022'],
];

// Borders the dataset lists that are not land borders.
const REMOVE_BORDERS = [['LKA', 'IND', 'separated by the Palk Strait']];

// Landlocked status the checker treats as arguable (Caspian Sea coasts).
const LANDLOCKED_ARGUABLE = ['AZE', 'KAZ', 'TKM'];

const out = {};
for (const c of keep) {
  const iso = c.cca3;
  const cap = CAPITAL[iso] || { name: (c.capital || [])[0] };
  out[iso] = {
    iso,
    name: NAME[iso] || c.name.common,
    aliases: [...new Set([...(ALIASES[iso] || []), ...(NAME[iso] && NAME[iso] !== c.name.common ? [c.name.common] : [])])],
    capital: cap.name,
    capitalAliases: cap.aliases || [],
    capitalAlt: cap.alt || [],
    capitalDisputed: Boolean(cap.disputed),
    landlocked: Boolean(c.landlocked),
    landlockedArguable: LANDLOCKED_ARGUABLE.includes(iso),
    region: c.region,
    subregion: c.subregion,
    neighbours: (c.borders || []).filter((b) => codes.has(b)),
    partiallyRecognised: ['UNK', 'TWN', 'PSE'].includes(iso),
  };
}
for (const [a, b] of ADD_BORDERS) {
  if (!out[a].neighbours.includes(b)) out[a].neighbours.push(b);
  if (!out[b].neighbours.includes(a)) out[b].neighbours.push(a);
}
for (const [a, b] of REMOVE_BORDERS) {
  out[a].neighbours = out[a].neighbours.filter((x) => x !== b);
  out[b].neighbours = out[b].neighbours.filter((x) => x !== a);
}
for (const c of Object.values(out)) c.neighbours.sort();

const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(new URL('./data/countries.json', import.meta.url), JSON.stringify(sorted, null, 1) + '\n');
console.log(`Wrote ${Object.keys(sorted).length} countries.`);
