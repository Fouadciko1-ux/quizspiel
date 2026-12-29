// 193 UN-Mitglieder und die beiden Beobachterstaaten Vatikanstadt und Palästina.
// Abgeglichen mit world-countries 5.1.0 (Struktur, Regionen, Hauptstädte), deutsche Namen und Sonderfälle von Hand gepflegt.
// Felder: Code, Land, Hauptstadt, Bekanntheit 1–3, Region, andere Städte des Landes (als falsche Antworten),
// gesperrt (nie als falsche Antwort, weil teilweise richtig), Hinweis
const DATA = `
ad|Andorra|Andorra la Vella|2|Southern Europe|||
ae|Vereinigte Arabische Emirate|Abu Dhabi|1|Western Asia|Dubai,Schardscha||
af|Afghanistan|Kabul|2|Southern Asia|Kandahar,Herat||
ag|Antigua und Barbuda|Saint John's|3|Caribbean|||
al|Albanien|Tirana|2|Southeast Europe|Durrës||
am|Armenien|Jerewan|2|Western Asia|Gjumri||
ao|Angola|Luanda|2|Middle Africa|Huambo||
ar|Argentinien|Buenos Aires|1|South America|Córdoba,Rosario||
at|Österreich|Wien|1|Central Europe|Salzburg,Graz,Innsbruck||
au|Australien|Canberra|1|Australia and New Zealand|Sydney,Melbourne,Perth||
az|Aserbaidschan|Baku|2|Western Asia|Gandscha||
ba|Bosnien und Herzegowina|Sarajevo|2|Southeast Europe|Mostar,Banja Luka||
bb|Barbados|Bridgetown|3|Caribbean|||
bd|Bangladesch|Dhaka|2|Southern Asia|Chittagong||
be|Belgien|Brüssel|1|Western Europe|Antwerpen,Brügge,Gent||
bf|Burkina Faso|Ouagadougou|3|Western Africa|Bobo-Dioulasso||
bg|Bulgarien|Sofia|1|Southeast Europe|Warna,Plowdiw||
bh|Bahrain|Manama|2|Western Asia|||
bi|Burundi|Gitega|3|Eastern Africa||Bujumbura|Seit 2019, davor Bujumbura
bj|Benin|Porto-Novo|3|Western Africa||Cotonou|Die Regierung sitzt in Cotonou
bn|Brunei|Bandar Seri Begawan|3|South-Eastern Asia|||
bo|Bolivien|Sucre|2|South America|Santa Cruz,Cochabamba|La Paz|Die Regierung sitzt in La Paz
br|Brasilien|Brasília|1|South America|Rio de Janeiro,São Paulo,Salvador da Bahia||
bs|Bahamas|Nassau|2|Caribbean|Freeport||
bt|Bhutan|Thimphu|3|Southern Asia|Paro||
bw|Botsuana|Gaborone|3|Southern Africa|Francistown||
by|Belarus|Minsk|2|Eastern Europe|Brest,Gomel||
bz|Belize|Belmopan|3|Central America|Belize City||
ca|Kanada|Ottawa|1|North America|Toronto,Montreal,Vancouver||
cd|Demokratische Republik Kongo|Kinshasa|2|Middle Africa|Lubumbashi,Goma||
cf|Zentralafrikanische Republik|Bangui|3|Middle Africa|||
cg|Republik Kongo|Brazzaville|3|Middle Africa|Pointe-Noire||
ch|Schweiz|Bern|1|Western Europe|Zürich,Genf,Basel||Offiziell „Bundesstadt“
ci|Elfenbeinküste|Yamoussoukro|2|Western Africa||Abidjan|Viele Ämter sitzen in Abidjan
cl|Chile|Santiago de Chile|1|South America|Valparaíso,Concepción||
cm|Kamerun|Yaoundé|2|Middle Africa|Duala||
cn|China|Peking|1|Eastern Asia|Shanghai,Hongkong,Guangzhou||
co|Kolumbien|Bogotá|1|South America|Medellín,Cartagena,Cali||
cr|Costa Rica|San José|2|Central America|Limón||
cu|Kuba|Havanna|1|Caribbean|Santiago de Cuba,Varadero||
cv|Kap Verde|Praia|3|Western Africa|Mindelo||
cy|Zypern|Nikosia|2|Southern Europe|Limassol,Paphos||
cz|Tschechien|Prag|1|Central Europe|Brünn,Ostrava||
de|Deutschland|Berlin|1|Western Europe|Hamburg,München,Köln,Bonn||
dj|Dschibuti|Dschibuti-Stadt|3|Eastern Africa|||
dk|Dänemark|Kopenhagen|1|Northern Europe|Aarhus,Odense||
dm|Dominica|Roseau|3|Caribbean|||
do|Dominikanische Republik|Santo Domingo|2|Caribbean|Punta Cana||
dz|Algerien|Algier|2|Northern Africa|Oran,Constantine||
ec|Ecuador|Quito|2|South America|Guayaquil,Cuenca||
ee|Estland|Tallinn|2|Northern Europe|Tartu||
eg|Ägypten|Kairo|1|Northern Africa|Alexandria,Luxor,Hurghada||
er|Eritrea|Asmara|3|Eastern Africa|Massawa||
es|Spanien|Madrid|1|Southern Europe|Barcelona,Sevilla,Valencia||
et|Äthiopien|Addis Abeba|2|Eastern Africa|Gondar||
fi|Finnland|Helsinki|1|Northern Europe|Turku,Tampere||
fj|Fidschi|Suva|3|Melanesia|Nadi||
fm|Mikronesien|Palikir|3|Micronesia|||
fr|Frankreich|Paris|1|Western Europe|Marseille,Lyon,Nizza||
ga|Gabun|Libreville|3|Middle Africa|Port-Gentil||
gb|Vereinigtes Königreich|London|1|Northern Europe|Manchester,Liverpool,Edinburgh||
gd|Grenada|St. George's|3|Caribbean|||
ge|Georgien|Tiflis|2|Western Asia|Batumi,Kutaissi||
gh|Ghana|Accra|2|Western Africa|Kumasi||
gm|Gambia|Banjul|3|Western Africa|||
gn|Guinea|Conakry|3|Western Africa|||
gq|Äquatorialguinea|Ciudad de la Paz|3|Middle Africa|Bata|Malabo,Oyala|Seit Januar 2026, davor Malabo
gr|Griechenland|Athen|1|Southern Europe|Thessaloniki,Patras||
gt|Guatemala|Guatemala-Stadt|2|Central America|Antigua Guatemala||
gw|Guinea-Bissau|Bissau|3|Western Africa|||
gy|Guyana|Georgetown|3|South America|||
hn|Honduras|Tegucigalpa|3|Central America|San Pedro Sula|Comayagüela|
hr|Kroatien|Zagreb|1|Southeast Europe|Split,Dubrovnik||
ht|Haiti|Port-au-Prince|2|Caribbean|Cap-Haïtien||
hu|Ungarn|Budapest|1|Central Europe|Debrecen,Szeged||
id|Indonesien|Jakarta|1|South-Eastern Asia|Surabaya,Bandung,Denpasar|Nusantara|Nusantara ist als neue Hauptstadt geplant
ie|Irland|Dublin|1|Northern Europe|Cork,Galway||
il|Israel|Jerusalem|1|Western Asia|Haifa,Eilat|Tel Aviv,Ramallah|International umstritten, viele Botschaften in Tel Aviv
in|Indien|Neu-Delhi|1|Southern Asia|Mumbai,Kalkutta,Bangalore|Delhi|
iq|Irak|Bagdad|2|Western Asia|Basra,Mossul||
ir|Iran|Teheran|1|Southern Asia|Isfahan,Schiras||
is|Island|Reykjavík|1|Northern Europe|Akureyri||
it|Italien|Rom|1|Southern Europe|Mailand,Venedig,Neapel||
jm|Jamaika|Kingston|1|Caribbean|Montego Bay||
jo|Jordanien|Amman|2|Western Asia|Akaba||
jp|Japan|Tokio|1|Eastern Asia|Osaka,Kyoto,Hiroshima||
ke|Kenia|Nairobi|1|Eastern Africa|Mombasa||
kg|Kirgisistan|Bischkek|3|Central Asia|Osch||
kh|Kambodscha|Phnom Penh|2|South-Eastern Asia|Siem Reap||
ki|Kiribati|South Tarawa|3|Micronesia||Bairiki|
km|Komoren|Moroni|3|Eastern Africa|||
kn|St. Kitts und Nevis|Basseterre|3|Caribbean|Charlestown||
kp|Nordkorea|Pjöngjang|1|Eastern Asia|Hamhŭng||
kr|Südkorea|Seoul|1|Eastern Asia|Busan,Incheon|Sejong|
kw|Kuwait|Kuwait-Stadt|2|Western Asia|||
kz|Kasachstan|Astana|2|Central Asia|Almaty||
la|Laos|Vientiane|3|South-Eastern Asia|Luang Prabang||
lb|Libanon|Beirut|2|Western Asia|Baalbek||
lc|St. Lucia|Castries|3|Caribbean|||
li|Liechtenstein|Vaduz|2|Western Europe|Schaan||
lk|Sri Lanka|Sri Jayewardenepura Kotte|2|Southern Asia|Kandy,Galle|Colombo|Die Regierung sitzt in Colombo
lr|Liberia|Monrovia|3|Western Africa|||
ls|Lesotho|Maseru|3|Southern Africa|||
lt|Litauen|Vilnius|2|Northern Europe|Kaunas,Klaipėda||
lu|Luxemburg|Luxemburg-Stadt|1|Western Europe|Esch an der Alzette||
lv|Lettland|Riga|2|Northern Europe|Daugavpils,Jūrmala||
ly|Libyen|Tripolis|2|Northern Africa|Bengasi||
ma|Marokko|Rabat|1|Northern Africa|Casablanca,Marrakesch,Agadir||
mc|Monaco|Monaco|1|Western Europe||Monte-Carlo|Stadtstaat: Stadt und Land sind eins
md|Republik Moldau|Chișinău|2|Eastern Europe|Tiraspol||
me|Montenegro|Podgorica|2|Southeast Europe|Kotor|Cetinje|Cetinje ist die historische Hauptstadt
mg|Madagaskar|Antananarivo|2|Eastern Africa|Toamasina||
mh|Marshallinseln|Majuro|3|Micronesia|||
mk|Nordmazedonien|Skopje|2|Southeast Europe|Ohrid||
ml|Mali|Bamako|2|Western Africa|Timbuktu||
mm|Myanmar|Naypyidaw|2|South-Eastern Asia|Mandalay|Rangun|Seit 2005, davor Rangun
mn|Mongolei|Ulaanbaatar|2|Eastern Asia|||
mr|Mauretanien|Nouakchott|3|Western Africa|||
mt|Malta|Valletta|2|Southern Europe|Sliema||
mu|Mauritius|Port Louis|3|Eastern Africa|||
mv|Malediven|Malé|2|Southern Asia|||
mw|Malawi|Lilongwe|3|Eastern Africa|Blantyre||
mx|Mexiko|Mexiko-Stadt|1|North America|Cancún,Guadalajara,Acapulco||
my|Malaysia|Kuala Lumpur|1|South-Eastern Asia|Johor Bahru,George Town|Putrajaya|Die Regierung sitzt in Putrajaya
mz|Mosambik|Maputo|2|Eastern Africa|Beira||
na|Namibia|Windhoek|2|Southern Africa|Swakopmund||
ne|Niger|Niamey|3|Western Africa|Agadez||
ng|Nigeria|Abuja|1|Western Africa|Lagos,Kano||
ni|Nicaragua|Managua|3|Central America|Granada||
nl|Niederlande|Amsterdam|1|Western Europe|Rotterdam,Utrecht|Den Haag|Die Regierung sitzt in Den Haag
no|Norwegen|Oslo|1|Northern Europe|Bergen,Trondheim||
np|Nepal|Kathmandu|1|Southern Asia|Pokhara||
nr|Nauru|Yaren|3|Micronesia|||Regierungssitz, keine offizielle Hauptstadt
nz|Neuseeland|Wellington|1|Australia and New Zealand|Auckland,Christchurch||
om|Oman|Maskat|2|Western Asia|Salala||
pa|Panama|Panama-Stadt|2|Central America|Colón||
pe|Peru|Lima|1|South America|Cusco,Arequipa||
pg|Papua-Neuguinea|Port Moresby|3|Melanesia|||
ph|Philippinen|Manila|1|South-Eastern Asia|Cebu City,Davao|Quezon City|
pk|Pakistan|Islamabad|1|Southern Asia|Karatschi,Lahore||
pl|Polen|Warschau|1|Central Europe|Krakau,Danzig,Breslau||
ps|Palästina|Ramallah|2|Western Asia|Gaza,Bethlehem|Jerusalem,Ostjerusalem|Verwaltungssitz, beansprucht wird Ostjerusalem
pt|Portugal|Lissabon|1|Southern Europe|Porto,Faro||
pw|Palau|Ngerulmud|3|Micronesia|Koror||
py|Paraguay|Asunción|2|South America|Ciudad del Este||
qa|Katar|Doha|1|Western Asia|||
ro|Rumänien|Bukarest|1|Southeast Europe|Cluj-Napoca,Timișoara||
rs|Serbien|Belgrad|1|Southeast Europe|Novi Sad||
ru|Russland|Moskau|1|Eastern Europe|Sankt Petersburg,Kasan||
rw|Ruanda|Kigali|2|Eastern Africa|||
sa|Saudi-Arabien|Riad|1|Western Asia|Dschidda,Mekka||
sb|Salomonen|Honiara|3|Melanesia|||
sc|Seychellen|Victoria|2|Eastern Africa|||
sd|Sudan|Khartum|2|Northern Africa|Port Sudan,Omdurman||
se|Schweden|Stockholm|1|Northern Europe|Göteborg,Malmö||
sg|Singapur|Singapur|1|South-Eastern Asia|||Stadtstaat: Stadt und Land sind eins
si|Slowenien|Ljubljana|2|Central Europe|Maribor||
sk|Slowakei|Bratislava|2|Central Europe|Košice||
sl|Sierra Leone|Freetown|3|Western Africa|||
sm|San Marino|San Marino|2|Southern Europe|||
sn|Senegal|Dakar|2|Western Africa|Saint-Louis||
so|Somalia|Mogadischu|2|Eastern Africa|Hargeisa||
sr|Suriname|Paramaribo|3|South America|||
ss|Südsudan|Juba|3|Middle Africa|||
st|São Tomé und Príncipe|São Tomé|3|Middle Africa|||
sv|El Salvador|San Salvador|3|Central America|Santa Ana||
sy|Syrien|Damaskus|2|Western Asia|Aleppo,Homs||
sz|Eswatini|Mbabane|3|Southern Africa|Manzini|Lobamba|König und Parlament sitzen in Lobamba
td|Tschad|N'Djamena|3|Middle Africa|||
tg|Togo|Lomé|3|Western Africa|||
th|Thailand|Bangkok|1|South-Eastern Asia|Phuket,Chiang Mai||
tj|Tadschikistan|Duschanbe|3|Central Asia|||
tl|Osttimor|Dili|3|South-Eastern Asia|||
tm|Turkmenistan|Aschgabat|3|Central Asia|||
tn|Tunesien|Tunis|1|Northern Africa|Sfax,Sousse||
to|Tonga|Nukuʻalofa|3|Polynesia|||
tr|Türkei|Ankara|1|Western Asia|Istanbul,Izmir,Antalya||
tt|Trinidad und Tobago|Port of Spain|2|Caribbean|San Fernando||
tv|Tuvalu|Funafuti|3|Polynesia|||
tz|Tansania|Dodoma|2|Eastern Africa|Arusha,Mwanza|Daressalam|Bis 1974 war es Daressalam
ua|Ukraine|Kyjiw|1|Eastern Europe|Odessa,Lwiw,Charkiw||
ug|Uganda|Kampala|2|Eastern Africa|Entebbe||
us|USA|Washington, D.C.|1|North America|New York,Los Angeles,Chicago||
uy|Uruguay|Montevideo|2|South America|Punta del Este||
uz|Usbekistan|Taschkent|2|Central Asia|Samarkand,Buchara||
va|Vatikanstadt|Vatikanstadt|2|Southern Europe||Rom|Stadtstaat mitten in Rom
vc|St. Vincent und die Grenadinen|Kingstown|3|Caribbean|||
ve|Venezuela|Caracas|2|South America|Maracaibo||
vn|Vietnam|Hanoi|1|South-Eastern Asia|Ho-Chi-Minh-Stadt,Đà Nẵng||
vu|Vanuatu|Port Vila|3|Melanesia|||
ws|Samoa|Apia|3|Polynesia|||
ye|Jemen|Sanaa|2|Western Asia||Aden|Regierung derzeit in Aden
za|Südafrika|Pretoria|1|Southern Africa|Johannesburg,Durban|Kapstadt,Bloemfontein|Drei Hauptstädte: auch Kapstadt und Bloemfontein
zm|Sambia|Lusaka|3|Eastern Africa|Livingstone||
zw|Simbabwe|Harare|2|Eastern Africa|Bulawayo||`;
const list = s => (s ? s.split(',') : []);
export const COUNTRIES = DATA.trim().split('\n').map(line => {
  const [id, name, capital, tier, region, cities, blocked, note] = line.split('|');
  return { id, name, capital, tier: +tier, region, cities: list(cities), blocked: list(blocked), note };
});
export const countryById = Object.fromEntries(COUNTRIES.map(c => [c.id, c]));
// Flaggen, die praktisch gleich aussehen: nie zusammen als Antwort anbieten
export const SAME_FLAG = [['td', 'ro'], ['id', 'mc'], ['nl', 'lu'], ['sv', 'ni']];
// Ähnliche, aber unterscheidbare Flaggen: gute falsche Antworten auf höheren Stufen
export const LOOKALIKE = ['ie ci in ne', 'au nz fj tv', 'no is dk se fi', 'si sk ru rs hr', 'sn ml gn cm', 'be de ad md', 'it mx hu bg ir', 'pl id mt mc', 'co ec ve', 'lv at pe ca', 'qa bh lv', 'jo ps sd kw ae ss', 'iq ye eg sy', 'fr nl lu py hr', 'gh bo et lt mm', 'my us lr', 'tn tr dz pk mv', 'ht li', 'cu cz ph bs', 'hn sv gt ar ni', 'jp bd pw la', 'gb au nz', 'th cr kp', 'sl ga uz gq', 'cn vn ma so', 'ke mw ly', 'cg na tz tt kn sb', 'bf gw st bj tg', 'zm zw gy', 'ug be de'].map(g => g.split(' '));
