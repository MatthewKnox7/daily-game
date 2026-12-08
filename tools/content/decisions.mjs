// Hand-checked answers to the checker's questions: a tile that has the right type
// for a category but is not in its member list. `no` = checked, does not fit;
// `maybe` = arguable, so never put it beside this category; `members` = it fits.
// Run `node tools/check.mjs --questions` to list what still needs an answer.

const D = {
  'garments': {
    no: ['Crete', 'Corfu', 'Rhodes', 'Naxos', 'Alderney', 'Herm', 'Rum', 'Muck', 'Yell', 'Hoy', 'Thames', 'Severn',
      'Trent', 'Mersey', 'Reading', 'Windsor', 'Kingston', 'Boston', 'Lincoln', 'Dover', 'Richmond'],
  },
  'greek-islands': {
    no: ['Jersey', 'Guernsey', 'Alderney', 'Herm', 'Bikini', 'Bermuda', 'Rum', 'Muck', 'Yell', 'Hoy'],
  },
  'rivers-sa': { no: ['Niger'] },
  'dog-breeds': {
    // Kishu is a Japanese breed; Kyushu is not.
    no: ['Everest', 'Aconcagua', 'Kilimanjaro', 'Elbrus', 'Honshu', 'Kyushu', 'Christmas', 'Easter', 'Ascension', 'Pentecost'],
  },
  'union-jack': { no: ['Washington'] },
  'rhine-cities': { no: ['Geneva', 'Neuchâtel', 'Zurich'] },
  'rivers-france': { no: ['Elbe', 'Weser', 'Devon', 'Test', 'Dart', 'Mole', 'Neckar'] },
  'rivers-germany': { no: ['Seine', 'Garonne', 'Dordogne', 'Somme', 'Devon', 'Lot', 'Test', 'Dart', 'Mole', 'Loire', 'Charente'] },
  'cattle-breeds': {
    no: ['Elbe', 'Weser', 'Rhine', 'Neckar', 'Moselle', 'Seine', 'Dordogne', 'Somme', 'Lot', 'Test', 'Dart', 'Mole', 'Picardy',
      'Lorraine', 'Provence', 'Cheddar', 'Edam', 'Stilton', 'Roquefort', 'Champagne', 'Burgundy', 'Cognac', 'Tequila',
      'Loire', 'Charente', 'Poitou'],
  },
  'rivers-word': {
    members: [],
    // a seine is a fishing net; a rhine (rhyne) is a Somerset drainage ditch
    maybe: ['Seine', 'Rhine'],
    no: ['Elbe', 'Weser', 'Moselle', 'Garonne', 'Dordogne', 'Somme', 'Devon', 'Volga', 'Amur', 'Kama', 'Oka',
      'Mackenzie', 'Yenisei', 'Loire', 'Charente', 'Ob', 'Lena', 'Neckar'],
  },
  'volcanoes': {
    no: ['K2', 'Lhotse', 'Makalu', 'Everest', 'Vinson', 'Kosciuszko', 'Whitney', 'Logan', 'Cook', 'Sicily', 'Sardinia',
      'Capri', 'Elba', 'Eiger', 'Pilatus', 'Säntis', 'Weisshorn', 'Stanley', 'Toubkal', 'Zugspitze', 'Triglav', 'Olympus'],
  },
  'thames-places': { no: ['Boston', 'Lincoln', 'Dover', 'Derby', 'Tuxedo', 'Panama'] },
  'cheeses': {
    no: ['Brittany', 'Picardy', 'Lorraine', 'Provence', 'Champagne', 'Burgundy', 'Cognac', 'Tequila', 'Hereford', 'Angus',
      'Galloway', 'Limousin', 'Etna', 'Vesuvius', 'Stromboli', 'Vulcano', 'Tuscany', 'Lombardy', 'Piedmont', 'Umbria',
      'Sicily', 'Sardinia', 'Capri', 'Elba', 'Como', 'Garda', 'Maggiore', 'Lugano', 'Lucerne', 'Thun', 'Brienz', 'Zug',
      'Chianti', 'Asti', 'Marsala', 'Prosecco', 'Iseo', 'Poitou'],
  },
  'drinks': {
    maybe: ['Garda'], // Garda DOC wine
    no: ['Brittany', 'Picardy', 'Lorraine', 'Provence', 'Cheddar', 'Edam', 'Stilton', 'Roquefort', 'Hereford', 'Angus',
      'Galloway', 'Limousin', 'Como', 'Maggiore', 'Lugano', 'Lucerne', 'Thun', 'Brienz', 'Zug', 'Gruyère', 'Emmental',
      'Gouda', 'Brie', 'Kerala', 'Goa', 'Punjab', 'Ganges', 'Yamuna', 'Godavari', 'Brahmaputra', 'Yangtze', 'Yellow',
      'Salween', 'Pearl', 'Iseo', 'Poitou'],
  },
  'regions-france': { no: ['Angus', 'Galloway'] },
  'rivers-arctic': { no: ['Volga', 'Amur', 'Kama', 'Oka', 'Don', 'Swan', 'Darling', 'Milk'] },
  'rivers-russia': { no: ['Mackenzie', 'Swan', 'Darling', 'Milk'] },
  'historic-regions': { no: ['Catalonia', 'Andalusia', 'Aragon', 'Navarre'] }, // historic, but Iberian
  'regions-spain': { no: ['Bohemia', 'Silesia', 'Transylvania'] },
  'mississippi-cities': {
    // Jackson is on the Pearl; Jefferson City on the Missouri
    no: ['Denver', 'Austin', 'Phoenix', 'Sacramento', 'Fredericton', 'Charlottetown', 'Whitehorse', 'Winnipeg', 'Jackson',
      'Lincoln', 'Madison', 'Jefferson City', 'Quebec', 'New York', 'Columbia', 'Ottawa'],
  },
  'rivers-china': { no: ['Ganges', 'Yamuna', 'Godavari', 'Narmada', 'Krishna', 'Kaveri'], maybe: ['Indus', 'Sutlej'] }, // both rise in Tibet
  'rivers-india': { no: ['Yangtze', 'Yellow', 'Salween', 'Pearl', 'Amur', 'Mekong'] },
  'african-peaks': { no: ['Eiger', 'Pilatus', 'Säntis', 'Weisshorn', 'Damavand', 'Zugspitze', 'Triglav', 'Olympus'] },
  'highest-peaks': {
    // Meru and Elgon are not their country's highest; nor Cotopaxi (Chimborazo), Illimani (Sajama), El Misti, Fitz Roy,
    // Elbert and Hood (Denali), Table Mountain
    no: ['Eiger', 'Pilatus', 'Säntis', 'Weisshorn', 'Meru', 'Elgon', 'Cotopaxi', 'Illimani', 'El Misti', 'Fitz Roy',
      'Elbert', 'Hood', 'Table Mountain'],
    members: ['Wilhelm', 'Karisimbi'], // Papua New Guinea's and Rwanda's highest
  },
  'alpine-peaks': { no: ['Stanley', 'Meru', 'Elgon', 'Toubkal', 'Damavand', 'Olympus'] },
  // A country's old name is not a city's, and the other way round.
  'former-city-names': {
    no: ['Siam', 'Persia', 'Burma', 'Ceylon', 'Formosa', 'Gold Coast', 'Upper Volta', 'Kampuchea', 'Zaire', 'Rhodesia',
      'Abyssinia', 'Dahomey', 'Swaziland', 'Bechuanaland', 'Nyasaland', 'Basutoland', 'Tanganyika', 'Dutch Guiana',
      'British Honduras', 'East Pakistan', 'Muscovy'],
  },
  'former-country-names': {
    no: ['Bombay', 'Madras', 'Calcutta', 'Peking', 'Canton', 'Saigon', 'Constantinople', 'Byzantium', 'Leningrad',
      'Petrograd', 'Stalingrad', 'Edo', 'Batavia', 'Salisbury', 'Léopoldville', 'Königsberg', 'Danzig', 'Christiania',
      'Rangoon', 'Dacca', 'Bytown', 'Pressburg', 'Smyrna', 'Angora', 'New Amsterdam', 'Sverdlovsk'],
  },
  'peaks-people': {
    no: ['Fuji', 'K2', 'Lhotse', 'Makalu', 'Aconcagua', 'Mauna Loa', 'Chimborazo', 'Cotopaxi', 'Ojos del Salado',
      'Illimani', 'Sajama', 'El Misti', 'Kilimanjaro', 'Mont Blanc', 'Kenya', 'Cameroon', 'Mulanje', 'Karisimbi',
      'Table Mountain'],
    // Huascarán may be named after the Inca Huáscar; Ras Dashen after a ras (a lord); Kinabalu only by legend
    // Denali has been officially Mount McKinley again in the US since 2025
    maybe: ['Huascarán', 'Ras Dashen', 'Kinabalu', 'Denali'],
  },
  'former-capitals': {
    // current capitals that never moved
    no: ['Canberra', 'Abuja', 'Islamabad', 'Naypyidaw', 'Belmopan', 'New Delhi', 'Gaborone', 'Kampala', 'Lusaka',
      'Kigali', 'Luanda', 'Maputo'],
  },
};

// Later answers, merged into the table above (a category may appear more than once here).
const MORE = [
  ['cheeses', { no: ['Apennines', 'Balkans', 'Dolomites', 'Massif Central', 'Dublin', 'Prague', 'Budapest', 'Stockholm'] }],
  ['drinks', { no: ['Apennines', 'Balkans', 'Dolomites', 'Massif Central', 'Dublin', 'Prague', 'Budapest', 'Stockholm'] }],
  ['cattle-breeds', { no: ['Dublin', 'Prague', 'Budapest', 'Stockholm'] }],
  ['volcanoes', { no: ['Cebu', 'Palawan', 'Mindanao', 'Luzon', 'Sumatra', 'Java', 'Bali', 'Lombok', 'Fiji', 'Nauru', 'Micronesia', 'Papua New Guinea'] }], // islands with volcanoes on them, not volcanoes
  ['rivers-uk', { no: ['Brisbane'] }],
  ['thames-places', { no: ['Brisbane'] }],
  ['rivers-word', { no: ['Dnieper', 'Neva', 'Irtysh'] }],
  ['rivers-sa', { no: ['Victoria', 'Niagara', 'Rhine Falls', 'Reichenbach'] }],
  ['drinks', { no: ['Krishna'] }],
  ['volcanoes', { no: ['Monte Rosa', 'Jungfrau', 'Matterhorn', 'Grossglockner', 'Table Mountain'] }], // granite, gneiss and sandstone
  ['alpine-peaks', { no: ['Table Mountain'] }],
  ['highest-peaks', { no: ['Jungfrau', 'Table Mountain'] }],
  ['union-jack', { no: ['New Brunswick', 'Nunavut', 'Alberta', 'Quebec', 'Saskatchewan', 'Nova Scotia', 'Yukon'] }], // their flags carry no Union Jack
  ['regions-spain', { no: ['Sicily', 'Corsica'] }], // regions of Italy and France
  ['regions-italy', { no: ['Corsica'] }], // French since 1768, though Genoese before
  ['historic-regions', { no: ['Sicily', 'Corsica'] }],
  ['volcanoes', { no: ['Carstensz', 'Puncak Jaya'] }], // limestone
  ['highest-peaks', { no: ['Licancabur', 'Tupungato', 'Baker'] }],
  ['peaks-people', { no: ['Licancabur', 'Tupungato'] }],
  ['highest-peaks', { no: ['Cader Idris', 'Tryfan', 'Ben Lomond'] }],
  ['peaks-people', { no: ['Tryfan', 'Ben Lomond', 'Rysy'], maybe: ['Cader Idris'] }], // the chair of Idris, a legendary giant
  ['highest-peaks', { no: ['Alpamayo', 'Cerro Torre', 'Helvellyn', 'Skiddaw', 'Ben Macdui', 'Pen y Fan', 'Cotopaxi', 'Illimani',
    'El Misti', 'Fitz Roy', 'Vinson', 'Rainier', 'Elbert', 'Matterhorn'] }],
  ['peaks-people', { no: ['Alpamayo', 'Cerro Torre', 'Scafell Pike', 'Helvellyn', 'Skiddaw', 'Pen y Fan', 'Sajama', 'Illimani',
    'El Misti', 'Snowdon'], members: ['Slieve Donard'], maybe: ['Ben Macdui'] }], // St Domangard; 'son of Duff'
  ['former-capitals', { maybe: ['Mainz', 'Koblenz', 'Cologne', 'Mannheim', 'Wiesbaden', 'Heidelberg', 'Düsseldorf', 'Munich',
    'Dresden', 'Stuttgart', 'Hanover'], no: ['Duisburg', 'Speyer', 'Worms', 'Warsaw', 'Bern', 'Amsterdam', 'Brussels'] }],
  ['former-country-names', { no: ['Frunze', 'Alma-Ata', 'Tsaritsyn', 'Lourenço Marques', 'Akmola', 'Nur-Sultan', 'Bathurst',
    'Usumbura', 'Fort-Lamy', 'Yedo', 'Tenochtitlan', 'York', 'Pile o’ Bones'] }],
  ['former-capitals', { maybe: ['Victoria'] }], // capital of colonial Hong Kong
  ['alpine-peaks', { no: ['Kilimanjaro', 'Aconcagua', 'Elbrus', 'Musala', 'Teide', 'Vinson', 'Rainier', 'Whitney', 'Logan',
    'Elbert', 'Denali', 'Everest', 'K2', 'Olympus', 'Toubkal', 'Ararat', 'Fuji'],
    members: ['Dufourspitze'], maybe: ['Kosciuszko', 'Cook', 'Aoraki'] }], // Australian and Southern Alps
  ['dog-breeds', { no: ['New Brunswick', 'Prince Edward Island', 'Nunavut', 'Northwest Territories', 'California', 'Arizona',
    'New Mexico', 'Texas', 'Kyushu', 'Honshu'], maybe: ['Newfoundland and Labrador'] }],
  ['rivers-russia', { no: ['Yukon', 'Mackenzie'] }],
  ['volcanoes', { no: ['Illimani', 'Huascarán'] }],
  ['highest-peaks', { no: ['Rainier', 'Whitney', 'Piz Bernina', 'Weisshorn', 'Matterhorn', 'Eiger'], members: ['Dufourspitze'],
    maybe: ['Dom'] }], // the Dom is the highest peak wholly inside Switzerland
  ['mississippi-cities', { no: ['Boston', 'Dover', 'Richmond', 'Washington', 'Lincoln'] }],
  ['rivers-arctic', { no: ['Ural', 'Kuban', 'Terek', 'Yukon', 'Volga', 'Don'] }],
  ['peaks-people', { no: ['Zugspitze', 'Grossglockner', 'Triglav', 'Musala', 'Toubkal', 'Monte Rosa', 'Weisshorn', 'Piz Bernina'],
    members: ['Dufourspitze'], maybe: ['Dom'] }], // Dufour the surveyor; the Dom for a canon of Sion
  ['former-capitals', { members: ['Alma-Ata'],
    maybe: ['Canton', 'Saigon', 'Léopoldville', 'Dacca', 'Königsberg', 'Danzig', 'Pressburg', 'New Amsterdam',
      'Usumbura', 'Tenochtitlan', 'Yedo'],
    no: ['Peking', 'Frunze', 'Christiania', 'Smyrna', 'Angora', 'Bytown', 'Stalingrad', 'Tsaritsyn', 'Sverdlovsk', 'Bathurst',
      'Fort-Lamy', 'Lourenço Marques', 'Akmola', 'Nur-Sultan', 'Pile o’ Bones'] }],
  ['rivers-china', { no: ['White'], maybe: ['Black'] }], // the Black River (Da) rises in Yunnan
  ['historic-regions', { no: ['Berlin', 'Hamburg', 'Bremen', 'Saxony-Anhalt', 'North Rhine-Westphalia', 'Rhineland-Palatinate',
    'Baden-Württemberg', 'Bern'],
    maybe: ['Saarland', 'Bavaria', 'Saxony', 'Hesse', 'Thuringia', 'Brandenburg', 'Mecklenburg', 'Schleswig-Holstein', 'Lower Saxony'] }],
  ['former-capitals', { maybe: ['Leningrad', 'Petrograd', 'Constantinople', 'Edo', 'Batavia', 'Rangoon', 'Salisbury', 'Byzantium'] }],
  ['rivers-australia', { no: ['Tyne', 'Tay', 'Tees', 'Spey', 'Thames', 'Severn', 'Trent', 'Tweed', 'Humber'],
    maybe: ['Clyde', 'Ouse', 'Wye', 'Mersey', 'Esk', 'Forth', 'Leven', 'Don', 'Cam'] }], // Tasmania reuses English names
  ['rivers-uk', { no: ['Murray', 'Burdekin', 'Hawkesbury', 'Torrens', 'Lachlan', 'Fitzroy', 'Darling', 'Murrumbidgee', 'Yarra', 'Snowy', 'Swan'] }],
  ['rivers-africa', { no: ['Paraguay', 'Uruguay', 'Jordan', 'India'] }],
  ['regions-italy', { no: ['Zug', 'Bern', 'Schwyz', 'Vaud', 'Fribourg', 'Graubünden', 'Lucerne', 'Uri', 'Ticino', 'Geneva', 'Zurich', 'Valais'] }],
  ['rivers-germany', { no: ['Vistula', 'Neva', 'Daugava', 'Neman', 'Narva', 'Dnieper', 'Dniester', 'Southern Bug'] }],
  ['rivers-baltic', { no: ['Rhine', 'Main', 'Danube', 'Isar', 'Elbe', 'Weser', 'Moselle'] }], // North Sea or Black Sea
  ['garments', {
    no: ['Brittany', 'Normandy', 'Burgundy', 'Alsace', 'Aquitaine', 'Gascony', 'Auvergne', 'Limousin', 'Savoy', 'Anjou',
      'Seine', 'Rhône', 'Garonne', 'Saône', 'Marne', 'Meuse', 'Tarn', 'Vienne', 'Allier', 'Isère', 'Highland', 'Kerry',
      'Dexter', 'Sussex', 'Simmental', 'Holstein', 'Aberdeen'],
  }],
  ['cattle-breeds', {
    no: ['Alsace', 'Aquitaine', 'Auvergne', 'Savoy', 'Rhône', 'Saône', 'Marne', 'Tarn', 'Vienne', 'Allier', 'Isère',
      'Wellington', 'Inverness', 'Ulster', 'Chesterfield', 'Balmoral', 'Homburg', 'Fez', 'Oxford'],
    maybe: ['Anjou', 'Meuse'], // the Maine-Anjou and Meuse-Rhine-Issel breeds
  }],
  ['highest-peaks', { no: ['Vinson'] }], // Antarctica has no country
];

for (const [id, d] of MORE) {
  const e = (D[id] ||= {});
  for (const k of ['no', 'maybe', 'members']) if (d[k]) e[k] = [...(e[k] || []), ...d[k]];
}

export default D;
