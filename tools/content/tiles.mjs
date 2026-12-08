// Every tile that appears in a puzzle, with the readings it can have beyond the
// ones the checker works out for itself (country names, capitals, and anything
// listed as a member of a category). The checker refuses a tile with no entry,
// so each new tile gets looked at once: is it also a river? an island? a city?
//
// Types: river lake island mountain volcano range sea strait canal gulf desert
// waterfall region us-state au-state province uk-nation territory city town
// former-name.

const T = {};
const add = (types, ...tiles) => { for (const t of tiles) T[t] = [...(T[t] || []), ...types]; };

// Nothing to add beyond what the checker already knows.
add([],
  'Nile', 'Zambezi', 'Limpopo', 'Niger', 'Bolivia', 'Mongolia', 'Nepal', 'Lima', 'Bern', 'Oslo', 'Doha', 'Peru',
  'Yemen', 'Spain', 'Oman', 'Crete', 'Corfu', 'Naxos', 'Herm', 'Muck', 'Yell', 'Hoy', 'Vienna', 'Bratislava',
  'Budapest', 'Belgrade', 'Muscat', 'Moscow', 'Athens', 'Bucharest', 'Huron', 'Amazon', 'Orinoco', 'Uruguay',
  'Paraguay', 'Austria', 'Laos', 'Zimbabwe', 'Brazil', 'Andorra', 'Mali', 'Everest', 'Aconcagua', 'Kilimanjaro',
  'Elbrus', 'Tanganyika', 'Turkana', 'Queensland', 'New South Wales', 'Valletta', 'Fiji', 'Tuvalu', 'New Zealand',
  'Qatar', 'Bahrain', 'Saudi Arabia', 'Kazakhstan', 'Azerbaijan', 'Iran', 'Russia', 'Astana', 'Tashkent',
  'Bishkek', 'Dushanbe', 'Ashgabat', 'Rabat', 'Khartoum', 'Baikal', 'Titicaca', 'Ladoga', 'Zambia', 'Uganda',
  'Rwanda', 'Burundi', 'Ecuador', 'Gabon', 'Kenya', 'Somalia', 'France', 'Greece', 'Chad', 'Mont Blanc',
  'Matterhorn', 'Jungfrau', 'Titlis', 'Elbe', 'Weser', 'Rhine', 'Seine', 'Garonne', 'Test', 'Dart', 'Mole',
  'Japan', 'Australia', 'Pakistan', 'Djibouti', 'Singapore', 'Monaco', 'Sunda', 'Barents', 'Weddell', 'Laptev',
  'Juneau', 'Pierre', 'Magellan', 'Bering', 'Torres', 'Fuji', 'Teide', 'Pinatubo', 'Kilauea', 'K2', 'Lhotse',
  'Makalu', 'Vinson', 'Kosciuszko', 'Rainier', 'Whitney', 'Sahara', 'Mojave', 'Kalahari', 'Atacama', 'Gobi', 'Thar',
  'Taklamakan', 'Negev', 'Simpson', 'Gibson', 'Tanami', 'Great Victoria', 'Portugal', 'Lesotho', 'Haiti', 'Gambia',
  'Thames', 'Severn', 'Trent', 'Mersey', 'Boston', 'Lincoln', 'Richmond', 'Sonoran', 'Painted', 'Utah', 'Arizona',
  'New Mexico', 'North Carolina', 'West Virginia', 'Louisiana', 'Virginia', 'Etna', 'Vesuvius', 'Norway', 'Sweden',
  'Finland', 'Poland', 'Switzerland', 'Thailand', 'Estonia', 'Latvia', 'Lithuania', 'Germany', 'Bothnia', 'Nairobi',
  'Accra', 'Dakar', 'Addis Ababa', 'Quito', 'Bogotá', 'Thimphu', 'Mexico City', 'Monrovia', 'Gaborone',
  'Brazzaville', 'Port Louis', 'Juba', 'Lomé', 'Apia', 'Suva', 'Volga', 'Amur', 'Kama', 'Oka', 'Yenisei', 'Lena',
  'Swan', 'Darling', 'Milk', 'Hobart', 'Halifax', 'Edmonton', 'Yarra', 'Murrumbidgee', 'Lachlan', 'Amundsen',
  'Togo', 'Samoa', 'Vanuatu', 'Kiribati', 'Palau', 'Colombia', 'Somalia', 'Indonesia', 'Israel', 'Tonga',
  'Majorca', 'Menorca', 'Ibiza', 'Formentera', 'Tenerife', 'Lanzarote', 'Fuerteventura', 'La Palma', 'Catalonia',
  'Andalusia', 'Aragon', 'Navarre', 'Bohemia', 'Silesia', 'Transylvania', 'Galicia', 'Skye', 'Arran', 'Islay', 'Mull',
  'Pennines', 'Pyrenees', 'Dolomites', 'Helvellyn', 'Skiddaw', 'Cairn Gorm', 'Pen y Fan', 'Ben Nevis', 'Snowdon',
  'Scafell Pike', 'Slieve Donard', 'Angel', 'Iguazu', 'Edward', 'Kivu', 'Caledonian', 'Rhodesia', 'Abyssinia',
  'Dahomey', 'Aegean', 'Ionian', 'Tyrrhenian', 'Ligurian', 'Lebanon', 'Tunisia', 'Croatia', 'Montenegro', 'Albania',
  'Slovenia', 'India', 'Turkey', 'Bulgaria', 'Romania', 'Ukraine', 'Belarus', 'Armenia', 'Moldova', 'Hungary',
  'Serbia', 'Slovakia', 'South Carolina', 'Maryland', 'Garda', 'Maggiore', 'Brienz', 'Denver', 'Austin', 'Phoenix',
  'Fredericton', 'Charlottetown', 'Whitehorse', 'New Orleans', 'St Louis', 'Baton Rouge', 'Jefferson City', 'Kerala',
  'Goa', 'Punjab', 'Assam', 'Ganges', 'Yamuna', 'Godavari', 'Brahmaputra', 'Yangtze', 'Salween', 'Pearl', 'Hekla',
  'Krakatoa', 'Mayon', 'Eiger', 'Pilatus', 'Säntis', 'Weisshorn', 'Meru', 'Elgon', 'Toubkal', 'Damavand', 'Zugspitze',
  'Triglav', 'Olympus', 'Texas', 'Carpentaria', 'Andes', 'Rockies', 'Appalachians', 'Cascades', 'Himalayas',
  'Karakoram', 'Hindu Kush', 'Pamirs', 'Drakensberg', 'Rwenzori', 'Tibesti', 'Atlas', 'Carpathians', 'Apennines',
  'Sierra Nevada', 'Baffin', 'Sumatra', 'Borneo', 'Potomac', 'Rio Grande', 'Ohio', 'Illinois', 'Wisconsin',
  'Minnesota', 'Helena', 'Salem', 'Juan de Fuca', 'Kuwait', 'Guyana', 'Chile', 'Venezuela', 'Namibia', 'Botswana',
  'Marshall Islands', 'Solomon Islands', 'Philippines', 'Malaysia', 'Vietnam', 'Cambodia', 'Myanmar', 'Algeria',
  'Italy', 'San Marino', 'Vatican City', 'Denmark', 'Netherlands', 'Belgium', 'Luxembourg', 'Guatemala', 'Bhutan',
  'Kyiv', 'Baku', 'Dili', 'Rome', 'Riga', 'China', 'Guinea', 'Maldives', 'Comoros', 'Mauritius', 'Seychelles',
  'Lugano', 'Garda', 'Yellowstone', 'Sri Lanka', 'Georgia', 'Tasman', 'Logan', 'Ross', 'Beaufort', 'Iseo',
  'Mauna Loa', 'Loire', 'Charente', 'Poitou', 'Neckar',
);

// Islands, and island nations.
add(['island'], 'Barbados', 'Grenada', 'Saint Lucia', 'Dominica', 'Cuba', 'Jamaica', 'Ireland', 'Iceland', 'Malta',
  'Cyprus', 'Madagascar', 'Bikini', 'Christmas', 'Easter', 'Ascension', 'Pentecost', 'Newfoundland', 'Java',
  'Timor', 'Greenland', 'Hispaniola', 'Capri', 'Elba', 'Rhodes', 'Rum', 'Alderney', 'Honshu', 'Kyushu', 'Hokkaido',
  'Shikoku', 'Sicily', 'Sardinia', 'Puerto Rico', 'Hormuz', 'Stromboli', 'Vulcano', 'Hawaii', 'Tasmania', 'Jura');
add(['territory'], 'Jersey', 'Guernsey', 'Bermuda', 'Puerto Rico', 'Greenland', 'Yukon', 'Cook');
add(['island'], 'Jersey', 'Guernsey', 'Bermuda', 'Ceylon', 'Victoria', 'Ross', 'Bass');

// Cities and towns.
add(['city'], 'Suez', 'Panama', 'Kiel', 'Corinth', 'Erie', 'Monaco', 'Kuwait', 'Akita', 'Chihuahua', 'Constance',
  'Geneva', 'Neuchâtel', 'Zurich', 'Lucerne', 'Zug', 'Thun', 'Lugano', 'Como', 'Koblenz', 'Strasbourg', 'Mainz',
  'Cologne', 'Messina', 'Malacca', 'Dover', 'Juneau', 'Pierre', 'Bismarck', 'Oxford', 'Reading', 'Kingston',
  'Boston', 'Lincoln', 'Richmond', 'Derby', 'Hereford', 'Parma', 'Asti', 'Gouda', 'Aden', 'Perth', 'Hobart',
  'Adelaide', 'Brisbane', 'Regina', 'Halifax', 'Edmonton', 'Denver', 'Austin', 'Phoenix', 'Sacramento',
  'Fredericton', 'Charlottetown', 'Whitehorse', 'Winnipeg', 'Memphis', 'New Orleans', 'St Louis', 'Baton Rouge',
  'Jackson', 'Madison', 'Jefferson City', 'Columbia', 'Boise', 'Helena', 'Salem', 'Manchester', 'Aqaba',
  'Leningrad', 'Stalingrad', 'Sverdlovsk', 'Königsberg', 'York', 'Georgetown', 'Wellington', 'Victoria', 'Stanley',
  'Darjeeling', 'Mocha', 'Erie', 'Valletta');
add(['town'], 'Balaclava', 'Cardigan', 'Tuxedo', 'Windsor', 'Cheddar', 'Edam', 'Stilton', 'Roquefort', 'Cognac',
  'Tequila', 'Gorgonzola', 'Asiago', 'Taleggio', 'Gruyère', 'Marsala', 'Prosecco', 'Glarus', 'Orange', 'Albert',
  'Brienz', 'Angus');

// Regions, counties, provinces and states.
add(['region'], 'Hampshire', 'Devon', 'Ayrshire', 'Galloway', 'Angus', 'Limousin', 'Champagne', 'Burgundy',
  'Brittany', 'Picardy', 'Lorraine', 'Provence', 'Tuscany', 'Lombardy', 'Piedmont', 'Umbria', 'Emmental', 'Brie',
  'Chianti', 'Akita', 'Chihuahua', 'Labrador', 'Moselle', 'Dordogne', 'Somme', 'Lot', 'Paraná', 'Malacca',
  'Tonkin', 'Turkana', 'Honshu', 'Kyushu', 'Hokkaido', 'Shikoku', 'Ticino', 'Uri', 'Valais', 'Glarus', 'Jura');
add(['province'], 'Labrador', 'Newfoundland');

// Other waters and landforms.
add(['river'], 'Devon', 'Ticino', 'Zaire', 'Boise', 'Jordan');
add(['sea'], 'Red', 'Black', 'White', 'Yellow', 'Labrador', 'Bismarck', 'Ross', 'Davis');
add(['lake'], 'Manitoba', 'Chad', 'Victoria');
add(['range'], 'Mackenzie', 'Jura');
add(['mountain'], 'Washington', 'Cook', 'Stanley', 'Kenya', 'Olympus');
add(['strait'], 'Victoria', 'Hudson', 'Davis', 'Cook', 'Dover', 'Georgia');
add(['gulf'], 'Suez', 'Corinth', 'Panama', 'Mexico', 'Ob', 'Riga', 'Finland', 'Thailand', 'Aden', 'Oman', 'Guinea',
  'California', 'Alaska', 'Aqaba');
add(['canal'], 'Suez', 'Panama', 'Kiel', 'Corinth', 'Erie', 'Albert', 'Welland', 'Manchester', 'Caledonian');
add(['former-name'], 'Zaire', 'Ceylon', 'Tanganyika', 'York', 'Rhodesia', 'Abyssinia', 'Dahomey');

// Everything else is fully described by its category memberships.
add([], 'Orange', 'Snake', 'Main', 'Wear', 'Superior', 'Michigan', 'Ontario', 'Alberta', 'Yukon', 'Mexico', 'Jersey',
  'Suriname', 'Malawi', 'Albert', 'Washington', 'Santiago', 'Constance', 'Moselle', 'Somme', 'Dordogne', 'Lot',
  'Hormuz', 'Messina', 'Hudson', 'Mackenzie', 'Colorado', 'Ob', 'Don', 'Murray', 'Davis', 'Niagara', 'Welland',
  'Aqaba', 'California', 'Alaska', 'Columbia', 'Tennessee', 'Delaware', 'Kingston', 'Ceylon', 'Zaire', 'Cook');
add([], 'Honduras', 'Nicaragua', 'Costa Rica', 'Turkmenistan', 'Uzbekistan', 'Kyrgyzstan', 'North Korea', 'Asunción', 'Castries', 'Port Moresby', 'Yamoussoukro', 'Paramaribo', 'Tunis', 'Minsk', 'Seoul', 'Mekong', 'Brunei', 'Timor-Leste', 'Bangladesh', 'Narmada', 'Krishna', 'Kaveri', 'Liechtenstein', 'United Kingdom', 'Canada', 'United States');
add(['river'], 'Belize', 'Kabul');
add(['province'], 'Buenos Aires');
add([], 'Volta', 'Okavango', 'Angola', 'Mozambique', 'Nigeria', 'Senegal', 'Tajikistan', 'Egypt', 'Libya', 'Syria', 'Iraq', 'Indiana', 'Pennsylvania', 'Mississippi', 'Missouri', 'Arkansas', 'British Columbia', 'Saskatchewan', 'Nova Scotia', 'Minneapolis', 'St Paul', 'Davenport', 'Dubuque', 'Maui', 'Oahu', 'Kauai', 'Molokai', 'Kos', 'Mykonos', 'Santorini', 'Lesbos', 'New Guinea', 'Usedom', 'Saint Martin');
add(['gulf'], 'St Lawrence');
add(['city'], 'Quebec');
add(['province'], 'Tierra del Fuego');
add([], 'Florida', 'Maine', 'Bosphorus', 'Korea', 'Lisbon', 'Prague', 'Warsaw', 'Balaton', 'Vänern', 'Alps', 'Vosges', 'Ardennes', 'Kampala', 'Lusaka', 'Kigali', 'Luanda', 'Canberra', 'Abuja', 'Islamabad', 'Karachi', 'Lagos', 'Almaty', 'Bombay', 'Madras', 'Peking', 'Calcutta');
add(['city'], 'Genoa');
add(['territory'], 'Gibraltar');
add(['island'], 'Taiwan');
add(['town'], 'Ohrid');
add(['region'], 'Rio de Janeiro');
add([], 'Kathmandu', 'Dhaka', 'Beijing', 'Kangchenjunga', 'Cho Oyu', 'Dhaulagiri', 'Manaslu', 'Paris', 'Manila', 'Tehran', 'Malé', 'Morocco', 'Mauritania', 'Basque Country', 'Castile', 'Dodoma', 'Asmara', 'Mogadishu', 'Eritrea', 'Sudan', 'DR Congo', 'South Sudan', 'Danube', 'Dnieper', 'Dniester', 'Southern Bug', 'Ulm', 'Linz', 'Passau', 'Novi Sad', 'Snowy', 'Derwent', 'Dominican Republic', 'South Korea', 'Stockholm', 'Copenhagen', 'Helsinki', 'Bellingshausen', 'Cabot', 'La Pérouse', 'Nassau', 'Roseau');
add(['city'], 'Valencia');
add(['island'], 'Tsushima');
add([], 'Isar', 'Czechia', 'Vistula', 'Oder', 'Neva', 'Daugava', 'Rhône', 'Saône', 'Marne', 'Alsace', 'Aquitaine', 'Auvergne', 'Dexter');
add(['city'], 'Inverness');
add(['region'], 'Ulster', 'Highland', 'Kerry');
add([], 'Argentina', 'South Africa', 'Magdalena', 'São Francisco', 'Madeira', 'Xingu', 'Kaieteur', 'Sutherland', 'Gullfoss', 'Benin', 'Burkina Faso', 'Equatorial Guinea', 'Congo', 'Benue', 'Ubangi', 'Tyne', 'Tay', 'Tees', 'Spey', 'Fitzroy', 'Tamar', 'Lewis', 'Harris', 'Iona', 'Tiree', 'Henley', 'Marlow', 'Maidenhead', 'Eton', 'Biel', 'Walen', 'Sempach', 'Murten', 'Schwyz', 'Vaud', 'Mönch', 'Tyrol', 'Styria', 'Carinthia', 'Krems', 'Melk', 'Vukovar', 'Esztergom', 'Basel', 'Bonn', 'Düsseldorf', 'Vaduz', 'Regensburg', 'Ingolstadt', 'Ruse', 'Galați', 'El Salvador', 'Caracas', 'Montevideo', 'UAE', 'Riyadh', 'Baghdad', 'Amman', 'Damascus', 'Arabian', 'Rub al Khali', 'Syrian', 'Dasht-e Kavir', 'Ethiopia', 'Namib');
add([], 'Afghanistan', 'Nanga Parbat', 'Broad Peak', 'Gasherbrum', 'Veneto', 'Liguria', 'Ischia', 'Lampedusa', 'Giglio', 'Orta', 'Trasimeno', 'Bolsena', 'Adriatic', 'Balearic', 'Levantine', 'Siam', 'Persia', 'Burma', 'Onega', 'Vättern', 'Tahoe', 'Frunze', 'Christiania', 'Smyrna', 'Angora', 'Alma-Ata', 'Kyoto', 'Taurus', 'Olympics', 'Sierra Madre', 'Adirondacks', 'Laurentians', 'Aïr', 'Ahaggar', 'Simien', 'Zagros', 'Tian Shan', 'Kunlun');
add([], 'Tanzania', 'Karisimbi', 'Ras Dashen', 'Tugela', 'Murchison', 'Kalambo', 'Augrabies');
add([], 'Cameroon', 'Central African Republic', 'Emi Koussi', 'Mulanje', 'Jebel Marra', 'Virunga', 'Aberdare', 'Ethiopian Highlands', 'Tryfan', 'Ben Lomond', 'Elbert', 'Hood', 'Wilhelm', 'Tweed', 'Exe', 'Ural', 'Pechora', 'Neman', 'Narva', 'Torne', 'Kemijoki', 'Altai', 'Sayan', 'Verkhoyansk', 'Stanovoy');
add([], 'Bali', 'Flores', 'Banda', 'Lombok', 'Komodo', 'Sulawesi', 'Sumba', 'Great Britain', 'Ellesmere', 'Cretan', 'Alboran', 'Thracian', 'Crimea', 'Kamchatka', 'Yucatán', 'Jutland', 'Karakum', 'Kyzylkum', 'Lanai', 'Niihau', 'Kahoolawe');
add([], 'Carstensz', 'Chihuahuan', 'Yosemite', 'Terek', 'Moskva', 'Kolyma', 'Northern Dvina', 'Türkiye', 'Oregon', 'Vermont', 'Montana', 'Idaho', 'Luzon', 'Cebu', 'Leyte', 'Negros', 'Sibuyan', 'Camotes', 'Hebrides', 'Andaman', 'Coll', 'Eigg', 'Hydra', 'Paros', 'Milos', 'Zakynthos', 'Hamburg', 'Bremen', 'Lübeck', 'Rostock', 'Saxony-Anhalt', 'Rhineland-Palatinate', 'Baden-Württemberg', 'Hesse', 'Tallinn', 'Dublin', 'Duisburg', 'Speyer', 'Worms', 'Cotopaxi', 'Illimani', 'El Misti', 'Alpamayo', 'Musala', 'Fitz Roy', 'Pico Bolívar', 'Ucayali', 'Marañón', 'Putumayo', 'Pilcomayo', 'Palawan', 'Samar', 'Mindanao', 'Bohol', 'Seram', 'Halmahera', 'Madura', 'Nias', 'Ambon', 'Nauru', 'Micronesia', 'Papua New Guinea', 'Sinai', 'Gallipoli', 'Kola', 'Absheron', 'Bahamas', 'Ivory Coast', 'Liberia', 'Sierra Leone');
add(['endonym'], 'Shqipëria', 'Hrvatska', 'Magyarország', 'Eesti', 'Sakartvelo', 'Hayastan', 'Hellas', 'Nippon', 'Deutschland', 'Italia', 'Nederland', 'Türkiye');
add([], 'Dom', 'Panay', 'Mindoro');
add([], 'Corsica');
add([], 'Campania', 'Calabria', 'Lazio', 'Lipari', 'Djerba', 'Gozo', 'New Brunswick', 'Nunavut', 'Toronto', 'Yellowknife', 'Iqaluit', 'Formosa', 'Gold Coast', 'Upper Volta', 'Nyasaland');

// Added with the fame rework.
add([], 'Monte Rosa', 'Grossglockner', 'Table Mountain', 'Ararat', 'Annapurna', 'Indus', 'Sutlej', 'Dardanelles', 'Loch Ness', 'Windermere', 'Denali', 'Monte Rosa', 'Libyan', 'Nubian', 'Danakil', 'Patagonian', 'Great Sandy',
  'Rhine Falls', 'Reichenbach', 'Negro', 'Hawkesbury', 'Erie', 'Neva', 'Dnieper', 'Murano',
  'Balkans', 'Cairngorms', 'Black Forest', 'Tatras', 'Massif Central', 'Majorca', 'Catskills',
  'Ozarks', 'Tetons', 'Smoky Mountains', 'Celebes', 'Sumbawa',
  'Solomon', 'Marmara', 'Judean', 'Wadi Rum', 'Bharat', 'Barra', 'Boracay', 'Sulu', 'Molucca', 'Brasília', 'McKinley',
  'Peloponnese', 'Polska', 'Suomi', 'España', 'Sverige', 'Norge', 'Libyan', 'La Paz', 'Sucre', 'St Helens', 'Taal', 'Tambora', 'Merapi', 'São Tomé and Príncipe',
  'Antananarivo', 'Santo Domingo', 'Eswatini', 'Mauritius', 'Maputo', 'Harare', 'Lilongwe', 'Windhoek', 'Pretoria');

// Famous members for Easy groups (see EASY in categories.mjs).
add(['city'], 'Naples', 'Venice', 'Murcia', 'Brandenburg', 'New York', 'London');
add(['river'], 'Alabama', 'Connecticut', 'Kansas', 'Kentucky', 'Avon', 'Dee');
add(['island'], 'Rhode Island');
add(['region'], 'Galilee', 'Madrid');
add([], 'Reykjavik', 'Berlin', 'Amsterdam', 'Brussels', 'Sydney', 'Melbourne', 'Trinidad and Tobago', 'Spree', 'Clyde',
  'Humber', 'Loch Lomond', 'Lough Neagh', 'Great Salt Lake', 'Kefalonia', 'Ithaca', 'Sark', 'Gran Canaria', 'Orkney',
  'Shetland', 'Iberian', 'Scandinavian', 'Balkan', 'Korean', 'Malay', 'Baja California', 'Popocatépetl', 'Grand',
  'Persian', 'Normandy', 'Gascony', 'Languedoc', 'Savoy', 'Apulia', 'Asturias', 'Bavaria', 'Saxony', 'Lower Saxony',
  'Thuringia', 'Rajasthan', 'Gujarat', 'Bihar', 'West Bengal', 'Tamil Nadu', 'Iowa', 'Massachusetts', 'Nebraska',
  'Nevada', 'New Hampshire', 'New Jersey', 'North Dakota', 'Oklahoma', 'South Dakota', 'Wyoming', 'South Australia',
  'Western Australia');

export default T;
add(['territory'], 'Falkland Islands', 'Cayman Islands');

// How well known each tile is. Most tiles are names a keen general-knowledge player
// would recognise. These are the specialist ones: places a well-read person could
// fairly never have heard of. The checker allows at most two in a puzzle, at most
// one in a group, and only in the Hard and Hardest groups, so every group can be
// reasoned out from places people know. When adding a tile, decide whether it
// belongs here.
export const SPECIALIST = new Set([
  // rivers
  'Kama', 'Oka', 'Godavari', 'Salween', 'Benue', 'Ubangi', 'Narmada', 'Kaveri', 'Terek', 'Pechora', 'Kolyma',
  'Northern Dvina', 'Neman', 'Narva', 'Torne', 'Kemijoki', 'Magdalena', 'São Francisco', 'Xingu', 'Murrumbidgee',
  'Lachlan', 'Fitzroy', 'Ucayali', 'Marañón', 'Putumayo', 'Pilcomayo', 'Southern Bug', 'Daugava',
  // lakes
  'Onega', 'Vättern', 'Vänern', 'Biel', 'Walen', 'Sempach', 'Murten', 'Orta', 'Trasimeno', 'Bolsena', 'Edward',
  // mountains and ranges
  'Mönch', 'Dom', 'Säntis', 'Weisshorn', 'Pilatus', 'Tryfan', 'Elbert', 'Wilhelm', 'Stanley', 'Logan', 'Carstensz',
  'Illimani', 'El Misti', 'Alpamayo', 'Musala', 'Cho Oyu', 'Dhaulagiri', 'Manaslu', 'Gasherbrum', 'Broad Peak',
  'Emi Koussi', 'Mulanje', 'Jebel Marra', 'Elgon', 'Damavand', 'Karisimbi', 'Ras Dashen', 'Slieve Donard',
  'Pico Bolívar', 'Tibesti', 'Aïr', 'Ahaggar', 'Simien', 'Virunga', 'Aberdare', 'Sayan', 'Verkhoyansk', 'Stanovoy',
  // islands and peninsulas
  'Sumba', 'Flores', 'Banda', 'Ellesmere', 'Panay', 'Mindoro', 'Coll', 'Eigg', 'Giglio', 'Usedom', 'Lanai', 'Niihau',
  'Kahoolawe', 'Samar', 'Bohol', 'Seram', 'Halmahera', 'Madura', 'Nias', 'Ambon', 'Kola', 'Absheron',
  // seas and straits
  'Laptev', 'Cretan', 'Alboran', 'Thracian', 'Bellingshausen', 'Sibuyan', 'Camotes', 'Sunda', 'Cabot', 'La Pérouse',
  'Tsushima',
  // deserts and waterfalls
  'Simpson', 'Gibson', 'Tanami', 'Dasht-e Kavir', 'Karakum', 'Kyzylkum', 'Kaieteur', 'Sutherland', 'Gullfoss',
  'Tugela', 'Murchison', 'Kalambo', 'Augrabies',
  // towns, regions, canals and other names
  'Ruse', 'Galați', 'Krems', 'Melk', 'Vukovar', 'Esztergom', 'Davenport', 'Dubuque', 'Glarus', 'Uri', 'Welland',
  'Frunze', 'Sverdlovsk', 'Castries', 'Roseau', 'Iqaluit', 'Dexter',
  'Sakartvelo', 'Hayastan', 'Shqipëria', 'Magyarország', 'Eesti',
]);
