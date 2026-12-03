// Spellfall's word list: every target word with the clue that defines it.
// Written for this game; clues are plain definitions, no borrowed puzzle sets.
// Tier 1 is short and concrete, tier 3 is longer and less everyday.

export const TUTORIAL_WORD = { word: 'RAIN', clue: 'Water falling from clouds' };

export const WORDS = [
  // Tier 1: 3-5 letters, concrete.
  { word: 'SUN', clue: 'The star that lights our day' },
  { word: 'MOON', clue: 'It glows in the night sky' },
  { word: 'STAR', clue: 'A tiny light in the night sky' },
  { word: 'BOOK', clue: 'You read its pages' },
  { word: 'FISH', clue: 'It swims and has fins' },
  { word: 'BIRD', clue: 'It flies and sings' },
  { word: 'CAKE', clue: 'Bake it, slice it, eat it' },
  { word: 'SNOW', clue: 'Cold white flakes in winter' },
  { word: 'LEAF', clue: 'It falls from a tree in autumn' },
  { word: 'APPLE', clue: 'Keeps the doctor away, they say' },
  { word: 'RIVER', clue: 'It flows to the sea' },
  { word: 'CLOUD', clue: 'A fluffy shape in the sky' },
  { word: 'PIANO', clue: 'It has 88 keys' },
  // Tier 2: 6 letters, a step up.
  { word: 'BRIDGE', clue: 'It spans a river' },
  { word: 'GARDEN', clue: 'Flowers grow here' },
  { word: 'WINTER', clue: 'The coldest season' },
  { word: 'PUZZLE', clue: 'Pieces that fit together' },
  { word: 'ROBOT', clue: 'A machine that moves on its own' },
  { word: 'DRAGON', clue: 'A fire-breathing beast of legend' },
  { word: 'GUITAR', clue: 'Six strings, strummed by hand' },
  { word: 'CASTLE', clue: 'A king lives behind its walls' },
  { word: 'DESERT', clue: 'Miles of sand, almost no rain' },
  { word: 'JUNGLE', clue: 'A wild, tangled forest' },
  // Tier 3: 7-9 letters, the storm at full strength.
  { word: 'PENGUIN', clue: 'A bird that swims, not flies' },
  { word: 'VOLCANO', clue: 'A mountain that erupts' },
  { word: 'LIBRARY', clue: 'A place where books live' },
  { word: 'MYSTERY', clue: 'Something unexplained' },
  { word: 'LANTERN', clue: 'It lights the dark with a flame' },
  { word: 'COMPASS', clue: 'It always points north' },
  { word: 'THUNDER', clue: 'The loud sound after lightning' },
  { word: 'JOURNEY', clue: 'A long trip somewhere new' },
  { word: 'WHISPER', clue: 'Speak very, very quietly' },
  { word: 'RAINBOW', clue: 'Colours arcing after rain' },
  { word: 'TELESCOPE', clue: 'It brings far stars close' },
  { word: 'BUTTERFLY', clue: "A caterpillar's winged future" },
  { word: 'MOUNTAIN', clue: 'A very tall hill' },
  { word: 'ADVENTURE', clue: 'A bold and exciting trip' },
  { word: 'HONEYCOMB', clue: 'Where bees keep their honey' },
  { word: 'SNOWFLAKE', clue: 'No two are alike, they say' },
  { word: 'LIGHTHOUSE', clue: 'It warns ships away from rocks' },
  { word: 'CROCODILE', clue: 'A snappy river reptile' },
];

/**
 * Pick the scored rounds' words: rounds 1-3 from tier 1, 4-6 from tier 2,
 * 7-8 from tier 3, shuffled, no repeats in one game.
 */
export function pickRoundWords(rng) {
  const tier1 = WORDS.filter((w) => w.word.length <= 5);
  const tier2 = WORDS.filter((w) => w.word.length === 6);
  const tier3 = WORDS.filter((w) => w.word.length >= 7);
  const shuffled = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const a = shuffled(tier1).slice(0, 3);
  const b = shuffled(tier2).slice(0, 3);
  const c = shuffled(tier3).slice(0, 2);
  return [...a, ...b, ...c];
}
