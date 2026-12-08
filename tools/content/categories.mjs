// The category bank. Every puzzle group points at one of these.
//
// kind 'country'  computed from tools/data/countries.json: test(country, tile)
// kind 'capital'  computed for tiles that are capital cities: test(country, tile)
// kind 'set'      explicit lists. `members` fit; `maybe` are arguable (never used
//                 alongside this category); `no` are reviewed non-members with a reason.
//                 `types` names the kinds of tile the checker must ask about.
// kind 'fn'       computed from the tile text itself.
//
// `level` is the usual difficulty (1 sea .. 4 mountain) and feeds the weekly ramp.
// Facts were checked against the country dataset and standard references; where a
// fact is commonly disputed the tile goes in `maybe`/`maybeIso` so it is never used.

const inList = (...isos) => (c) => isos.includes(c.iso);
const borders = (iso) => (c) => c.neighbours.includes(iso);
const letters = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z]/g, '').length;
const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const tileIn = (list) => (_c, tile) => list.includes(tile);

const NAMES = {
  FRA: 'France', BRA: 'Brazil', CHN: 'China', RUS: 'Russia', DEU: 'Germany', AUT: 'Austria',
  CHE: 'Switzerland', TUR: 'Turkey', IRN: 'Iran', SAU: 'Saudi Arabia', ZAF: 'South Africa',
  ARG: 'Argentina', THA: 'Thailand', IND: 'India', KAZ: 'Kazakhstan', AFG: 'Afghanistan',
  POL: 'Poland', ITA: 'Italy', HUN: 'Hungary', PER: 'Peru', ETH: 'Ethiopia', NER: 'Niger',
  COD: 'DR Congo', ESP: 'Spain', BOL: 'Bolivia', COL: 'Colombia', SDN: 'Sudan', TZA: 'Tanzania',
  ZMB: 'Zambia', MOZ: 'Mozambique', MLI: 'Mali', SRB: 'Serbia', UKR: 'Ukraine', MNG: 'Mongolia',
  PAK: 'Pakistan', IRQ: 'Iraq', VNM: 'Vietnam', CMR: 'Cameroon', NGA: 'Nigeria', KEN: 'Kenya',
  UGA: 'Uganda', ROU: 'Romania', BLR: 'Belarus', MMR: 'Myanmar', DZA: 'Algeria', LBY: 'Libya',
  CHL: 'Chile', VEN: 'Venezuela', GRC: 'Greece', BGR: 'Bulgaria', CZE: 'Czechia', SVK: 'Slovakia',
  NAM: 'Namibia', AGO: 'Angola', TCD: 'Chad', LAO: 'Laos', EGY: 'Egypt',
  GEO: 'Georgia', ARM: 'Armenia', AZE: 'Azerbaijan', SYR: 'Syria', JOR: 'Jordan', SVN: 'Slovenia', HRV: 'Croatia',
  MNE: 'Montenegro', MKD: 'North Macedonia', ALB: 'Albania', LTU: 'Lithuania', LVA: 'Latvia', BEL: 'Belgium',
  CIV: 'Ivory Coast', GIN: 'Guinea', SEN: 'Senegal', BFA: 'Burkina Faso', BEN: 'Benin',
  CAF: 'the Central African Republic', COG: 'the Republic of the Congo', SSD: 'South Sudan', RWA: 'Rwanda',
  ZWE: 'Zimbabwe', BWA: 'Botswana', GTM: 'Guatemala', UZB: 'Uzbekistan', TKM: 'Turkmenistan', TJK: 'Tajikistan',
  KGZ: 'Kyrgyzstan',
};
const EASIER = ['BEL', 'LTU', 'LVA', 'HRV', 'SVN'];
// Borders that exist only through an overseas territory or a tiny 2022 treaty change
// are treated as arguable.
const ARGUABLE_BORDERS = {
  ESP: ['GBR'], GBR: ['ESP', 'CYP'], CYP: ['GBR'], CAN: ['DNK'], DNK: ['CAN'],
  // France and the Netherlands meet only on Saint Martin, in the Caribbean.
  FRA: ['NLD'], NLD: ['FRA'],
  // Serbia does not recognise Kosovo's border.
  SRB: ['UNK'],
};
const borderCats = Object.entries(NAMES).map(([iso, name]) => ({
  id: `border-${iso.toLowerCase()}`,
  title: `Share a land border with ${name}`,
  kind: 'country',
  level: ['FRA', 'TUR', 'IRN', 'KAZ', 'AFG', 'HUN', 'ETH', 'NER', 'COD', 'SAU', 'MLI', 'SRB', 'TZA', 'MOZ', 'ZMB', 'CMR', 'NGA', 'LBY', 'DZA', 'BLR', 'MMR', 'UGA', 'TCD', 'IRQ'].includes(iso) || (Object.keys(NAMES).indexOf(iso) >= Object.keys(NAMES).indexOf('GEO') && !EASIER.includes(iso)) ? 3 : 2,
  test: borders(iso),
  maybeIso: ARGUABLE_BORDERS[iso] || [],
  types: ['territory', 'uk-nation'],
  no: {},
}));

export default [
  /* ===================== Countries (computed) ===================== */
  {
    id: 'landlocked', title: 'Landlocked countries', kind: 'country', level: 1,
    test: (c) => c.landlocked,
    maybeIso: ['AZE', 'KAZ', 'TKM'], // Caspian coastlines: arguable
    types: ['territory', 'uk-nation'],
    no: { Wales: 'has a coast', Scotland: 'has a coast', England: 'has a coast' },
  },
  {
    id: 'one-neighbour', title: 'Only one land neighbour', kind: 'country', level: 3,
    test: (c) => c.neighbours.length === 1,
    // Denmark and Canada have bordered each other on Hans Island since 2022;
    // the UK also borders Spain (Gibraltar) and Cyprus (Akrotiri and Dhekelia).
    maybeIso: ['DNK', 'CAN', 'GBR', 'ESP', 'CYP'],
    types: ['territory', 'uk-nation'],
    no: {},
  },
  ...borderCats,
  {
    id: 'caspian', title: 'Countries on the Caspian Sea', kind: 'country', level: 2,
    test: inList('RUS', 'KAZ', 'TKM', 'IRN', 'AZE'),
  },
  {
    id: 'black-sea', title: 'Countries on the Black Sea', kind: 'country', level: 2,
    test: inList('TUR', 'BGR', 'ROU', 'UKR', 'RUS', 'GEO'),
  },
  {
    id: 'baltic-coast', title: 'Countries on the Baltic Sea', kind: 'country', level: 2,
    test: inList('SWE', 'FIN', 'RUS', 'EST', 'LVA', 'LTU', 'POL', 'DEU', 'DNK'),
  },
  {
    id: 'adriatic', title: 'Countries on the Adriatic', kind: 'country', level: 3,
    test: inList('ITA', 'SVN', 'HRV', 'BIH', 'MNE', 'ALB'),
  },
  {
    id: 'mediterranean', title: 'Countries on the Mediterranean', kind: 'country', level: 1,
    test: inList('ESP', 'FRA', 'MCO', 'ITA', 'MLT', 'SVN', 'HRV', 'BIH', 'MNE', 'ALB', 'GRC', 'TUR', 'CYP', 'SYR', 'LBN', 'ISR', 'EGY', 'LBY', 'TUN', 'DZA', 'MAR'),
    maybeIso: ['PSE', 'GBR'],
  },
  {
    id: 'equator', title: 'Crossed by the Equator', kind: 'country', level: 3,
    test: inList('ECU', 'COL', 'BRA', 'STP', 'GAB', 'COG', 'COD', 'UGA', 'KEN', 'SOM', 'MDV', 'IDN', 'KIR'),
    maybeIso: ['MDV'], // crosses only Maldivian waters
  },
  {
    id: 'prime-meridian', title: 'Crossed by the Prime Meridian', kind: 'country', level: 3,
    test: inList('GBR', 'FRA', 'ESP', 'DZA', 'MLI', 'BFA', 'TGO', 'GHA'),
    types: ['uk-nation'],
    members: ['England'],
    no: { Wales: 'west of Greenwich', Scotland: 'west of Greenwich' },
  },
  {
    id: 'capricorn', title: 'Crossed by the Tropic of Capricorn', kind: 'country', level: 3,
    test: inList('CHL', 'ARG', 'PRY', 'BRA', 'NAM', 'BWA', 'ZAF', 'MOZ', 'MDG', 'AUS'),
    maybeIso: ['TON'],
  },
  {
    id: 'arctic-circle', title: 'Reach inside the Arctic Circle', kind: 'country', level: 3,
    test: inList('USA', 'CAN', 'DNK', 'ISL', 'NOR', 'SWE', 'FIN', 'RUS'),
    maybeIso: ['DNK'], // only through Greenland
    types: ['territory'],
    members: ['Greenland', 'Svalbard'],
    no: { 'Faroe Islands': 'south of the Arctic Circle' },
  },
  {
    id: 'danube-countries', title: 'The Danube flows through or along them', kind: 'country', level: 3,
    test: inList('DEU', 'AUT', 'SVK', 'HUN', 'HRV', 'SRB', 'ROU', 'BGR', 'MDA', 'UKR'),
  },
  {
    id: 'rhine-countries', title: 'The Rhine flows through or along them', kind: 'country', level: 3,
    test: inList('CHE', 'LIE', 'AUT', 'DEU', 'FRA', 'NLD'),
    maybeIso: ['ITA', 'LUX', 'BEL'], // in the basin only
  },
  {
    id: 'mekong-countries', title: 'The Mekong flows through or along them', kind: 'country', level: 3,
    test: inList('CHN', 'MMR', 'LAO', 'THA', 'KHM', 'VNM'),
  },
  {
    id: 'horn-of-africa', title: 'The Horn of Africa', kind: 'country', level: 2,
    test: inList('SOM', 'ETH', 'ERI', 'DJI'),
    maybeIso: ['SDN', 'KEN'],
  },
  {
    id: 'central-america', title: 'Central American countries', kind: 'country', level: 1,
    test: inList('BLZ', 'GTM', 'HND', 'SLV', 'NIC', 'CRI', 'PAN'),
    maybeIso: ['MEX'], // the UN's grouping includes Mexico
  },
  {
    id: 'gulf-states', title: 'Gulf Cooperation Council members', kind: 'country', level: 2,
    test: inList('SAU', 'KWT', 'BHR', 'QAT', 'ARE', 'OMN'),
    maybeIso: ['IRQ', 'YEM'],
  },
  {
    id: 'nordic', title: 'Nordic countries', kind: 'country', level: 1,
    test: inList('DNK', 'FIN', 'ISL', 'NOR', 'SWE'),
    types: ['territory'],
    maybe: ['Greenland', 'Faroe Islands', 'Åland'],
  },
  {
    id: 'stans', title: 'Central Asian "-stans"', kind: 'country', level: 1,
    test: inList('KAZ', 'KGZ', 'TJK', 'TKM', 'UZB'),
    maybeIso: ['AFG', 'PAK'],
  },
  {
    id: 'union-jack', title: 'The Union Jack is on their flag', kind: 'country', level: 3,
    test: inList('AUS', 'NZL', 'FJI', 'TUV', 'GBR'),
    types: ['territory', 'us-state', 'au-state', 'province', 'uk-nation'],
    members: ['Hawaii', 'Bermuda', 'Cayman Islands', 'Falkland Islands', 'Montserrat', 'Anguilla',
      'British Virgin Islands', 'Turks and Caicos', 'Pitcairn Islands', 'Saint Helena',
      'Victoria', 'Queensland', 'New South Wales', 'Tasmania', 'Western Australia', 'South Australia',
      'Ontario', 'Manitoba', 'British Columbia'],
    no: {
      Gibraltar: 'flag is a castle and key', Jersey: 'red saltire', Guernsey: 'red cross', 'Isle of Man': 'triskelion',
      Wales: 'dragon', Scotland: 'saltire', England: "St George's cross", Alberta: 'shield', Quebec: 'fleur-de-lis',
      Saskatchewan: 'no Union Jack', Yukon: 'no Union Jack', Nunavut: 'no Union Jack', 'Nova Scotia': 'saltire',
      Greenland: 'no Union Jack', 'Northern Territory': 'no Union Jack', Alaska: 'no Union Jack',
    },
  },
  {
    id: 'drive-left', title: 'They drive on the left', kind: 'country', level: 3,
    test: inList('ATG', 'AUS', 'BHS', 'BGD', 'BRB', 'BTN', 'BWA', 'BRN', 'CYP', 'DMA', 'SWZ', 'FJI',
      'GRD', 'GUY', 'IND', 'IDN', 'IRL', 'JAM', 'JPN', 'KEN', 'KIR', 'LSO', 'MWI', 'MYS', 'MDV',
      'MLT', 'MUS', 'MOZ', 'NAM', 'NRU', 'NPL', 'NZL', 'PAK', 'PNG', 'KNA', 'LCA', 'VCT', 'WSM',
      'SYC', 'SGP', 'SLB', 'ZAF', 'LKA', 'SUR', 'TZA', 'THA', 'TLS', 'TON', 'TTO', 'TUV', 'UGA',
      'GBR', 'ZMB', 'ZWE'),
    types: ['territory', 'uk-nation'],
    members: ['Jersey', 'Guernsey', 'Isle of Man', 'Bermuda', 'Cayman Islands', 'Falkland Islands',
      'Hong Kong', 'Macau', 'Wales', 'Scotland', 'England', 'British Virgin Islands', 'Anguilla',
      'Montserrat', 'Turks and Caicos', 'Saint Helena', 'Cook Islands', 'Niue', 'Norfolk Island',
      'Christmas Island', 'Cocos Islands', 'US Virgin Islands'],
    no: { Gibraltar: 'drives on the right', Greenland: 'drives on the right', 'Puerto Rico': 'drives on the right', Hawaii: 'drives on the right' },
  },
  {
    id: 'named-after-people', title: 'Countries named after people', kind: 'country', level: 4,
    test: inList('BOL', 'COL', 'PHL', 'SAU', 'MHL', 'SLB', 'SYC', 'MUS', 'LIE', 'USA'),
    maybeIso: ['SLV', 'STP', 'KNA', 'LCA', 'VCT', 'DOM', 'SWZ', 'ISR', 'MOZ', 'BLZ', 'DMA', 'VAT', 'SMR'],
    note: () => 'Bolívar, Columbus, Philip II of Spain, the House of Saud and others',
  },
  {
    id: 'capital-same-name', title: 'Their capital shares their name', kind: 'country', level: 3,
    test: inList('DJI', 'LUX', 'SGP', 'MCO', 'SMR', 'VAT', 'KWT', 'MEX', 'GTM', 'PAN'),
    maybeIso: ['AND', 'STP', 'TUN', 'DZA', 'BRA'],
  },
  {
    id: 'ends-land', title: 'Countries ending in "-land"', kind: 'country', level: 2,
    test: (c) => /land$/.test(c.name),
    maybeIso: ['NLD', 'SWZ', 'GBR'],
    types: ['uk-nation', 'territory'],
    maybe: ['England', 'Scotland', 'Greenland', 'Åland', 'Holland', 'Swaziland'],
    no: { Wales: 'no -land' },
  },
  {
    id: 'four-letter-countries', title: 'Four-letter countries', kind: 'country', level: 2,
    test: (c, tile) => letters(tile) === 4 && plain(tile) === plain(c.name),
    types: ['uk-nation', 'territory', 'former-name'],
    no: { Wales: 'five letters', Siam: 'a former name' },
  },
  {
    id: 'hidden-country', title: 'Hidden inside another country’s name', kind: 'country', level: 4,
    test: (c, tile) => ['Niger', 'Oman', 'Mali', 'Dominica', 'Guinea', 'Sudan'].includes(tile),
    maybeIso: ['COG', 'COD', 'WSM'],
    note: (tiles) => tiles.map((t) => ({ Niger: 'NIGERia', Oman: 'rOMANia', Mali: 'soMALIa', Dominica: 'DOMINICAn Republic', Guinea: 'Papua New GUINEA', Sudan: 'South SUDAN' }[t] || t)).join(', '),
  },
  {
    id: 'anagram-countries', title: 'Countries that are anagrams of everyday words', kind: 'country', level: 4,
    test: inList('PER', 'NPL', 'NER', 'YEM', 'MLI', 'OMN', 'IRN', 'ESP', 'ITA', 'ISR', 'TON', 'DZA', 'CHN', 'LAO', 'SRB', 'PSE'),
    // anagrams only of obscure words, or of disputed ones
    // talma, bogan, bialy, atonies: real but rare words
    maybeIso: ['MLT', 'GAB', 'LBY', 'EST'],
    types: ['former-name'],
    maybe: ['Burma'],
    note: (tiles) => tiles.map((t) => `${t} → ${{ Peru: 'pure', Nepal: 'plane', Niger: 'reign', Yemen: 'enemy', Mali: 'mail', Oman: 'moan', Iran: 'rain', Spain: 'pains', Italy: 'laity', Israel: 'serial', Tonga: 'tango', Algeria: 'regalia', China: 'chain', Laos: 'also', Serbia: 'rabies' }[t]}`).join(', '),
  },

  /* ===================== Capitals (computed) ===================== */
  {
    id: 'danube-capitals', title: 'Capitals on the Danube', kind: 'capital', level: 2,
    test: inList('AUT', 'SVK', 'HUN', 'SRB'),
  },
  {
    id: 'four-letter-capitals', title: 'Four-letter capitals', kind: 'capital', level: 3,
    test: (_c, tile) => letters(tile) === 4,
  },
  {
    id: 'capital-anagrams', title: 'Capitals that are anagrams of everyday words', kind: 'capital', level: 4,
    test: tileIn(['Paris', 'Athens', 'Rome', 'Seoul', 'Malé', 'Male', 'Oslo', 'Lima', 'Manila', 'Lomé', 'Tunis', 'Minsk', 'Nassau', 'Roseau', 'Castries', 'Kabul', 'Tehran', 'Quito']),
    maybeIso: ['JAM', 'AGO', 'SLE', 'VEN', 'ERI', 'LSO', 'YEM', 'LBR', 'ZAF', 'COM', 'MKD', 'STP', 'LVA', 'FJI', 'AZE', 'CHE', 'QAT', 'SSD', 'JOR', 'KAZ', 'DZA', 'CZE', 'EGY', 'CUB', 'ESP', 'CYP', 'ALB', 'KEN', 'SAU', 'TZA', 'NRU', 'BOL'],
    note: (tiles) => tiles.map((t) => `${t} → ${{ Paris: 'pairs', Athens: 'hasten', Rome: 'more', Seoul: 'louse', 'Malé': 'meal', Male: 'meal', Oslo: 'solo', Lima: 'mail', Manila: 'animal', 'Lomé': 'mole', Tunis: 'units', Minsk: 'minks', Nassau: 'saunas', Roseau: 'arouse', Castries: 'scariest', Kabul: 'baulk', Tehran: 'anther', Quito: 'quoit' }[t]}`).join(', '),
  },
  {
    id: 'capital-animals', title: 'Capitals hiding an animal', kind: 'capital', level: 4,
    test: tileIn(['Bratislava', 'Budapest', 'Moscow', 'Athens', 'Muscat', 'Rabat', 'Ashgabat', 'Bucharest', 'Khartoum', 'Santiago', 'Santo Domingo', 'Antananarivo', 'Paramaribo', 'Nassau', 'Basseterre']),
    // fish, toms and pens: technically animals, too obscure to rely on either way
    maybeIso: ['NZL', 'STP', 'URY', 'TZA', 'PSE', 'KHM', 'DNK', 'CHE'],
    note: (tiles) => tiles.map((t) => ({ Bratislava: 'bRATislava', Budapest: 'budAPEst', Moscow: 'mosCOW', Athens: 'atHENs', Muscat: 'musCAT', Rabat: 'raBAT', Ashgabat: 'ashgaBAT', Bucharest: 'bucHAREst', Khartoum: 'kHARToum', Santiago: 'sANTiago', 'Santo Domingo': 'sANTo Domingo', Antananarivo: 'ANTananarivo', Paramaribo: 'paRAMaribo', Nassau: 'nASSau', Basseterre: 'BASSeterre' }[t] || t)).join(', '),
  },
  {
    id: 'nordic-capitals', title: 'Nordic capitals', kind: 'capital', level: 1,
    test: inList('NOR', 'SWE', 'DNK', 'FIN', 'ISL'),
    types: ['territory-capital'],
    maybe: ['Tórshavn', 'Nuuk', 'Mariehamn'],
  },
  {
    id: 'sa-capitals', title: 'South American capitals', kind: 'capital', level: 1,
    test: (c) => c.subregion === 'South America',
    types: ['territory-capital'],
    maybe: ['Cayenne', 'Stanley'],
  },
  {
    id: 'african-capitals', title: 'African capitals', kind: 'capital', level: 1,
    test: (c) => c.region === 'Africa',
  },
  {
    id: 'asian-capitals', title: 'Asian capitals', kind: 'capital', level: 1,
    test: (c) => c.region === 'Asia',
    maybeIso: ['TUR', 'GEO', 'ARM', 'AZE', 'CYP', 'KAZ', 'RUS', 'EGY'],
  },
  {
    id: 'european-capitals', title: 'European capitals', kind: 'capital', level: 1,
    test: (c) => c.region === 'Europe',
    maybeIso: ['CYP', 'GEO', 'ARM', 'AZE', 'TUR', 'KAZ', 'RUS'],
  },
  {
    id: 'central-asian-capitals', title: 'Central Asian capitals', kind: 'capital', level: 2,
    test: inList('KAZ', 'KGZ', 'TJK', 'TKM', 'UZB'),
    maybeIso: ['AFG', 'MNG'],
  },
  {
    id: 'planned-capitals', title: 'Capitals built from scratch', kind: 'capital', level: 3,
    test: inList('AUS', 'BRA', 'NGA', 'PAK', 'MMR', 'BLZ', 'USA', 'IND', 'BWA'),
    maybeIso: ['KAZ', 'TZA', 'MWI', 'CIV', 'BDI', 'MYS', 'MRT', 'TUR', 'FIN'],
  },
  {
    id: 'capitals-people', title: 'Capitals named after people', kind: 'capital', level: 3,
    test: tileIn(['Washington', 'Wellington', 'Monrovia', 'Brazzaville', 'Port Louis', 'Victoria', 'Valletta', 'Port Moresby', 'Gaborone', 'Georgetown', 'Castries', 'Yamoussoukro', 'Malabo']),
    // saints, title-holders, chiefs whose story is disputed, and the like
    maybeIso: ['CRI', 'CHL', 'DOM', 'STP', 'GRD', 'ATG', 'ZAF', 'ZMB', 'ZWE', 'BHS', 'KGZ', 'MNG', 'NER', 'TCD', 'GMB', 'BDI', 'SLV', 'VCT', 'BRN', 'KNA'],
  },

  /* ===================== Rivers ===================== */
  {
    id: 'rivers-africa', title: 'African rivers', kind: 'set', level: 1, types: ['river'],
    members: ['Nile', 'Blue Nile', 'White Nile', 'Congo', 'Niger', 'Zambezi', 'Orange', 'Limpopo', 'Senegal', 'Gambia',
      'Volta', 'Ubangi', 'Kasai', 'Okavango', 'Atbara', 'Benue', 'Lualaba', 'Juba', 'Jubba', 'Shebelle', 'Kwanza',
      'Cuanza', 'Cunene', 'Kunene', 'Rufiji', 'Ruvuma', 'Tana', 'Omo', 'Chari', 'Ogooué', 'Sanaga', 'Sobat', 'Vaal',
      'Kagera', 'Luangwa', 'Kafue', 'Shire', 'Sankuru', 'Draa', 'Moulouya', 'Sebou', 'Medjerda', 'Cavally', 'Comoé',
      'Mono', 'Oti', 'Cross', 'Kwango', 'Sangha', 'Tugela', 'Save', 'Awash', 'Tekezé', 'Mbomou', 'Ruzizi'],
    no: {},
  },
  {
    id: 'rivers-sa', title: 'South American rivers', kind: 'set', level: 1, types: ['river'],
    members: ['Amazon', 'Orinoco', 'Paraná', 'Paraguay', 'Uruguay', 'Magdalena', 'São Francisco', 'Madeira', 'Negro',
      'Xingu', 'Tocantins', 'Araguaia', 'Purus', 'Japurá', 'Caquetá', 'Putumayo', 'Marañón', 'Ucayali', 'Napo',
      'Pilcomayo', 'Bermejo', 'Salado', 'Colorado', 'Iguazu', 'Branco', 'Tapajós', 'Juruá', 'Essequibo', 'Apure',
      'Meta', 'Beni', 'Mamoré', 'Guaviare', 'Caroní', 'Cauca', 'Atrato', 'Chubut', 'Biobío', 'Maule', 'Loa',
      'Santa', 'Mantaro', 'Huallaga', 'Urubamba', 'Apurímac', 'Courantyne', 'Maroni', 'Oyapock', 'Suriname',
      'Demerara', 'Berbice', 'Desaguadero', 'Aconcagua', 'Santiago', 'Baker', 'Grande', 'Mapocho', 'Rímac', 'Tietê',
      'Parnaíba', 'Pastaza', 'Madre de Dios', 'Guaporé'],
    maybe: ['Plate', 'Río de la Plata'], // an estuary, not a river
    no: {},
  },
  {
    id: 'rivers-na', title: 'North American rivers', kind: 'set', level: 1, types: ['river'],
    members: ['Mississippi', 'Missouri', 'Ohio', 'Colorado', 'Columbia', 'Yukon', 'Mackenzie', 'St Lawrence',
      'Rio Grande', 'Hudson', 'Snake', 'Arkansas', 'Red', 'Platte', 'Tennessee', 'Delaware', 'Potomac', 'Fraser',
      'Nelson', 'Churchill', 'Saskatchewan', 'Ottawa', 'Niagara', 'Susquehanna', 'Sacramento', 'Brazos', 'Pecos',
      'Gila', 'Yellowstone', 'Peace', 'Athabasca', 'Connecticut', 'Kentucky', 'Wabash', 'Illinois', 'Alabama',
      'Savannah', 'Cumberland', 'Allegheny', 'Willamette', 'Klamath', 'Kansas', 'Canadian', 'Cimarron', 'Trinity',
      'San Joaquin', 'Charles', 'James', 'Mohawk', 'Kootenay', 'Liard', 'Detroit', 'Assiniboine', 'Winnipeg',
      'Albany', 'Severn', 'Thames', 'Grand', 'Usumacinta', 'Lerma', 'Balsas', 'Yaqui', 'Green', 'White', 'Black',
      'Milk', 'Salmon', 'Russian', 'American', 'Pearl', 'Sabine', 'Roanoke', 'Kennebec', 'Penobscot', 'Saguenay',
      'Richelieu', 'Kuskokwim', 'Tanana', 'Porcupine', 'Copper', 'Powder', 'Spokane', 'Deschutes', 'Feather', 'Kern',
      'Gunnison', 'San Juan', 'Verde', 'Salt', 'Wichita', 'Guadalupe', 'Nueces', 'Neches', 'Tombigbee',
      'Chattahoochee', 'Suwannee', 'Shenandoah', 'Merrimack', 'Back', 'Coppermine', 'Thelon', 'Skeena', 'Stikine',
      'Wisconsin', 'Minnesota', 'Boise', 'Iowa', 'Des Moines', 'Platte'],
    no: {},
  },
  {
    id: 'rivers-russia', title: 'Russian rivers', kind: 'set', level: 1, types: ['river'],
    closed: true,
    members: ['Volga', 'Ob', 'Yenisei', 'Lena', 'Amur', 'Don', 'Irtysh', 'Kolyma', 'Ural', 'Pechora', 'Kama', 'Oka',
      'Angara', 'Indigirka', 'Northern Dvina', 'Neva', 'Vilyuy', 'Aldan', 'Tobol', 'Ishim', 'Selenga', 'Khatanga',
      'Olenyok', 'Yana', 'Anadyr', 'Kuban', 'Terek', 'Moskva', 'Belaya', 'Vyatka', 'Mezen', 'Onega', 'Svir', 'Zeya',
      'Bureya', 'Ussuri', 'Shilka', 'Argun', 'Tom', 'Katun', 'Vitim', 'Taz', 'Samara', 'Volkhov', 'Dnieper',
      'Desna', 'Western Dvina', 'Daugava', 'Neman', 'Narva', 'Sura', 'Pregolya'],
    no: {},
  },
  {
    id: 'rivers-germany', title: 'German rivers', kind: 'set', level: 2, types: ['river'],
    members: ['Rhine', 'Elbe', 'Danube', 'Main', 'Weser', 'Oder', 'Moselle', 'Mosel', 'Neckar', 'Ems', 'Spree',
      'Havel', 'Saale', 'Isar', 'Inn', 'Lech', 'Fulda', 'Werra', 'Lahn', 'Ruhr', 'Mulde', 'Neisse', 'Lippe', 'Aller',
      'Leine', 'Altmühl', 'Regen', 'Naab', 'Iller', 'Saar', 'Nahe', 'Sieg', 'Ilm', 'Unstrut', 'Peene', 'Warnow',
      'Trave', 'Eider', 'Pegnitz', 'Tauber', 'Jagst', 'Kocher', 'Wupper', 'Erft', 'Elster', 'Salzach', 'Ill'],
    no: {},
  },
  {
    id: 'rivers-france', title: 'French rivers', kind: 'set', level: 2, types: ['river'],
    members: ['Seine', 'Loire', 'Rhône', 'Garonne', 'Dordogne', 'Saône', 'Marne', 'Somme', 'Moselle', 'Meuse',
      'Rhine', 'Oise', 'Lot', 'Tarn', 'Charente', 'Vienne', 'Allier', 'Cher', 'Indre', 'Loir', 'Isère', 'Durance',
      'Aisne', 'Orne', 'Vilaine', 'Adour', 'Aude', 'Hérault', 'Var', 'Doubs', 'Yonne', 'Sarthe', 'Mayenne', 'Creuse',
      'Ain', 'Drôme', 'Ardèche', 'Escaut', 'Scheldt', 'Sambre', 'Ill', 'Aveyron', 'Eure', 'Vézère', 'Rance', 'Gard',
      'Vire', 'Touques', 'Authie', 'Bidassoa', 'Sèvre', 'Saar', 'Gironde'],
    maybe: [],
    no: {},
  },
  {
    id: 'rivers-uk', title: 'British rivers', kind: 'set', level: 1, types: ['river'],
    members: ['Thames', 'Severn', 'Trent', 'Tyne', 'Mersey', 'Clyde', 'Tay', 'Dee', 'Wye', 'Avon', 'Ouse', 'Tees',
      'Exe', 'Tamar', 'Spey', 'Forth', 'Tweed', 'Wear', 'Humber', 'Medway', 'Nene', 'Test', 'Itchen', 'Derwent',
      'Aire', 'Calder', 'Don', 'Swale', 'Ure', 'Ribble', 'Lune', 'Eden', 'Cam', 'Isis', 'Usk', 'Tywi', 'Teifi',
      'Taff', 'Conwy', 'Lagan', 'Bann', 'Foyle', 'Erne', 'Mole', 'Wey', 'Lea', 'Fal', 'Dart', 'Taw', 'Torridge',
      'Stour', 'Yare', 'Welland', 'Witham', 'Dove', 'Kennet', 'Ness', 'Nith', 'Annan', 'Esk', 'Deveron',
      'Findhorn', 'Earn', 'Kent', 'Hull', 'Tame', 'Otter', 'Axe', 'Camel', 'Fowey', 'Rother', 'Arun', 'Bure',
      'Waveney', 'Soar', 'Irwell', 'Wharfe', 'Nidd', 'Leven', 'Lark', 'Thurso', 'Brent', 'Fleet', 'Wandle', 'Frome',
      'Parrett', 'Plym', 'Teign', 'Dovey', 'Dyfi', 'Rheidol', 'Neath', 'Tawe', 'Loughor', 'Ogmore', 'Rhymney',
      'Ebbw', 'Bush'],
    no: {},
  },
  {
    id: 'rivers-india', title: 'Rivers of India', kind: 'set', level: 2, types: ['river'],
    members: ['Ganges', 'Ganga', 'Yamuna', 'Brahmaputra', 'Godavari', 'Krishna', 'Narmada', 'Kaveri', 'Cauvery',
      'Mahanadi', 'Tapti', 'Tapi', 'Chambal', 'Son', 'Betwa', 'Ghaghara', 'Gomti', 'Kosi', 'Gandak', 'Sutlej',
      'Beas', 'Ravi', 'Chenab', 'Jhelum', 'Indus', 'Tungabhadra', 'Penner', 'Sabarmati', 'Mahi', 'Luni', 'Teesta',
      'Hooghly', 'Damodar', 'Periyar', 'Bhima', 'Ken', 'Sharda', 'Alaknanda', 'Bhagirathi', 'Mandovi', 'Zuari'],
    no: {},
  },
  {
    id: 'rivers-china', title: 'Rivers of China', kind: 'set', level: 2, types: ['river'],
    members: ['Yangtze', 'Yellow', 'Huang He', 'Pearl', 'Mekong', 'Amur', 'Brahmaputra', 'Salween', 'Yalu', 'Tumen',
      'Huai', 'Han', 'Xi', 'Liao', 'Songhua', 'Tarim', 'Ili', 'Irtysh', 'Min', 'Jialing', 'Wei', 'Fen', 'Hai',
      'Ussuri', 'Red', 'Gan', 'Xiang', 'Wu', 'Jinsha', 'Yarkand', 'Lancang', 'Nu', 'Argun', 'Black Irtysh', 'Yarlung Tsangpo'],
    no: {},
  },
  {
    id: 'rivers-australia', title: 'Australian rivers', kind: 'set', level: 2, types: ['river'],
    members: ['Murray', 'Darling', 'Murrumbidgee', 'Lachlan', 'Swan', 'Fitzroy', 'Burdekin', 'Yarra', 'Derwent',
      'Hawkesbury', 'Snowy', 'Brisbane', 'Victoria', 'Flinders', 'Gascoyne', 'Ord', 'Daly', 'Diamantina', 'Cooper',
      'Torrens', 'Hunter', 'Clarence', 'Tamar', 'Macquarie', 'Goulburn', 'Mitchell', 'Gilbert', 'Roper', 'Barwon',
      'Paroo', 'Warrego', 'Condamine', 'Mary', 'Burnett', 'Margaret', 'Murchison', 'Ashburton', 'Fortescue', 'Gordon',
      'Franklin', 'Huon', 'Avon', 'Thomson', 'Georgina', 'Herbert', 'Johnstone', 'Katherine', 'Adelaide', 'Alligator'],
    no: {},
  },
  {
    id: 'rivers-arctic', title: 'Rivers that flow into the Arctic Ocean', kind: 'set', level: 3, types: ['river'],
    closed: true,
    members: ['Ob', 'Yenisei', 'Lena', 'Mackenzie', 'Kolyma', 'Pechora', 'Northern Dvina', 'Indigirka', 'Khatanga',
      'Yana', 'Olenyok', 'Taz', 'Mezen', 'Onega', 'Coppermine', 'Back', 'Colville', 'Pasvik', 'Anabar', 'Pyasina'],
    // tributaries reach it only via another river; Hudson Bay's status is disputed
    maybe: ['Irtysh', 'Angara', 'Vilyuy', 'Aldan', 'Tobol', 'Ishim', 'Liard', 'Peace', 'Athabasca', 'Nelson',
      'Churchill', 'Thelon', 'Tana', 'Selenga', 'Vitim', 'Katun', 'Tom', 'Kazan'],
    no: {},
  },
  {
    id: 'rivers-black-sea', title: 'Rivers that flow into the Black Sea', kind: 'set', level: 3, types: ['river'],
    closed: true,
    members: ['Danube', 'Dnieper', 'Dniester', 'Southern Bug', 'Kızılırmak', 'Sakarya', 'Yeşilırmak', 'Rioni',
      'Kamchiya', 'Çoruh', 'Inguri'],
    // the Don and Kuban reach the Sea of Azov, an arm of the Black Sea
    maybe: ['Don', 'Kuban', 'Prut', 'Desna', 'Inn', 'Drava', 'Sava', 'Tisza', 'Morava', 'Olt', 'Siret', 'Mureș', 'Isar', 'Lech'],
    no: {},
  },
  {
    id: 'rivers-baltic', title: 'Rivers that flow into the Baltic Sea', kind: 'set', level: 3, types: ['river'],
    closed: true,
    members: ['Vistula', 'Oder', 'Neva', 'Daugava', 'Western Dvina', 'Neman', 'Narva', 'Pregolya', 'Kemijoki',
      'Tornio', 'Torne', 'Oulujoki', 'Dalälven', 'Ångermanälven', 'Luleälven', 'Umeälven', 'Kymijoki', 'Venta', 'Lielupe',
      'Gauja', 'Pärnu', 'Warnow', 'Trave', 'Peene'],
    maybe: ['Göta älv', 'Bug', 'Narew', 'Warta', 'Neisse', 'Svir', 'Volkhov', 'Spree', 'Havel'],
    no: {},
  },
  {
    id: 'rivers-word', title: 'Rivers that are also everyday words', kind: 'set', level: 3, types: ['river'],
    members: ['Orange', 'Snake', 'Red', 'Yellow', 'Black', 'White', 'Green', 'Main', 'Don', 'Wear', 'Test', 'Mole',
      'Dart', 'Dove', 'Tweed', 'Swan', 'Darling', 'Peace', 'Grand', 'Milk', 'Powder', 'Salmon', 'Pearl', 'Inn',
      'Copper', 'Save', 'Cross', 'Shire', 'Mono', 'Forth', 'Lea', 'Swale', 'Cam', 'Lot', 'Lark', 'Earn', 'Hull',
      'Tame', 'Otter', 'Axe', 'Camel', 'Fleet', 'Back', 'Trinity', 'Salt', 'Hunter', 'Snowy', 'Eden', 'Bush',
      'Sabine', 'Porcupine', 'Mary'],
    maybe: ['Kent', 'Taw', 'Yare', 'Tees', 'Ness', 'Isis', 'Cher', 'Var', 'Ain', 'Sieg', 'Regen', 'Wye', 'Ure',
      'Po', 'Exe', 'Avon', 'Han', 'Min', 'Wu', 'Son', 'Ken', 'Mahi', 'Indus', 'Negro', 'Grande', 'Colorado', 'Brent',
      'Canadian', 'American', 'Russian', 'Charles', 'James', 'Tom', 'Frome', 'Rother', 'Gordon', 'Murray',
      'Margaret', 'Victoria', 'Adelaide', 'Brisbane', 'Fitzroy', 'Baker', 'Santa', 'Meta', 'Loa', 'Beni', 'Volta',
      'Draa', 'Omo', 'Tana', 'Oti', 'Senegal', 'Gambia', 'Niger', 'Congo', 'Nile', 'Amazon', 'Shannon', 'Jordan'],
    no: {},
  },

  /* ===================== Lakes ===================== */
  {
    id: 'great-lakes', title: 'The Great Lakes', kind: 'set', level: 1, types: ['lake'],
    closed: true,
    members: ['Superior', 'Michigan', 'Huron', 'Erie', 'Ontario'],
    no: {},
  },
  {
    id: 'african-great-lakes', title: 'African Great Lakes', kind: 'set', level: 1, types: ['lake'],
    closed: true,
    members: ['Victoria', 'Tanganyika', 'Malawi', 'Nyasa', 'Albert', 'Edward', 'Kivu', 'Turkana'],
    maybe: ['Kyoga', 'George', 'Mweru', 'Rukwa'],
    no: {},
  },
  {
    id: 'italian-lakes', title: 'Italian lakes', kind: 'set', level: 2, types: ['lake'],
    closed: true,
    members: ['Como', 'Garda', 'Maggiore', 'Lugano', 'Iseo', 'Orta', 'Trasimeno', 'Bolsena', 'Bracciano', 'Varese',
      'Idro', 'Ledro', 'Vico', 'Albano', 'Nemi'],
    no: {},
  },
  {
    id: 'swiss-lakes', title: 'Swiss lakes', kind: 'set', level: 2, types: ['lake'],
    closed: true,
    members: ['Geneva', 'Lucerne', 'Zurich', 'Constance', 'Neuchâtel', 'Lugano', 'Maggiore', 'Thun', 'Brienz',
      'Zug', 'Biel', 'Walen', 'Sempach', 'Murten', 'Sils', 'Sarnen', 'Léman'],
    no: {},
  },
  {
    id: 'big-lakes', title: 'Lakes', kind: 'set', level: 1, types: ['lake'],
    members: ['Baikal', 'Titicaca', 'Victoria', 'Tanganyika', 'Superior', 'Ladoga', 'Onega', 'Balkhash', 'Issyk-Kul',
      'Van', 'Urmia', 'Tonlé Sap', 'Toba', 'Taupō', 'Eyre', 'Vänern', 'Vättern', 'Saimaa', 'Peipus', 'Balaton',
      'Ohrid', 'Prespa', 'Geneva', 'Constance', 'Como', 'Garda', 'Loch Ness', 'Loch Lomond', 'Windermere',
      'Lough Neagh', 'Chad', 'Volta', 'Nasser', 'Kariba', 'Malawi', 'Turkana', 'Maracaibo', 'Nicaragua',
      'Great Salt Lake', 'Tahoe', 'Okeechobee', 'Champlain', 'Winnipeg', 'Great Bear', 'Great Slave', 'Athabasca',
      'Qinghai', 'Inle', 'Bled', 'Kivu', 'Albert', 'Edward', 'Michigan', 'Huron', 'Erie', 'Ontario', 'Mead',
      'Powell', 'Lucerne', 'Zurich', 'Maggiore', 'Lugano', 'Neuchâtel', 'Biwa', 'Sevan', 'Tana', 'Placid', 'Louise',
      'Managua', 'Atitlán', 'Chapala', 'Poopó', 'Galilee', 'Dead Sea'],
    maybe: ['Caspian', 'Aral'],
    no: {},
  },

  /* ===================== Islands ===================== */
  {
    id: 'greek-islands', title: 'Greek islands', kind: 'set', level: 1, types: ['island'],
    members: ['Crete', 'Rhodes', 'Corfu', 'Kos', 'Mykonos', 'Santorini', 'Lesbos', 'Naxos', 'Paros', 'Zakynthos',
      'Zante', 'Kefalonia', 'Ithaca', 'Samos', 'Chios', 'Patmos', 'Skiathos', 'Hydra', 'Delos', 'Milos', 'Ios',
      'Aegina', 'Euboea', 'Lemnos', 'Thassos', 'Symi', 'Karpathos', 'Kythira', 'Andros', 'Tinos', 'Syros', 'Sifnos',
      'Amorgos', 'Kalymnos', 'Leros', 'Ikaria', 'Skopelos', 'Skyros', 'Lefkada', 'Paxos', 'Spetses', 'Poros',
      'Salamis', 'Thera', 'Alonissos', 'Kastellorizo', 'Folegandros', 'Antiparos', 'Serifos', 'Kimolos', 'Astypalaia',
      'Nisyros', 'Tilos', 'Halki', 'Kasos', 'Samothrace', 'Psara', 'Ithaki', 'Cephalonia', 'Mytilene', 'Kerkyra'],
    closed: true, // a list this long covers any Greek island a puzzle would use
    no: {},
  },
  {
    id: 'channel-islands', title: 'Channel Islands', kind: 'set', level: 2, types: ['island'],
    closed: true,
    members: ['Jersey', 'Guernsey', 'Alderney', 'Sark', 'Herm', 'Brecqhou', 'Jethou', 'Lihou'],
    no: {},
  },
  {
    // Islands in the Mediterranean or one of its arms (Aegean, Adriatic, Ionian, Tyrrhenian...).
    // The Sea of Marmara is usually treated separately, so its islands are arguable.
    id: 'med-islands', title: 'Mediterranean islands', kind: 'set', level: 1, types: ['island'],
    closed: true,
    members: ['Sicily', 'Sardinia', 'Cyprus', 'Corsica', 'Crete', 'Euboea', 'Majorca', 'Mallorca', 'Menorca', 'Minorca',
      'Ibiza', 'Formentera', 'Cabrera', 'Dragonera', 'Lesbos', 'Rhodes', 'Chios', 'Kefalonia', 'Cephalonia', 'Corfu',
      'Zakynthos', 'Lefkada', 'Naxos', 'Santorini', 'Mykonos', 'Paros', 'Samos', 'Kos', 'Lemnos', 'Thasos', 'Patmos',
      'Malta', 'Gozo', 'Comino', 'Djerba', 'Elba', 'Capri', 'Ischia', 'Procida', 'Giglio', 'Lampedusa', 'Pantelleria',
      'Stromboli', 'Vulcano', 'Lipari', 'Krk', 'Hvar', 'Brač', 'Korčula', 'Mljet', 'Cres'],
    maybe: ['Marmara'],
    no: {},
  },
  {
    id: 'balearics', title: 'Balearic Islands', kind: 'set', level: 2, types: ['island'],
    closed: true,
    members: ['Majorca', 'Mallorca', 'Menorca', 'Minorca', 'Ibiza', 'Formentera', 'Cabrera', 'Dragonera'],
    no: {},
  },
  {
    id: 'canaries', title: 'Canary Islands', kind: 'set', level: 2, types: ['island'],
    closed: true,
    members: ['Tenerife', 'Gran Canaria', 'Lanzarote', 'Fuerteventura', 'La Palma', 'La Gomera', 'El Hierro', 'La Graciosa'],
    no: {},
  },
  {
    id: 'hawaiian-islands', title: 'Hawaiian islands', kind: 'set', level: 1, types: ['island'],
    closed: true,
    members: ['Hawaii', 'Maui', 'Oahu', 'Kauai', 'Molokai', 'Lanai', 'Niihau', 'Kahoolawe'],
    no: {},
  },
  {
    id: 'japan-main-islands', title: 'Japan’s four main islands', kind: 'set', level: 2, types: ['island'],
    closed: true,
    members: ['Honshu', 'Hokkaido', 'Kyushu', 'Shikoku'],
    maybe: ['Okinawa'],
    no: {},
  },
  {
    id: 'greater-antilles', title: 'The Greater Antilles', kind: 'set', level: 2, types: ['island'],
    closed: true,
    members: ['Cuba', 'Hispaniola', 'Jamaica', 'Puerto Rico'],
    maybe: ['Cayman Islands', 'Haiti', 'Dominican Republic'],
    no: {},
  },
  {
    id: 'italian-islands', title: 'Italian islands', kind: 'set', level: 1, types: ['island'],
    members: ['Sicily', 'Sardinia', 'Elba', 'Capri', 'Ischia', 'Lampedusa', 'Stromboli', 'Lipari', 'Vulcano',
      'Procida', 'Giglio', 'Pantelleria', 'Salina', 'Murano', 'Burano', 'Lido', 'Panarea', 'Ustica', 'Favignana',
      'Ponza', 'Montecristo', 'Pianosa', 'Capraia', 'Filicudi', 'Alicudi', 'Levanzo', 'Marettimo', 'Linosa', 'Asinara',
      'Giudecca', 'Torcello', 'Ventotene', 'Lampione', 'Maddalena', 'Caprera', 'San Pietro', 'Isola Bella', 'Tremiti'],
    closed: true,
    no: {},
  },
  {
    id: 'scottish-islands', title: 'Scottish islands', kind: 'set', level: 1, types: ['island'],
    members: ['Skye', 'Mull', 'Islay', 'Arran', 'Lewis', 'Harris', 'Jura', 'Iona', 'Tiree', 'Coll', 'Barra', 'Bute',
      'Rum', 'Eigg', 'Muck', 'Canna', 'Unst', 'Yell', 'Hoy', 'Staffa', 'Colonsay', 'Gigha', 'Raasay', 'Lismore',
      'Ulva', 'Fetlar', 'Foula', 'Fair Isle', 'St Kilda', 'Benbecula', 'Orkney', 'Shetland', 'Uist', 'Eriskay',
      'Vatersay', 'Berneray', 'Scalpay', 'Rousay', 'Sanday', 'Westray', 'Stronsay', 'Bressay', 'Whalsay', 'Ailsa Craig',
      'Cumbrae', 'Kerrera', 'Seil', 'Soay', 'Handa', 'Inchcolm', 'Isle of May', 'Bass Rock', 'Stroma', 'Shapinsay',
      'Hirta', 'Mingulay', 'Luing', 'Easdale', 'Lunga', 'Taransay', 'Rona', 'Mainland', 'North Uist', 'South Uist'],
    closed: true,
    no: {},
  },
  {
    id: 'scottish-island-words', title: 'Scottish islands that are also English words', kind: 'set', level: 4, types: ['island'],
    closed: true,
    members: ['Rum', 'Muck', 'Yell', 'Mull', 'Hoy'],
    // obscure islets that are words, and near-words
    maybe: ['Canna', 'Lewis', 'Coll', 'Skye', 'Bute', 'Barra', 'Ewe', 'Lamb', 'Dun', 'Cava', 'Papa', 'Wyre', 'Seil', 'Pabay'],
    no: {},
  },
  {
    id: 'largest-islands', title: 'The ten largest islands', kind: 'set', level: 3, types: ['island'],
    closed: true,
    members: ['Greenland', 'New Guinea', 'Borneo', 'Madagascar', 'Baffin', 'Sumatra', 'Honshu', 'Victoria',
      'Great Britain', 'Ellesmere'],
    // eleventh and below, or a continent
    maybe: ['Australia'],
    no: {},
  },
  {
    id: 'shared-islands', title: 'Islands split between countries', kind: 'set', level: 3, types: ['island'],
    closed: true,
    members: ['Hispaniola', 'Borneo', 'New Guinea', 'Timor', 'Ireland', 'Tierra del Fuego', 'Saint Martin', 'Usedom',
      'Sebatik'],
    maybe: ['Cyprus'],
    no: {},
  },
  {
    id: 'festival-islands', title: 'Islands named after Christian festivals', kind: 'set', level: 1, types: ['*'],
    closed: true,
    members: ['Christmas', 'Easter', 'Ascension', 'Pentecost', 'Whitsunday'],
    no: {},
  },

  {
    id: 'indonesian-islands', title: 'Indonesian islands', kind: 'set', level: 2, types: ['island'],
    closed: true,
    members: ['Java', 'Sumatra', 'Bali', 'Sulawesi', 'Flores', 'Lombok', 'Komodo', 'Sumba', 'Sumbawa', 'Seram', 'Halmahera',
      'Bangka', 'Belitung', 'Madura', 'Nias', 'Buru', 'Ambon', 'Ternate', 'Tidore', 'Batam', 'Bintan', 'Alor', 'Rinca',
      'Siberut', 'Simeulue', 'Wetar', 'Biak', 'Morotai', 'Waigeo', 'Misool', 'Banda', 'Savu', 'Rote', 'Bacan', 'Obi'],
    // shared with another country, or an old name
    maybe: ['Borneo', 'New Guinea', 'Timor', 'Sebatik', 'Celebes', 'Moluccas'],
    no: {},
  },
  {
    id: 'island-seas', title: 'Seas named after islands', kind: 'set', level: 3, types: ['sea'],
    closed: true,
    members: ['Java', 'Bali', 'Flores', 'Timor', 'Banda', 'Seram', 'Halmahera', 'Sulu', 'Celebes', 'Bohol', 'Sibuyan',
      'Camotes', 'Savu', 'Solomon', 'Molucca', 'Andaman', 'Hebrides', 'Cretan', 'Marmara', 'Visayan', 'Mindanao'],
    // named after a country as much as an island, or after an archipelago named after a person
    maybe: ['Irish', 'Japan', 'Bismarck', 'Sardinian', 'Sicilian', 'Ceram'],
    no: {},
    note: (tiles) => tiles.map((t) => `${t} (${{ Java: 'Java', Bali: 'Bali', Flores: 'Flores', Timor: 'Timor', Banda: 'the Banda Islands', Seram: 'Seram', Halmahera: 'Halmahera', Sulu: 'the Sulu Archipelago', Celebes: 'Celebes, now Sulawesi', Bohol: 'Bohol', Sibuyan: 'Sibuyan', Camotes: 'the Camotes Islands', Savu: 'Savu', Solomon: 'the Solomon Islands', Molucca: 'the Moluccas', Andaman: 'the Andaman Islands', Hebrides: 'the Hebrides', Cretan: 'Crete', Marmara: 'Marmara Island', Visayan: 'the Visayas', Mindanao: 'Mindanao' }[t]})`).join(', '),
  },
  {
    id: 'peninsulas', title: 'Peninsulas', kind: 'set', level: 2, types: ['peninsula'],
    closed: true,
    members: ['Arabian', 'Arabia', 'Iberia', 'Iberian', 'Scandinavia', 'Scandinavian', 'Balkan', 'Jutland', 'Crimea',
      'Kamchatka', 'Yucatán', 'Baja California', 'Florida', 'Indochina', 'Malay', 'Korean', 'Sinai', 'Anatolia',
      'Gallipoli', 'Peloponnese', 'Kola', 'Taymyr', 'Chukotka', 'Cotentin', 'Istria', 'Chalkidiki', 'Kintyre', 'Wirral',
      'Gower', 'Shandong', 'Liaodong', 'Kowloon', 'Cape York', 'Eyre', 'Yorke', 'Delmarva', 'Avalon', 'Gaspé', 'Kerch',
      'Absheron', 'Valdés', 'Paraguaná', 'Guajira', 'Osa', 'Nicoya', 'Azuero', 'Samaná', 'Coromandel', 'Sorrento',
      'Gargano', 'Salento', 'Jaffna', 'Kathiawar', 'Musandam', 'Kenai', 'Cape Cod', 'Llŷn', 'Mani', 'Antarctic'],
    // a peninsula in part, or a region, island or state better known as something else
    maybe: ['Brittany', 'Cornwall', 'Labrador', 'Alaska', 'Michigan', 'Nova Scotia', 'Qatar', 'Deccan', 'Banks',
      'Otago', 'Gibraltar', 'Korea', 'Italy', 'Denmark', 'Malaysia', 'Olympic', 'Hel', 'Apennine', 'Italian'],
    no: {},
  },

  {
    id: 'philippine-islands', title: 'Philippine islands', kind: 'set', level: 2, types: ['island'],
    closed: true,
    members: ['Luzon', 'Mindanao', 'Cebu', 'Bohol', 'Palawan', 'Samar', 'Leyte', 'Negros', 'Panay', 'Mindoro', 'Masbate',
      'Sibuyan', 'Siargao', 'Boracay', 'Jolo', 'Basilan', 'Catanduanes', 'Marinduque', 'Siquijor', 'Camiguin', 'Polillo',
      'Dinagat', 'Biliran', 'Guimaras', 'Tablas', 'Busuanga', 'Coron', 'Bantayan', 'Mactan', 'Camotes'],
    // island groups rather than islands
    maybe: ['Sulu', 'Visayas', 'Visayan', 'Batanes', 'Romblon'],
    no: {},
  },

  /* ===================== Mountains ===================== */
  {
    id: 'seven-summits', title: 'The Seven Summits', kind: 'set', level: 2, types: ['mountain'],
    closed: true,
    members: ['Everest', 'Aconcagua', 'Kilimanjaro', 'Elbrus', 'Vinson', 'Kosciuszko', 'Puncak Jaya', 'Carstensz', 'Denali'],
    maybe: ['Mont Blanc', 'McKinley'],
    no: {},
  },
  {
    id: 'eight-thousanders', title: 'Peaks over 8,000 metres', kind: 'set', level: 2, types: ['mountain'],
    closed: true,
    members: ['Everest', 'K2', 'Kangchenjunga', 'Lhotse', 'Makalu', 'Cho Oyu', 'Dhaulagiri', 'Manaslu',
      'Nanga Parbat', 'Annapurna', 'Gasherbrum', 'Broad Peak', 'Shishapangma'],
    no: {},
  },
  {
    id: 'alpine-peaks', title: 'Alpine peaks', kind: 'set', level: 1, types: ['mountain'],
    members: ['Mont Blanc', 'Matterhorn', 'Eiger', 'Jungfrau', 'Mönch', 'Monte Rosa', 'Dom', 'Weisshorn',
      'Grossglockner', 'Zugspitze', 'Piz Bernina', 'Gran Paradiso', 'Finsteraarhorn', 'Wildspitze', 'Ortler',
      'Triglav', 'Pilatus', 'Rigi', 'Säntis', 'Titlis', 'Dent Blanche', 'Barre des Écrins', 'Meije', 'Dachstein',
      'Watzmann', 'Marmolada', 'Monte Viso', 'Grand Combin'],
    no: {},
  },
  {
    id: 'andean-peaks', title: 'Andean peaks', kind: 'set', level: 2, types: ['mountain'],
    members: ['Aconcagua', 'Chimborazo', 'Cotopaxi', 'Huascarán', 'Ojos del Salado', 'Illimani', 'Fitz Roy',
      'Tupungato', 'Sajama', 'Llullaillaco', 'Yerupajá', 'Alpamayo', 'El Misti', 'Licancabur', 'Cayambe',
      'Antisana', 'Tungurahua', 'Pichincha', 'Nevado del Ruiz', 'Cerro Torre', 'Huayna Potosí', 'Pico Bolívar',
      'Ampato', 'Coropuna', 'Parinacota', 'Ausangate', 'Salcantay', 'Chachani', 'Lanín', 'Osorno', 'Villarrica',
      'Tolima', 'Sangay', 'Monte Pissis', 'Mercedario', 'Incahuasi', 'Marmolejo', 'Ubinas', 'Sabancaya', 'Misti',
      'Pico Cristóbal Colón', 'Huandoy', 'Siula Grande', 'Bonete', 'Socompa', 'Lascar', 'Guallatiri', 'Tronador'],
    closed: true,
    no: {},
  },
  {
    id: 'volcanoes', title: 'Volcanoes', kind: 'set', level: 1, types: ['mountain', 'volcano', 'island'], gazetteerTypes: ['volcano'],
    members: ['Etna', 'Vesuvius', 'Stromboli', 'Vulcano', 'Fuji', 'Krakatoa', 'Pinatubo', 'Tambora', 'Kilauea',
      'Mauna Loa', 'Mauna Kea', 'St Helens', 'Hekla', 'Eyjafjallajökull', 'Katla', 'Cotopaxi', 'Popocatépetl',
      'Kilimanjaro', 'Erebus', 'Teide', 'Pelée', 'Merapi', 'Ararat', 'Elbrus', 'Damavand', 'Chimborazo', 'Rainier',
      'Shasta', 'Hood', 'Aso', 'Sakurajima', 'Taal', 'Mayon', 'Nyiragongo', 'Ruapehu', 'Taranaki', 'Tongariro',
      'Paricutín', 'Villarrica', 'Licancabur', 'El Misti', 'Tungurahua', 'Nevado del Ruiz', 'Ojos del Salado',
      'Llullaillaco', 'Sajama', 'Cayambe', 'Antisana', 'Pichincha', 'Kenya', 'Meru', 'Elgon', 'Cameroon',
      'Kazbek', 'Thera', 'Santorini', 'Surtsey', 'Agung', 'Fogo', 'Arenal', 'Fuego', 'Orizaba', 'Iztaccíhuatl',
      'Baker', 'Lassen', 'Mount St Helens', 'Erta Ale', 'Kenya'],
    maybe: ['Tupungato', 'Jeju', 'Iceland', 'Hawaii', 'Tenerife', 'Lanzarote', 'Montserrat',
      'Ascension', 'Easter', 'Saint Helena', 'Tristan da Cunha', 'Réunion', 'Martinique', 'Lipari', 'Ischia', 'Salina',
      'Panarea', 'Pantelleria', 'Mauritius', 'Fuerteventura', 'La Palma', 'El Hierro', 'La Gomera', 'Gran Canaria', 'Ischia'],
    no: { Aconcagua: 'volcanic rock, but not a volcano', 'Mont Blanc': 'not volcanic' },
  },
  {
    id: 'peaks-people', title: 'Peaks named after people', kind: 'set', level: 3, types: ['mountain'],
    members: ['Everest', 'Kosciuszko', 'Vinson', 'Rainier', 'Whitney', 'Logan', 'Elbert', 'Cook', 'Stanley',
      'Fitz Roy', 'Hood', 'Baker', 'Wilhelm', 'Carstensz', 'Pico Bolívar', 'St Helens', 'Mount St Helens', 'McKinley'],
    // named after a local ruler, or a legendary king, depending on the story
    maybe: ['Kazbek', 'Ararat'],
    no: { Elbrus: 'from the Iranian Alborz', Teide: 'from the Guanche Echeyde', Taranaki: 'Māori', Olympus: 'myth, not a person', Snowdon: 'snow hill', 'Ben Nevis': 'from the River Nevis', Denali: 'Koyukon for the high one' },
  },
  {
    id: 'ranges-europe', title: 'European mountain ranges', kind: 'set', level: 1, types: ['range'],
    closed: true,
    members: ['Alps', 'Pyrenees', 'Carpathians', 'Apennines', 'Balkans', 'Dinaric Alps', 'Dolomites', 'Jura',
      'Vosges', 'Ardennes', 'Tatras', 'Sudetes', 'Harz', 'Pennines', 'Cairngorms', 'Grampians', 'Sierra Nevada',
      'Cantabrian', 'Picos de Europa', 'Rhodopes', 'Pindus', 'Black Forest', 'Massif Central', 'Ore Mountains'],
    maybe: ['Urals', 'Caucasus'],
    no: {},
  },
  {
    id: 'ranges-asia', title: 'Asian mountain ranges', kind: 'set', level: 1, types: ['range'],
    closed: true,
    members: ['Himalayas', 'Karakoram', 'Hindu Kush', 'Pamirs', 'Tian Shan', 'Altai', 'Kunlun', 'Zagros', 'Alborz',
      'Taurus', 'Western Ghats', 'Eastern Ghats', 'Hengduan', 'Qinling', 'Annamite', 'Japanese Alps', 'Sierra Madre', 'Sayan',
      'Verkhoyansk', 'Stanovoy', 'Hijaz', 'Pontic', 'Kopet Dag', 'Sulaiman', 'Vindhya', 'Aravalli'],
    maybe: ['Urals', 'Caucasus'],
    no: {},
  },
  {
    id: 'ranges-americas', title: 'Mountain ranges of the Americas', kind: 'set', level: 1, types: ['range'],
    closed: true,
    members: ['Andes', 'Rockies', 'Appalachians', 'Sierra Nevada', 'Cascades', 'Sierra Madre', 'Alaska Range',
      'Brooks Range', 'Coast Mountains', 'Adirondacks', 'Catskills', 'Smoky Mountains', 'Blue Ridge', 'Ozarks',
      'Laurentians', 'Tetons', 'Wasatch', 'Black Hills', 'Olympic Mountains', 'Olympics', 'Mackenzie Mountains', 'Torres del Paine'],
    no: {},
  },
  {
    id: 'ranges-africa', title: 'African mountain ranges', kind: 'set', level: 2, types: ['range'],
    closed: true,
    members: ['Atlas', 'Drakensberg', 'Rwenzori', 'Ethiopian Highlands', 'Tibesti', 'Hoggar', 'Ahaggar', 'Aïr',
      'Simien', 'Aberdare', 'Virunga', 'Rif'],
    no: {},
  },
  {
    id: 'ranges-also', title: 'Mountain ranges that are also something else', kind: 'set', level: 4, types: ['range'],
    closed: true,
    members: ['Atlas', 'Taurus', 'Jura', 'Cascades', 'Olympics'],
    // ranges that are also a province, republic, department, breed or cake, or only loosely a word
    maybe: ['Balkans', 'Rockies', 'Vosges', 'Ardennes', 'Pyrenees', 'Alborz', 'Altai', 'Dolomites', 'Cheviots', 'Black Forest', 'Ural', 'Urals',
      'Grampians', 'Sierra Nevada', 'Caucasus', 'Ozarks', 'Highlands', 'Black Hills', 'Blue Ridge', 'Smoky Mountains'],
    no: {},
    note: (tiles) => tiles.map((t) => `${t} (${{ Atlas: 'a book of maps', Taurus: 'a star sign', Jura: 'a geological period', Cascades: 'waterfalls', Olympics: 'the Games' }[t]})`).join(', '),
  },

  /* ===================== Seas, straits, canals ===================== */
  {
    id: 'colour-seas', title: 'Seas named after colours', kind: 'set', level: 1, types: ['*'],
    closed: true,
    members: ['Red', 'Black', 'White', 'Yellow'],
    maybe: ['Coral'],
    no: {},
  },
  {
    id: 'med-seas', title: 'Arms of the Mediterranean', kind: 'set', level: 1, types: ['sea'],
    closed: true,
    members: ['Adriatic', 'Aegean', 'Ionian', 'Tyrrhenian', 'Ligurian', 'Balearic', 'Alboran', 'Levantine', 'Cretan',
      'Thracian', 'Libyan'],
    maybe: ['Marmara'],
    no: {},
  },
  {
    id: 'explorer-seas', title: 'Seas named after explorers', kind: 'set', level: 3, types: ['sea'],
    closed: true,
    members: ['Barents', 'Bering', 'Tasman', 'Weddell', 'Ross', 'Laptev', 'Amundsen', 'Beaufort',
      'Bellingshausen', "D'Urville", 'Mawson', 'Davis'],
    no: {},
  },
  {
    id: 'straits', title: 'Straits', kind: 'set', level: 1, types: ['strait'],
    members: ['Gibraltar', 'Hormuz', 'Malacca', 'Bering', 'Magellan', 'Bass', 'Cook', 'Torres', 'Dover', 'Messina',
      'Sunda', 'Florida', 'Taiwan', 'Korea', 'Bosphorus', 'Dardanelles', 'Bab-el-Mandeb', 'Davis', 'Hudson',
      'Denmark', 'Kerch', 'Otranto', 'Bonifacio', 'Juan de Fuca', 'Palk', 'Tsugaru', 'Menai', 'Mackinac', 'Lombok',
      'Makassar', 'Luzon', 'Tartary', 'Sicily', 'Cabot', 'Georgia', 'Johor', 'Singapore', 'Tiran', 'Nares',
      'La Pérouse', 'Hinlopen', 'Belle Isle', 'Northumberland', 'Karimata', 'Tsushima'],
    no: {},
  },
  {
    id: 'explorer-straits', title: 'Straits named after explorers', kind: 'set', level: 3, types: ['strait'],
    closed: true,
    members: ['Magellan', 'Bering', 'Cook', 'Bass', 'Torres', 'Davis', 'Hudson', 'Juan de Fuca', 'Cabot',
      'La Pérouse', 'Nares', 'Hinlopen', 'Vilkitsky', 'Le Maire', 'McClure', 'Franklin', 'Bellot', 'Dease'],
    // named after a general, a saint, a duke or a myth
    maybe: ['Gibraltar', 'Dardanelles', 'Bonifacio', 'Palk', 'Georgia', 'Mackinac', 'Northumberland', 'Florida', 'Barrow'],
    no: {},
  },
  {
    id: 'canals', title: 'Canals', kind: 'set', level: 2, types: ['canal'],
    members: ['Suez', 'Panama', 'Kiel', 'Corinth', 'Erie', 'Welland', 'Rideau', 'Caledonian', 'Grand', 'Göta',
      'Manchester', 'Albert', 'Midi', 'Bridgewater', 'Volga–Don', 'Cape Cod', 'Love'],
    no: {},
  },
  {
    id: 'gulfs', title: 'Gulfs', kind: 'set', level: 1, types: ['gulf'],
    members: ['Aden', 'Bothnia', 'Finland', 'Riga', 'Oman', 'Guinea', 'Thailand', 'Tonkin', 'Carpentaria', 'Aqaba',
      'Suez', 'Sidra', 'Sirte', 'Gabès', 'Corinth', 'Taranto', 'Genoa', 'Trieste', 'Venice', 'Lion', 'Cádiz',
      'Alaska', 'California', 'Honduras', 'Panama', 'Darién', 'Paria', 'Fonseca', 'Nicoya', 'Mannar', 'Kutch',
      'Khambhat', 'Martaban', 'Papua', 'Saint Lawrence', 'Maine', 'Ob', 'Persian', 'Mexico', 'Bohai',
      'Siam', 'Patras', 'Saronic', 'Thermaic', 'Antalya', 'Iskenderun', 'Kvarner', 'Valencia', 'Hammamet', 'Tunis',
      'Gdańsk', 'Naples', 'Salerno', 'Morbihan'],
    // bays, not gulfs
    no: { Bengal: 'Bay of Bengal', Biscay: 'Bay of Biscay', Hudson: 'Hudson Bay' },
    no: {},
  },

  /* ===================== Deserts, waterfalls ===================== */
  {
    id: 'deserts', title: 'Deserts', kind: 'set', level: 1, types: ['desert'],
    members: ['Sahara', 'Gobi', 'Kalahari', 'Atacama', 'Namib', 'Mojave', 'Sonoran', 'Thar', 'Taklamakan', 'Karakum',
      'Kyzylkum', 'Negev', 'Arabian', 'Rub al Khali', 'Simpson', 'Gibson', 'Great Victoria', 'Great Sandy', 'Tanami',
      'Patagonian', 'Chihuahuan', 'Danakil', 'Nubian', 'Libyan', 'Syrian', 'Dasht-e Kavir', 'Dasht-e Lut', 'Ordos',
      'Badain Jaran', 'Tengger', 'Judean', 'Sinai', 'Great Basin', 'Painted', 'Colorado', 'Black Rock', 'Sechura',
      'Ténéré', 'Ogaden', 'Strzelecki', 'Little Sandy', 'Sturt Stony', 'Tabernas', 'Wadi Rum', 'Karoo', 'Thal',
      'Cholistan', 'Registan', 'Kumtag'],
    no: {},
  },
  {
    id: 'deserts-australia', title: 'Australian deserts', kind: 'set', level: 3, types: ['desert'],
    closed: true,
    members: ['Simpson', 'Gibson', 'Great Victoria', 'Great Sandy', 'Tanami', 'Little Sandy', 'Strzelecki',
      'Sturt Stony', 'Tirari', 'Pedirka'],
    no: {},
  },
  {
    id: 'deserts-africa', title: 'African deserts', kind: 'set', level: 2, types: ['desert'],
    closed: true,
    members: ['Sahara', 'Kalahari', 'Namib', 'Libyan', 'Nubian', 'Danakil', 'Ténéré', 'Ogaden', 'Karoo', 'Chalbi'],
    // the Sinai is in Egypt but on the Asian side of Suez
    maybe: ['Sinai'],
    no: {},
  },
  {
    id: 'deserts-asia', title: 'Asian deserts', kind: 'set', level: 2, types: ['desert'],
    closed: true,
    members: ['Gobi', 'Taklamakan', 'Thar', 'Karakum', 'Kyzylkum', 'Arabian', 'Rub al Khali', 'Negev', 'Syrian',
      'Dasht-e Kavir', 'Dasht-e Lut', 'Ordos', 'Badain Jaran', 'Tengger', 'Judean', 'Thal', 'Cholistan', 'Registan',
      'Kumtag', 'Wadi Rum'],
    maybe: ['Sinai'], // on the Asian side of Suez, but in Egypt
    no: {},
  },
  {
    id: 'waterfalls', title: 'Waterfalls', kind: 'set', level: 1, types: ['waterfall'],
    members: ['Niagara', 'Victoria', 'Angel', 'Iguazu', 'Kaieteur', 'Sutherland', 'Gullfoss', 'Tugela', 'Yosemite',
      'Rhine Falls', 'Dettifoss', 'Krimml', 'Ruacana', 'Murchison', 'Kalambo', 'Skógafoss', 'Seljalandsfoss',
      'Multnomah', 'Horseshoe', 'Bridal Veil', 'Reichenbach', 'Jog', 'Huangguoshu', 'Detian', 'Ban Gioc', 'Kuang Si',
      'Huka', 'Gocta', 'Ouzoud', 'Epupa', 'Augrabies', 'Maletsunyane', 'Havasu', 'Shoshone', 'Trümmelbach'],
    no: {},
  },

  /* ===================== Regions and subdivisions ===================== */
  {
    id: 'regions-france', title: 'Regions of France', kind: 'set', level: 1, types: ['region'],
    closed: true,
    members: ['Brittany', 'Normandy', 'Burgundy', 'Provence', 'Alsace', 'Lorraine', 'Champagne', 'Aquitaine',
      'Picardy', 'Gascony', 'Languedoc', 'Auvergne', 'Limousin', 'Corsica', 'Savoy', 'Anjou', 'Poitou', 'Berry',
      'Franche-Comté', 'Roussillon', 'Dauphiné', 'Touraine', 'Périgord', 'Béarn', 'Artois', 'Occitanie',
      'Île-de-France', 'Grand Est', 'Hauts-de-France', 'Nouvelle-Aquitaine', 'Pays de la Loire', 'Centre-Val de Loire',
      'Bretagne', 'Normandie', 'Bourgogne', 'Gascogne'],
    maybe: ['Navarre', 'Flanders', 'Basque Country', 'Catalonia'], // partly in France
    no: {},
  },
  {
    id: 'regions-italy', title: 'Regions of Italy', kind: 'set', level: 1, types: ['region'],
    members: ['Tuscany', 'Lombardy', 'Piedmont', 'Veneto', 'Sicily', 'Sardinia', 'Liguria', 'Umbria', 'Lazio',
      'Campania', 'Apulia', 'Puglia', 'Calabria', 'Basilicata', 'Abruzzo', 'Molise', 'Marche', 'Emilia-Romagna',
      'Friuli', 'Trentino', 'Aosta Valley'],
    no: {},
  },
  {
    id: 'regions-spain', title: 'Regions of Spain', kind: 'set', level: 1, types: ['region'],
    members: ['Andalusia', 'Catalonia', 'Galicia', 'Basque Country', 'Aragon', 'Castile', 'Valencia', 'Murcia',
      'Navarre', 'Asturias', 'Cantabria', 'La Rioja', 'Rioja', 'Extremadura', 'Madrid', 'La Mancha'],
    no: {},
  },
  {
    id: 'german-states', title: 'German states', kind: 'set', level: 2, types: ['region'],
    closed: true,
    members: ['Bavaria', 'Saxony', 'Hesse', 'Thuringia', 'Brandenburg', 'Berlin', 'Hamburg', 'Bremen', 'Saarland',
      'Lower Saxony', 'Saxony-Anhalt', 'Baden-Württemberg', 'Rhineland-Palatinate', 'North Rhine-Westphalia',
      'Schleswig-Holstein', 'Mecklenburg'],
    no: {},
  },
  {
    id: 'historic-regions', title: 'Historic regions of Central Europe', kind: 'set', level: 2, types: ['region'],
    members: ['Bohemia', 'Moravia', 'Silesia', 'Galicia', 'Transylvania', 'Pomerania', 'Prussia', 'Bukovina',
      'Ruthenia', 'Banat', 'Slavonia', 'Carinthia', 'Styria', 'Tyrol', 'Lusatia', 'Bessarabia', 'Volhynia', 'Podolia'],
    no: {},
  },
  {
    id: 'indian-states', title: 'Indian states', kind: 'set', level: 2, types: ['region'],
    closed: true,
    members: ['Kerala', 'Goa', 'Punjab', 'Rajasthan', 'Gujarat', 'Assam', 'Bihar', 'Sikkim', 'Manipur', 'Nagaland',
      'Mizoram', 'Tripura', 'Meghalaya', 'Odisha', 'Karnataka', 'Maharashtra', 'Tamil Nadu', 'Telangana', 'Haryana',
      'Jharkhand', 'Chhattisgarh', 'Uttarakhand', 'West Bengal', 'Andhra Pradesh', 'Uttar Pradesh', 'Madhya Pradesh',
      'Himachal Pradesh', 'Arunachal Pradesh'],
    // union territories, not states
    maybe: ['Kashmir', 'Delhi', 'Ladakh', 'Bengal', 'Puducherry'],
    no: {},
  },
  {
    id: 'four-corners', title: 'The Four Corners states', kind: 'set', level: 2, types: ['us-state'],
    closed: true,
    members: ['Arizona', 'Colorado', 'New Mexico', 'Utah'],
    no: {},
  },
  {
    id: 'us-mexico-states', title: 'US states on the Mexican border', kind: 'set', level: 2, types: ['us-state'],
    closed: true,
    members: ['California', 'Arizona', 'New Mexico', 'Texas'],
    no: {},
  },
  {
    id: 'new-states', title: 'Put “New” in front to make a US state', kind: 'set', level: 4, types: ['*'],
    closed: true,
    members: ['York', 'Jersey', 'Mexico', 'Hampshire'],
    no: {},
    note: () => 'New York, New Jersey, New Mexico, New Hampshire',
  },
  {
    id: 'us-state-capitals', title: 'US state capitals', kind: 'set', level: 2, types: ['city', 'capital'], gazetteerTypes: ['city'],
    closed: true,
    members: ['Sacramento', 'Austin', 'Denver', 'Boston', 'Atlanta', 'Phoenix', 'Nashville', 'Honolulu', 'Juneau',
      'Albany', 'Tallahassee', 'Springfield', 'Richmond', 'Columbus', 'Indianapolis', 'Lansing', 'Madison',
      'Saint Paul', 'Des Moines', 'Topeka', 'Lincoln', 'Oklahoma City', 'Little Rock', 'Baton Rouge', 'Jackson',
      'Montgomery', 'Columbia', 'Raleigh', 'Charleston', 'Annapolis', 'Dover', 'Trenton', 'Harrisburg', 'Hartford',
      'Providence', 'Montpelier', 'Concord', 'Augusta', 'Frankfort', 'Salem', 'Olympia', 'Boise', 'Helena',
      'Cheyenne', 'Salt Lake City', 'Carson City', 'Santa Fe', 'Pierre', 'Bismarck', 'Jefferson City'],
    no: {},
  },
  {
    id: 'us-capitals-presidents', title: 'US state capitals named after presidents', kind: 'set', level: 3, types: ['city', 'capital'], gazetteerTypes: ['city'],
    closed: true,
    members: ['Jackson', 'Lincoln', 'Madison', 'Jefferson City'],
    no: {},
  },
  {
    id: 'us-capitals-english', title: 'US state capitals that share a name with an English town', kind: 'set', level: 3, types: ['city', 'capital'], gazetteerTypes: ['city'],
    closed: true,
    members: ['Boston', 'Lincoln', 'Dover', 'Richmond'],
    // a village or district at most
    maybe: ['Hartford', 'Concord', 'Salem', 'Columbia', 'Jackson', 'Albany', 'Springfield', 'Augusta', 'Madison', 'Trenton'],
    no: {},
  },
  {
    id: 'canada-provinces', title: 'Canadian provinces and territories', kind: 'set', level: 1, types: ['province'],
    members: ['British Columbia', 'Alberta', 'Saskatchewan', 'Manitoba', 'Ontario', 'Quebec', 'New Brunswick',
      'Nova Scotia', 'Prince Edward Island', 'Yukon', 'Northwest Territories', 'Nunavut'],
    // the province is Newfoundland and Labrador
    maybe: ['Newfoundland', 'Labrador'],
    closed: true,
    no: {},
  },
  {
    id: 'canadian-capitals', title: 'Canadian provincial capitals', kind: 'set', level: 2, types: ['city', 'capital'], gazetteerTypes: ['city'],
    closed: true,
    members: ['Victoria', 'Edmonton', 'Regina', 'Winnipeg', 'Toronto', 'Quebec City', 'Fredericton', 'Halifax',
      'Charlottetown', "St John's", 'Whitehorse', 'Yellowknife', 'Iqaluit'],
    no: {},
  },
  {
    id: 'aus-states', title: 'Australian states', kind: 'set', level: 1, types: ['au-state'],
    closed: true,
    members: ['New South Wales', 'Victoria', 'Queensland', 'South Australia', 'Western Australia', 'Tasmania'],
    maybe: ['Northern Territory'],
    no: {},
  },
  {
    id: 'aus-capitals', title: 'Australian state capitals', kind: 'set', level: 1, types: ['city', 'capital'], gazetteerTypes: ['city'],
    closed: true,
    members: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Hobart'],
    maybe: ['Darwin', 'Canberra'],
    no: {},
  },

  /* ===================== Names that mean something else ===================== */
  {
    id: 'garments', title: 'Places that share a name with an item of clothing', kind: 'set', level: 3, types: ['*'],
    members: ['Bikini', 'Balaclava', 'Cardigan', 'Jersey', 'Bermuda', 'Panama', 'Capri', 'Tuxedo', 'Jodhpur',
      'Wellington', 'Guernsey', 'Fez', 'Oxford', 'Derby', 'Homburg', 'Inverness', 'Ulster', 'Chesterfield',
      'Mackinaw', 'Mantua', 'Balmoral', 'Glengarry', 'Leghorn', 'Kashmir', 'Fedora'],
    maybe: ['Tulle', 'Tweed', 'Calico', 'Paisley', 'Denim', 'Sark', 'Afghanistan', 'Mull', 'Arran', 'Shetland',
      'Fair Isle', 'Harris', 'Nankin', 'Jean', 'Toledo', 'Stetson', 'Trilby', 'Lisle', 'Cambric', 'Worsted'],
    no: {},
  },
  {
    id: 'cheeses', title: 'Places that share a name with a cheese', kind: 'set', level: 3, types: ['*'],
    members: ['Cheddar', 'Gouda', 'Edam', 'Brie', 'Camembert', 'Roquefort', 'Stilton', 'Gruyère', 'Gorgonzola',
      'Caerphilly', 'Cheshire', 'Munster', 'Asiago', 'Taleggio', 'Colby', 'Neufchâtel', 'Jarlsberg', 'Wensleydale',
      'Emmental', 'Derby', 'Lancashire', 'Livarot', 'Époisses', 'Monterey', 'Limburg', 'Tilsit',
      'Parma'],
    // the cheese has a longer name (Red Leicester, Double Gloucester, Hereford Hop)
    maybe: ['Leicester', 'Gloucester', 'Comté', 'Feta', 'Manchego', 'Parmesan', 'Fontina', 'Havarti', 'Swiss', 'Mozzarella', 'Halloumi', 'Cottage'],
    no: {},
  },
  {
    id: 'drinks', title: 'Places that share a name with a drink', kind: 'set', level: 3, types: ['*'],
    members: ['Champagne', 'Cognac', 'Bordeaux', 'Burgundy', 'Madeira', 'Marsala', 'Tequila', 'Chianti', 'Rioja',
      'Prosecco', 'Asti', 'Chablis', 'Sancerre', 'Beaujolais', 'Calvados', 'Armagnac', 'Barolo', 'Malaga',
      'Bourbon', 'Kona', 'Darjeeling', 'Assam', 'Ceylon', 'Java', 'Mocha', 'Manhattan', 'Bronx', 'Brooklyn',
      'Daiquiri', 'Curaçao', 'Vichy', 'Evian', 'Perrier', 'Pilsen', 'Tokaj', 'Jerez', 'Port', 'Kahlúa', 'Rum'],
    maybe: ['Islay', 'Jura', 'Arran', 'Scotland', 'Ireland', 'Jamaica', 'Malta', 'Cuba', 'Singapore', 'Long Island',
      'Tennessee', 'Kentucky', 'Porto', 'Oporto', 'Sherry', 'Napa', 'Sonoma', 'Mosel', 'Moselle', 'Rhône', 'Loire',
      'Alsace', 'Douro', 'Tokaji', 'Martinique', 'Barbados', 'Kingston', 'Seltzer', 'Spa', 'Lima', 'Panama', 'Kenya',
      'Brazil', 'Colombia', 'Turkey', 'China', 'Yemen', 'Ethiopia', 'Sumatra', 'Mull', 'Muck'],
    no: {},
  },
  {
    id: 'dog-breeds', title: 'Places that share a name with a dog breed', kind: 'set', level: 3, types: ['*'],
    members: ['Chihuahua', 'Labrador', 'Newfoundland', 'Akita', 'Tosa', 'Hokkaido', 'Shikoku', 'Kai', 'Saint Bernard'],
    maybe: ['Malta', 'Pomerania', 'Dalmatia', 'Yorkshire', 'Boston', 'Shetland', 'Afghanistan', 'Lhasa', 'Tibet',
      'Bern', 'Peking', 'Weimar', 'Rottweil', 'Leonberg', 'Havana', 'Bologna', 'Kerry', 'Norfolk', 'Norwich',
      'Bedlington', 'Sealyham', 'Skye', 'Cairn', 'Dandie', 'Manchester', 'Lakeland', 'Border', 'Sussex',
      'Welsh', 'Irish', 'Scottish', 'Siberia', 'Samoyed', 'Pharaoh', 'Ibiza', 'Majorca', 'Canaan', 'Portugal',
      'Greenland', 'Iceland', 'Norway', 'Finland', 'Sweden', 'Australia', 'Brittany', 'Gascony', 'Picardy', 'Auvergne'],
    no: {},
  },
  {
    id: 'cattle-breeds', title: 'Places that share a name with a breed of cattle', kind: 'set', level: 3, types: ['*'],
    members: ['Jersey', 'Guernsey', 'Hereford', 'Holstein', 'Angus', 'Devon', 'Galloway', 'Limousin', 'Ayrshire',
      'Alderney', 'Sussex', 'Simmental', 'Highland', 'Kerry', 'Dexter', 'Aberdeen'],
    // the breed's name is only derived from the place (Charolais, Normande, Garonnais, Bretonne)
    maybe: ['Charolles', 'Garonne', 'Brittany', 'Gascony', 'Texas', 'Friesland', 'Brahma', 'Normandy', 'Aubrac', 'Salers', 'Chianina', 'Lincoln', 'Gloucester',
      'Shetland', 'Dorset', 'Wales', 'Brown Swiss', 'Hampshire', 'Durham', 'Kent', 'Suffolk'],
    no: {},
  },
  {
    id: 'former-country-names', title: 'Former names of countries', kind: 'set', level: 3, types: ['former-name'],
    members: ['Siam', 'Persia', 'Ceylon', 'Burma', 'Zaire', 'Abyssinia', 'Rhodesia', 'Dahomey', 'Formosa', 'Kampuchea',
      'Gold Coast', 'Upper Volta', 'Swaziland', 'Bechuanaland', 'Nyasaland', 'Basutoland', 'Tanganyika',
      'Dutch Guiana', 'British Honduras', 'East Pakistan', 'Muscovy', 'Kampuchea'],
    // renamed recently, or a region rather than a country name
    maybe: ['Turkey', 'Cape Verde', 'Ivory Coast', 'Czech Republic', 'Macedonia', 'Holland', 'East Timor', 'Prussia',
      'Bohemia', 'Gaul', 'Hellas', 'Mesopotamia', 'Cathay', 'Hibernia', 'Caledonia', 'Albion', 'Moldavia', 'Ruthenia'],
    no: {},
  },
  {
    id: 'former-city-names', title: 'Former names of cities', kind: 'set', level: 3, types: ['former-name'],
    members: ['Bombay', 'Madras', 'Calcutta', 'Peking', 'Canton', 'Saigon', 'Constantinople', 'Byzantium',
      'Leningrad', 'Petrograd', 'Stalingrad', 'Edo', 'Batavia', 'Salisbury', 'Léopoldville', 'Königsberg', 'Danzig',
      'Christiania', 'Rangoon', 'Dacca', 'Bytown', 'Pressburg', 'Smyrna', 'Angora', 'New Amsterdam', 'York',
      'Lourenço Marques', 'Tsaritsyn', 'Sverdlovsk', 'Frunze', 'Alma-Ata', 'Akmola', 'Nur-Sultan', 'Bathurst',
      'Usumbura', 'Fort-Lamy', 'Yedo', 'Tenochtitlan', 'Pile o’ Bones'],
    maybe: ['Kiev'], // an older spelling of a current name
    no: {},
  },
  {
    id: 'endonyms', title: 'What countries call themselves', kind: 'set', level: 4, types: ['*'],
    closed: true,
    members: ['Suomi', 'Hellas', 'Nippon', 'Nihon', 'Hrvatska', 'Sakartvelo', 'Hayastan', 'Shqipëria', 'Magyarország',
      'Deutschland', 'Eesti', 'Sverige', 'Norge', 'Polska', 'España', 'Éire', 'Cymru', 'Misr', 'Bharat', 'Druk Yul',
      'Österreich', 'Crna Gora', 'Helvetia', 'Lietuva', 'Latvija', 'Danmark', 'Ísland', 'Italia', 'Hanguk', 'Zhongguo',
      'Rossiya', 'Türkiye', 'Belgique', 'Nederland', 'Brasil', 'Al-Maghrib'],
    maybe: ['Holland', 'Albion', 'Alba', 'Kernow'],
    no: {},
  },
  {
    id: 'former-capitals', title: 'Former national capitals', kind: 'set', level: 3, types: ['city'],
    members: ['Rio de Janeiro', 'Karachi', 'Lagos', 'Almaty', 'Yangon', 'Bonn', 'Kyoto', 'Saint Petersburg',
      'St Petersburg', 'Istanbul', 'Philadelphia', 'Melbourne', 'Turku', 'Kraków', 'Kolkata', 'Calcutta', 'Zomba',
      'Belize City', 'Quezon City', 'Nara', 'Nanjing', 'Turin', 'Florence', 'Salvador', 'Kaunas', 'Coimbra',
      'Toledo', 'Valladolid', 'Kamakura', 'Hue', 'Huế', 'Mandalay', 'Isfahan', 'Kandahar', 'Cusco', 'Cuzco',
      'Antigua', 'Cartago', 'Comayagua', 'Entebbe', 'Mombasa', 'Livingstone', 'New York', 'Gondar', 'Aksum',
      'Fez', 'Marrakesh', 'Meknes', 'Alexandria', 'Trondheim', 'Bergen', 'Roskilde', 'Gniezno', 'Plovdiv',
      'Veliko Tarnovo', 'Kragujevac', 'Iași', 'Cetinje', 'Nafplio', 'Aegina', 'Bursa', 'Edirne', 'Konya',
      'Xi’an', 'Luoyang', 'Kaifeng', 'Hangzhou', 'Ayutthaya', 'Sukhothai', 'Kandy', 'Pagan', 'Bagan',
      'Samarkand', 'Bukhara', 'Herat', 'Tabriz', 'Qazvin', 'Shiraz', 'Lahore', 'Agra', 'Delhi', 'Calicut',
      'Kingston', 'Perth', 'Winchester', 'Dunfermline', 'York', 'Abidjan', 'Dar es Salaam', 'Bujumbura',
      'Zanzibar', 'Saint-Louis', 'Grand-Bassam', 'Bagamoyo', 'Ouidah', 'Kinshasa'],
    // 'capital' only of an empire, kingdom or colony that is not today's country,
    // or still sharing capital functions
    maybe: ['Moscow', 'Berlin', 'Ottawa', 'Montreal', 'Quebec City', 'Toronto', 'Edinburgh', 'Cardiff', 'Belfast',
      'Dublin', 'Lisbon', 'Madrid', 'Seville', 'Granada', 'Córdoba', 'Babylon', 'Thebes', 'Memphis', 'Carthage',
      'Tunis', 'Algiers', 'Tripoli', 'Benghazi', 'Venice', 'Genoa', 'Naples', 'Palermo', 'Milan', 'Ravenna',
      'Aachen', 'Prague', 'Vienna', 'Pest', 'Buda', 'Bratislava', 'Vilnius', 'Riga', 'Tallinn', 'Helsinki', 'Uppsala',
      'Sigtuna', 'Copenhagen', 'Oslo', 'Stockholm', 'Reykjavík', 'Winnipeg', 'Charleston', 'Annapolis', 'Princeton',
      'Trenton', 'Lancaster', 'Baltimore', 'York', 'Sydney', 'Auckland', 'Russell', 'Lagos', 'Cape Town', 'Salisbury',
      'Harare', 'Pretoria', 'Bloemfontein', 'Sucre', 'La Paz', 'Valparaíso', 'Valletta', 'Mdina', 'Nicosia',
      'Cairo', 'Jerusalem', 'Tel Aviv', 'Beirut', 'Damascus', 'Baghdad', 'Tehran', 'Ankara', 'Athens', 'Sparta',
      'Corinth', 'Mexico City', 'Panama City', 'Havana', 'Santiago', 'Santo Domingo', 'Lima', 'Bogotá', 'Quito',
      'Caracas', 'Buenos Aires', 'Montevideo', 'Asunción', 'Brasília', 'Rome', 'Paris', 'London', 'Washington'],
    no: {},
  },

  /* ===================== More countries ===================== */
  {
    id: 'former-soviet', title: 'Former Soviet republics', kind: 'country', level: 2,
    test: inList('ARM', 'AZE', 'BLR', 'EST', 'GEO', 'KAZ', 'KGZ', 'LVA', 'LTU', 'MDA', 'RUS', 'TJK', 'TKM', 'UKR', 'UZB'),
  },
  {
    id: 'former-yugoslavia', title: 'Once part of Yugoslavia', kind: 'country', level: 2,
    test: inList('SVN', 'HRV', 'BIH', 'SRB', 'MNE', 'MKD'),
    maybeIso: ['UNK'],
  },
  {
    id: 'island-nations', title: 'Countries made up entirely of islands', kind: 'country', level: 1,
    test: inList('ATG', 'BHS', 'BRB', 'CPV', 'COM', 'CUB', 'CYP', 'DMA', 'DOM', 'FJI', 'GRD', 'HTI', 'ISL', 'IDN', 'IRL',
      'JAM', 'JPN', 'KIR', 'MDG', 'MDV', 'MLT', 'MHL', 'MUS', 'FSM', 'NRU', 'NZL', 'PLW', 'PNG', 'PHL', 'KNA', 'LCA', 'VCT',
      'WSM', 'STP', 'SYC', 'SGP', 'SLB', 'LKA', 'TLS', 'TON', 'TTO', 'TUV', 'GBR', 'VUT', 'BHR', 'TWN'),
    maybeIso: ['BRN'], // all on Borneo, but rarely listed as an island country
  },
  {
    id: 'oceania-islands', title: 'Island nations of Oceania', kind: 'country', level: 1,
    test: (c) => c.region === 'Oceania' && c.iso !== 'AUS',
    maybeIso: ['AUS'],
    types: ['territory'],
    no: { Hawaii: 'a US state', Guam: 'a US territory', 'Cook Islands': 'in free association with New Zealand', Niue: 'in free association with New Zealand' },
  },
  {
    id: 'caribbean-nations', title: 'Caribbean island nations', kind: 'country', level: 1,
    test: inList('CUB', 'JAM', 'HTI', 'DOM', 'BRB', 'TTO', 'GRD', 'LCA', 'VCT', 'ATG', 'DMA', 'KNA'),
    maybeIso: ['BHS'], // in the Atlantic, though usually grouped with the Caribbean
    types: ['territory'],
    no: { 'Puerto Rico': 'a US territory', 'Cayman Islands': 'a British territory', Bermuda: 'in the Atlantic, and British',
      'Turks and Caicos': 'a British territory', Montserrat: 'a British territory', Anguilla: 'a British territory', 'British Virgin Islands': 'a British territory', 'US Virgin Islands': 'a US territory' },
    maybe: ['Curaçao', 'Aruba', 'Sint Maarten'], // "countries" within the Kingdom of the Netherlands
  },
  {
    id: 'indian-ocean-islands', title: 'Island nations of the Indian Ocean', kind: 'country', level: 2,
    test: inList('MDG', 'MUS', 'SYC', 'COM', 'MDV', 'LKA'),
    maybeIso: ['BHR', 'SGP', 'TLS', 'IDN'],
  },
  {
    id: 'southeast-asia', title: 'Southeast Asian countries', kind: 'country', level: 1,
    test: inList('BRN', 'KHM', 'IDN', 'LAO', 'MYS', 'MMR', 'PHL', 'SGP', 'THA', 'VNM', 'TLS'),
  },
  {
    id: 'south-america', title: 'South American countries', kind: 'country', level: 1,
    test: (c) => c.subregion === 'South America',
    types: ['territory'],
    no: { 'Falkland Islands': 'a British territory' },
    maybe: ['French Guiana'],
  },
  {
    id: 'andean', title: 'The Andes run through them', kind: 'country', level: 2,
    test: inList('VEN', 'COL', 'ECU', 'PER', 'BOL', 'CHL', 'ARG'),
  },
  {
    id: 'red-sea', title: 'Countries on the Red Sea', kind: 'country', level: 3,
    test: inList('EGY', 'SDN', 'ERI', 'SAU', 'YEM'),
    maybeIso: ['DJI', 'JOR', 'ISR'], // coasts on Bab-el-Mandeb or the Gulf of Aqaba
  },
  {
    id: 'himalayan', title: 'The Himalayas run through them', kind: 'country', level: 2,
    test: inList('NPL', 'BTN', 'IND', 'CHN', 'PAK'),
    maybeIso: ['AFG', 'MMR'],
  },
  {
    id: 'cancer', title: 'Crossed by the Tropic of Cancer', kind: 'country', level: 3,
    test: inList('MRT', 'MLI', 'DZA', 'LBY', 'EGY', 'SAU', 'ARE', 'OMN', 'IND', 'BGD', 'MMR', 'CHN', 'TWN', 'MEX', 'BHS'),
    maybeIso: ['NER', 'USA'], // Niger only just; the US only through Hawaiian waters
  },
  {
    id: 'named-after-rivers', title: 'Countries named after rivers', kind: 'country', level: 3,
    test: inList('IND', 'NER', 'NGA', 'SEN', 'GMB', 'PRY', 'URY', 'COG', 'COD', 'ZMB', 'JOR'),
    // a river's old name, an estuary, or a disputed story
    maybeIso: ['MDA', 'ARG', 'CMR', 'GAB'],
    note: (tiles) => tiles.map((t) => ({ India: 'Indus', Nigeria: 'Niger', Zambia: 'Zambezi' }[t] ? `${t} (${{ India: 'Indus', Nigeria: 'Niger', Zambia: 'Zambezi' }[t]})` : t)).join(', '),
  },
  {
    id: 'word-countries', title: 'Countries that are also everyday words', kind: 'country', level: 3,
    test: inList('TUR', 'CHN', 'GIN', 'TCD'),
    maybeIso: ['JPN', 'CHL', 'JOR', 'GEO', 'PAN', 'MLT'],
    types: ['uk-nation', 'territory'],
    maybe: ['Wales', 'Jersey'],
    note: () => 'turkey, china, guinea, chad',
  },
  {
    id: 'one-syllable', title: 'One-syllable countries', kind: 'country', level: 4,
    test: inList('TCD', 'FRA', 'GRC', 'ESP'),
    maybeIso: ['LAO'],
    types: ['uk-nation'],
    maybe: ['Wales'],
  },
  {
    id: 'eu-founders', title: 'Founding members of the EU', kind: 'country', level: 3,
    test: inList('BEL', 'FRA', 'DEU', 'ITA', 'LUX', 'NLD'),
  },
  {
    id: 'g7', title: 'G7 members', kind: 'country', level: 2,
    test: inList('CAN', 'FRA', 'DEU', 'ITA', 'JPN', 'GBR', 'USA'),
  },
  {
    id: 'euro-monarchies', title: 'European monarchies', kind: 'country', level: 3,
    test: inList('BEL', 'DNK', 'LIE', 'LUX', 'MCO', 'NLD', 'NOR', 'ESP', 'SWE', 'GBR'),
    maybeIso: ['AND', 'VAT'], // co-princes; an elected pope
    types: ['uk-nation'],
    maybe: ['England', 'Scotland', 'Wales'],
  },
  {
    id: 'microstates', title: 'European microstates', kind: 'country', level: 1,
    test: inList('AND', 'LIE', 'MLT', 'MCO', 'SMR', 'VAT'),
    maybeIso: ['LUX'],
  },

  /* ===================== More capitals ===================== */
  {
    id: 'high-capitals', title: 'Capitals more than 2,000 metres up', kind: 'capital', level: 3,
    test: inList('ECU', 'COL', 'ETH', 'ERI', 'MEX', 'BTN'),
    maybeIso: ['YEM', 'BOL'],
  },

  /* ===================== United States ===================== */
  {
    id: 'us-states', title: 'US states', kind: 'set', level: 1, types: ['us-state'],
    closed: true,
    members: ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida',
      'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland',
      'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
      'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania',
      'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
      'West Virginia', 'Wisconsin', 'Wyoming'],
    no: {},
  },
  {
    id: 'great-lakes-states', title: 'US states on the Great Lakes', kind: 'set', level: 2, types: ['us-state'],
    closed: true,
    members: ['Minnesota', 'Wisconsin', 'Michigan', 'Illinois', 'Indiana', 'Ohio', 'Pennsylvania', 'New York'],
    no: {},
  },
  {
    id: 'royal-states', title: 'US states named after royalty', kind: 'set', level: 3, types: ['us-state'],
    closed: true,
    members: ['Virginia', 'West Virginia', 'North Carolina', 'South Carolina', 'Georgia', 'Maryland', 'Louisiana'],
    maybe: ['New York'], // the Duke of York, later James II
    no: {},
    note: (tiles) => tiles.map((t) => `${t} (${{ Virginia: 'Elizabeth I', 'West Virginia': 'Elizabeth I', 'North Carolina': 'Charles I', 'South Carolina': 'Charles I', Georgia: 'George II', Maryland: 'Queen Henrietta Maria', Louisiana: 'Louis XIV' }[t]})`).join(', '),
  },
  {
    id: 'mississippi-cities', title: 'Cities on the Mississippi', kind: 'set', level: 2, types: ['city'],
    members: ['Minneapolis', 'Saint Paul', 'St Paul', 'St Louis', 'Memphis', 'New Orleans', 'Baton Rouge', 'Davenport',
      'Dubuque', 'La Crosse', 'Natchez', 'Vicksburg', 'Cape Girardeau', 'Hannibal', 'Quincy', 'Moline', 'Rock Island',
      'Burlington', 'Winona', 'Greenville', 'Cairo', 'Bemidji', 'St Cloud', 'Red Wing', 'Muscatine', 'Keokuk'],
    no: {},
  },

  /* ===================== More mountains ===================== */
  {
    id: 'uk-peaks', title: 'Mountains of the UK', kind: 'set', level: 1, types: ['mountain'],
    closed: true,
    members: ['Ben Nevis', 'Snowdon', 'Yr Wyddfa', 'Scafell Pike', 'Slieve Donard', 'Helvellyn', 'Skiddaw', 'Cairn Gorm',
      'Ben Macdui', 'Pen y Fan', 'Cader Idris', 'Tryfan', 'Ben Lomond', 'Schiehallion', 'Cross Fell', 'Ben Lawers',
      'Great Gable', 'Ben More', 'Suilven', 'Lochnagar', 'Goatfell', 'Ben Hope', 'An Teallach', 'Glyder Fawr', 'Whernside',
      'Ingleborough', 'Pen-y-ghent', 'Kinder Scout', 'Blencathra', 'Coniston Old Man', 'Slieve Binnian', 'Ben Wyvis'],
    maybe: ['Snaefell'], // Isle of Man: a Crown Dependency, not in the UK
    no: {},
  },
  {
    id: 'highest-uk', title: 'Highest peaks of the four UK nations', kind: 'set', level: 3, types: ['mountain'],
    closed: true,
    members: ['Ben Nevis', 'Snowdon', 'Yr Wyddfa', 'Scafell Pike', 'Slieve Donard'],
    no: {},
  },
  {
    id: 'highest-peaks', title: 'The highest peak in their country', kind: 'set', level: 3, types: ['mountain'],
    members: ['Everest', 'Kilimanjaro', 'Aconcagua', 'Elbrus', 'Mont Blanc', 'Zugspitze', 'Grossglockner', 'Triglav',
      'Olympus', 'Musala', 'Rysy', 'Gerlach', 'Ararat', 'Damavand', 'Fuji', 'Aoraki', 'Cook', 'Denali', 'Logan', 'Orizaba',
      'Chimborazo', 'Huascarán', 'Ojos del Salado', 'Sajama', 'Pico da Neblina', 'Pico Bolívar', 'Kinabalu', 'Puncak Jaya',
      'Carstensz', 'Teide', 'Toubkal', 'Ras Dashen', 'Kenya', 'Cameroon', 'Stanley', 'Ben Nevis', 'Carrauntoohil',
      'Galdhøpiggen', 'Kebnekaise', 'Hvannadalshnúkur', 'Moldoveanu', 'Korab', 'Apo', 'Fansipan', 'Doi Inthanon', 'K2',
      'Khan Tengri', 'Pico Duarte', 'Mulanje', 'Thabana Ntlenyana', 'Emi Koussi', 'Dufourspitze', 'Hermon'],
    // Australia's highest is on Heard Island; the UK nations; massifs; disputed Kashmir
    maybe: ['Kosciuszko', 'Snowdon', 'Yr Wyddfa', 'Scafell Pike', 'Slieve Donard', 'Monte Rosa', 'Kangchenjunga', 'McKinley', 'Mauna Kea'],
    no: {},
  },
  {
    id: 'african-peaks', title: 'African mountains', kind: 'set', level: 2, types: ['mountain'],
    members: ['Kilimanjaro', 'Kenya', 'Stanley', 'Meru', 'Elgon', 'Cameroon', 'Toubkal', 'Ras Dashen', 'Mulanje',
      'Margherita', 'Emi Koussi', 'Karisimbi', 'Nyiragongo', 'Speke', 'Thabana Ntlenyana', 'Kinangop', 'Table Mountain',
      'Fogo', 'Mount Kenya', 'Simien', 'Nyamuragira', 'Mikeno', 'Muhavura', 'Ol Doinyo Lengai', 'Longonot', 'Kibo',
      'Mawenzi', 'Sapitwa', 'Inyangani', 'Mafadi', 'Jebel Marra', 'Tahat', 'Pico Basilé', 'Imatong', 'Kinyeti', 'Moco',
      'Brandberg', 'Hanang', 'Satima', 'Emin', 'Gessi', 'Luigi di Savoia', 'Tullu Dimtu', 'Champagne Castle',
      'Ayachi', 'Mgoun', 'Kilimanjaro'],
    closed: true,
    maybe: ['Teide', 'Baker'], // the Canaries are Spanish; two Mount Bakers
    no: {},
  },

  /* ===================== More places ===================== */
  {
    id: 'swiss-cantons', title: 'Swiss cantons', kind: 'set', level: 4, types: ['city', 'region', 'lake', 'range'], gazetteerTypes: ['region'],
    closed: true,
    members: ['Zurich', 'Bern', 'Lucerne', 'Uri', 'Schwyz', 'Obwalden', 'Nidwalden', 'Glarus', 'Zug', 'Fribourg',
      'Solothurn', 'Schaffhausen', 'St Gallen', 'Graubünden', 'Aargau', 'Thurgau', 'Ticino', 'Vaud', 'Valais',
      'Neuchâtel', 'Geneva', 'Jura'],
    maybe: ['Basel', 'Appenzell'], // split into half-cantons
    no: {},
  },
  {
    id: 'hanseatic', title: 'Hanseatic League cities', kind: 'set', level: 3, types: ['city', 'capital'], gazetteerTypes: ['city'],
    closed: true,
    members: ['Lübeck', 'Hamburg', 'Bremen', 'Cologne', 'Danzig', 'Gdańsk', 'Riga', 'Tallinn', 'Reval', 'Tartu', 'Visby',
      'Stralsund', 'Rostock', 'Wismar', 'Lüneburg', 'Brunswick', 'Magdeburg', 'Dortmund', 'Münster', 'Soest', 'Groningen',
      'Deventer', 'Kampen', 'Zwolle', 'Toruń', 'Elbląg', 'Königsberg', 'Kraków', 'Wrocław', 'Breslau', 'Greifswald',
      'Stettin', 'Szczecin', 'Stade', 'Hildesheim', 'Goslar', 'Hanover', 'Göttingen', 'Halle', 'Frankfurt an der Oder',
      'Duisburg', 'Wesel', 'Emmerich', 'Nijmegen', 'Arnhem', 'Zutphen', 'Hamelin', 'Uelzen', 'Salzwedel', 'Stendal',
      'Kolberg', 'Kołobrzeg', 'Elbing', 'Thorn', 'Dorpat', 'Hannover'],
    // a kontor (trading post) rather than a member, or a member only loosely or briefly
    maybe: ['Berlin', 'Kalmar', 'London', 'Bruges', 'Bergen', 'Novgorod', 'Stockholm', 'Antwerp', 'Oslo', 'Copenhagen', 'Kaliningrad', 'Vilnius',
      'Kaunas', 'Pskov', 'Turku', 'Ipswich', "King's Lynn", 'Boston', 'Hull', 'Bremerhaven', 'Kiel', 'Frankfurt',
      'Düsseldorf', 'Bonn', 'Utrecht', 'Amsterdam'],
    no: {},
  },
  {
    id: 'rhine-cities', title: 'Cities on the Rhine', kind: 'set', level: 2, types: ['city'],
    closed: true,
    members: ['Basel', 'Strasbourg', 'Cologne', 'Bonn', 'Düsseldorf', 'Mainz', 'Koblenz', 'Mannheim', 'Ludwigshafen',
      'Duisburg', 'Arnhem', 'Schaffhausen', 'Constance', 'Konstanz', 'Wiesbaden', 'Speyer', 'Worms', 'Leverkusen', 'Neuss',
      'Emmerich', 'Wesel', 'Bingen', 'Rüdesheim', 'Breisach', 'Kehl', 'Vaduz', 'Stein am Rhein', 'Rheinfelden'],
    // on a branch of the Rhine, or near it rather than on it
    maybe: ['Rotterdam', 'Karlsruhe', 'Nijmegen', 'Utrecht', 'Leiden', 'Chur', 'Krefeld'],
    no: {},
  },
  {
    id: 'danube-cities', title: 'Cities on the Danube', kind: 'set', level: 2, types: ['city'],
    closed: true,
    members: ['Vienna', 'Budapest', 'Bratislava', 'Belgrade', 'Ulm', 'Regensburg', 'Passau', 'Linz', 'Novi Sad', 'Ruse',
      'Vukovar', 'Ingolstadt', 'Krems', 'Esztergom', 'Galați', 'Brăila', 'Izmail', 'Vidin', 'Donaueschingen', 'Melk',
      'Neu-Ulm', 'Straubing', 'Komárno', 'Komárom', 'Mohács', 'Vác', 'Smederevo', 'Svishtov', 'Silistra', 'Tulcea',
      'Dürnstein', 'Tuttlingen', 'Sigmaringen'],
    no: {},
  },
  {
    id: 'thames-places', title: 'On the River Thames', kind: 'set', level: 2, types: ['city', 'town'],
    members: ['London', 'Oxford', 'Reading', 'Windsor', 'Eton', 'Henley', 'Marlow', 'Maidenhead', 'Kingston', 'Richmond',
      'Greenwich', 'Gravesend', 'Abingdon', 'Wallingford', 'Staines', 'Teddington', 'Twickenham', 'Putney', 'Hammersmith',
      'Chiswick', 'Battersea', 'Westminster', 'Tilbury', 'Woolwich', 'Lechlade', 'Cricklade', 'Goring', 'Pangbourne',
      'Sonning', 'Cookham', 'Bray', 'Datchet', 'Chertsey', 'Shepperton', 'Kew', 'Barnes', 'Fulham', 'Wapping', 'Erith',
      'Gravesend', 'Thurrock'],
    maybe: ['Southend', 'Dartford', 'Sheerness', 'Canvey Island'],
    no: {},
  },
];
