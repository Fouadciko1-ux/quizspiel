// Fußball-Quiz: Fakten in Tabellen, daraus entstehen Fragen auf Deutsch und Englisch.
// Nur Ereignisse, die abgeschlossen sind (mit Jahr), oder Angaben, die sich nicht ändern. Stand: Dezember 2026.
// Abgeglichen mit offenen Datensätzen (Spiele, Kader, Transfers, Vereine), siehe README.
import { COUNTRIES } from './countries.js';
import { hashString } from '../core/rng.js';

/* ================= Vereine ================= */
// Kürzel | Name | Artikel (m der, f die, p die Mehrzahl) | Land | Stadt, falls der Name sie nicht verrät | Gründung | Stadion | Stufe 1–4 | englischer Name
const CLUB_DATA = `
bayern|FC Bayern München|m|Deutschland||1900|Allianz Arena|1|Bayern Munich
bvb|Borussia Dortmund||Deutschland||1909|Signal Iduna Park|1|
s04|FC Schalke 04|m|Deutschland|Gelsenkirchen|1904|Veltins-Arena|1|Schalke 04
svw|Werder Bremen||Deutschland||1899|Weserstadion|2|
hsv|Hamburger SV|m|Deutschland||1887|Volksparkstadion|2|
vfb|VfB Stuttgart|m|Deutschland||1893||2|
bmg|Borussia Mönchengladbach||Deutschland||1900|Borussia-Park|2|
b04|Bayer Leverkusen||Deutschland||1904|BayArena|1|
koe|1. FC Köln|m|Deutschland||1948|RheinEnergieStadion|2|1. FC Cologne
sge|Eintracht Frankfurt||Deutschland||1899||2|
bsc|Hertha BSC||Deutschland|Berlin|1892||2|
rbl|RB Leipzig||Deutschland||2009||1|
stp|FC St. Pauli|m|Deutschland|Hamburg|1910|Millerntor-Stadion|2|
fcu|Union Berlin||Deutschland||1966|An der Alten Försterei|2|
wob|VfL Wolfsburg|m|Deutschland||1945|Volkswagen Arena|2|
fck|1. FC Kaiserslautern|m|Deutschland||1900|Fritz-Walter-Stadion|2|
fcn|1. FC Nürnberg|m|Deutschland||1900|Max-Morlock-Stadion|3|1. FC Nuremberg
scf|SC Freiburg|m|Deutschland||1904||3|
m05|Mainz 05||Deutschland||1905||2|
boc|VfL Bochum|m|Deutschland||||3|
fcb|FC Barcelona|m|Spanien||1899|Camp Nou|1|
rma|Real Madrid||Spanien||1902|Santiago Bernabéu|1|
atm|Atlético Madrid||Spanien||1903|Metropolitano|1|
sev|FC Sevilla|m|Spanien|||Ramón Sánchez-Pizjuán|2|Sevilla FC
bet|Real Betis||Spanien|Sevilla|1907|Benito Villamarín|3|
val|FC Valencia|m|Spanien||1919|Mestalla|2|Valencia CF
ath|Athletic Bilbao||Spanien||1898|San Mamés|2|
rso|Real Sociedad||Spanien|San Sebastián|1909||3|
vil|FC Villarreal|m|Spanien||1923||3|Villarreal CF
dep|Deportivo La Coruña||Spanien||1906|Riazor|3|
esp|Espanyol Barcelona||Spanien||1900||3|RCD Espanyol
mal|RCD Mallorca|m|Spanien|Palma|1916||3|
juv|Juventus||Italien|Turin|1897||1|
mil|AC Mailand|m|Italien||1899||1|AC Milan
int|Inter Mailand||Italien||1908||1|Inter Milan
rom|AS Rom|f|Italien||1927||1|AS Roma
laz|Lazio Rom||Italien||1900||2|Lazio
nap|SSC Neapel|f|Italien||1926|Stadio Diego Armando Maradona|1|Napoli
flo|AC Florenz|m|Italien||1926|Stadio Artemio Franchi|2|Fiorentina
par|Parma Calcio||Italien||1913|Stadio Ennio Tardini|3|
sam|Sampdoria||Italien|Genua|1946||3|
ata|Atalanta||Italien|Bergamo|1907||2|
udi|Udinese Calcio||Italien||1896||3|Udinese
pal|FC Palermo|m|Italien||1900||3|Palermo FC
mun|Manchester United||England||1878|Old Trafford|1|
mci|Manchester City||England|||Etihad Stadium|1|
liv|FC Liverpool|m|England||1892|Anfield|1|Liverpool FC
che|FC Chelsea|m|England|London|1905|Stamford Bridge|1|Chelsea FC
ars|FC Arsenal|m|England|London|1886|Emirates Stadium|1|Arsenal FC
tot|Tottenham Hotspur||England|London|1882||1|
eve|FC Everton|m|England|Liverpool|1878||2|Everton FC
avl|Aston Villa||England|Birmingham|1874|Villa Park|2|
new|Newcastle United||England||1892|St James’ Park|2|
lei|Leicester City||England||1884|King Power Stadium|2|
whu|West Ham United||England|London|1895||2|
lee|Leeds United||England||1919|Elland Road|2|
nfo|Nottingham Forest||England||1865|City Ground|2|
sou|FC Southampton|m|England||1885|St Mary’s Stadium|3|Southampton FC
cry|Crystal Palace||England|London||Selhurst Park|3|
ful|FC Fulham|m|England|London|1879|Craven Cottage|3|Fulham FC
wol|Wolverhampton Wanderers|p|England||1877|Molineux Stadium|3|
bla|Blackburn Rovers|p|England||1875|Ewood Park|4|
bha|Brighton & Hove Albion||England||1901||3|
psg|Paris Saint-Germain||Frankreich||1970|Parc des Princes|1|
om|Olympique Marseille||Frankreich||1899|Stade Vélodrome|2|
ol|Olympique Lyon||Frankreich||||2|Olympique Lyonnais
asm|AS Monaco|f|||1924|Stade Louis II|2|
lil|OSC Lille|m|Frankreich||1944||3|LOSC Lille
bor|Girondins Bordeaux||Frankreich||||3|
ren|Stade Rennes||Frankreich||1901||3|Stade Rennais
ass|AS Saint-Étienne|f|Frankreich|||Stade Geoffroy-Guichard|3|
aja|Ajax Amsterdam||Niederlande||1900|Johan-Cruyff-Arena|1|Ajax
psv|PSV Eindhoven|f|Niederlande||1913|Philips Stadion|2|
fey|Feyenoord Rotterdam||Niederlande||1908|De Kuip|2|Feyenoord
ben|Benfica Lissabon||Portugal||1904|Estádio da Luz|1|Benfica
por|FC Porto|m|Portugal||1893|Estádio do Dragão|1|
scp|Sporting Lissabon||Portugal||1906|Estádio José Alvalade|2|Sporting CP
and|RSC Anderlecht|m|Belgien|Brüssel|1908||2|
bru|FC Brügge|m|Belgien||1891||2|Club Brugge
gen|KRC Genk|m|Belgien||1988||3|
std|Standard Lüttich||Belgien||1898||3|Standard Liège
cel|Celtic||Schottland|Glasgow|||1|
ran|Glasgow Rangers|p|Schottland||1872|Ibrox Stadium|2|Rangers
gal|Galatasaray||Türkei|Istanbul|1905||1|
fen|Fenerbahçe||Türkei|Istanbul|1907||1|
bes|Beşiktaş||Türkei|Istanbul|1903||2|
tra|Trabzonspor||Türkei||1967||3|
rap|Rapid Wien||Österreich||1899||2|Rapid Vienna
sal|RB Salzburg||Österreich||1933||2|
bas|FC Basel|m|Schweiz||1893|St. Jakob-Park|2|
sha|Schachtar Donezk||Ukraine||1936||2|Shakhtar Donetsk
dky|Dynamo Kiew||Ukraine||1927||2|Dynamo Kyiv
zen|Zenit St. Petersburg||Russland||1925||2|
spm|Spartak Moskau||Russland||1922||3|Spartak Moscow
ste|Steaua Bukarest||Rumänien||1947||2|Steaua Bucharest
rsb|Roter Stern Belgrad||Serbien||1945||2|Red Star Belgrade
zag|Dinamo Zagreb||Kroatien|||Maksimir-Stadion|2|
spr|Sparta Prag||Tschechien||1893||3|Sparta Prague
fer|Ferencváros||Ungarn|Budapest|1899||3|
oly|Olympiakos||Griechenland|Piräus|1925||2|Olympiacos
pan|Panathinaikos||Griechenland|Athen|1908||2|
kop|FC Kopenhagen|m|Dänemark||1992|Parken|2|FC Copenhagen
bdy|Brøndby IF||Dänemark||1964||3|
mff|Malmö FF||Schweden||1910||2|
ros|Rosenborg||Norwegen|Trondheim|1917||3|
boj|Boca Juniors||Argentinien|Buenos Aires|1905|La Bombonera|1|
riv|River Plate||Argentinien|Buenos Aires|1901|El Monumental|2|
ind|Independiente||Argentinien|Avellaneda|1905||4|
nob|Newell’s Old Boys||Argentinien|Rosario|1903||4|
san|FC Santos|m|Brasilien||1912|Vila Belmiro|2|Santos FC
fla|Flamengo||Brasilien|Rio de Janeiro|||2|
sao|FC São Paulo|m|Brasilien|||Morumbi|3|São Paulo FC
gre|Grêmio||Brasilien|Porto Alegre|1903||3|
scc|Corinthians||Brasilien|São Paulo|1910||3|
plm|Palmeiras||Brasilien|São Paulo|1914||3|
cru|Cruzeiro||Brasilien|Belo Horizonte|1921||4|
vas|Vasco da Gama||Brasilien|Rio de Janeiro|1898||4|
pen|Peñarol||Uruguay|Montevideo|||3|
nac|Nacional||Uruguay|Montevideo|1899||4|
col|Colo-Colo||Chile|Santiago de Chile|1925||3|
mia|Inter Miami||USA||2018||1|
lag|LA Galaxy||USA||||2|
aln|Al-Nassr||Saudi-Arabien|Riad|1955||2|
alh|Al-Hilal||Saudi-Arabien|Riad|1957||3|
aly|Al Ahly||Ägypten|Kairo|1907||3|`;
const CLUBS = Object.fromEntries(CLUB_DATA.trim().split('\n').map(l => {
  const [id, name, art, land, city, year, ground, tier, en] = l.split('|');
  return [id, { id, name, art, land, city, year, ground, tier: +tier, en: en || name }];
}));
// Nur für die Frage nach dem Land: Name | Land | Stufe | englischer Name
const MORE_CLUBS = `
Qarabağ Ağdam|Aserbaidschan|4|
Ludogorez Rasgrad|Bulgarien|4|Ludogorets Razgrad
ZSKA Sofia|Bulgarien|4|CSKA Sofia
Sheriff Tiraspol|Republik Moldau|4|
Maccabi Haifa|Israel|3|
Maccabi Tel Aviv|Israel|3|
BATE Baryssau|Belarus|4|BATE Borisov
Kairat Almaty|Kasachstan|3|
Slovan Bratislava|Slowakei|3|
Urawa Red Diamonds|Japan|3|
Kashima Antlers|Japan|4|
Ulsan HD|Südkorea|4|
TP Mazembe|Demokratische Republik Kongo|4|
Kaizer Chiefs|Südafrika|4|
Mamelodi Sundowns|Südafrika|4|
Wydad Casablanca|Marokko|3|
Zamalek SC|Ägypten|3|
Asante Kotoko|Ghana|4|
Club América|Mexiko|3|
CD Guadalajara|Mexiko|3|
Cruz Azul|Mexiko|4|
Alianza Lima|Peru|3|
LDU Quito|Ecuador|3|
Olimpia Asunción|Paraguay|3|
Cerro Porteño|Paraguay|4|
Atlético Nacional|Kolumbien|3|
América de Cali|Kolumbien|4|
Racing Club|Argentinien|4|
Vélez Sarsfield|Argentinien|4|
Fluminense|Brasilien|3|
Botafogo|Brasilien|3|
HJK Helsinki|Finnland|3|
FK Bodø/Glimt|Norwegen|3|
Molde FK|Norwegen|4|
IFK Göteborg|Schweden|3|IFK Gothenburg
AIK Solna|Schweden|3|
FC Midtjylland|Dänemark|3|
Legia Warschau|Polen|2|Legia Warsaw
Lech Posen|Polen|3|Lech Poznań
NK Maribor|Slowenien|3|
Partizan Belgrad|Serbien|2|Partizan Belgrade
Hajduk Split|Kroatien|3|
CFR Cluj|Rumänien|3|
APOEL Nikosia|Zypern|3|APOEL Nicosia
PAOK Thessaloniki|Griechenland|2|PAOK
AEK Athen|Griechenland|2|AEK Athens
Slavia Prag|Tschechien|2|Slavia Prague
Viktoria Pilsen|Tschechien|3|Viktoria Plzeň
Sturm Graz|Österreich|2|
Austria Wien|Österreich|1|Austria Vienna
Young Boys Bern|Schweiz|2|Young Boys
Grasshopper Club Zürich|Schweiz|2|Grasshopper Club Zurich
KAA Gent|Belgien|3|
AZ Alkmaar|Niederlande|2|
FC Twente|Niederlande|3|
SC Braga|Portugal|2|
Vitória Guimarães|Portugal|3|
Aberdeen FC|Schottland|3|
Heart of Midlothian|Schottland|3|
Linfield FC|Nordirland|4|
The New Saints|Wales|4|
Shamrock Rovers|Irland|3|
Víkingur Reykjavík|Island|2|
Flora Tallinn|Estland|3|
Persepolis Teheran|Iran|3|Persepolis
Al-Sadd|Katar|4|
Al-Ain|Vereinigte Arabische Emirate|4|
Al-Ittihad|Saudi-Arabien|3|
Seattle Sounders|USA|2|
Melbourne Victory|Australien|3|
F91 Düdelingen|Luxemburg|4|F91 Dudelange`;
// Spitzname, englisch | Verein | falsche Antworten | Stufe
const NICKNAMES = `
Die Königlichen|Los Blancos|rma|fcb atm val sev bet|1
The Gunners|The Gunners|ars|che tot liv mun whu|1
The Red Devils|The Red Devils|mun|liv ars nfo mci lee|1
Die Blaugrana|Blaugrana|fcb|rma esp val atm lev|1
Die Alte Dame|The Old Lady|juv|mil int rom nap laz|1
Nerazzurri|Nerazzurri|int|mil juv laz nap rom|2
Rossoneri|Rossoneri|mil|int juv rom nap flo|2
Giallorossi|Giallorossi|rom|laz nap juv flo int|3
Die Fohlen|The Foals|bmg|bvb koe b04 svw sge|2
Die Knappen|The Miners|s04|bvb boc koe b04 bmg|2
Die Eisernen|The Iron Ones|fcu|bsc rbl stp wob hsv|2
Die Geißböcke|The Billy Goats|koe|b04 bmg sge m05 vfb|2
Werkself|The Factory XI|b04|wob koe rbl bvb m05|2
Kiezkicker|The Neighbourhood Kickers|stp|hsv fcu bsc svw koe|2
Die Magpies|The Magpies|new|lee eve lei avl wol|2
The Toffees|The Toffees|eve|liv avl new lee whu|3
The Hammers|The Hammers|whu|cry ful ars tot wol|3
The Foxes|The Foxes|lei|wol nfo lee avl new|2
The Spurs|Spurs|tot|ars che whu cry ful|1
The Eagles|The Eagles|cry|ful whu bha sou tot|3
The Cottagers|The Cottagers|ful|cry whu che sou bha|4
The Seagulls|The Seagulls|bha|sou cry ful lei new|3
The Saints|The Saints|sou|bha cry avl wol nfo|3
Los Colchoneros|Los Colchoneros|atm|rma sev val ath fcb|3
Die Drachen|The Dragons|por|ben scp fcb oly gal|3
Die Adler (in Portugal)|The Eagles (in Portugal)|ben|por scp|3
Die Viola|La Viola|flo|rom mil nap sam par|3
Die Bhoys|The Bhoys|cel|ran liv new eve ars|3
Die Wölfe (in England)|Wolves|wol|lei avl new lee nfo|2
Los Millonarios (in Argentinien)|Los Millonarios (in Argentina)|riv|boj ind nob|3
Los Xeneizes|Los Xeneizes|boj|riv ind nob pen nac|4
Txuri-urdin|Txuri-urdin|rso|ath esp dep val bet|4
Rosanero|Rosanero|pal|par udi ata flo sam|4`;
// Name des Duells, englisch | zwei Vereine | falsche Paare | Stufe
const DERBIES = `
im „Old Firm“|in the “Old Firm”|cel ran|mun liv,eve liv,ars tot|1
im „Clásico“ in Spanien|in the Spanish “Clásico”|rma fcb|atm rma,sev bet,fcb esp|1
im „Revierderby“|in the “Revierderby”|bvb s04|koe bmg,hsv svw,boc s04|1
im „Superclásico“ in Argentinien|in Argentina’s “Superclásico”|boj riv|ind nob,pen nac,fla vas|2
im „Derby della Madonnina“|in the “Derby della Madonnina”|mil int|rom laz,juv int,nap rom|2
im „Derby della Capitale“|in the “Derby della Capitale”|rom laz|mil int,nap laz,juv rom|2
im „Nordderby“ in Deutschland|in Germany’s “Nordderby”|hsv svw|hsv stp,wob svw,bsc fcu|2
im „North London Derby“|in the “North London derby”|ars tot|che ful,whu tot,cry ars|1
im „Merseyside-Derby“|in the “Merseyside derby”|liv eve|mun mci,liv mun,new lee|2
im „Klassieker“ in den Niederlanden|in the Dutch “Klassieker”|aja fey|psv aja,fey psv,and bru|2
im „Classique“ in Frankreich|in the French “Classique”|psg om|ol ass,om ol,psg asm|2
im „Derby de Sevilla“|in the “Seville derby”|sev bet|val vil,ath rso,sev mal|2
im „Derby von Istanbul“, das auch „interkontinental“ heißt,|in Istanbul’s “Intercontinental Derby”|gal fen|bes gal,fen tra,bes fen|3
im „Baskischen Derby“|in the “Basque derby”|ath rso|dep ath,sev bet,rso esp|3
im „Derby Rhône-Alpes“|in the “Derby Rhône-Alpes”|ol ass|om asm,psg lil,ren bor|4
im „Clásico“ in Uruguay|in Uruguay’s “Clásico”|pen nac|boj riv,ind nob,col nac|3`;

/* ================= Titel ================= */
// Landesmeisterpokal und Champions League: Jahr Sieger Finalgegner
const EURO_CUP = `1957 rma flo;1958 rma mil;1960 rma sge;1961 ben fcb;1962 ben rma;1963 mil ben;1964 int rma;1965 int ben;1966 rma Partizan Belgrad;1967 cel int;1968 mun ben;1969 mil aja;1970 fey cel;1971 aja pan;1972 aja int;1973 aja juv;1974 bayern atm;1975 bayern lee;1976 bayern ass;1977 liv bmg;1978 liv bru;1979 nfo mff;1980 nfo hsv;1981 liv rma;1982 avl bayern;1983 hsv juv;1984 liv rom;1985 juv liv;1986 ste fcb;1987 por bayern;1988 psv ben;1989 mil ste;1990 mil ben;1991 rsb om;1992 fcb sam;1993 om mil;1994 mil fcb;1995 aja mil;1996 juv aja;1997 bvb juv;1998 rma juv;1999 mun bayern;2000 rma val;2001 bayern val;2002 rma b04;2003 mil juv;2004 por asm;2005 liv mil;2006 fcb ars;2007 mil liv;2008 mun che;2009 fcb mun;2010 int bayern;2011 fcb mun;2012 che bayern;2013 bayern bvb;2014 rma atm;2015 fcb juv;2016 rma atm;2017 rma juv;2018 rma liv;2019 liv tot;2020 bayern psg;2021 che mci;2022 rma liv;2023 mci int;2024 rma bvb;2025 psg int;2026 psg ars`;
const COACHES = `1994 Fabio Capello;1995 Louis van Gaal;1996 Marcello Lippi;1997 Ottmar Hitzfeld;1998 Jupp Heynckes;1999 Alex Ferguson;2000 Vicente del Bosque;2001 Ottmar Hitzfeld;2003 Carlo Ancelotti;2004 José Mourinho;2005 Rafael Benítez;2006 Frank Rijkaard;2007 Carlo Ancelotti;2008 Alex Ferguson;2009 Pep Guardiola;2010 José Mourinho;2011 Pep Guardiola;2012 Roberto Di Matteo;2013 Jupp Heynckes;2014 Carlo Ancelotti;2015 Luis Enrique;2016 Zinédine Zidane;2017 Zinédine Zidane;2018 Zinédine Zidane;2019 Jürgen Klopp;2020 Hansi Flick;2021 Thomas Tuchel;2022 Carlo Ancelotti;2023 Pep Guardiola;2024 Carlo Ancelotti;2025 Luis Enrique`;
const LEAGUES = {
  deutscher: ['Wer wurde {} deutscher Meister?', 'Who won the German league title in {}?', 'bayern bvb svw hsv vfb bmg b04 koe s04 fck wob sge', `1965 svw;1966 1860 München;1967 Eintracht Braunschweig;1968 fcn;1970 bmg;1972 bayern;1975 bmg;1978 koe;1979 hsv;1982 hsv;1983 hsv;1984 vfb;1988 svw;1991 fck;1992 vfb;1993 svw;1995 bvb;1996 bvb;1998 fck;2001 bayern;2002 bvb;2004 svw;2006 bayern;2007 vfb;2009 wob;2010 bayern;2011 bvb;2012 bvb;2013 bayern;2019 bayern;2023 bayern;2024 b04;2025 bayern;2026 bayern`],
  englischer: ['Wer wurde {} englischer Meister?', 'Who won the English league title in {}?', 'mun mci liv che ars tot eve lee new avl bla lei', `1966 liv;1968 mci;1970 eve;1971 ars;1974 lee;1978 nfo;1981 avl;1985 eve;1989 ars;1990 liv;1992 lee;1993 mun;1995 bla;1998 ars;1999 mun;2002 ars;2004 ars;2005 che;2008 mun;2010 che;2012 mci;2013 mun;2015 che;2016 lei;2017 che;2018 mci;2020 liv;2023 mci;2025 liv;2026 ars`],
  spanischer: ['Wer wurde {} spanischer Meister?', 'Who won the Spanish league title in {}?', 'rma fcb atm val sev ath rso dep', `1982 rso;1984 ath;1990 rma;1992 fcb;1996 atm;2000 dep;2002 val;2004 val;2006 fcb;2008 rma;2012 rma;2014 atm;2017 rma;2019 fcb;2021 atm;2024 rma;2026 fcb`],
  italienischer: ['Wer wurde {} italienischer Meister?', 'Who won the Italian league title in {}?', 'juv mil int rom laz nap flo sam', `1969 flo;1974 laz;1983 rom;1985 Hellas Verona;1987 nap;1989 int;1990 nap;1991 sam;1994 mil;1999 mil;2000 laz;2001 rom;2004 mil;2010 int;2011 mil;2015 juv;2020 juv;2021 int;2022 mil;2023 nap;2024 int;2025 nap;2026 int`],
  franzoesischer: ['Wer wurde {} französischer Meister?', 'Who won the French league title in {}?', 'psg om ol asm lil bor ren ass', `1976 ass;1986 psg;1990 om;1997 asm;1999 bor;2002 ol;2008 ol;2009 bor;2010 om;2011 lil;2013 psg;2017 asm;2021 lil;2026 psg`],
};
// Ballon d’Or; 2020 wurde er nicht vergeben
const BALLON = `1956 Stanley Matthews;1963 Lew Jaschin;1965 Eusébio;1966 Bobby Charlton;1968 George Best;1969 Gianni Rivera;1970 Gerd Müller;1971 Johan Cruyff;1972 Franz Beckenbauer;1975 Oleh Blochin;1976 Franz Beckenbauer;1977 Allan Simonsen;1979 Kevin Keegan;1980 Karl-Heinz Rummenigge;1982 Paolo Rossi;1984 Michel Platini;1987 Ruud Gullit;1988 Marco van Basten;1990 Lothar Matthäus;1991 Jean-Pierre Papin;1993 Roberto Baggio;1994 Christo Stoitschkow;1995 George Weah;1996 Matthias Sammer;1997 Ronaldo;1998 Zinédine Zidane;1999 Rivaldo;2000 Luís Figo;2001 Michael Owen;2003 Pavel Nedvěd;2004 Andrij Schewtschenko;2005 Ronaldinho;2006 Fabio Cannavaro;2007 Kaká;2008 Cristiano Ronaldo;2009 Lionel Messi;2013 Cristiano Ronaldo;2015 Lionel Messi;2017 Cristiano Ronaldo;2018 Luka Modrić;2019 Lionel Messi;2021 Lionel Messi;2022 Karim Benzema;2023 Lionel Messi;2024 Rodri;2025 Ousmane Dembélé;2026 Harry Kane`;
// Namen, die nur als falsche Antworten dienen (haben den Preis nie gewonnen), nach Zeit
const NO_BALLON = [[1956, 1975, 'Ferenc Puskás;Pelé;Uwe Seeler;Sandro Mazzola;Günter Netzer;Luigi Riva;Bobby Moore'], [1976, 1992, 'Diego Maradona;Zico;Dino Zoff;Franco Baresi;Jürgen Klinsmann;Kenny Dalglish;Paul Breitner'], [1993, 2007, 'Thierry Henry;Paolo Maldini;Raúl;Alessandro Del Piero;David Beckham;Oliver Kahn;Dennis Bergkamp;Alan Shearer'], [2008, 2026, 'Xavi;Andrés Iniesta;Neymar;Robert Lewandowski;Kylian Mbappé;Mohamed Salah;Erling Haaland;Virgil van Dijk']];

/* ================= Nationalmannschaften ================= */
// Jahr Sieger, Finalgegner (- bei 1950: Finalrunde ohne Endspiel), Gastgeber
const WORLD_CUP = `1930,Uruguay,Argentinien,Uruguay;1934,Italien,Tschechoslowakei,Italien;1938,Italien,Ungarn,Frankreich;1950,Uruguay,-,Brasilien;1954,Deutschland,Ungarn,Schweiz;1958,Brasilien,Schweden,Schweden;1962,Brasilien,Tschechoslowakei,Chile;1966,England,Deutschland,England;1970,Brasilien,Italien,Mexiko;1974,Deutschland,Niederlande,Deutschland;1978,Argentinien,Niederlande,Argentinien;1982,Italien,Deutschland,Spanien;1986,Argentinien,Deutschland,Mexiko;1990,Deutschland,Argentinien,Italien;1994,Brasilien,Italien,USA;1998,Frankreich,Brasilien,Frankreich;2002,Brasilien,Deutschland,-;2006,Italien,Frankreich,Deutschland;2010,Spanien,Niederlande,Südafrika;2014,Deutschland,Argentinien,Brasilien;2018,Frankreich,Kroatien,Russland;2022,Argentinien,Frankreich,Katar;2026,Spanien,Argentinien,-`;
const EURO = `1960,Sowjetunion,Jugoslawien,Frankreich;1964,Spanien,Sowjetunion,Spanien;1968,Italien,Jugoslawien,Italien;1972,Deutschland,Sowjetunion,Belgien;1976,Tschechoslowakei,Deutschland,Jugoslawien;1980,Deutschland,Belgien,Italien;1984,Frankreich,Spanien,Frankreich;1988,Niederlande,Sowjetunion,Deutschland;1992,Dänemark,Deutschland,Schweden;1996,Deutschland,Tschechien,England;2000,Frankreich,Italien,-;2004,Griechenland,Portugal,Portugal;2008,Spanien,Deutschland,-;2012,Spanien,Italien,-;2016,Portugal,Frankreich,Frankreich;2021,Italien,England,-;2024,Spanien,England,Deutschland`;
const COPA = `1993,Argentinien,Mexiko,Ecuador;1995,Uruguay,Brasilien,Uruguay;1997,Brasilien,Bolivien,Bolivien;1999,Brasilien,Uruguay,Paraguay;2001,Kolumbien,Mexiko,Kolumbien;2004,Brasilien,Argentinien,Peru;2007,Brasilien,Argentinien,Venezuela;2011,Uruguay,Paraguay,Argentinien;2015,Chile,Argentinien,Chile;2016,Chile,Argentinien,USA;2019,Brasilien,Peru,Brasilien;2021,Argentinien,Brasilien,Brasilien;2024,Argentinien,Kolumbien,USA`;
const AFRICA = `1980,Nigeria,Algerien,Nigeria;1984,Kamerun,Nigeria,Elfenbeinküste;1986,Ägypten,Kamerun,Ägypten;1990,Algerien,Nigeria,Algerien;1992,Elfenbeinküste,Ghana,Senegal;1994,Nigeria,Sambia,Tunesien;1996,Südafrika,Tunesien,Südafrika;1998,Ägypten,Südafrika,Burkina Faso;2000,Kamerun,Nigeria,-;2002,Kamerun,Senegal,Mali;2004,Tunesien,Marokko,Tunesien;2006,Ägypten,Elfenbeinküste,Ägypten;2008,Ägypten,Kamerun,Ghana;2010,Ägypten,Ghana,Angola;2012,Sambia,Elfenbeinküste,-;2013,Nigeria,Burkina Faso,Südafrika;2015,Elfenbeinküste,Ghana,Äquatorialguinea;2017,Kamerun,Ägypten,Gabun;2019,Algerien,Senegal,Ägypten;2022,Senegal,Ägypten,Kamerun;2024,Elfenbeinküste,Nigeria,Elfenbeinküste`;
const TOURNAMENTS = [
  ['wm', WORLD_CUP, 'die Weltmeisterschaft', 'the World Cup', 'WM', 'World Cup', 'Deutschland Brasilien Italien Argentinien Frankreich Spanien England Uruguay Niederlande Ungarn', 'Deutschland Brasilien Italien Mexiko Frankreich Spanien England USA Schweden Argentinien Chile Schweiz', 0],
  ['em', EURO, 'die Europameisterschaft', 'the European Championship', 'EM', 'European Championship', 'Deutschland Spanien Frankreich Italien Niederlande Portugal England Tschechien Dänemark Griechenland', 'Deutschland Spanien Frankreich Italien Niederlande Portugal England Schweden Belgien', 0],
  ['copa', COPA, 'die Copa América', 'the Copa América', 'Copa América', 'Copa América', 'Argentinien Brasilien Uruguay Chile Kolumbien Peru Paraguay Mexiko', 'Argentinien Brasilien Chile Kolumbien Ecuador Paraguay Peru Bolivien Venezuela Uruguay', 1],
  ['afrika', AFRICA, 'den Afrika-Cup', 'the Africa Cup of Nations', 'Afrika-Cup', 'Africa Cup of Nations', 'Ägypten Kamerun Nigeria Elfenbeinküste Senegal Algerien Marokko Ghana Tunesien Sambia', 'Ägypten Kamerun Nigeria Südafrika Tunesien Marokko Ghana Senegal Mali Angola Gabun', 2],
];
const TOP_SCORERS = `1970 Gerd Müller;1974 Grzegorz Lato;1978 Mario Kempes;1982 Paolo Rossi;1986 Gary Lineker;1990 Salvatore Schillaci;1998 Davor Šuker;2002 Ronaldo;2006 Miroslav Klose;2010 Thomas Müller;2014 James Rodríguez;2018 Harry Kane;2022 Kylian Mbappé;2026 Kylian Mbappé`;
const SCORER_POOL = [[1970, 1990, 'Pelé;Johan Cruyff;Zico;Diego Maradona;Karl-Heinz Rummenigge;Michel Platini;Lothar Matthäus;Rudi Völler'], [1998, 2010, 'Thierry Henry;Christian Vieri;Gabriel Batistuta;Rivaldo;Raúl;David Villa;Wesley Sneijder;Diego Forlán'], [2014, 2026, 'Lionel Messi;Neymar;Cristiano Ronaldo;Romelu Lukaku;Antoine Griezmann;Erling Haaland;Olivier Giroud;Álvaro Morata']];
// Jahr und Land | waren Weltmeister | waren nicht im Kader
const SQUADS = `
2014|Deutschland|Mario Götze;Toni Kroos;Manuel Neuer;Philipp Lahm;Miroslav Klose;Christoph Kramer;Erik Durm;Shkodran Mustafi;Mats Hummels|Marco Reus;Mario Gomez;Michael Ballack;İlkay Gündoğan;Holger Badstuber;Marc-André ter Stegen
2018|Frankreich|Kylian Mbappé;Antoine Griezmann;Paul Pogba;N’Golo Kanté;Olivier Giroud;Raphaël Varane;Hugo Lloris;Benjamin Pavard|Karim Benzema;Franck Ribéry;Dimitri Payet;Alexandre Lacazette;Adrien Rabiot;Kingsley Coman
2010|Spanien|Andrés Iniesta;Xavi;Iker Casillas;David Villa;Gerard Piqué;Jesús Navas;Pedro;Fernando Torres|Míchel Salgado;Santi Cazorla;Guti;Marcos Senna;Joaquín;Thiago Alcântara
2006|Italien|Gianluigi Buffon;Fabio Cannavaro;Andrea Pirlo;Francesco Totti;Fabio Grosso;Marco Materazzi;Luca Toni;Alessandro Del Piero|Paolo Maldini;Christian Vieri;Antonio Cassano;Giorgio Chiellini;Antonio Di Natale;Roberto Baggio
2002|Brasilien|Ronaldo;Rivaldo;Ronaldinho;Cafu;Roberto Carlos;Kaká;Gilberto Silva;Lúcio|Romário;Adriano;Bebeto;Giovane Élber;Juninho Pernambucano;Zé Roberto
1998|Frankreich|Zinédine Zidane;Thierry Henry;David Trezeguet;Didier Deschamps;Lilian Thuram;Marcel Desailly;Emmanuel Petit;Fabien Barthez|Éric Cantona;David Ginola;Jean-Pierre Papin;Nicolas Anelka;Claude Makélélé;Sylvain Wiltord
1990|Deutschland|Lothar Matthäus;Andreas Brehme;Rudi Völler;Jürgen Klinsmann;Thomas Häßler;Jürgen Kohler;Pierre Littbarski;Bodo Illgner|Bernd Schuster;Matthias Sammer;Stefan Effenberg;Toni Schumacher;Karl-Heinz Rummenigge;Felix Magath
2022|Argentinien|Lionel Messi;Ángel Di María;Julián Álvarez;Enzo Fernández;Emiliano Martínez;Alexis Mac Allister;Paulo Dybala;Lautaro Martínez|Sergio Agüero;Mauro Icardi;Gonzalo Higuaín;Carlos Tévez;Giovani Lo Celso;Javier Mascherano`;

/* ================= Spieler ================= */
// Name | Nationalmannschaft | Stufe | Verein der ersten Profijahre (Kürzel oder Name) | englische Schreibweise
const PLAYERS = `
Lionel Messi|Argentinien|1|fcb|
Cristiano Ronaldo|Portugal|1|scp|
Neymar|Brasilien|1|san|
Kylian Mbappé|Frankreich|1|asm|
Erling Haaland|Norwegen|1|Bryne FK|
Robert Lewandowski|Polen|1||
Luka Modrić|Kroatien|1|zag|
Mohamed Salah|Ägypten|1||
Kevin De Bruyne|Belgien|1|gen|
Virgil van Dijk|Niederlande|1|FC Groningen|
Harry Kane|England|1||
Toni Kroos|Deutschland|1|bayern|
Manuel Neuer|Deutschland|1|s04|
Thomas Müller|Deutschland|1|bayern|
Zinédine Zidane|Frankreich|1|AS Cannes|
Ronaldinho|Brasilien|1|gre|
David Beckham|England|1|mun|
Zlatan Ibrahimović|Schweden|1|mff|
Vinícius Júnior|Brasilien|1|fla|
Jude Bellingham|England|1|Birmingham City|
Lamine Yamal|Spanien|1|fcb|
Karim Benzema|Frankreich|1|ol|
Sergio Ramos|Spanien|1|sev|
Andrés Iniesta|Spanien|1|fcb|
Diego Maradona|Argentinien|1|Argentinos Juniors|
Pelé|Brasilien|1|san|
Florian Wirtz|Deutschland|1|b04|
Jamal Musiala|Deutschland|1|bayern|
Eden Hazard|Belgien|2|lil|
Thibaut Courtois|Belgien|2|gen|
Romelu Lukaku|Belgien|2|and|
Luis Suárez|Uruguay|2|nac|
Edinson Cavani|Uruguay|2|Danubio|
Diego Forlán|Uruguay|3|ind|
Sergio Agüero|Argentinien|2|ind|
Ángel Di María|Argentinien|2|Rosario Central|
Gonzalo Higuaín|Argentinien|2|riv|
Carlos Tévez|Argentinien|2|boj|
Juan Román Riquelme|Argentinien|3|boj|
Gabriel Batistuta|Argentinien|3|nob|
Hernán Crespo|Argentinien|3|riv|
Kaká|Brasilien|2|sao|
Roberto Carlos|Brasilien|2||
Casemiro|Brasilien|2|sao|
Rodrygo|Brasilien|2|san|
Alisson Becker|Brasilien|2|Internacional|
Rivaldo|Brasilien|3||
Romário|Brasilien|3|vas|
Thierry Henry|Frankreich|2|asm|
Antoine Griezmann|Frankreich|2|rso|
N’Golo Kanté|Frankreich|2|US Boulogne|
Ousmane Dembélé|Frankreich|2|ren|
Michel Platini|Frankreich|2|AS Nancy|
Éric Cantona|Frankreich|3|AJ Auxerre|
Didier Drogba|Elfenbeinküste|2|Le Mans|
Yaya Touré|Elfenbeinküste|3||
Samuel Eto’o|Kamerun|2||
Sadio Mané|Senegal|2|FC Metz|
Victor Osimhen|Nigeria|2|wob|
Jay-Jay Okocha|Nigeria|3||
Achraf Hakimi|Marokko|2|rma|
Hakim Ziyech|Marokko|3|SC Heerenveen|
Riyad Mahrez|Algerien|2||
Pierre-Emerick Aubameyang|Gabun|3||
George Weah|Liberia|3||
Michael Essien|Ghana|3|SC Bastia|
Franck Ribéry|Frankreich|2||
Marco Reus|Deutschland|2|Rot Weiss Ahlen|
Mesut Özil|Deutschland|2|s04|
İlkay Gündoğan|Deutschland|2|fcn|
Kai Havertz|Deutschland|2|b04|
Mario Götze|Deutschland|2|bvb|
Lukas Podolski|Deutschland|2|koe|
Bastian Schweinsteiger|Deutschland|1|bayern|
Miroslav Klose|Deutschland|2||
Michael Ballack|Deutschland|2|Chemnitzer FC|
Jürgen Klinsmann|Deutschland|3|Stuttgarter Kickers|
Franz Beckenbauer|Deutschland|1|bayern|
Son Heung-min|Südkorea|1|hsv|
Park Ji-sung|Südkorea|3|Kyoto Purple Sanga|
Shinji Kagawa|Japan|2|Cerezo Osaka|
Keisuke Honda|Japan|3|Nagoya Grampus|
Hidetoshi Nakata|Japan|3|Bellmare Hiratsuka|
Christian Pulisic|USA|2|bvb|
Landon Donovan|USA|3||
Alphonso Davies|Kanada|2|Vancouver Whitecaps|
Hugo Sánchez|Mexiko|3|UNAM Pumas|
Javier Hernández|Mexiko|3|CD Guadalajara|
Guillermo Ochoa|Mexiko|3|Club América|
Keylor Navas|Costa Rica|3|Deportivo Saprissa|
James Rodríguez|Kolumbien|2|Envigado FC|
Radamel Falcao|Kolumbien|2||
Carlos Valderrama|Kolumbien|3||
Alexis Sánchez|Chile|2|Cobreloa|
Arturo Vidal|Chile|2|col|
Claudio Pizarro|Peru|2||
Moisés Caicedo|Ecuador|3|Independiente del Valle|
Roque Santa Cruz|Paraguay|3|Olimpia Asunción|
Gareth Bale|Wales|1|sou|
Ryan Giggs|Wales|2||
Aaron Ramsey|Wales|3|Cardiff City|
Ian Rush|Wales|3|Chester City|
Andrew Robertson|Schottland|2||
Scott McTominay|Schottland|2|mun|
Kenny Dalglish|Schottland|3|cel|
Roy Keane|Irland|3||
Robbie Keane|Irland|3|wol|
George Best|Nordirland|3|mun|
Wayne Rooney|England|1|eve|
Steven Gerrard|England|2|liv|
Frank Lampard|England|2|whu|
Alan Shearer|England|2|sou|
Michael Owen|England|2|liv|
Bukayo Saka|England|1|ars|
Arjen Robben|Niederlande|2|FC Groningen|
Robin van Persie|Niederlande|2|fey|
Wesley Sneijder|Niederlande|2|aja|
Ruud van Nistelrooy|Niederlande|3|FC Den Bosch|
Johan Cruyff|Niederlande|1|aja|
Dennis Bergkamp|Niederlande|3|aja|
Frenkie de Jong|Niederlande|2|Willem II|
Peter Schmeichel|Dänemark|2||
Christian Eriksen|Dänemark|2|aja|
Michael Laudrup|Dänemark|3||
Martin Ødegaard|Norwegen|2|Strømsgodset|
Ole Gunnar Solskjær|Norwegen|3||
Alexander Isak|Schweden|2|AIK Solna|
Viktor Gyökeres|Schweden|2|IF Brommapojkarna|
Henrik Larsson|Schweden|3||
Teemu Pukki|Finnland|3||
Jari Litmanen|Finnland|4||
Eiður Guðjohnsen|Island|4||Eidur Gudjohnsen
Andrij Schewtschenko|Ukraine|2|dky|Andriy Shevchenko
Mychajlo Mudryk|Ukraine|3|sha|Mykhailo Mudryk
Lew Jaschin|Sowjetunion|3|Dynamo Moskau|Lev Yashin
Andrej Arschawin|Russland|3|zen|Andrey Arshavin
Hristo Stoitschkow|Bulgarien|3||Hristo Stoichkov
Dimitar Berbatow|Bulgarien|3|ZSKA Sofia|Dimitar Berbatov
Gheorghe Hagi|Rumänien|3||
Pavel Nedvěd|Tschechien|3||
Petr Čech|Tschechien|2||
Marek Hamšík|Slowakei|2|Slovan Bratislava|
Jan Oblak|Slowenien|2||
Benjamin Šeško|Slowenien|3||
Ivan Perišić|Kroatien|2||
Davor Šuker|Kroatien|3|NK Osijek|
Edin Džeko|Bosnien und Herzegowina|2|Željezničar Sarajevo|
Nemanja Vidić|Serbien|2|rsb|
Dušan Vlahović|Serbien|2|Partizan Belgrad|
Stevan Jovetić|Montenegro|3|Partizan Belgrad|
Goran Pandev|Nordmazedonien|3||
Armando Broja|Albanien|3||
Chwitscha Kwarazchelia|Georgien|2|Dinamo Tiflis|Khvicha Kvaratskhelia
Henrikh Mkhitaryan|Armenien|3|Pjunik Jerewan|
Ferenc Puskás|Ungarn|2|Honvéd Budapest|
Dominik Szoboszlai|Ungarn|2||
Luís Figo|Portugal|2|scp|
Eusébio|Portugal|2||
Bruno Fernandes|Portugal|1|Novara Calcio|
Bernardo Silva|Portugal|2|ben|
João Félix|Portugal|2|ben|
Deco|Portugal|4||
Xavi|Spanien|2|fcb|
Fernando Torres|Spanien|2|atm|
Xabi Alonso|Spanien|2|rso|
Pedri|Spanien|2|UD Las Palmas|
Raúl|Spanien|2|rma|
David Villa|Spanien|3|Sporting Gijón|
Gianluigi Buffon|Italien|1|par|
Andrea Pirlo|Italien|2|Brescia Calcio|
Francesco Totti|Italien|2|rom|
Alessandro Del Piero|Italien|2|SC Padua|
Roberto Baggio|Italien|3|Vicenza Calcio|
Mario Balotelli|Italien|2||
Nicolò Barella|Italien|3|Cagliari Calcio|
Theodoros Zagorakis|Griechenland|4||
Hakan Şükür|Türkei|3||
Arda Turan|Türkei|2|gal|
Hakan Çalhanoğlu|Türkei|2|Karlsruher SC|
Arda Güler|Türkei|1|fen|
David Alaba|Österreich|1|bayern|
Marko Arnautović|Österreich|2|FC Twente|
Granit Xhaka|Schweiz|2|bas|
Xherdan Shaqiri|Schweiz|2|bas|
Yann Sommer|Schweiz|2||
Mehdi Taremi|Iran|3||
Ali Daei|Iran|3||
Mile Jedinak|Australien|4||
Tim Cahill|Australien|3|FC Millwall|
Harry Kewell|Australien|4|lee|
Dwight Yorke|Trinidad und Tobago|4|avl|
Leon Bailey|Jamaika|4|gen|
Mustafa Mohamed|Ägypten|4||Mostafa Mohamed
Cédric Bakambu|Demokratische Republik Kongo|4||
Seydou Keita|Mali|4||
Emmanuel Adebayor|Togo|3|FC Metz|
Frédéric Kanouté|Mali|4||
Benni McCarthy|Südafrika|4||
Jan Vertonghen|Belgien|3||
Vincent Kompany|Belgien|2|and|
Jan Koller|Tschechien|3||
Oleksandr Sintschenko|Ukraine|3||Oleksandr Zinchenko`;
// Name | Vereine, für die er gespielt hat | Vereine, für die er nie gespielt hat | Stufe (a: noch aktiv, Stand 2025)
const CAREERS = `
Cristiano Ronaldo|scp mun rma juv aln|fcb che mci psg bayern|1a
Lionel Messi|fcb psg mia|mci rma int che|1a
Zlatan Ibrahimović|mff aja juv int fcb mil psg mun lag|rma che bayern ars rom|2
Neymar|san fcb psg alh|rma mci che juv|1a
Robert Lewandowski|bvb bayern fcb|rma che juv psg|1a
David Beckham|mun rma lag mil psg|che fcb liv juv|2
Ronaldinho|gre psg fcb mil fla|rma int san che|2
Ronaldo (Brasilien)|cru psv fcb int rma mil scc|juv mun bayern san|3
Zinédine Zidane|bor juv rma|om mil psg fcb|2
Thierry Henry|asm juv ars fcb|psg mil rma che|2
Samuel Eto’o|mal fcb int che eve sam|ars mil psg juv|3
Didier Drogba|om che gal|psg ars rma mun|2
Carlos Tévez|boj scc whu mun mci juv|che int rma riv|3
Ángel Di María|ben rma mun psg juv|fcb mci che atm mil|2a
Gonzalo Higuaín|riv rma nap juv mil che mia|boj atm int rom|3
Edinson Cavani|pal nap psg mun val boj|juv rma atm nac|3
Luis Suárez|nac aja liv fcb atm gre mia|rma che juv pen|2a
Sergio Agüero|ind atm mci fcb|boj rma che riv|2
Radamel Falcao|riv por atm asm mun che gal|rma mci ben boj|3a
Romelu Lukaku|and che eve mun int rom nap|ars juv mil liv|2a
Eden Hazard|lil che rma|psg mci fcb ars|1
Kevin De Bruyne|gen che svw wob mci nap|liv psg bvb rma|2a
Pierre-Emerick Aubameyang|bvb ars fcb che om ass lil|psg rma mci liv|3a
Henrikh Mkhitaryan|sha bvb mun ars rom int|che juv bayern liv|4a
Kaká|sao mil rma|int fcb san juv|2
Clarence Seedorf|aja sam rma int mil|fcb juv psv rom|3
Edgar Davids|aja mil juv fcb int tot|rma rom mun fey|4
Wesley Sneijder|aja rma int gal|fcb mil psv che|3
Arjen Robben|psv che rma bayern|aja fcb mun juv|2
Robin van Persie|fey ars mun fen|aja che liv gal|3
Ruud van Nistelrooy|psv mun rma hsv|aja ars bayern fey|3
Michael Ballack|fck b04 bayern che|bvb svw rma vfb|2
Miroslav Klose|fck svw bayern laz|bvb rom hsv s04|2
Lukas Podolski|koe bayern ars int gal|bvb s04 che mil|2
Mesut Özil|s04 svw rma ars fen|bayern gal fcb che|2
Toni Kroos|bayern b04 rma|bvb fcb wob s04|1
Sami Khedira|vfb rma juv bsc|bayern int fcb s04|3
Mario Gomez|vfb bayern flo bes wob|bvb hsv juv gal|3
Marco Reus|bmg bvb lag|bayern s04 koe svw|1a
Jürgen Klinsmann|vfb int asm tot bayern sam|mil bvb rma ars|4
Lothar Matthäus|bmg bayern int|bvb mil juv hsv|3
Rudi Völler|svw rom om b04|bayern laz hsv juv|4
Stefan Effenberg|bmg bayern flo wob|bvb hsv juv koe|4
Giovane Élber|vfb bayern ol bmg|bvb psg b04 svw|4
Lúcio|b04 bayern int juv|mil bvb rma rom|4
Arturo Vidal|col b04 juv bayern fcb int|rma mil bvb riv|3a
Alexis Sánchez|col riv udi fcb ars mun int om|mil rma che juv|3a
James Rodríguez|por asm rma bayern eve|ben psg fcb che|3a
Álvaro Morata|rma juv che atm mil gal|int fcb ars nap|3a
Fernando Torres|atm liv che mil|rma ars fcb int|2
Xabi Alonso|rso liv rma bayern|fcb che atm mun|2
Cesc Fàbregas|ars fcb che asm|rma liv psg mun|3
Luís Figo|scp fcb rma int|ben mil juv por|3
Deco|por fcb che|rma int mun juv|4
Pepe|por rma bes|ben fcb gal scp|3
Andrij Schewtschenko|dky mil che|int sha juv rma|3
Hernán Crespo|riv par laz int che mil|juv boj rom rma|4
Christian Vieri|juv atm laz int mil asm flo|rom nap rma psg|4
Gabriel Batistuta|nob riv boj flo rom int|juv mil laz rma|4
Juan Sebastián Verón|boj sam par laz mun che int|mil juv riv rom|4
Gianluigi Buffon|par juv psg|mil int rom nap|2
Fabio Cannavaro|nap par int juv rma|mil rom laz fcb|4
Andrea Pirlo|int mil juv|rom laz nap fcb|3
Roberto Baggio|flo juv mil int|rom nap par laz|4
Mario Balotelli|int mci mil liv om|juv rom che nap|3a
Leonardo Bonucci|juv mil fcu fen|rom bayern bvb laz|3
Philippe Coutinho|vas int esp liv fcb bayern avl|rma mil ars fla|3a
Michael Owen|liv rma new mun|che ars eve tot|3
Gareth Bale|sou tot rma|mun che ars fcb|2
Luka Modrić|zag tot rma mil|fcb che int juv|1a
Ivan Rakitić|bas s04 sev fcb|bvb val rma bayern|3
Mario Mandžukić|zag wob bayern atm juv mil|bvb int rma rom|3
Edin Džeko|wob mci rom int fen|bayern mil juv gal|3a
Pavel Nedvěd|spr laz juv|mil rom int fcb|4
Petr Čech|ren che ars|tot liv psg mun|3
Dimitar Berbatow|b04 tot mun ful asm|che bayern ars liv|4
Rafael van der Vaart|aja hsv rma tot bet|psv bayern fcb ars|4
Ashley Cole|ars che rom lag|tot mun liv int|4
Nicolas Anelka|psg ars rma liv mci fen che juv|mun fcb tot int|4
Patrick Vieira|mil ars juv int mci|che rma psg rom|4
Claude Makélélé|om rma che psg|ars fcb juv mun|4
Dennis Bergkamp|aja int ars|mun psv mil fcb|3
Marco van Basten|aja mil|juv int psv fcb|3`;
// Trainer | Vereine | nie | Stufe
const MANAGERS = `
José Mourinho|ben por che int rma mun tot rom fen|juv mil bayern psg ars|2
Carlo Ancelotti|par juv mil che psg rma bayern nap eve|int rom bvb mun|3
Pep Guardiola|fcb bayern mci|juv rma che int|1
Jürgen Klopp|m05 bvb liv|bayern s04 che hsv|1
Thomas Tuchel|m05 bvb psg che bayern|liv s04 rma mun|2
Jupp Heynckes|bmg bayern ath rma ben s04 b04 sge|bvb hsv vfb fcb|4
Louis van Gaal|aja fcb bayern mun|rma fey che bvb|3
Fabio Capello|mil rma rom juv|int fcb laz che|4
Antonio Conte|juv che int tot nap ata|mil ars rma laz|3`;

/* ================= Transfers ================= */
// Spieler | von | zu | Jahr | Ablöse in Mio. Euro (nur wenn gut belegt) | Stufe (x: Jahr nicht abfragen, weil erst Leihe oder Wechsel zum Jahreswechsel)
const TRANSFERS = `
Neymar|fcb|psg|2017|222|1
Neymar|san|fcb|2013||2
Cristiano Ronaldo|mun|rma|2009|94|1
Cristiano Ronaldo|rma|juv|2018|117|1
Cristiano Ronaldo|juv|mun|2021||2
Cristiano Ronaldo|scp|mun|2003||2
Lionel Messi|fcb|psg|2021||1
Lionel Messi|psg|mia|2023||1
Kylian Mbappé|psg|rma|2024||1
Erling Haaland|sal|bvb|2020||2x
Erling Haaland|bvb|mci|2022|60|1
Jude Bellingham|bvb|rma|2023||1
Harry Kane|tot|bayern|2023||1
Robert Lewandowski|bvb|bayern|2014||1
Robert Lewandowski|bayern|fcb|2022|45|1
Zinédine Zidane|bor|juv|1996||4
Zinédine Zidane|juv|rma|2001|77|2
Luís Figo|fcb|rma|2000|60|2
Kaká|mil|rma|2009|67|2
Gareth Bale|tot|rma|2013|101|2
Gareth Bale|sou|tot|2007||3
Paul Pogba|juv|mun|2016|105|2
Eden Hazard|che|rma|2019|115|2
Eden Hazard|lil|che|2012|35|3
Luis Suárez|aja|liv|2011||2
Luis Suárez|liv|fcb|2014|82|2
Luis Suárez|fcb|atm|2020||2
Edinson Cavani|pal|nap|2010||4x
Edinson Cavani|nap|psg|2013|65|2
Edinson Cavani|psg|mun|2020||2
Zlatan Ibrahimović|mff|aja|2001||3
Zlatan Ibrahimović|aja|juv|2004||3
Zlatan Ibrahimović|juv|int|2006|25|3
Zlatan Ibrahimović|int|fcb|2009||2
Zlatan Ibrahimović|mil|psg|2012|21|2
Zlatan Ibrahimović|psg|mun|2016||2
Ronaldinho|psg|fcb|2003||2
Ronaldinho|fcb|mil|2008||3
Ronaldo (Brasilien)|psv|fcb|1996||4
Ronaldo (Brasilien)|fcb|int|1997||3
Ronaldo (Brasilien)|int|rma|2002|45|3
David Beckham|mun|rma|2003|37|2
Thierry Henry|juv|ars|1999||3
Thierry Henry|ars|fcb|2007|24|2
Samuel Eto’o|mal|fcb|2004||3
Samuel Eto’o|fcb|int|2009||3
Didier Drogba|om|che|2004|38|3
Andrij Schewtschenko|dky|mil|1999||4
Andrij Schewtschenko|mil|che|2006|44|3
Fernando Torres|atm|liv|2007|38|3
Fernando Torres|liv|che|2011|58|2
Wayne Rooney|eve|mun|2004|37|2
Rio Ferdinand|lee|mun|2002|46|3
Ruud van Nistelrooy|psv|mun|2001|28|3
Ruud van Nistelrooy|mun|rma|2006||3
Arjen Robben|psv|che|2004||4
Arjen Robben|che|rma|2007|35|3
Arjen Robben|rma|bayern|2009|25|2
Franck Ribéry|om|bayern|2007||2
Robin van Persie|fey|ars|2004||3
Robin van Persie|ars|mun|2012|30|2
Manuel Neuer|s04|bayern|2011|30|1
Mario Götze|bvb|bayern|2013|37|1
Mario Götze|bayern|bvb|2016||2
Mats Hummels|bvb|bayern|2016||2
Mats Hummels|bayern|bvb|2019||2
Toni Kroos|bayern|rma|2014|25|1
Mesut Özil|svw|rma|2010||2
Mesut Özil|rma|ars|2013|47|2
Sami Khedira|vfb|rma|2010||3
Marco Reus|bmg|bvb|2012|17|2
Leroy Sané|s04|mci|2016|52|2
Leroy Sané|mci|bayern|2020|60|2
Kai Havertz|b04|che|2020|80|2
Kai Havertz|che|ars|2023||2
Florian Wirtz|b04|liv|2025||1
Timo Werner|vfb|rbl|2016||3
Timo Werner|rbl|che|2020|53|2
Jadon Sancho|bvb|mun|2021|85|2
Ousmane Dembélé|ren|bvb|2016||3
Ousmane Dembélé|bvb|fcb|2017||2
Ousmane Dembélé|fcb|psg|2023||2
Kevin De Bruyne|che|wob|2014||3
Kevin De Bruyne|wob|mci|2015|76|2
Edin Džeko|wob|mci|2011|37|3
Edin Džeko|rom|int|2021||3
Diego|svw|juv|2009|27|4
Miroslav Klose|fck|svw|2004||3
Miroslav Klose|svw|bayern|2007||2
Miroslav Klose|bayern|laz|2011||2
Michael Ballack|b04|bayern|2002||2
Michael Ballack|bayern|che|2006||2
Lukas Podolski|koe|bayern|2006||2
Lukas Podolski|bayern|koe|2009||2
Lukas Podolski|koe|ars|2012||2
Mario Gomez|vfb|bayern|2009|30|2
Mario Gomez|bayern|flo|2013||3
Julian Draxler|s04|wob|2015|43|3
Arturo Vidal|b04|juv|2011||3
Arturo Vidal|juv|bayern|2015||2
Javi Martínez|ath|bayern|2012|40|3
Xabi Alonso|rso|liv|2004||4
Xabi Alonso|liv|rma|2009||3
Xabi Alonso|rma|bayern|2014||2
Thiago Alcântara|fcb|bayern|2013|25|2
Thiago Alcântara|bayern|liv|2020||2
Lucas Hernández|atm|bayern|2019|80|3
Matthijs de Ligt|aja|juv|2019|85|3
Matthijs de Ligt|juv|bayern|2022|67|2
Dayot Upamecano|rbl|bayern|2021|42|2
Sadio Mané|sal|sou|2014||4
Sadio Mané|sou|liv|2016|41|3
Sadio Mané|liv|bayern|2022||1
Mohamed Salah|bas|che|2014||4
Mohamed Salah|rom|liv|2017|42|2
Virgil van Dijk|cel|sou|2015||3
Virgil van Dijk|sou|liv|2018|85|2x
Alisson Becker|rom|liv|2018||2
Roberto Firmino|Hoffenheim|liv|2015|41|2
Philippe Coutinho|int|liv|2013||4
Philippe Coutinho|liv|fcb|2018|135|2
Antoine Griezmann|rso|atm|2014|30|3
Antoine Griezmann|atm|fcb|2019|120|2
João Félix|ben|atm|2019|127|2
Frenkie de Jong|aja|fcb|2019|86|2
Romelu Lukaku|eve|mun|2017|85|2
Romelu Lukaku|mun|int|2019|74|3
Romelu Lukaku|int|che|2021|113|2
Jack Grealish|avl|mci|2021|117|2
Enzo Fernández|ben|che|2023|121|2
Harry Maguire|lei|mun|2019|87|2
Riyad Mahrez|lei|mci|2018|68|2
N’Golo Kanté|lei|che|2016||2
Bruno Fernandes|scp|mun|2020|63|2
Ángel Di María|rma|mun|2014|75|2
Ángel Di María|mun|psg|2015|63|3
Casemiro|rma|mun|2022|71|2
Raphaël Varane|rma|mun|2021|40|2
Antony|aja|mun|2022|95|2
Gonzalo Higuaín|rma|nap|2013|39|3
Gonzalo Higuaín|nap|juv|2016|90|2
Victor Osimhen|lil|nap|2020||2
Dušan Vlahović|flo|juv|2022|82|3
Achraf Hakimi|rma|int|2020|43|3
Achraf Hakimi|int|psg|2021|66|2
Pierre-Emerick Aubameyang|ass|bvb|2013||3
Pierre-Emerick Aubameyang|bvb|ars|2018|64|2
James Rodríguez|asm|rma|2014|75|2
Radamel Falcao|por|atm|2011|40|3
Radamel Falcao|atm|asm|2013||3
Bernardo Silva|asm|mci|2017|50|3
Fabinho|asm|liv|2018|45|3
Aurélien Tchouaméni|asm|rma|2022|80|3
Raheem Sterling|liv|mci|2015|64|3
Raheem Sterling|mci|che|2022|56|2
Kyle Walker|tot|mci|2017|53|3
John Stones|eve|mci|2016|56|4
Rodri|atm|mci|2019|63|3
Rúben Dias|ben|mci|2020|68|3
Sergio Agüero|atm|mci|2011|40|2
Sergio Agüero|mci|fcb|2021||2
David Silva|val|mci|2010|29|3
Yaya Touré|fcb|mci|2010|30|3
David Villa|val|fcb|2010|40|3
Dani Olmo|rbl|fcb|2024||2
Cesc Fàbregas|ars|fcb|2011|34|2
Cesc Fàbregas|fcb|che|2014|33|3
Alexis Sánchez|udi|fcb|2011|26|4
Alexis Sánchez|fcb|ars|2014|42|2
Ivan Rakitić|s04|sev|2011||4
Ivan Rakitić|sev|fcb|2014||3
Karim Benzema|ol|rma|2009|35|2
Xherdan Shaqiri|bas|bayern|2012||3
Sergio Ramos|sev|rma|2005|27|2
Sergio Ramos|rma|psg|2021||1
Luka Modrić|zag|tot|2008||3
Luka Modrić|tot|rma|2012|35|2
Michael Owen|liv|rma|2004||3
Michael Owen|rma|new|2005|25|4
Juan Mata|val|che|2011|27|4
Juan Mata|che|mun|2014|45|3
Dimitar Berbatow|b04|tot|2006||4
Dimitar Berbatow|tot|mun|2008|38|3
Michael Essien|ol|che|2005|38|4
Claude Makélélé|rma|che|2003||4
Ashley Cole|ars|che|2006||3
Alan Shearer|bla|new|1996|18|4
Nicolas Anelka|ars|rma|1999|35|4
Marc Overmars|ars|fcb|2000||4
Gianluigi Buffon|par|juv|2001|53|3
Lilian Thuram|par|juv|2001|36|4
Pavel Nedvěd|laz|juv|2001|45|4
Gaizka Mendieta|val|laz|2001|48|4
Hernán Crespo|par|laz|2000|57|4
Christian Vieri|laz|int|1999|46|4
Gabriel Batistuta|flo|rom|2000|36|4
Juan Sebastián Verón|laz|mun|2001|43|4
Rui Costa|flo|mil|2001|41|4
Filippo Inzaghi|juv|mil|2001|36|4
Andrea Pirlo|int|mil|2001||4
Andrea Pirlo|mil|juv|2011||2
Fabio Cannavaro|juv|rma|2006||3
Leonardo Bonucci|juv|mil|2017|42|4
Thiago Silva|mil|psg|2012|42|3
Mario Balotelli|int|mci|2010|29|3
Mario Balotelli|mil|liv|2014|20|3
Carlos Tévez|mci|juv|2013||3
Wesley Sneijder|aja|rma|2007|27|4
Wesley Sneijder|rma|int|2009||3
Granit Xhaka|bas|bmg|2012||3
Granit Xhaka|bmg|ars|2016|45|2
Granit Xhaka|ars|b04|2023||2
Christian Pulisic|bvb|che|2019||2
Henrikh Mkhitaryan|sha|bvb|2013|27|4
Henrikh Mkhitaryan|bvb|mun|2016|42|3
Shinji Kagawa|bvb|mun|2012||2
Son Heung-min|hsv|b04|2013|12|3
Son Heung-min|b04|tot|2015|30|2
Darwin Núñez|ben|liv|2022|75|3
Cody Gakpo|psv|liv|2023|42|3x
Luis Díaz|liv|bayern|2025||1
Diogo Jota|wol|liv|2020|45|3
Dominik Szoboszlai|rbl|liv|2023||2
Alexander Isak|new|liv|2025||2
Alexander Isak|rso|new|2022|70|3
Vincent Kompany|hsv|mci|2008||3
Keylor Navas|rma|psg|2019||3
Petr Čech|che|ars|2015||2
Viktor Gyökeres|scp|ars|2025||2
Rodrygo|san|rma|2019|45|3
Martin Ødegaard|rma|ars|2021|35|3`;

/* ================= Einzelne Fragen ================= */
// Thema | Stufe | Frage | Antwort | falsch; falsch; falsch … (rechts von = jeweils Englisch)
const SINGLES = `
v|1|Aus welcher Stadt kommt Juventus?=Which city are Juventus from?|Turin|Mailand=Milan;Rom=Rome;Neapel=Naples;Florenz=Florence;Genua=Genoa
v|1|Wie viele Spieler stehen beim Anpfiff pro Mannschaft auf dem Feld?=How many players does each team have on the pitch at kick-off?|11|9;10;12;13
v|1|Wie lange dauert ein Fußballspiel ohne Nachspielzeit und Verlängerung?=How long is a football match without stoppage time and extra time?|90 Minuten=90 minutes|60 Minuten=60 minutes;80 Minuten=80 minutes;100 Minuten=100 minutes;120 Minuten=120 minutes
v|1|Wie weit ist der Elfmeterpunkt von der Torlinie entfernt?=How far is the penalty spot from the goal line?|11 Meter=11 metres|9 Meter=9 metres;10 Meter=10 metres;12 Meter=12 metres;16 Meter=16 metres
v|1|Welche Karte bedeutet Platzverweis?=Which card means a player is sent off?|Rot=Red|Gelb=Yellow;Blau=Blue;Grün=Green
v|1|Wie heißt es, wenn ein Spieler in einem Spiel drei Tore schießt?=What is it called when a player scores three goals in one match?|Dreierpack=Hat-trick|Doppelpack=Brace;Eigentor=Own goal;Fallrückzieher=Bicycle kick
v|2|Wie hoch ist ein Fußballtor?=How high is a football goal?|2,44 Meter=2.44 metres|2,00 Meter=2.00 metres;2,20 Meter=2.20 metres;2,60 Meter=2.60 metres;3,00 Meter=3.00 metres
v|3|Wie breit ist ein Fußballtor?=How wide is a football goal?|7,32 Meter=7.32 metres|6,50 Meter=6.50 metres;7,00 Meter=7.00 metres;7,80 Meter=7.80 metres;8,20 Meter=8.20 metres
v|2|In welchem Jahr startete die Bundesliga?=In which year did the Bundesliga begin?|1963|1949;1954;1960;1970;1974
v|3|In welchem Jahr startete die Premier League?=In which year did the Premier League begin?|1992|1985;1988;1990;1995;1998
v|3|Seit welcher Saison heißt der Europapokal der Landesmeister „Champions League“?=From which season was the European Cup called the “Champions League”?|1992/93|1985/86;1989/90;1995/96;1999/2000
v|4|Welcher Klub gilt als ältester noch bestehender Fußballverein der Welt?=Which club is regarded as the oldest football club still in existence?|Sheffield FC|Notts County;Nottingham Forest;FC Chelsea=Chelsea FC;Genoa CFC
v|2|Welche beiden Vereine teilen sich das Stadion San Siro?=Which two clubs share the San Siro stadium?|AC Mailand und Inter Mailand=AC Milan and Inter Milan|AS Rom und Lazio Rom=AS Roma and Lazio;Juventus und FC Turin=Juventus and Torino;SSC Neapel und AC Florenz=Napoli and Fiorentina
v|3|Wie hieß das Stadion des FC Arsenal bis 2006?=What was Arsenal’s stadium called until 2006?|Highbury|White Hart Lane;Upton Park;Maine Road;Goodison Park
v|4|Wie hieß das Stadion von Manchester City bis 2003?=What was Manchester City’s stadium called until 2003?|Maine Road|Highbury;Upton Park;Ayresome Park;Roker Park
v|3|Wie hieß das Stadion von Tottenham Hotspur bis 2017?=What was Tottenham Hotspur’s stadium called until 2017?|White Hart Lane|Highbury;Upton Park;Maine Road;Craven Cottage
v|4|Wie hieß das Stadion von West Ham United bis 2016?=What was West Ham United’s stadium commonly called until 2016?|Upton Park|Highbury;White Hart Lane;Maine Road;The Den
v|3|Wie hieß das Stadion von Atlético Madrid bis 2017?=What was Atlético Madrid’s stadium called until 2017?|Vicente Calderón|Santiago Bernabéu;Mestalla;Camp Nou;San Mamés
v|3|Wie hieß das Stadion von Borussia Mönchengladbach bis 2004?=What was Borussia Mönchengladbach’s stadium called until 2004?|Bökelbergstadion|Parkstadion;Müngersdorfer Stadion;Westfalenstadion;Grotenburg-Stadion
v|3|Wie hieß das Stadion von Schalke 04 bis 2001?=What was Schalke 04’s stadium called until 2001?|Parkstadion|Bökelbergstadion;Westfalenstadion;Ruhrstadion;Glückauf-Kampfbahn
v|2|Wie hieß der Signal Iduna Park in Dortmund früher?=What was Dortmund’s Signal Iduna Park called before?|Westfalenstadion|Ruhrstadion;Parkstadion;Waldstadion;Rheinstadion
v|2|In welchem Stadion finden traditionell die Endspiele des FA Cup statt?=Which stadium traditionally hosts the FA Cup final?|Wembley|Old Trafford;Anfield;Villa Park;Twickenham
v|2|In welcher Stadt findet seit 1985 jedes Jahr das DFB-Pokalfinale der Männer statt?=Which city has hosted the men’s German Cup final every year since 1985?|Berlin|München=Munich;Köln=Cologne;Hamburg;Frankfurt
t|1|Welcher Verein gewann die Champions League am häufigsten (Stand 2026)?=Which club has won the Champions League most often (as of 2026)?|Real Madrid|FC Bayern München=Bayern Munich;AC Mailand=AC Milan;FC Liverpool=Liverpool FC;FC Barcelona;Juventus
t|3|Wie oft gewann Real Madrid bis 2026 den Europapokal der Landesmeister und die Champions League zusammen?=How many European Cups and Champions League titles in total had Real Madrid won by 2026?|15|10;12;13;17
t|3|Welcher Verein gewann als erster den Europapokal der Landesmeister (1956)?=Which club won the first European Cup in 1956?|Real Madrid|Stade Reims;AC Mailand=AC Milan;Benfica Lissabon=Benfica;Manchester United
t|3|Welcher deutsche Verein gewann 1997 die Champions League?=Which German club won the Champions League in 1997?|Borussia Dortmund|FC Bayern München=Bayern Munich;Hamburger SV;FC Schalke 04=Schalke 04;Bayer Leverkusen
t|2|Welcher Verein gewann 2004 ungeschlagen die Premier League?=Which club won the Premier League unbeaten in 2004?|FC Arsenal=Arsenal FC|Manchester United;FC Chelsea=Chelsea FC;FC Liverpool=Liverpool FC;Manchester City
t|2|Welcher Verein wurde 2024 ohne Niederlage deutscher Meister?=Which club won the 2024 Bundesliga without losing a match?|Bayer Leverkusen|FC Bayern München=Bayern Munich;Borussia Dortmund;VfB Stuttgart;RB Leipzig
t|3|Wer war 2024 Meistertrainer von Bayer Leverkusen?=Who coached Bayer Leverkusen to the title in 2024?|Xabi Alonso|Roger Schmidt;Peter Bosz;Gerardo Seoane;Jürgen Klopp
t|3|Mit welchem Trainer wurde Borussia Dortmund 2011 und 2012 Meister?=Which coach won the 2011 and 2012 titles with Borussia Dortmund?|Jürgen Klopp|Thomas Tuchel;Ottmar Hitzfeld;Matthias Sammer;Lucien Favre
t|4|Wer trainierte den 1. FC Kaiserslautern, als er 1998 als Aufsteiger Meister wurde?=Who coached 1. FC Kaiserslautern when they won the 1998 title as a promoted side?|Otto Rehhagel|Ottmar Hitzfeld;Karl-Heinz Feldkamp;Christoph Daum;Winfried Schäfer
t|3|Wer trainierte Leicester City beim Meistertitel 2016?=Who managed Leicester City when they won the 2016 title?|Claudio Ranieri|Nigel Pearson;Brendan Rodgers;Roberto Mancini;Sam Allardyce
t|2|Welche Mannschaft gewann 2013 das rein deutsche Finale der Champions League?=Which team won the all-German Champions League final in 2013?|FC Bayern München=Bayern Munich|Borussia Dortmund;FC Schalke 04=Schalke 04;Bayer Leverkusen;VfL Wolfsburg
t|3|Wer schoss im Champions-League-Finale 2013 das Siegtor für den FC Bayern?=Who scored Bayern Munich’s winner in the 2013 Champions League final?|Arjen Robben|Franck Ribéry;Mario Mandžukić;Thomas Müller;Bastian Schweinsteiger
t|4|Wer erzielte im Champions-League-Finale 1999 in der Nachspielzeit das Siegtor für Manchester United?=Who scored Manchester United’s stoppage-time winner in the 1999 Champions League final?|Ole Gunnar Solskjær|Teddy Sheringham;Andy Cole;Dwight Yorke;David Beckham
t|3|Wer traf 2014 im Champions-League-Finale in der 93. Minute zum Ausgleich für Real Madrid?=Who equalised for Real Madrid in the 93rd minute of the 2014 Champions League final?|Sergio Ramos|Cristiano Ronaldo;Gareth Bale;Karim Benzema;Ángel Di María
t|3|Wer schoss den FC Bayern 2020 im Finale gegen Paris zum Champions-League-Sieg?=Who scored Bayern Munich’s winner against Paris in the 2020 Champions League final?|Kingsley Coman|Robert Lewandowski;Serge Gnabry;Thomas Müller;Leroy Sané
t|4|Welcher Verein lag 2005 im Champions-League-Finale zur Pause 0:3 zurück und gewann trotzdem?=Which club came from 3–0 down at half-time to win the 2005 Champions League final?|FC Liverpool=Liverpool FC|AC Mailand=AC Milan;FC Barcelona;Manchester United;FC Porto
t|3|In welchem Jahr gewann der FC Bayern München erstmals das Triple aus Meisterschaft, Pokal und Champions League?=In which year did Bayern Munich first win the league, cup and Champions League in one season?|2013|1974;1999;2001;2010;2020
t|2|Welcher Verein gewann 2025 die Europa League?=Which club won the 2025 Europa League?|Tottenham Hotspur|Manchester United;Athletic Bilbao;Olympique Lyon=Olympique Lyonnais;Lazio Rom=Lazio
t|2|Welcher deutsche Verein gewann 2022 die Europa League?=Which German club won the 2022 Europa League?|Eintracht Frankfurt|RB Leipzig;Bayer Leverkusen;Borussia Dortmund;VfL Wolfsburg
t|3|Welcher deutsche Verein gewann 1997 den UEFA-Pokal?=Which German club won the 1997 UEFA Cup?|FC Schalke 04=Schalke 04|Borussia Dortmund;FC Bayern München=Bayern Munich;Bayer Leverkusen;Werder Bremen
n|1|Welches Land gewann die erste Fußball-Weltmeisterschaft?=Which country won the first football World Cup?|Uruguay|Brasilien=Brazil;Argentinien=Argentina;Italien=Italy;England
n|1|In welchem Jahr fand die erste Fußball-Weltmeisterschaft statt?=In which year was the first football World Cup held?|1930|1920;1926;1934;1938;1950
n|1|Welches Land wurde am häufigsten Weltmeister (Stand 2026)?=Which country has won the most World Cups (as of 2026)?|Brasilien=Brazil|Deutschland=Germany;Italien=Italy;Argentinien=Argentina;Frankreich=France
n|2|Wie oft wurde Brasilien bis 2026 Weltmeister?=How many World Cups had Brazil won by 2026?|5-mal=5|3-mal=3;4-mal=4;6-mal=6;7-mal=7
n|2|Wie oft wurde Deutschland bis 2026 Weltmeister?=How many World Cups had Germany won by 2026?|4-mal=4|2-mal=2;3-mal=3;5-mal=5
n|2|Welches Land gewann die Europameisterschaft am häufigsten (Stand 2024)?=Which country has won the most European Championships (as of 2024)?|Spanien=Spain|Deutschland=Germany;Frankreich=France;Italien=Italy;Niederlande=Netherlands
n|2|Wer schoss Deutschland 2014 im WM-Finale zum Titel?=Who scored Germany’s winner in the 2014 World Cup final?|Mario Götze|Thomas Müller;Miroslav Klose;André Schürrle;Toni Kroos
n|2|Wer schoss Spanien 2010 im WM-Finale zum Titel?=Who scored Spain’s winner in the 2010 World Cup final?|Andrés Iniesta|David Villa;Fernando Torres;Xavi;Cesc Fàbregas
n|2|Wer schoss Spanien 2026 im WM-Finale zum Titel?=Who scored Spain’s winner in the 2026 World Cup final?|Ferran Torres|Lamine Yamal;Mikel Oyarzabal;Nico Williams;Dani Olmo;Pedri
n|3|Wer verwandelte 1990 im WM-Finale den entscheidenden Elfmeter für Deutschland?=Who scored the decisive penalty for West Germany in the 1990 World Cup final?|Andreas Brehme|Lothar Matthäus;Rudi Völler;Jürgen Klinsmann;Pierre Littbarski
n|3|Wer schoss Deutschland 1996 mit dem Golden Goal zum EM-Titel?=Whose golden goal won Euro 1996 for Germany?|Oliver Bierhoff|Jürgen Klinsmann;Matthias Sammer;Stefan Kuntz;Andreas Möller
n|3|Wer erzielte 1974 im WM-Finale das Siegtor für Deutschland?=Who scored West Germany’s winner in the 1974 World Cup final?|Gerd Müller|Paul Breitner;Wolfgang Overath;Uli Hoeneß;Jürgen Grabowski
n|4|Wer erzielte 2016 im EM-Finale das Siegtor für Portugal?=Who scored Portugal’s winner in the Euro 2016 final?|Éder|Cristiano Ronaldo;Nani;Ricardo Quaresma;Renato Sanches
n|4|Wer schoss Griechenland 2004 im EM-Finale zum Titel?=Who scored Greece’s winner in the Euro 2004 final?|Angelos Charisteas|Theodoros Zagorakis;Giorgos Karagounis;Traianos Dellas;Zisis Vryzas
n|3|Wer traf 2008 im EM-Finale für Spanien gegen Deutschland?=Who scored for Spain against Germany in the Euro 2008 final?|Fernando Torres|David Villa;Xavi;Andrés Iniesta;David Silva
n|2|Wie endete das WM-Halbfinale 2014 zwischen Brasilien und Deutschland?=What was the score of the 2014 World Cup semi-final between Brazil and Germany?|1:7=1–7|0:1=0–1;0:4=0–4;2:3=2–3;1:5=1–5
n|3|Wie endete das WM-Finale 1954 zwischen Deutschland und Ungarn?=What was the score of the 1954 World Cup final between West Germany and Hungary?|3:2=3–2|2:1=2–1;1:0=1–0;4:2=4–2;3:1=3–1
n|2|Wer trainierte die deutsche Nationalmannschaft beim WM-Titel 2014?=Who coached Germany to the 2014 World Cup title?|Joachim Löw|Jürgen Klinsmann;Rudi Völler;Hansi Flick;Berti Vogts
n|3|Wer trainierte die deutsche Nationalmannschaft beim WM-Titel 1990?=Who coached West Germany to the 1990 World Cup title?|Franz Beckenbauer|Berti Vogts;Jupp Derwall;Helmut Schön;Rudi Völler
n|4|Wer trainierte die deutsche Nationalmannschaft beim WM-Titel 1974?=Who coached West Germany to the 1974 World Cup title?|Helmut Schön|Sepp Herberger;Jupp Derwall;Franz Beckenbauer;Berti Vogts
n|4|Wer trainierte die deutsche Nationalmannschaft beim WM-Titel 1954?=Who coached West Germany to the 1954 World Cup title?|Sepp Herberger|Helmut Schön;Jupp Derwall;Hennes Weisweiler;Fritz Walter
n|3|Welcher Trainer wurde 2018 mit Frankreich Weltmeister?=Which coach won the 2018 World Cup with France?|Didier Deschamps|Raymond Domenech;Laurent Blanc;Aimé Jacquet;Zinédine Zidane
n|4|Welcher Trainer wurde 2006 mit Italien Weltmeister?=Which coach won the 2006 World Cup with Italy?|Marcello Lippi|Giovanni Trapattoni;Roberto Mancini;Cesare Prandelli;Arrigo Sacchi
n|3|Welcher Trainer wurde 2022 mit Argentinien Weltmeister?=Which coach won the 2022 World Cup with Argentina?|Lionel Scaloni|Jorge Sampaoli;Alejandro Sabella;Diego Maradona;Marcelo Bielsa
n|4|Welcher Trainer wurde 2002 mit Brasilien Weltmeister?=Which coach won the 2002 World Cup with Brazil?|Luiz Felipe Scolari|Carlos Alberto Parreira;Mário Zagallo;Dunga;Tite
n|4|Welcher Trainer führte Griechenland 2004 zum EM-Titel?=Which coach led Greece to the Euro 2004 title?|Otto Rehhagel|Fernando Santos;Luiz Felipe Scolari;Jupp Heynckes;Berti Vogts
n|4|Wer schoss bei der WM 1958 in einem einzigen Turnier 13 Tore?=Who scored 13 goals in a single World Cup, in 1958?|Just Fontaine|Pelé;Helmut Rahn;Garrincha;Raymond Kopa
n|3|Welche beiden Länder richteten die WM 2002 gemeinsam aus?=Which two countries co-hosted the 2002 World Cup?|Südkorea und Japan=South Korea and Japan|China und Japan=China and Japan;Australien und Neuseeland=Australia and New Zealand;Thailand und Vietnam=Thailand and Vietnam
n|1|Welche drei Länder richteten die WM 2026 gemeinsam aus?=Which three countries co-hosted the 2026 World Cup?|USA, Kanada und Mexiko=USA, Canada and Mexico|Spanien, Portugal und Marokko=Spain, Portugal and Morocco;Brasilien, Argentinien und Chile=Brazil, Argentina and Chile;Katar, Kuwait und Oman=Qatar, Kuwait and Oman
n|3|Welche beiden Länder richteten die EM 2012 gemeinsam aus?=Which two countries co-hosted Euro 2012?|Polen und Ukraine=Poland and Ukraine|Österreich und Schweiz=Austria and Switzerland;Belgien und Niederlande=Belgium and the Netherlands;Tschechien und Slowakei=Czechia and Slovakia
n|3|Welche beiden Länder richteten die EM 2008 gemeinsam aus?=Which two countries co-hosted Euro 2008?|Österreich und Schweiz=Austria and Switzerland|Polen und Ukraine=Poland and Ukraine;Belgien und Niederlande=Belgium and the Netherlands;Schweden und Norwegen=Sweden and Norway
n|3|Welche beiden Länder richteten die EM 2000 gemeinsam aus?=Which two countries co-hosted Euro 2000?|Belgien und Niederlande=Belgium and the Netherlands|Österreich und Schweiz=Austria and Switzerland;Frankreich und Italien=France and Italy;Spanien und Portugal=Spain and Portugal
n|2|Wie heißen die Spieler der italienischen Nationalmannschaft mit Spitznamen?=What is the nickname of Italy’s national team?|Azzurri|La Roja;Les Bleus;Oranje;Seleção
n|2|Welche Nationalmannschaft trägt den Spitznamen „Seleção“ und spielt in Gelb?=Which national team is nicknamed “Seleção” and plays in yellow?|Brasilien=Brazil|Kolumbien=Colombia;Schweden=Sweden;Ecuador;Portugal
n|3|Welche Nationalmannschaft heißt „Les Bleus“?=Which national team is called “Les Bleus”?|Frankreich=France|Italien=Italy;Belgien=Belgium;Schweiz=Switzerland;Griechenland=Greece
n|3|Welche Nationalmannschaft heißt „Super Eagles“?=Which national team is called the “Super Eagles”?|Nigeria|Ghana;Kamerun=Cameroon;Mali;Tunesien=Tunisia
n|4|Welche Nationalmannschaft heißt „Die unzähmbaren Löwen“?=Which national team is called the “Indomitable Lions”?|Kamerun=Cameroon|Senegal;Marokko=Morocco;Nigeria;Elfenbeinküste=Ivory Coast
n|4|Welche Nationalmannschaft heißt „Socceroos“?=Which national team is called the “Socceroos”?|Australien=Australia|Neuseeland=New Zealand;Südafrika=South Africa;Kanada=Canada;USA
n|4|Welche Nationalmannschaft heißt „Black Stars“?=Which national team is called the “Black Stars”?|Ghana|Senegal;Togo;Kamerun=Cameroon;Mali
n|2|Welches Land gewann die Frauen-Weltmeisterschaft 2023?=Which country won the 2023 Women’s World Cup?|Spanien=Spain|England;USA;Deutschland=Germany;Schweden=Sweden
n|3|Welches Land gewann die Frauen-Weltmeisterschaft 2007?=Which country won the 2007 Women’s World Cup?|Deutschland=Germany|Brasilien=Brazil;USA;Norwegen=Norway;China
n|4|Welches Land gewann die Frauen-Weltmeisterschaft 2011?=Which country won the 2011 Women’s World Cup?|Japan|USA;Deutschland=Germany;Schweden=Sweden;Brasilien=Brazil
n|4|Welches Land gewann 1995 die Frauen-Weltmeisterschaft?=Which country won the 1995 Women’s World Cup?|Norwegen=Norway|Deutschland=Germany;USA;Schweden=Sweden;China
n|3|Welches Land gewann die Asienmeisterschaft im Februar 2024?=Which country won the Asian Cup in February 2024?|Katar=Qatar|Jordanien=Jordan;Japan;Iran;Südkorea=South Korea
n|4|Welches Land wurde 2007 überraschend Asienmeister?=Which country were surprise winners of the 2007 Asian Cup?|Irak=Iraq|Saudi-Arabien=Saudi Arabia;Japan;Iran;Australien=Australia
s|2|Wer hat bei Weltmeisterschaften die meisten Tore geschossen (Stand nach der WM 2026)?=Who has scored the most World Cup goals (as of the end of the 2026 tournament)?|Kylian Mbappé|Miroslav Klose;Lionel Messi;Ronaldo (Brasilien)=Ronaldo (Brazil);Gerd Müller;Pelé
s|3|Wer schoss 1971/72 in einer Bundesliga-Saison 40 Tore?=Who scored 40 goals in the 1971–72 Bundesliga season?|Gerd Müller|Klaus Fischer;Jupp Heynckes;Uwe Seeler;Günter Netzer
s|2|Wer brach 2021 mit 41 Toren den Bundesliga-Saisonrekord von Gerd Müller?=Who broke Gerd Müller’s Bundesliga season record with 41 goals in 2021?|Robert Lewandowski|Erling Haaland;Thomas Müller;Harry Kane;Claudio Pizarro
s|3|Wer schoss 2015 als Einwechselspieler fünf Tore in neun Minuten gegen Wolfsburg?=Who came on as a substitute and scored five goals in nine minutes against Wolfsburg in 2015?|Robert Lewandowski|Thomas Müller;Mario Götze;Arjen Robben;Marco Reus
s|2|Wer traf 1986 mit der „Hand Gottes“ gegen England?=Who scored with the “Hand of God” against England in 1986?|Diego Maradona|Jorge Valdano;Zico;Mario Kempes;Pelé
s|2|Wer bekam im WM-Finale 2006 nach einem Kopfstoß die Rote Karte?=Who was sent off for a headbutt in the 2006 World Cup final?|Zinédine Zidane|Marco Materazzi;Patrick Vieira;Thierry Henry;Francesco Totti
s|3|Wer biss bei der WM 2014 Giorgio Chiellini?=Who bit Giorgio Chiellini at the 2014 World Cup?|Luis Suárez|Edinson Cavani;Diego Godín;Pepe;Diego Costa
s|3|Welcher Torwart gewann 2002 den Goldenen Ball als bester Spieler der WM?=Which goalkeeper won the Golden Ball as best player of the 2002 World Cup?|Oliver Kahn|Gianluigi Buffon;Iker Casillas;Marcos;Fabien Barthez
s|4|Wer gewann 2010 den Goldenen Ball als bester Spieler der WM?=Who won the Golden Ball as best player of the 2010 World Cup?|Diego Forlán|Andrés Iniesta;Wesley Sneijder;David Villa;Thomas Müller
s|3|Wer gewann 2018 den Goldenen Ball als bester Spieler der WM?=Who won the Golden Ball as best player of the 2018 World Cup?|Luka Modrić|Kylian Mbappé;Antoine Griezmann;Eden Hazard;Harry Kane
s|2|Wer gewann 2022 den Goldenen Ball als bester Spieler der WM?=Who won the Golden Ball as best player of the 2022 World Cup?|Lionel Messi|Kylian Mbappé;Luka Modrić;Emiliano Martínez;Antoine Griezmann
s|4|Welcher Torwart gewann 1963 als bisher einziger den Ballon d’Or (Stand 2026)?=Who is the only goalkeeper to win the Ballon d’Or, in 1963 (as of 2026)?|Lew Jaschin=Lev Yashin|Gordon Banks;Dino Zoff;Sepp Maier;Ricardo Zamora
s|1|Wie oft gewann Lionel Messi bis 2026 den Ballon d’Or?=How many times had Lionel Messi won the Ballon d’Or by 2026?|8-mal=8|5-mal=5;6-mal=6;7-mal=7;9-mal=9
s|2|Wie oft gewann Cristiano Ronaldo bis 2026 den Ballon d’Or?=How many times had Cristiano Ronaldo won the Ballon d’Or by 2026?|5-mal=5|3-mal=3;4-mal=4;6-mal=6;7-mal=7
s|3|Mit welcher Rückennummer spielte Cristiano Ronaldo 2009/10 in seiner ersten Saison bei Real Madrid?=Which shirt number did Cristiano Ronaldo wear in 2009–10, his first season at Real Madrid?|9|7;10;11;17
s|2|Welcher Weltmeister von 1974 trug den Spitznamen „Der Kaiser“?=Which 1974 world champion was nicknamed “Der Kaiser”?|Franz Beckenbauer|Gerd Müller;Paul Breitner;Sepp Maier;Uli Hoeneß
s|3|Welcher Stürmer trug den Spitznamen „Der Bomber der Nation“?=Which striker was nicknamed “Der Bomber”?|Gerd Müller|Uwe Seeler;Karl-Heinz Rummenigge;Horst Hrubesch;Klaus Fischer
s|3|Nach wem ist der Elfmeter-Lupfer in die Tormitte benannt, der 1976 das EM-Finale entschied?=The chipped penalty down the middle that decided the Euro 1976 final is named after whom?|Antonín Panenka|Zdeněk Nehoda;Uli Hoeneß;Ivo Viktor;Johan Neeskens
s|4|Welcher Spieler gewann viermal die Champions League mit drei verschiedenen Vereinen?=Which player won the Champions League four times with three different clubs?|Clarence Seedorf|Samuel Eto’o;Edgar Davids;Paolo Maldini;Claude Makélélé
s|3|Welcher spätere Staatspräsident Liberias gewann 1995 den Ballon d’Or?=Which future president of Liberia won the 1995 Ballon d’Or?|George Weah|Samuel Eto’o;Didier Drogba;Abédi Pelé;Roger Milla
s|4|Welcher Stürmer traf bei der WM 1990 mit 38 Jahren viermal für Kamerun?=Which 38-year-old striker scored four goals for Cameroon at the 1990 World Cup?|Roger Milla|François Omam-Biyik;Samuel Eto’o;Patrick Mboma;Thomas N’Kono`;

/* ================= Aus Fakten werden Fragen ================= */
const LANDS = { England: 'England', Schottland: 'Scotland', Wales: 'Wales', Nordirland: 'Northern Ireland', Sowjetunion: 'Soviet Union', Tschechoslowakei: 'Czechoslovakia', Jugoslawien: 'Yugoslavia' };
/** Englische Fassung jedes Textes, der hier entsteht (data/en.js nimmt sie mit auf). Länder stehen schon dort. */
export const FOOTBALL_EN = {};
const say = (de, en) => { if (en || !(de in FOOTBALL_EN)) FOOTBALL_EN[de] = en || de; return de; };
for (const [de, en] of Object.entries(LANDS)) say(de, en);
// Städte, die in data/en.js noch nicht vorkommen
for (const x of 'Gelsenkirchen;San Sebastián;Palma;Bergamo;Palermo;Birmingham;Newcastle;Leeds;Sheffield;Southampton;Glasgow;Aberdeen;Dundee;Inverness;Bursa;Pécs;Győr;Piräus=Piraeus;Heraklion;Stavanger;Tromsø;La Plata;Mendoza;Avellaneda;Porto Alegre;Belo Horizonte;Salto;Paysandú;Antofagasta;Medina;Dammam;Gizeh=Giza;Port Said;Lüttich=Liège'.split(';')) say(...x.split('='));
for (const c of Object.values(CLUBS)) say(c.name, c.en);
say('1860 München', '1860 Munich'); say('SC Padua', 'Calcio Padova'); say('FC Millwall', 'Millwall FC');
const words = (list, sep = ';') => list.split(sep).map(x => x.trim()).filter(Boolean);
const rows = text => text.trim().split('\n').map(l => l.split('|'));
const clubName = x => CLUBS[x]?.name ?? say(x);
const en = x => FOOTBALL_EN[x] ?? x;
const clubs = list => list.split(' ').filter(x => CLUBS[x]).map(x => CLUBS[x].name);
const from = x => ({ m: 'vom ', f: 'von der ', p: 'von den ' }[CLUBS[x]?.art] ?? 'von ') + clubName(x);
const into = x => ({ m: 'zum ', f: 'zur ', p: 'zu den ' }[CLUBS[x]?.art] ?? 'zu ') + clubName(x);
const the = x => ({ m: 'der ', f: 'die ', p: 'die ' }[CLUBS[x]?.art] ?? '') + clubName(x);
const LAST_YEAR = 2026;
const years = (y, steps) => steps.flatMap(s => [+y - s, +y + s]).filter(x => x <= LAST_YEAR && x > 1850).map(x => say(String(x)));
const near = (list, y) => list.filter(([a, b]) => y >= a && y <= b).flatMap(([, , n]) => words(n)).map(n => say(n));

export const TOPICS = { v: say('Vereine§Thema', 'Clubs'), n: say('Nationalteams', 'National teams'), s: say('Spieler§Thema', 'Players'), t: say('Titel§Thema', 'Trophies'), w: say('Transfers', 'Transfers') };
const list = [], seen = new Set();
/** kind + key ergeben die Kennung, group sperrt Fragen zum selben Sachverhalt im selben Duell */
function add(topic, tier, id, group, title, titleEn, answers, wrong) {
  if (seen.has(id)) throw new Error('doppelt: ' + id); seen.add(id);
  const right = [answers].flat(), bad = [...new Set(wrong)].filter(x => !right.includes(x));
  list.push({ id: 'f' + hashString(id).toString(36), topic, tier: Math.max(1, Math.min(4, tier)), group, title: say(title, titleEn), answers: right, wrong: bad });
}

function buildClubs() {
  const all = Object.values(CLUBS);
  for (const c of all) {
    if (c.city) {
      const same = all.filter(x => x.land === c.land && x.city && x.city !== c.city).map(x => x.city);
      const big = COUNTRIES.find(x => x.name === (c.land === 'England' ? 'Vereinigtes Königreich' : c.land));
      const spare = c.land === 'England' ? ['Manchester', 'Newcastle', 'Leeds', 'Sheffield', 'Southampton'] : c.land === 'Schottland' ? ['Edinburgh', 'Aberdeen', 'Dundee', 'Inverness'] : c.land === 'Italien' ? ['Mailand', 'Rom', 'Neapel', 'Palermo', 'Florenz'] : big ? [big.capital, ...big.cities].filter(Boolean) : [];
      const extra = { Türkei: ['Ankara', 'Izmir', 'Antalya', 'Bursa'], Griechenland: ['Thessaloniki', 'Patras', 'Heraklion'], Ungarn: ['Debrecen', 'Szeged', 'Pécs', 'Győr'], Norwegen: ['Oslo', 'Bergen', 'Stavanger', 'Tromsø'], 'Saudi-Arabien': ['Dschidda', 'Mekka', 'Medina', 'Dammam'], Uruguay: ['Salto', 'Punta del Este', 'Paysandú'], Chile: ['Valparaíso', 'Concepción', 'Antofagasta'], Ägypten: ['Alexandria', 'Gizeh', 'Port Said'], Belgien: ['Antwerpen', 'Gent', 'Brügge', 'Lüttich'], Argentinien: ['La Plata', 'Córdoba', 'Mendoza'] }[c.land] ?? [];
      // Städte, in denen ein Verein ebenfalls zu Hause sein könnte, sind durch die eigene Stadt nicht betroffen
      add('v', c.tier + 1, 'stadt-' + c.id, 'v-' + c.id, `In welcher Stadt ist ${the(c.id)} zu Hause?`, `Which city ${c.art === 'p' ? 'are' : 'is'} ${c.en} based in?`, c.city, [...same, ...spare, ...extra].filter(x => x !== 'Avellaneda' || c.city !== 'Buenos Aires'));
    }
    if (c.year) add('v', c.tier + 2, 'jahr-' + c.id, 'v-' + c.id, `In welchem Jahr wurde ${the(c.id)} gegründet?`, `In which year was ${c.en} founded?`, say(c.year), years(c.year, c.year >= 2000 ? [4, 7, 11, 16] : [5, 9, 14, 21]));
    if (c.ground) add('v', c.tier, 'stadion-' + c.id, 'v-' + c.id, `Welcher Verein ist im Stadion „${c.ground}“ zu Hause?`, `Which club’s home ground is “${c.ground}”?`, c.name, all.filter(x => x.id !== c.id && x.land === c.land).concat(all.filter(x => x.land !== c.land && x.ground && all.filter(y => y.land === c.land).length <= 4).filter((_, i) => i % 7 === c.name.length % 7)).map(x => x.name));
  }
  const region = Object.fromEntries(COUNTRIES.map(c => [c.name, c.region])); for (const x of ['England', 'Schottland', 'Wales', 'Nordirland']) region[x] = 'Northern Europe';
  const lands = [...all.filter(c => c.land && !/^(England)$/.test(c.land)).map(c => [c.name, c.land, c.tier, c.en]), ...rows(MORE_CLUBS).map(([n, l, t, e]) => [say(n, e || n), l, +t, e || n])];
  const pool = [...new Set(lands.map(l => l[1]))];
  for (const [n, land, tier, e] of lands) {
    const close = pool.filter(x => x !== land && region[x] === region[land]), others = pool.filter(x => x !== land && region[x]?.split(' ').at(-1) === region[land]?.split(' ').at(-1));
    add('v', tier, 'land-' + n, 'v-' + (all.find(c => c.name === n)?.id ?? n), `In welchem Land ist der Verein ${n} zu Hause?`, `Which country is the club ${e} from?`, land, close.length >= 4 ? close : [...close, ...others, ...pool.filter((_, i) => i % 9 === n.length % 9)]);
  }
  for (const [nick, nickEn, id, wrong, tier] of rows(NICKNAMES)) add('v', +tier, 'name-' + id, 'v-' + id, `Welcher Verein hat den Spitznamen „${nick}“?`.replace(/ (\(in \w+\))“/, '“ $1'), `Which club is nicknamed “${nickEn}”?`.replace(/ (\(in \w+\))”/, '” $1'), CLUBS[id].name, [...clubs(wrong), ...(wrong.split(' ').length < 3 ? [say('SC Braga'), say('Vitória Guimarães')] : [])]);
  for (const [name, nameEn, pair, wrong, tier] of rows(DERBIES)) {
    const both = p => { const [a, b] = p.split(' '); return say(`${CLUBS[a].name} und ${CLUBS[b].name}`, `${CLUBS[a].en} and ${CLUBS[b].en}`); };
    add('v', +tier, 'derby-' + pair.replace(' ', '-'), 'derby', `Welche beiden Vereine treffen ${name} aufeinander?`, `Which two clubs meet ${nameEn}?`, both(pair), wrong.split(',').map(both));
  }
}

function buildTitles() {
  const cup = EURO_CUP.split(';').map(x => { const [, y, w, l] = /^(\d+) (\S+) (.+)$/.exec(x); return [+y, w, l]; });
  const finalists = y => cup.filter(([z]) => Math.abs(z - y) <= 12).flatMap(([, a, b]) => [a, b]).map(clubName);
  for (const [y, w, l] of cup) {
    const cl = y >= 1993, name = cl ? 'die Champions League' : 'den Europapokal der Landesmeister', nameEn = cl ? 'the Champions League' : 'the European Cup', old = y >= 2015 ? 1 : y >= 2000 ? 2 : y >= 1990 ? 3 : 4;
    add('t', old, 'cl-' + y, 'cl' + y, `Wer gewann ${y} ${name}?`, `Who won ${nameEn} in ${y}?`, clubName(w), finalists(y));
    add('t', old + 1, 'clf-' + y, 'cl' + y, `Gegen wen gewann ${the(w)} ${y} das Finale ${cl ? 'der Champions League' : 'des Europapokals der Landesmeister'}?`, `Who did ${en(clubName(w))} beat in the ${y} ${cl ? 'Champions League' : 'European Cup'} final?`, clubName(l), finalists(y).filter(x => x !== clubName(w)));
  }
  const coaches = COACHES.split(';').map(x => [+x.slice(0, 4), say(x.slice(5))]);
  for (const [y, n] of coaches) add('t', y >= 2013 ? 2 : y >= 2004 ? 3 : 4, 'trainer-' + y, 'cl' + y, `Welcher Trainer gewann ${y} mit ${({ m: 'dem ', f: 'der ' }[CLUBS[cup.find(c => c[0] === y)[1]].art] ?? '') + clubName(cup.find(c => c[0] === y)[1])} die Champions League?`, `Which coach won the Champions League with ${en(clubName(cup.find(c => c[0] === y)[1]))} in ${y}?`, n, coaches.filter(([z]) => Math.abs(z - y) <= 8).map(c => c[1]));
  for (const [id, [q, qEn, pool, table]] of Object.entries(LEAGUES)) for (const e of table.split(';')) {
    const y = e.slice(0, 4), w = clubName(e.slice(5)), home = id === 'deutscher' ? 0 : 1;
    add('t', (+y >= 2018 ? 2 : +y >= 2004 ? 3 : 4) + (home && +y < 2018 ? 1 : 0) - (!home && +y >= 2018 ? 1 : 0), `${id}-${y}`, `${id}`, q.replace('{}', y), qEn.replace('{}', y), w, clubs(pool));
  }
}

function buildNations() {
  for (const [id, table, name, nameEn, short, shortEn, pool, hosts, plus] of TOURNAMENTS) for (const e of table.split(';')) {
    const [y, w, l, h] = e.split(','), age = +y >= 2010 ? 1 : +y >= 1990 ? 2 : +y >= 1966 ? 3 : 4, t = age + plus, countries = pool.split(' ');
    if (id !== 'wm' || y !== '1930') add('n', t, `${id}-${y}`, id + y, `Wer gewann ${y} ${name}?`, `Who won ${nameEn} in ${y}?`, w, [...countries, ...(l === '-' ? [] : [l])]);
    if (l !== '-') add('n', t + 1, `${id}f-${y}`, id + y, id === 'afrika' || id === 'copa' ? `Wen schlug ${w} ${y} im Finale ${id === 'copa' ? 'der Copa América' : 'des Afrika-Cups'}?` : `Wer verlor ${y} das ${short}-Finale gegen ${w === 'Niederlande' ? 'die Niederlande' : w === 'Sowjetunion' ? 'die Sowjetunion' : w === 'Tschechoslowakei' ? 'die Tschechoslowakei' : w}?`,
      id === 'afrika' || id === 'copa' ? `Who did ${nation(w)} beat in the ${y} ${shortEn} final?` : `Who lost the ${y} ${shortEn} final to ${/^(Niederlande|Sowjetunion)$/.test(w) ? 'the ' : ''}${nation(w)}?`, l, countries.filter(x => x !== w));
    if (h !== '-') add('n', t + 1, `${id}g-${y}`, id + y, `In welchem Land ${id === 'afrika' ? 'fand der Afrika-Cup' : `fand die ${short}`} ${y} statt?`, `Which country hosted the ${y} ${shortEn}?`, h, hosts.split(' '));
  }
  for (const [y, land, yes, no] of rows(SQUADS)) add('n', +y >= 2006 ? 2 : 3, 'kader-' + y, 'wm' + y, `Welcher dieser Spieler wurde ${y} mit ${land} Weltmeister?`, `Which of these players won the ${y} World Cup with ${nation(land)}?`, words(yes).map(n => say(n)), words(no).map(n => say(n)));
}
const nation = x => ({ Uruguay: 'Uruguay', Italien: 'Italy', Deutschland: 'Germany', Brasilien: 'Brazil', Argentinien: 'Argentina', Frankreich: 'France', Spanien: 'Spain', Niederlande: 'Netherlands', Dänemark: 'Denmark', Griechenland: 'Greece', Kolumbien: 'Colombia', Algerien: 'Algeria', Kamerun: 'Cameroon', Ägypten: 'Egypt', Elfenbeinküste: 'Ivory Coast', Südafrika: 'South Africa', Tunesien: 'Tunisia', Sambia: 'Zambia' })[x] ?? LANDS[x] ?? x;

function buildPlayers() {
  const people = rows(PLAYERS).map(([n, land, tier, club, e]) => ({ n: say(n, e || n), land, tier: +tier, club }));
  const region = Object.fromEntries(COUNTRIES.map(c => [c.name, c.region]));
  const pool = [...new Set(people.map(p => p.land))], part = x => (LANDS[x] && x ? 'Europe' : region[x]?.split(' ').at(-1));
  const firsts = people.filter(p => p.club).map(p => clubName(p.club));
  const allCareers = Object.fromEntries([...rows(CAREERS)].map(([n, a]) => [n, clubs(a)]));
  for (const p of people) {
    add('s', p.tier, 'land-' + p.n, 's-' + p.n, `Für welches Land lief ${p.n} in der Nationalmannschaft auf?`, `Which national team did ${en(p.n)} play for?`, p.land, [...pool.filter(x => part(x) === part(p.land) && x !== 'Sowjetunion' && !(p.n === 'Ferenc Puskás' && x === 'Spanien')), ...({ Australien: ['Neuseeland', 'Südafrika', 'Kanada', 'England'], Jamaika: ['Haiti', 'Barbados', 'Ghana'], 'Trinidad und Tobago': ['Haiti', 'Barbados', 'Ghana'] }[p.land] ?? [])]);
    if (p.club) { // Falsche Antworten: erste Vereine ähnlich bekannter Spieler, aber keine eigenen Stationen
      const me = clubName(p.club), home = CLUBS[p.club] ? Object.values(CLUBS).filter(c => c.land === CLUBS[p.club].land).map(c => c.name) : people.filter(x => x.land === p.land && x.club).map(x => clubName(x.club));
      add('s', p.tier + (CLUBS[p.club] ? 1 : 2), 'start-' + p.n, 's-' + p.n, `Bei welchem Verein begann die Profikarriere von ${p.n}?`, `At which club did ${en(p.n)}’s professional career begin?`, me, [...home.slice(0, 9), ...firsts.filter((_, i) => i % 5 === p.n.length % 5)].filter(x => !allCareers[p.n]?.includes(x)));
    }
  }
  for (const [n, yes, no, t] of rows(CAREERS)) {
    say(n, en(n).replace('Brasilien', 'Brazil')); const until = t.includes('a') ? ' (Stand 2025)' : '', untilEn = t.includes('a') ? ' (as of 2025)' : '';
    if (clubs(yes).length >= 3) add('s', parseInt(t), 'nie-' + n, 's-' + n, `Für welchen dieser Vereine spielte ${n} nie${until}?`, `Which of these clubs did ${en(n)} never play for${untilEn}?`, clubs(no), clubs(yes));
    add('s', parseInt(t), 'war-' + n, 's-' + n, `Für welchen dieser Vereine hat ${n} gespielt?`, `Which of these clubs has ${en(n)} played for?`, clubs(yes), clubs(no));
  }
  for (const [n, yes, no, t] of rows(MANAGERS)) {
    say(n);
    add('t', +t, 'tnie-' + n, 's-' + n, `Welchen dieser Vereine hat ${n} nie trainiert (Stand 2025)?`, `Which of these clubs has ${n} never managed (as of 2025)?`, clubs(no), clubs(yes));
    add('t', +t, 'twar-' + n, 's-' + n, `Welchen dieser Vereine hat ${n} trainiert?`, `Which of these clubs has ${n} managed?`, clubs(yes), clubs(no));
  }
  const ballon = BALLON.split(';').map(x => [+x.slice(0, 4), say(x.slice(5), { 'Christo Stoitschkow': 'Hristo Stoichkov', 'Oleh Blochin': 'Oleh Blokhin' }[x.slice(5)] ?? en(x.slice(5)))]);
  for (const [y, n] of ballon) add('s', y >= 2017 ? 1 : y >= 2005 ? 2 : y >= 1990 ? 3 : 4, 'ballon-' + y, 'ballon' + y, `Wer gewann ${y} den Ballon d’Or?`, `Who won the Ballon d’Or in ${y}?`, n, [...near(NO_BALLON, y), ...ballon.filter(([z]) => Math.abs(z - y) <= 7).map(b => b[1])]);
  const scorers = TOP_SCORERS.split(';').map(x => [+x.slice(0, 4), say(x.slice(5))]);
  for (const [y, n] of scorers) add('s', y >= 2014 ? 2 : y >= 1998 ? 3 : 4, 'kanone-' + y, 'kanone' + y, `Wer wurde bei der WM ${y} alleiniger Torschützenkönig?`, `Who was the outright top scorer at the ${y} World Cup?`, n, near(SCORER_POOL, y));
}

const money = n => say(`${n} Mio. €`, `€${n} million`);
/** Falsche Ablösesummen liegen deutlich daneben, damit kleine Unterschiede zwischen Quellen egal sind */
const sums = n => [0.35, 0.5, 0.65, 1.5, 1.9, 2.4].map(f => { const x = n * f; return Math.round(x / (x > 40 ? 5 : 1)) * (x > 40 ? 5 : 1); }).filter(x => x < 230 && x > 3).map(money);
function buildTransfers() {
  const moves = rows(TRANSFERS).map(([n, a, b, y, fee, t]) => ({ n, a, b, y, fee, t: parseInt(t), sure: !t.includes('x') }));
  const popular = clubs('rma fcb mci mun che ars liv tot juv int mil rom nap psg bayern bvb atm b04 asm ben por aja');
  for (const m of moves) {
    say(m.n, m.n === 'Ronaldo (Brasilien)' ? 'Ronaldo (Brazil)' : en(m.n)); const key = `${m.n}-${m.y}`, A = clubName(m.a), B = clubName(m.b), e = en(m.n), group = 's-' + m.n;
    const same = x => Object.values(CLUBS).filter(c => c.land === CLUBS[x]?.land && c.tier <= 3).map(c => c.name);
    // Andere Wechsel desselben Spielers im selben Jahr wären ebenfalls richtig
    const taken = moves.filter(x => x.n === m.n && x.y === m.y).flatMap(x => [clubName(x.a), clubName(x.b)]), ok = l => l.filter(x => !taken.includes(x));
    add('w', m.t, 'von-' + key, group, `Von welchem Verein wechselte ${m.n} ${m.y} ${into(m.b)}?`, `Which club did ${e} leave to join ${en(B)} in ${m.y}?`, A, ok([...same(m.a).slice(0, 8), ...popular]));
    add('w', m.t, 'zu-' + key, group, `Zu welchem Verein wechselte ${m.n} ${m.y} ${from(m.a)}?`, `Which club did ${e} join from ${en(A)} in ${m.y}?`, B, ok([...same(m.b).slice(0, 8), ...popular]));
    if (m.sure) add('w', m.t + 1, 'wann-' + key, group, `In welchem Jahr wechselte ${m.n} ${from(m.a)} ${into(m.b)}?`, `In which year did ${e} move from ${en(A)} to ${en(B)}?`, say(m.y), years(m.y, [1, 2, 3, 4]));
    if (m.fee) add('w', m.t + 1, 'geld-' + key, group, `Wie hoch war die Ablöse ungefähr, als ${m.n} ${m.y} ${from(m.a)} ${into(m.b)} wechselte?`, `Roughly how much was the fee when ${e} moved from ${en(A)} to ${en(B)} in ${m.y}?`, money(+m.fee), sums(+m.fee));
  }
}

// Eine Frage zum WM-Finale 2014 darf nicht im selben Duell stehen wie „Wer gewann 2014 die WM?“
const occasion = q => { const y = /(19|20)\d\d/.exec(q)?.[0], k = /\bWM\b|Weltmeisterschaft/.test(q) ? 'wm' : /\bEM\b/.test(q) ? 'em' : /Champions/.test(q) ? 'cl' : null; return y && k && !/Stand|gemeinsam/.test(q) ? k + y : null; };
function buildSingles() {
  const split = x => { const [de, e] = x.split('='); return say(de.trim(), e?.trim()); };
  rows(SINGLES).forEach(([topic, tier, q, a, wrong], i) => { const [de, e] = q.split('='); add(topic, +tier, 'einzel-' + de, occasion(de) ?? 'f' + i, de, e, split(a), words(wrong).map(split)); });
}
buildClubs(); buildTitles(); buildNations(); buildPlayers(); buildTransfers(); buildSingles();
/** Alle Fragen: id, topic, tier, group, title, answers (eine davon wird gezeigt), wrong (daraus drei) */
export const FOOTBALL = list;
