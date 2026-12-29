// Fußballvereine: Kennung (= Bilddatei clubs/<Kennung>.webp), Name, Land, Weltgegend, Bekanntheit
// 1 = Weltklubs, 2 = bekannt, 3 = weniger bekannt, 4 = Experten.
// Die Logos sind die echten Vereinslogos, aus denen nur Namen, Kürzel und Jahreszahlen entfernt wurden.
// Vereine, deren Logo nur aus Buchstaben besteht, fehlen mit Absicht (z. B. Juventus, Galatasaray).
const DATA = `
fc-bayern-muenchen|FC Bayern München|Deutschland|eu|1
borussia-dortmund|Borussia Dortmund|Deutschland|eu|1
bayer-04-leverkusen|Bayer 04 Leverkusen|Deutschland|eu|1
rb-leipzig|RB Leipzig|Deutschland|eu|1
fc-schalke-04|FC Schalke 04|Deutschland|eu|1
hamburger-sv|Hamburger SV|Deutschland|eu|1
sv-werder-bremen|SV Werder Bremen|Deutschland|eu|1
eintracht-frankfurt|Eintracht Frankfurt|Deutschland|eu|1
borussia-moenchengladbach|Borussia Mönchengladbach|Deutschland|eu|1
vfb-stuttgart|VfB Stuttgart|Deutschland|eu|1
1-fc-koeln|1. FC Köln|Deutschland|eu|1
sc-freiburg|SC Freiburg|Deutschland|eu|1
tsg-hoffenheim|TSG Hoffenheim|Deutschland|eu|2
fc-augsburg|FC Augsburg|Deutschland|eu|2
fc-st-pauli|FC St. Pauli|Deutschland|eu|1
hertha-bsc|Hertha BSC|Deutschland|eu|1
vfl-bochum|VfL Bochum|Deutschland|eu|2
sv-darmstadt-98|SV Darmstadt 98|Deutschland|eu|2
holstein-kiel|Holstein Kiel|Deutschland|eu|2
arminia-bielefeld|Arminia Bielefeld|Deutschland|eu|2
dynamo-dresden|Dynamo Dresden|Deutschland|eu|2
greuther-fuerth|Greuther Fürth|Deutschland|eu|3
preussen-muenster|Preußen Münster|Deutschland|eu|3
eintracht-braunschweig|Eintracht Braunschweig|Deutschland|eu|3
hansa-rostock|Hansa Rostock|Deutschland|eu|3
1860-muenchen|1860 München|Deutschland|eu|3
alemannia-aachen|Alemannia Aachen|Deutschland|eu|3
energie-cottbus|Energie Cottbus|Deutschland|eu|3
ssv-ulm-1846|SSV Ulm 1846|Deutschland|eu|3
1-fc-saarbruecken|1. FC Saarbrücken|Deutschland|eu|3
fc-ingolstadt-04|FC Ingolstadt 04|Deutschland|eu|3
hallescher-fc|Hallescher FC|Deutschland|eu|3
kickers-offenbach|Kickers Offenbach|Deutschland|eu|3
manchester-united|Manchester United|England|eu|1
manchester-city|Manchester City|England|eu|1
fc-liverpool|FC Liverpool|England|eu|1
fc-arsenal|FC Arsenal|England|eu|1
fc-chelsea|FC Chelsea|England|eu|1
tottenham-hotspur|Tottenham Hotspur|England|eu|1
newcastle-united|Newcastle United|England|eu|1
aston-villa|Aston Villa|England|eu|1
west-ham-united|West Ham United|England|eu|1
fc-everton|FC Everton|England|eu|1
leicester-city|Leicester City|England|eu|1
leeds-united|Leeds United|England|eu|2
wolverhampton-wanderers|Wolverhampton Wanderers|England|eu|1
crystal-palace|Crystal Palace|England|eu|2
brighton-hove-albion|Brighton & Hove Albion|England|eu|2
nottingham-forest|Nottingham Forest|England|eu|2
fc-southampton|FC Southampton|England|eu|2
fc-brentford|FC Brentford|England|eu|2
afc-bournemouth|AFC Bournemouth|England|eu|2
afc-sunderland|AFC Sunderland|England|eu|2
fc-burnley|FC Burnley|England|eu|2
norwich-city|Norwich City|England|eu|3
sheffield-united|Sheffield United|England|eu|3
sheffield-wednesday|Sheffield Wednesday|England|eu|3
west-bromwich-albion|West Bromwich Albion|England|eu|3
derby-county|Derby County|England|eu|3
fc-middlesbrough|FC Middlesbrough|England|eu|3
stoke-city|Stoke City|England|eu|3
fc-watford|FC Watford|England|eu|3
ipswich-town|Ipswich Town|England|eu|3
hull-city|Hull City|England|eu|3
coventry-city|Coventry City|England|eu|3
blackburn-rovers|Blackburn Rovers|England|eu|3
preston-north-end|Preston North End|England|eu|3
fc-millwall|FC Millwall|England|eu|3
bristol-city|Bristol City|England|eu|3
swansea-city|Swansea City|England|eu|3
cardiff-city|Cardiff City|England|eu|3
birmingham-city|Birmingham City|England|eu|3
afc-wrexham|AFC Wrexham|England|eu|3
luton-town|Luton Town|England|eu|3
huddersfield-town|Huddersfield Town|England|eu|3
fc-portsmouth|FC Portsmouth|England|eu|3
charlton-athletic|Charlton Athletic|England|eu|3
oxford-united|Oxford United|England|eu|3
plymouth-argyle|Plymouth Argyle|England|eu|3
wigan-athletic|Wigan Athletic|England|eu|3
fc-reading|FC Reading|England|eu|3
rotherham-united|Rotherham United|England|eu|3
fc-barnsley|FC Barnsley|England|eu|3
fc-blackpool|FC Blackpool|England|eu|3
real-madrid|Real Madrid|Spanien|eu|1
fc-barcelona|FC Barcelona|Spanien|eu|1
atletico-madrid|Atlético Madrid|Spanien|eu|1
fc-sevilla|FC Sevilla|Spanien|eu|1
fc-valencia|FC Valencia|Spanien|eu|1
fc-villarreal|FC Villarreal|Spanien|eu|2
athletic-bilbao|Athletic Bilbao|Spanien|eu|1
real-sociedad|Real Sociedad|Spanien|eu|2
real-betis|Real Betis|Spanien|eu|1
celta-vigo|Celta Vigo|Spanien|eu|2
espanyol-barcelona|Espanyol Barcelona|Spanien|eu|2
fc-getafe|FC Getafe|Spanien|eu|2
rcd-mallorca|RCD Mallorca|Spanien|eu|2
fc-girona|FC Girona|Spanien|eu|2
ca-osasuna|CA Osasuna|Spanien|eu|2
rayo-vallecano|Rayo Vallecano|Spanien|eu|2
deportivo-alaves|Deportivo Alavés|Spanien|eu|2
real-valladolid|Real Valladolid|Spanien|eu|3
cd-leganes|CD Leganés|Spanien|eu|3
ud-levante|UD Levante|Spanien|eu|3
ud-almeria|UD Almería|Spanien|eu|3
fc-cadiz|FC Cádiz|Spanien|eu|3
fc-elche|FC Elche|Spanien|eu|3
deportivo-la-coruna|Deportivo La Coruña|Spanien|eu|3
real-saragossa|Real Saragossa|Spanien|eu|3
sporting-gijon|Sporting Gijón|Spanien|eu|3
real-oviedo|Real Oviedo|Spanien|eu|3
fc-malaga|FC Málaga|Spanien|eu|3
racing-santander|Racing Santander|Spanien|eu|3
sd-eibar|SD Eibar|Spanien|eu|3
sd-huesca|SD Huesca|Spanien|eu|3
cd-teneriffa|CD Teneriffa|Spanien|eu|3
fc-cordoba|FC Córdoba|Spanien|eu|3
fc-burgos|FC Burgos|Spanien|eu|3
albacete-balompie|Albacete Balompié|Spanien|eu|3
inter-mailand|Inter Mailand|Italien|eu|1
ac-mailand|AC Mailand|Italien|eu|1
as-rom|AS Rom|Italien|eu|1
lazio-rom|Lazio Rom|Italien|eu|1
atalanta-bergamo|Atalanta Bergamo|Italien|eu|1
ac-florenz|AC Florenz|Italien|eu|1
fc-bologna|FC Bologna|Italien|eu|2
fc-turin|FC Turin|Italien|eu|2
udinese-calcio|Udinese Calcio|Italien|eu|2
sampdoria-genua|Sampdoria Genua|Italien|eu|2
cfc-genua|CFC Genua|Italien|eu|2
cagliari-calcio|Cagliari Calcio|Italien|eu|2
hellas-verona|Hellas Verona|Italien|eu|2
us-lecce|US Lecce|Italien|eu|2
parma-calcio|Parma Calcio|Italien|eu|2
us-sassuolo|US Sassuolo|Italien|eu|3
ac-monza|AC Monza|Italien|eu|3
como-1907|Como 1907|Italien|eu|3
fc-palermo|FC Palermo|Italien|eu|3
ssc-bari|SSC Bari|Italien|eu|3
us-salernitana|US Salernitana|Italien|eu|3
frosinone-calcio|Frosinone Calcio|Italien|eu|3
ac-pisa|AC Pisa|Italien|eu|3
brescia-calcio|Brescia Calcio|Italien|eu|3
fc-modena|FC Modena|Italien|eu|3
ac-reggiana|AC Reggiana|Italien|eu|3
us-catanzaro|US Catanzaro|Italien|eu|3
ac-cesena|AC Cesena|Italien|eu|3
sc-padua|SC Padua|Italien|eu|3
ascoli-calcio|Ascoli Calcio|Italien|eu|3
paris-saint-germain|Paris Saint-Germain|Frankreich|eu|1
olympique-lyon|Olympique Lyon|Frankreich|eu|1
as-monaco|AS Monaco|Frankreich|eu|1
osc-lille|OSC Lille|Frankreich|eu|2
ogc-nizza|OGC Nizza|Frankreich|eu|2
stade-rennes|Stade Rennes|Frankreich|eu|2
rc-lens|RC Lens|Frankreich|eu|2
rc-strassburg|RC Straßburg|Frankreich|eu|2
fc-nantes|FC Nantes|Frankreich|eu|2
girondins-bordeaux|Girondins Bordeaux|Frankreich|eu|2
as-saint-etienne|AS Saint-Étienne|Frankreich|eu|2
hsc-montpellier|HSC Montpellier|Frankreich|eu|2
fc-toulouse|FC Toulouse|Frankreich|eu|2
stade-brest|Stade Brest|Frankreich|eu|3
fc-lorient|FC Lorient|Frankreich|eu|3
aj-auxerre|AJ Auxerre|Frankreich|eu|3
fc-metz|FC Metz|Frankreich|eu|3
sco-angers|SCO Angers|Frankreich|eu|3
le-havre-ac|Le Havre AC|Frankreich|eu|3
sm-caen|SM Caen|Frankreich|eu|3
ea-guingamp|EA Guingamp|Frankreich|eu|3
sc-bastia|SC Bastia|Frankreich|eu|3
ac-ajaccio|AC Ajaccio|Frankreich|eu|3
grenoble-foot|Grenoble Foot|Frankreich|eu|3
paris-fc|Paris FC|Frankreich|eu|3
clermont-foot|Clermont Foot|Frankreich|eu|3
as-nancy|AS Nancy|Frankreich|eu|3
amiens-sc|Amiens SC|Frankreich|eu|3
ajax-amsterdam|Ajax Amsterdam|Niederlande|eu|1
psv-eindhoven|PSV Eindhoven|Niederlande|eu|1
feyenoord-rotterdam|Feyenoord Rotterdam|Niederlande|eu|1
fc-twente|FC Twente|Niederlande|eu|2
fc-utrecht|FC Utrecht|Niederlande|eu|2
vitesse-arnheim|Vitesse Arnheim|Niederlande|eu|3
sc-heerenveen|SC Heerenveen|Niederlande|eu|3
fc-groningen|FC Groningen|Niederlande|eu|3
nec-nijmegen|NEC Nijmegen|Niederlande|eu|3
sparta-rotterdam|Sparta Rotterdam|Niederlande|eu|3
go-ahead-eagles|Go Ahead Eagles|Niederlande|eu|3
pec-zwolle|PEC Zwolle|Niederlande|eu|3
fortuna-sittard|Fortuna Sittard|Niederlande|eu|3
nac-breda|NAC Breda|Niederlande|eu|3
willem-ii|Willem II|Niederlande|eu|3
rkc-waalwijk|RKC Waalwijk|Niederlande|eu|3
heracles-almelo|Heracles Almelo|Niederlande|eu|3
ado-den-haag|ADO Den Haag|Niederlande|eu|3
excelsior-rotterdam|Excelsior Rotterdam|Niederlande|eu|3
fc-volendam|FC Volendam|Niederlande|eu|3
benfica-lissabon|Benfica Lissabon|Portugal|eu|1
fc-porto|FC Porto|Portugal|eu|1
sporting-lissabon|Sporting Lissabon|Portugal|eu|1
sporting-braga|Sporting Braga|Portugal|eu|2
vitoria-guimaraes|Vitória Guimarães|Portugal|eu|3
boavista-porto|Boavista Porto|Portugal|eu|3
cs-maritimo|CS Marítimo|Portugal|eu|3
fc-famalicao|FC Famalicão|Portugal|eu|3
rio-ave|Rio Ave|Portugal|eu|3
belenenses-lissabon|Belenenses Lissabon|Portugal|eu|3
estoril-praia|Estoril Praia|Portugal|eu|3
cd-nacional-madeira|CD Nacional Madeira|Portugal|eu|3
casa-pia-lissabon|Casa Pia Lissabon|Portugal|eu|3
cd-santa-clara|CD Santa Clara|Portugal|eu|3
fenerbahce-istanbul|Fenerbahçe Istanbul|Türkei|eu|1
besiktas-istanbul|Beşiktaş Istanbul|Türkei|eu|1
trabzonspor|Trabzonspor|Türkei|eu|1
bursaspor|Bursaspor|Türkei|eu|3
konyaspor|Konyaspor|Türkei|eu|3
antalyaspor|Antalyaspor|Türkei|eu|3
sivasspor|Sivasspor|Türkei|eu|3
alanyaspor|Alanyaspor|Türkei|eu|3
kayserispor|Kayserispor|Türkei|eu|3
gaziantep-fk|Gaziantep FK|Türkei|eu|3
goeztepe|Göztepe|Türkei|eu|3
samsunspor|Samsunspor|Türkei|eu|3
adana-demirspor|Adana Demirspor|Türkei|eu|3
ankaraguecue|Ankaragücü|Türkei|eu|3
rizespor|Rizespor|Türkei|eu|3
kasimpasa|Kasımpaşa|Türkei|eu|3
eyuepspor|Eyüpspor|Türkei|eu|3
kocaelispor|Kocaelispor|Türkei|eu|3
hatayspor|Hatayspor|Türkei|eu|3
genclerbirligi|Gençlerbirliği|Türkei|eu|3
olympiakos-piraeus|Olympiakos Piräus|Griechenland|eu|1
panathinaikos-athen|Panathinaikos Athen|Griechenland|eu|2
aek-athen|AEK Athen|Griechenland|eu|2
paok-thessaloniki|PAOK Thessaloniki|Griechenland|eu|2
aris-thessaloniki|Aris Thessaloniki|Griechenland|eu|3
panetolikos|Panetolikos|Griechenland|eu|3
asteras-tripolis|Asteras Tripolis|Griechenland|eu|3
atromitos-athen|Atromitos Athen|Griechenland|eu|3
nfc-volos|NFC Volos|Griechenland|eu|3
pas-lamia|PAS Lamia|Griechenland|eu|3
celtic-glasgow|Celtic Glasgow|Schottland|eu|1
glasgow-rangers|Glasgow Rangers|Schottland|eu|1
fc-aberdeen|FC Aberdeen|Schottland|eu|2
heart-of-midlothian|Heart of Midlothian|Schottland|eu|3
hibernian-edinburgh|Hibernian Edinburgh|Schottland|eu|3
dundee-united|Dundee United|Schottland|eu|3
st-mirren|St. Mirren|Schottland|eu|3
fc-motherwell|FC Motherwell|Schottland|eu|3
fc-kilmarnock|FC Kilmarnock|Schottland|eu|3
st-johnstone|St Johnstone|Schottland|eu|3
ross-county|Ross County|Schottland|eu|3
fc-livingston|FC Livingston|Schottland|eu|3
partick-thistle|Partick Thistle|Schottland|eu|3
fc-falkirk|FC Falkirk|Schottland|eu|3
rsc-anderlecht|RSC Anderlecht|Belgien|eu|2
fc-bruegge|FC Brügge|Belgien|eu|2
standard-luettich|Standard Lüttich|Belgien|eu|2
kaa-gent|KAA Gent|Belgien|eu|2
krc-genk|KRC Genk|Belgien|eu|2
royal-antwerpen|Royal Antwerpen|Belgien|eu|3
union-saint-gilloise|Union Saint-Gilloise|Belgien|eu|3
kv-mechelen|KV Mechelen|Belgien|eu|3
sporting-charleroi|Sporting Charleroi|Belgien|eu|3
oh-leuven|OH Leuven|Belgien|eu|3
kvc-westerlo|KVC Westerlo|Belgien|eu|3
vv-st-truiden|VV St. Truiden|Belgien|eu|3
kv-kortrijk|KV Kortrijk|Belgien|eu|3
rb-salzburg|RB Salzburg|Österreich|eu|1
rapid-wien|Rapid Wien|Österreich|eu|2
austria-wien|Austria Wien|Österreich|eu|2
sturm-graz|Sturm Graz|Österreich|eu|2
lask|LASK|Österreich|eu|3
wolfsberger-ac|Wolfsberger AC|Österreich|eu|3
tsv-hartberg|TSV Hartberg|Österreich|eu|3
wsg-tirol|WSG Tirol|Österreich|eu|3
scr-altach|SCR Altach|Österreich|eu|3
austria-klagenfurt|Austria Klagenfurt|Österreich|eu|3
fc-basel|FC Basel|Schweiz|eu|1
fc-luzern|FC Luzern|Schweiz|eu|3
fc-sion|FC Sion|Schweiz|eu|3
fc-winterthur|FC Winterthur|Schweiz|eu|3
fc-thun|FC Thun|Schweiz|eu|3
al-nassr|Al-Nassr|Saudi-Arabien|as|2
al-ittihad-dschidda|Al-Ittihad Dschidda|Saudi-Arabien|as|2
al-ahli-dschidda|Al-Ahli Dschidda|Saudi-Arabien|as|3
al-shabab|Al-Shabab|Saudi-Arabien|as|4
al-ettifaq|Al-Ettifaq|Saudi-Arabien|as|4
al-taawoun|Al-Taawoun|Saudi-Arabien|as|4
al-fateh|Al-Fateh|Saudi-Arabien|as|4
inter-miami|Inter Miami|USA|na|1
la-galaxy|LA Galaxy|USA|na|1
new-york-red-bulls|New York Red Bulls|USA|na|3
seattle-sounders|Seattle Sounders|USA|na|3
portland-timbers|Portland Timbers|USA|na|3
philadelphia-union|Philadelphia Union|USA|na|4
orlando-city|Orlando City|USA|na|3
fc-cincinnati|FC Cincinnati|USA|na|4
sporting-kansas-city|Sporting Kansas City|USA|na|4
minnesota-united|Minnesota United|USA|na|4
austin-fc|Austin FC|USA|na|4
st-louis-city|St Louis City|USA|na|4
real-salt-lake|Real Salt Lake|USA|na|4
colorado-rapids|Colorado Rapids|USA|na|4
dc-united|DC United|USA|na|4
fc-dallas|FC Dallas|USA|na|4
san-jose-earthquakes|San Jose Earthquakes|USA|na|4
san-diego-fc|San Diego FC|USA|na|4
charlotte-fc|Charlotte FC|USA|na|4
toronto-fc|Toronto FC|Kanada|na|3
vancouver-whitecaps|Vancouver Whitecaps|Kanada|na|4
cf-montreal|CF Montréal|Kanada|na|4
flamengo|Flamengo|Brasilien|sa|1
fc-santos|FC Santos|Brasilien|sa|1
palmeiras|Palmeiras|Brasilien|sa|2
corinthians|Corinthians|Brasilien|sa|2
sao-paulo|São Paulo|Brasilien|sa|2
fluminense|Fluminense|Brasilien|sa|2
botafogo|Botafogo|Brasilien|sa|2
gremio|Grêmio|Brasilien|sa|2
cruzeiro|Cruzeiro|Brasilien|sa|3
atletico-mineiro|Atlético Mineiro|Brasilien|sa|3
vasco-da-gama|Vasco da Gama|Brasilien|sa|3
bahia|Bahia|Brasilien|sa|4
athletico-paranaense|Athletico Paranaense|Brasilien|sa|4
fortaleza|Fortaleza|Brasilien|sa|4
ceara|Ceará|Brasilien|sa|4
sport-recife|Sport Recife|Brasilien|sa|4
coritiba|Coritiba|Brasilien|sa|4
bragantino|Bragantino|Brasilien|sa|4
ponte-preta|Ponte Preta|Brasilien|sa|4
boca-juniors|Boca Juniors|Argentinien|sa|1
river-plate|River Plate|Argentinien|sa|1
independiente-avellaneda|Independiente Avellaneda|Argentinien|sa|3
racing-club-avellaneda|Racing Club Avellaneda|Argentinien|sa|3
san-lorenzo|San Lorenzo|Argentinien|sa|3
estudiantes-de-la-plata|Estudiantes de La Plata|Argentinien|sa|4
velez-sarsfield|Vélez Sarsfield|Argentinien|sa|4
newell-s-old-boys|Newell's Old Boys|Argentinien|sa|4
rosario-central|Rosario Central|Argentinien|sa|4
ca-huracan|CA Huracán|Argentinien|sa|4
gimnasia-la-plata|Gimnasia La Plata|Argentinien|sa|4
talleres-cordoba|Talleres Córdoba|Argentinien|sa|4
argentinos-juniors|Argentinos Juniors|Argentinien|sa|4
ca-banfield|CA Banfield|Argentinien|sa|4
colon-santa-fe|Colón Santa Fe|Argentinien|sa|4
union-santa-fe|Unión Santa Fe|Argentinien|sa|4
ca-tigre|CA Tigre|Argentinien|sa|4
club-america|Club América|Mexiko|na|2
chivas-guadalajara|Chivas Guadalajara|Mexiko|na|3
cruz-azul|Cruz Azul|Mexiko|na|3
pumas-unam|Pumas UNAM|Mexiko|na|4
tigres-uanl|Tigres UANL|Mexiko|na|4
santos-laguna|Santos Laguna|Mexiko|na|4
club-leon|Club León|Mexiko|na|4
cf-pachuca|CF Pachuca|Mexiko|na|4
club-tijuana|Club Tijuana|Mexiko|na|4
schachtar-donezk|Schachtar Donezk|Ukraine|ost|1
dynamo-kiew|Dynamo Kiew|Ukraine|ost|2
spartak-moskau|Spartak Moskau|Russland|ost|2
lokomotive-moskau|Lokomotive Moskau|Russland|ost|3
rubin-kasan|Rubin Kasan|Russland|ost|4
hajduk-split|Hajduk Split|Kroatien|ost|3
hnk-rijeka|HNK Rijeka|Kroatien|ost|4
nk-osijek|NK Osijek|Kroatien|ost|4
roter-stern-belgrad|Roter Stern Belgrad|Serbien|ost|2
partizan-belgrad|Partizan Belgrad|Serbien|ost|3
slavia-prag|Slavia Prag|Tschechien|ost|3
viktoria-pilsen|Viktoria Pilsen|Tschechien|ost|3
banik-ostrava|Baník Ostrava|Tschechien|ost|4
bohemians-prag|Bohemians Prag|Tschechien|ost|4
legia-warschau|Legia Warschau|Polen|ost|2
lech-posen|Lech Posen|Polen|ost|3
wisla-krakau|Wisła Krakau|Polen|ost|3
gornik-zabrze|Górnik Zabrze|Polen|ost|4
slask-breslau|Śląsk Breslau|Polen|ost|4
pogon-stettin|Pogoń Stettin|Polen|ost|4
jagiellonia-bialystok|Jagiellonia Białystok|Polen|ost|4
rakow-czestochowa|Raków Częstochowa|Polen|ost|4
fc-kopenhagen|FC Kopenhagen|Dänemark|nord|2
brondby|Brøndby|Dänemark|nord|3
fc-midtjylland|FC Midtjylland|Dänemark|nord|3
aarhus-gf|Aarhus GF|Dänemark|nord|4
fc-nordsjaelland|FC Nordsjælland|Dänemark|nord|4
malmoe-ff|Malmö FF|Schweden|nord|2
aik-solna|AIK Solna|Schweden|nord|3
ifk-goeteborg|IFK Göteborg|Schweden|nord|3
djurgardens-if|Djurgårdens IF|Schweden|nord|4
hammarby-if|Hammarby IF|Schweden|nord|4
if-elfsborg|IF Elfsborg|Schweden|nord|4
bk-haecken|BK Häcken|Schweden|nord|4
ifk-norrkoeping|IFK Norrköping|Schweden|nord|4
bodo-glimt|Bodø/Glimt|Norwegen|nord|3
viking-stavanger|Viking Stavanger|Norwegen|nord|4
ferencvaros|Ferencváros|Ungarn|ost|3
honved|Honvéd|Ungarn|ost|4
ujpest|Újpest|Ungarn|ost|4
debrecen|Debrecen|Ungarn|ost|4
fcsb-bukarest|FCSB Bukarest|Rumänien|ost|3
rapid-bukarest|Rapid Bukarest|Rumänien|ost|4
universitatea-craiova|Universitatea Craiova|Rumänien|ost|4
ludogorez|Ludogorez|Bulgarien|ost|3
zska-sofia|ZSKA Sofia|Bulgarien|ost|3
lewski-sofia|Lewski Sofia|Bulgarien|ost|3
maccabi-tel-aviv|Maccabi Tel Aviv|Israel|as|3
maccabi-haifa|Maccabi Haifa|Israel|as|3
beitar-jerusalem|Beitar Jerusalem|Israel|as|4
al-ahly-kairo|Al Ahly Kairo|Ägypten|af|3
zamalek-kairo|Zamalek Kairo|Ägypten|af|4
raja-casablanca|Raja Casablanca|Marokko|af|4
far-rabat|FAR Rabat|Marokko|af|4
esperance-tunis|Espérance Tunis|Tunesien|af|4
etoile-du-sahel|Étoile du Sahel|Tunesien|af|4
kaizer-chiefs|Kaizer Chiefs|Südafrika|af|3
orlando-pirates|Orlando Pirates|Südafrika|af|3
mamelodi-sundowns|Mamelodi Sundowns|Südafrika|af|4
urawa-red-diamonds|Urawa Red Diamonds|Japan|as|3
kashima-antlers|Kashima Antlers|Japan|as|4
yokohama-f-marinos|Yokohama F. Marinos|Japan|as|4
vissel-kobe|Vissel Kobe|Japan|as|4
kawasaki-frontale|Kawasaki Frontale|Japan|as|4
cerezo-osaka|Cerezo Osaka|Japan|as|4
nagoya-grampus|Nagoya Grampus|Japan|as|4
sanfrecce-hiroshima|Sanfrecce Hiroshima|Japan|as|4
jeonbuk|Jeonbuk|Südkorea|as|4
ulsan-hd|Ulsan HD|Südkorea|as|4
suwon-fc|Suwon FC|Südkorea|as|4
melbourne-victory|Melbourne Victory|Australien|as|4
sydney-fc|Sydney FC|Australien|as|4
central-coast-mariners|Central Coast Mariners|Australien|as|4
perth-glory|Perth Glory|Australien|as|4
adelaide-united|Adelaide United|Australien|as|4
brisbane-roar|Brisbane Roar|Australien|as|4
newcastle-jets|Newcastle Jets|Australien|as|4
millonarios-bogota|Millonarios Bogotá|Kolumbien|sa|4
america-de-cali|América de Cali|Kolumbien|sa|4
junior-barranquilla|Junior Barranquilla|Kolumbien|sa|4
deportivo-cali|Deportivo Cali|Kolumbien|sa|4
colo-colo|Colo-Colo|Chile|sa|3
universidad-de-chile|Universidad de Chile|Chile|sa|4
universidad-catolica|Universidad Católica|Chile|sa|4
penarol-montevideo|Peñarol Montevideo|Uruguay|sa|3
nacional-montevideo|Nacional Montevideo|Uruguay|sa|4
alianza-lima|Alianza Lima|Peru|sa|4
sporting-cristal|Sporting Cristal|Peru|sa|4
cerro-porteno|Cerro Porteño|Paraguay|sa|4
libertad-asuncion|Libertad Asunción|Paraguay|sa|4
barcelona-sc-guayaquil|Barcelona SC Guayaquil|Ecuador|sa|4
emelec-guayaquil|Emelec Guayaquil|Ecuador|sa|4
persepolis-teheran|Persepolis Teheran|Iran|as|4
esteghlal-teheran|Esteghlal Teheran|Iran|as|4
qarabag|Qarabag|Aserbaidschan|ost|3
apoel-nikosia|APOEL Nikosia|Zypern|eu|3
slovan-bratislava|Slovan Bratislava|Slowakei|ost|3
nk-maribor|NK Maribor|Slowenien|ost|4
shamrock-rovers|Shamrock Rovers|Irland|eu|4
bohemians-dublin|Bohemians Dublin|Irland|eu|4
`;
export const CLUBS = DATA.trim().split('\n').map(l => { const [id, name, country, region, tier] = l.split('|'); return { id, name, country, region, tier: +tier }; });

/** Vereine, die sich ohne Schrift zu ähnlich sehen: nie zusammen als Antwort */
export const SIMILAR = [["rb-leipzig", "rb-salzburg", "new-york-red-bulls", "bragantino"], ["fc-barcelona", "barcelona-sc-guayaquil"], ["tsg-hoffenheim", "vfl-bochum"], ["estudiantes-de-la-plata", "union-santa-fe"], ["newell-s-old-boys", "colon-santa-fe"], ["austria-wien", "austria-klagenfurt"], ["atletico-mineiro", "ceara", "ponte-preta"], ["celtic-glasgow", "shamrock-rovers"], ["racing-club-avellaneda", "talleres-cordoba"]];
