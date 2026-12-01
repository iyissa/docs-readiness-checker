const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20,
};

// A number, then up to two plain words, then "step" or "steps": "4 steps", "three quick steps", "4-step".
const COUNT = new RegExp(
  `\\b(\\d+|${Object.keys(WORDS).join("|")})\\b((?:\\s+[a-z][a-z'-]*){0,2}?)[\\s-]+steps?\\b`,
  "gi",
);
// "2 of the steps" or "2 or 3 steps" does not state how many steps the list has.
const NOT_A_GAP_WORD = new Set(["of", "or", "and", "to"]);
// "The first two steps are optional" is about part of the list, not its length.
const PARTIAL = new Set(["first", "last", "next", "remaining"]);

/** The step count a text states and where the number sits in it, or null when it states none. */
export function findStepCount(sentence: string): { value: number; index: number } | null {
  for (const match of sentence.matchAll(COUNT)) {
    const raw = (match[1] ?? "").toLowerCase();
    const value = /^\d+$/.test(raw) ? Number(raw) : WORDS[raw];
    if (value === undefined) continue;
    // "one step at a time" is an idiom, and no list of 3 or more is counted as one step.
    if (value === 1) continue;
    const gap = (match[2] ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (gap.some((word) => NOT_A_GAP_WORD.has(word))) continue;
    const wordBefore = sentence.slice(0, match.index).match(/([A-Za-z]+)\s+$/)?.[1];
    if (wordBefore && PARTIAL.has(wordBefore.toLowerCase())) continue;
    return { value, index: match.index };
  }
  return null;
}
