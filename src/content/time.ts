/** Days, seasons, months and order-of-events content for the "Tijd" world. */

export interface Day {
  id: string;
  short: string;
  colour: string;
  school: boolean;
}
export const days: Day[] = [
  { id: 'maandag', short: 'ma', colour: '#ff5c5c', school: true },
  { id: 'dinsdag', short: 'di', colour: '#ff922b', school: true },
  { id: 'woensdag', short: 'wo', colour: '#f5b800', school: true },
  { id: 'donderdag', short: 'do', colour: '#45c45a', school: true },
  { id: 'vrijdag', short: 'vr', colour: '#3d9bf0', school: true },
  { id: 'zaterdag', short: 'za', colour: '#9775fa', school: false },
  { id: 'zondag', short: 'zo', colour: '#f06595', school: false },
];

export interface SeasonItem {
  id: string;
  nl: string;
  emoji: string;
}
export interface Season {
  id: 'lente' | 'zomer' | 'herfst' | 'winter';
  nl: string;
  colour: string;
  items: SeasonItem[];
}
const si = (nl: string, emoji: string): SeasonItem => ({
  id: nl.replace(/^(de|het) /, '').normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase(),
  nl,
  emoji,
});
export const seasons: Season[] = [
  { id: 'lente', nl: 'de lente', colour: '#a9e34b', items: [si('de tulp', '🌷'), si('het lammetje', '🐑'), si('de bij', '🐝'), si('de vlinder', '🦋'), si('het kuikentje', '🐣'), si('de bloesem', '🌸')] },
  { id: 'zomer', nl: 'de zomer', colour: '#ffd43b', items: [si('het ijsje', '🍦'), si('de zon', '☀️'), si('het strand', '🏖️'), si('de zonnebril', '🕶️'), si('de watermeloen', '🍉'), si('het badpak', '🩱')] },
  { id: 'herfst', nl: 'de herfst', colour: '#ff922b', items: [si('de paddenstoel', '🍄'), si('het blaadje', '🍂'), si('de pompoen', '🎃'), si('de paraplu', '☂️'), si('de kastanje', '🌰'), si('de egel', '🦔')] },
  { id: 'winter', nl: 'de winter', colour: '#74c0fc', items: [si('de sneeuwpop', '⛄'), si('de sneeuw', '❄️'), si('de slee', '🛷'), si('de sjaal', '🧣'), si('de wanten', '🧤'), si('de kerstboom', '🎄'), si('de schaatsen', '⛸️')] },
];

export interface Month {
  id: string;
  season: Season['id'];
  emoji: string;
  info: string;
}
export const months: Month[] = [
  { id: 'januari', season: 'winter', emoji: '❄️', info: 'Januari. Het is winter en koud.' },
  { id: 'februari', season: 'winter', emoji: '⛄', info: 'Februari. Het is nog winter.' },
  { id: 'maart', season: 'lente', emoji: '🌷', info: 'Maart. De lente begint!' },
  { id: 'april', season: 'lente', emoji: '👑', info: 'April. Dan is het Koningsdag!' },
  { id: 'mei', season: 'lente', emoji: '🌸', info: 'Mei. Alle bloemen bloeien.' },
  { id: 'juni', season: 'zomer', emoji: '☀️', info: 'Juni. De zomer begint!' },
  { id: 'juli', season: 'zomer', emoji: '🏖️', info: 'Juli. Het is zomervakantie!' },
  { id: 'augustus', season: 'zomer', emoji: '🍦', info: 'Augustus. Lekker een ijsje eten.' },
  { id: 'september', season: 'herfst', emoji: '🍎', info: 'September. De herfst begint.' },
  { id: 'oktober', season: 'herfst', emoji: '🍂', info: 'Oktober. De blaadjes vallen van de bomen.' },
  { id: 'november', season: 'herfst', emoji: '🚢', info: 'November. Sinterklaas komt met de stoomboot!' },
  { id: 'december', season: 'winter', emoji: '🎄', info: 'December. Sinterklaas en Kerst!' },
];

/** "Wat komt eerst?" Picture sequences (public/img/seq/<id>-1..3.webp) with the story told afterwards. */
export interface Sequence {
  id: string;
  steps: { nl: string }[];
  story: string;
}
const seq = (id: string, steps: string[], story: string): Sequence => ({ id, steps: steps.map((nl) => ({ nl })), story });
export const seqImg = (id: string, i: number) => `seq/${id}-${i + 1}.webp`;

export const sequences: Sequence[] = [
  seq('kip', ['het ei', 'het kuikentje', 'de kip'], 'Eerst is er een ei. Dan komt er een kuikentje uit. En dan wordt het een kip!'),
  seq('bloem', ['het zaadje', 'het plantje', 'de zonnebloem'], 'Eerst stop je een zaadje in de grond. Dan groeit er een plantje. En dan is er een grote zonnebloem!'),
  seq('vlinder', ['de rups', 'de cocon', 'de vlinder'], 'Eerst is er een rups. Dan maakt de rups een cocon. En dan komt er een mooie vlinder uit!'),
  seq('kikker', ['het kikkerdril', 'het kikkervisje', 'de kikker'], 'Eerst is er kikkerdril in het water. Dan komt er een kikkervisje uit. En dan wordt het een kikker!'),
  seq('dag', ['de ochtend', 'de middag', 'de nacht'], 'Eerst is het ochtend. Dan is het middag. En dan is het nacht!'),
  seq('school', ['wakker worden', 'ontbijten', 'naar school'], 'Eerst word je wakker. Dan eet je je ontbijt. En dan ga je naar school!'),
  seq('aankleden', ['de sokken aan', 'de schoenen aan', 'buiten spelen'], 'Eerst doe je je sokken aan. Dan je schoenen. En dan ga je buiten spelen!'),
  seq('slapen', ['in bad', 'tanden poetsen', 'slapen'], 'Eerst ga je in bad. Dan poets je je tanden. En dan ga je lekker slapen!'),
  seq('sneeuwpop', ['een sneeuwbal rollen', 'de sneeuwpop', 'de sneeuwpop smelt'], 'Eerst rol je een grote sneeuwbal. Dan maak je een sneeuwpop. En dan komt de zon en smelt hij!'),
  seq('taart', ['de eieren en de melk', 'roeren', 'de taart'], 'Eerst pak je eieren, meel en melk. Dan ga je roeren. En dan heb je een taart!'),
  seq('appel', ['de appel', 'een hap', 'het klokhuis'], 'Eerst heb je een hele appel. Dan neem je een hap. En dan is alleen het klokhuis over!'),
  seq('ballon', ['de ballon', 'opblazen', 'pang!'], 'Eerst is de ballon nog klein. Dan blaas je hem op. En dan… pang! Hij is kapot!'),
];