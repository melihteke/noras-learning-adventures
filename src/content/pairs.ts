/** "Wat hoort bij elkaar?" association pairs, grouped like the school themes. */
export interface PairItem {
  id: string;
  /** With article, as spoken: "de paraplu". */
  nl: string;
  emoji?: string;
  img?: string;
}
export interface Pair {
  id: string;
  a: PairItem;
  b: PairItem;
}
export interface PairSet {
  id: string;
  name: string;
  icon: string;
  pairs: Pair[];
}

/** Picture from the generated library in public/img/pics/<key>.webp. */
const item = (nl: string, pic: string): PairItem => ({
  id: nl.replace(/^(de|het) /i, '').normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase(),
  nl,
  img: `pics/${pic}.webp`,
});
const pair = (a: PairItem, b: PairItem): Pair => ({ id: `${a.id}-${b.id}`, a, b });

export const pairSets: PairSet[] = [
  {
    id: 'thuis',
    name: 'Thuis',
    icon: '☂️',
    pairs: [
      pair(item('de regen', 'regen'), item('de paraplu', 'paraplu')),
      pair(item('de koe', 'koe'), item('de melk', 'melk')),
      pair(item('de kip', 'kip'), item('het ei', 'ei')),
      pair(item('de hond', 'hond'), item('het bot', 'bot')),
      pair(item('de bij', 'bij'), item('de zonnebloem', 'zonnebloem')),
      pair(item('de sleutel', 'sleutel'), item('het slot', 'slot')),
      pair(item('de voet', 'voet'), item('de sok', 'sok')),
      pair(item('de muis', 'muis'), item('de kaas', 'kaas')),
      pair(item('de pinguïn', 'pinguin'), item('de vis', 'vis')),
      pair(item('de vogel', 'vogel'), item('het vogelhuisje', 'vogelhuisje')),
    ],
  },
  {
    id: 'beroepen',
    name: 'Beroepen',
    icon: '👷',
    pairs: [
      pair(item('de brandweerman', 'brandweerman'), item('het vuur', 'vuur')),
      pair(item('de dokter', 'dokter'), item('de pleister', 'pleister')),
      pair(item('de kok', 'kok'), item('de pan', 'pan')),
      pair(item('de politieagent', 'politieagent'), item('de politieauto', 'politieauto')),
      pair(item('de boer', 'boer'), item('de trekker', 'trekker')),
      pair(item('de kapper', 'kapper'), item('de schaar', 'schaar')),
    ],
  },
  {
    id: 'herfst',
    name: 'Herfst',
    icon: '🍂',
    pairs: [
      pair(item('de eekhoorn', 'eekhoorn'), item('de eikel', 'eikel')),
      pair(item('de spin', 'spin'), item('het spinnenweb', 'spinnenweb')),
      pair(item('de wind', 'wind'), item('de vlieger', 'vlieger')),
      pair(item('de uil', 'uil'), item('de maan', 'maan')),
      pair(item('de egel', 'egel'), item('de blaadjes', 'blaadjes')),
      pair(item('de kabouter', 'kabouter'), item('de paddenstoel', 'paddenstoel')),
    ],
  },
  {
    id: 'sinterklaas',
    name: 'Sinterklaas',
    icon: '🎁',
    pairs: [
      pair(item('Piet', 'piet'), item('de schoorsteen', 'schoorsteen')),
      pair(item('de chocoladeletter', 'chocoladeletter'), item('de schoen', 'schoen')),
      pair(item('de stoomboot', 'stoomboot'), item('de zee', 'zee')),
      pair(item('Sinterklaas', 'sinterklaas'), item('het paard', 'paard')),
      pair(item('de zak', 'zak'), item('het cadeau', 'cadeau')),
    ],
  },
  {
    id: 'winter',
    name: 'Winter',
    icon: '⛄',
    pairs: [
      pair(item('de sneeuwpop', 'sneeuwpop-neus'), item('de wortel', 'wortel')),
      pair(item('de schaatsen', 'schaatsen'), item('het ijs', 'ijs')),
      pair(item('de slee', 'slee'), item('de sneeuwheuvel', 'sneeuwheuvel')),
      pair(item('de pinguïn', 'pinguin'), item('de vis', 'vis')),
    ],
  },
];

export const allPairItems = (): PairItem[] => {
  const seen = new Map<string, PairItem>();
  for (const s of pairSets) for (const p of s.pairs) for (const i of [p.a, p.b]) seen.set(i.id, i);
  return [...seen.values()];
};