import type { Category } from '@/api/categories';

// The everyday words that lead to each trade the server seeds (fixify-server
// schema.sql), approved by Mahmoud 2026-11-21, with two Lebanese ones in
// Latin letters. A word may lead to several trades ("door", "water heater").
// A trade added later is found by its name only.
export const TRADE_KEYWORDS: Record<string, readonly string[]> = {
  Electrician: [
    'power',
    'electricity',
    'kahrabje',
    'outlet',
    'socket',
    'switch',
    'wiring',
    'light',
    'breaker',
    'spark',
    'short circuit',
    'water heater',
  ],
  Plumber: [
    'sangare',
    'leak',
    'pipe',
    'sink',
    'drain',
    'toilet',
    'tap',
    'faucet',
    'shower',
    'clog',
    'water heater',
  ],
  'AC & Refrigeration': [
    'air conditioner',
    'ac',
    'split',
    'cooling',
    'fridge',
    'refrigerator',
    'freezer',
  ],
  Carpenter: ['wood', 'door', 'cabinet', 'furniture', 'wardrobe', 'shelf', 'kitchen'],
  Painter: ['paint', 'wall', 'ceiling', 'damp', 'wallpaper'],
  'Appliance Repair': [
    'washing machine',
    'washer',
    'dryer',
    'oven',
    'stove',
    'dishwasher',
    'microwave',
    'tv',
  ],
  'Generator & Solar': ['generator', 'solar', 'panel', 'inverter', 'battery', 'ups'],
  'Aluminium & Glass': ['window', 'glass', 'aluminium', 'sliding door', 'mirror', 'shutter'],
  'Tiling & Masonry': ['tile', 'floor', 'crack', 'cement', 'grout', 'brick'],
  Locksmith: ['lock', 'key', 'locked out', 'door', 'safe'],
  'Satellite & Internet': ['satellite', 'dish', 'router', 'wifi', 'internet', 'signal'],
  Cleaning: ['clean', 'deep clean', 'sofa', 'carpet'],
  'Moving & Delivery': ['move', 'moving', 'delivery', 'truck', 'furniture'],
  'Pest Control': ['cockroach', 'ant', 'rat', 'mouse', 'mice', 'termite', 'insect', 'bug'],
  'Welding & Metalwork': ['welding', 'metal', 'gate', 'railing', 'iron'],
};

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function keywordsOf(name: string): readonly string[] {
  return Object.hasOwn(TRADE_KEYWORDS, name) ? TRADE_KEYWORDS[name] : [];
}

// A sentence names the keyword when each of its words starts a typed word:
// "my sink is leaking" has "leak", but "replace" doesn't have "ac".
function sentenceHas(words: readonly string[], keyword: string): boolean {
  return keyword.split(' ').every((part) => words.some((word) => word.startsWith(part)));
}

// The trades that fit what was typed: by name first, then by an everyday word,
// each in the server's order. Nothing typed, every trade.
export function matchTrades(categories: readonly Category[], query: string): Category[] {
  const typed = normalize(query);
  if (typed === '') return [...categories];
  const words = typed.split(' ');
  const byName: Category[] = [];
  const byKeyword: Category[] = [];
  for (const category of categories) {
    if (category.name.toLowerCase().includes(typed)) {
      byName.push(category);
    } else if (
      keywordsOf(category.name).some(
        (keyword) => keyword.includes(typed) || sentenceHas(words, keyword),
      )
    ) {
      byKeyword.push(category);
    }
  }
  return [...byName, ...byKeyword];
}
