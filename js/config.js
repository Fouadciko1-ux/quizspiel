// Zugang zum Online-Dienst (Supabase, Einstellungen → API Keys).
// Beide Werte sind öffentlich und dürfen hier stehen. NIE den geheimen Schlüssel (secret / service_role) eintragen.
// site: Adresse der Webseite für Einladungslinks; leer = die Adresse, unter der das Spiel gerade läuft (in den Apps nötig).
export const ONLINE = { url: 'https://ugshkgvawpxbmfvsixpa.supabase.co', key: 'sb_publishable_vibrkuPvnp2yxlvrnptcOA_pyMJgNVr', site: 'https://quizspiel-nine.vercel.app/' };
// Minispiele, die es in dieser Fassung nicht gibt. Die Store-Apps setzen hier 'vereine' ein (siehe mobile/).
export const HIDDEN = [];
// Angaben für Impressum und Datenschutz. Stehen öffentlich auf der Webseite; ohne sie baut mobile/ keine Store-Fassung.
export const OPERATOR = { name: 'Fouad Mshko', street: 'Nadigstraße 15', city: '33729 Bielefeld', country: 'Deutschland', mail: 'fouadciko@gmail.com' };
