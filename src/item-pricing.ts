// Prices in yuan, per item unless the item is explicitly a set.
export const prices = {
  douzi: 80,
  danta: 120,
  tissueBox: 10,
  teaCup: 15,
  book: 20,
  notebookStack: 40,
  shelfBooks: 40,
  largeBox: 20,
  smallBox: 10,
  mug: 25,
  mouse: 25,
  ceramic: 30,
  fruitPlate: 35,
  speaker: 40,
  smallPlant: 45,
  keyboard: 50,
  deskLamp: 60,
  flowerVase: 60,
  teapot: 70,
  monitor: 150,
} as const;

type PriceCategory = keyof typeof prices;

export const breakablePriceCategories = {
  'shelf-books-01': 'shelfBooks',
  'shelf-books-02': 'shelfBooks',
  'shelf-books-03': 'shelfBooks',
  'shelf-books-04': 'shelfBooks',
  'ceramic-01': 'ceramic',
  'shelf-box-01': 'largeBox',
  'shelf-box-02': 'smallBox',
  'bear-douzi': 'douzi',
  'bear-danta': 'danta',
  'notebook-stack-01': 'notebookStack',
  'mouse-01': 'mouse',
  'speaker-01': 'speaker',
  'speaker-02': 'speaker',
  'plant-desk-01': 'smallPlant',
  'keyboard-01': 'keyboard',
  'desk-lamp-01': 'deskLamp',
  'monitor-01': 'monitor',
  'mug-01': 'mug',
  'book-01': 'book',
  'vase-01': 'flowerVase',
  'tissue-01': 'tissueBox',
  'tea-cup-01': 'teaCup',
  'tea-cup-02': 'teaCup',
  'fruit-plate-01': 'fruitPlate',
  'teapot-01': 'teapot',
} as const satisfies Record<string, PriceCategory>;

export type BreakablePriceId = keyof typeof breakablePriceCategories;

export function breakablePrice(id: BreakablePriceId) {
  return prices[breakablePriceCategories[id]];
}

export const testDamageGoal = 400;

// Reserved IDs for static props. Only the actual breakable list in main.ts
// contributes to the obtainable total.
export const reservedPriceCategories = {
  'shelf-books-05': 'shelfBooks',
  'ceramic-02': 'ceramic',
  'plant-shelf-01': 'smallPlant',
} as const satisfies Record<string, PriceCategory>;
