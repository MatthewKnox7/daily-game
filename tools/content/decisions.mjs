// Hand-checked answers to the checker's questions: a tile that has the right type
// for a category but is not in its member list. `no` = checked, does not fit;
// `maybe` = arguable, so never put it beside this category; `members` = it fits.
// Run `node tools/check.mjs --questions` to list what still needs an answer.

export default {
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
  'peaks-people': { no: ['Fuji', 'K2', 'Lhotse', 'Makalu', 'Aconcagua', 'Mauna Loa'] },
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
      'Lincoln', 'Madison', 'Jefferson City'],
  },
  'rivers-china': { no: ['Ganges', 'Yamuna', 'Godavari'] },
  'rivers-india': { no: ['Yangtze', 'Yellow', 'Salween', 'Pearl'] },
  'african-peaks': { no: ['Eiger', 'Pilatus', 'Säntis', 'Weisshorn', 'Damavand', 'Zugspitze', 'Triglav', 'Olympus'] },
  'highest-peaks': { no: ['Eiger', 'Pilatus', 'Säntis', 'Weisshorn', 'Meru', 'Elgon'] }, // Meru and Elgon are not their country's highest
  'alpine-peaks': { no: ['Stanley', 'Meru', 'Elgon', 'Toubkal', 'Damavand', 'Olympus'] },
};
