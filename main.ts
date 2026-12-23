import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The 2 AM Fridge Excuse: the funniest excuse a smart fridge can give
// at 2 AM when all the snacks are gone, in under 15 words.
// The joke is the inventory scan: the fridge reports what is actually
// left (one pickle, expired mustard) and blames the real culprit —
// the optimism of opening it at 2 AM expecting anything better.
const entry = "Scan complete: one pickle, expired mustard, and your 2 AM optimism.";

function validateEntry(entry: string): string[] {
  const problems: string[] = [];

  // One line, under 15 words (so at most 14), plain clean text.
  // The 9-word floor is deliberate: a shorter line cannot carry the
  // scan opener, two concrete leftovers, and the 2 AM payoff, so it
  // would collapse into a generic excuse ("Sorry, no snacks left.").
  const words = entry.trim().split(/\s+/).filter(Boolean);
  if (words.length < 9 || words.length >= 15) {
    problems.push(`expected 9-14 words (under 15, with room for specifics), got ${words.length}`);
  }
  if (/[\r\n\t]/.test(entry)) {
    problems.push("expected exactly one line with no tabs");
  }
  if (entry !== entry.trim() || / {2,}/.test(entry)) {
    problems.push("expected no surrounding whitespace or double spaces");
  }
  if (/https?:\/\/|www\./i.test(entry)) {
    problems.push("expected no URLs");
  }
  if (/#/.test(entry)) {
    problems.push("expected no hashtags");
  }
  if (/@|`/.test(entry)) {
    problems.push("expected no mentions or backticks");
  }
  if (/[^\x20-\x7E]/.test(entry)) {
    problems.push("expected plain English printable ASCII text only");
  }
  if (/\p{Extended_Pictographic}/u.test(entry)) {
    problems.push("expected no emojis or pictographs");
  }
  if (/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/.test(entry)) {
    problems.push("expected no control or invisible formatting characters");
  }
  if (!/^[A-Z]/.test(entry) || !/[.!?]$/.test(entry)) {
    problems.push("expected a capital start and terminal punctuation");
  }
  if (/[.!?]{2,}/.test(entry)) {
    problems.push("expected a single terminal punctuation mark");
  }

  // Comedy markers: the smart-fridge voice and the payoff must all
  // survive any future edit, or the joke stops landing.
  for (const [pattern, label] of [
    [/^Scan complete:/, "the smart-fridge inventory scan opener"],
    [/\bone pickle\b/, "the lone pickle"],
    [/\bexpired mustard\b/, "the expired mustard"],
    [/\b2 AM\b/, "the 2 AM timestamp"],
    [/\boptimism\.$/, "the optimism payoff"],
  ] as Array<[RegExp, string]>) {
    if (!pattern.test(entry)) {
      problems.push(`expected a comedy marker for ${label}`);
    }
  }

  // Exact punctuation structure: one colon after the scan opener,
  // exactly two commas making a three-item inventory list, and one
  // terminal period. No other punctuation is allowed to sneak in.
  const count = (ch: string) => [...entry].filter((c) => c === ch).length;
  if (count(":") !== 1 || count(",") !== 2 || count(".") !== 1) {
    problems.push("expected exactly one colon, two list commas, and one period");
  }
  if (/[;!?'"()[\]{}<>|/\\_+=*&^%$#~]/.test(entry) || / - /.test(entry)) {
    problems.push("expected no punctuation beyond the colon, commas, and period");
  }
  if (!/^Scan complete: [^,]+, [^,]+, and [^,]+\.$/.test(entry)) {
    problems.push("expected 'Scan complete: <item>, <item>, and <payoff>.' structure");
  }

  // Inventory-style specifics, not vague claims: a counted first item
  // ("one pickle"), a condition on the second ("expired mustard"),
  // and the possessive abstract third item blamed on the user.
  for (const [pattern, label] of [
    [/^Scan complete: one [a-z]+,/, "a counted first inventory item"],
    [/, expired [a-z]+,/, "a condition on the second inventory item"],
    [/, and your 2 AM optimism\.$/, "the possessive 2 AM payoff as third item"],
  ] as Array<[RegExp, string]>) {
    if (!pattern.test(entry)) {
      problems.push(`expected ${label}`);
    }
  }

  // Reject generic fridge excuses and filler: apologising, vague
  // emptiness, or hedging words kill the deadpan inventory voice.
  const banned = new Set([
    "sorry", "unfortunately", "sadly", "please", "empty", "nothing",
    "gone", "snacks", "food", "stuff", "things", "something",
    "anything", "later", "tomorrow", "again", "maybe", "probably",
    "just", "really", "very", "quite", "basically", "literally",
    "actually", "honestly", "well", "like", "um", "uh",
  ]);
  const cleaned = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const filler = cleaned.filter((w) => banned.has(w));
  if (filler.length > 0) {
    problems.push(`expected no generic/filler words, found: ${filler.join(", ")}`);
  }
  if (/\b(no snacks|out of stock|come back|try again|i'?m sorry|all gone)\b/i.test(entry)) {
    problems.push("expected no generic fridge-excuse phrasing");
  }
  if (/\b\w+'\w+\b/.test(entry)) {
    problems.push("expected no contractions (keep the flat machine voice)");
  }

  // No repeated words: every word has to earn its place.
  const lowered = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""));
  if (new Set(lowered).size !== lowered.length) {
    problems.push("expected no repeated words");
  }

  return problems;
}

const problems = validateEntry(entry);
if (problems.length > 0) {
  throw new Error(`Invalid entry: ${problems.join("; ")}`);
}

const wordCount = entry.trim().split(/\s+/).filter(Boolean).length;
const outputDir = process.env.OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "entry.txt"), entry, "utf8");

console.log(entry);
console.log(`Words: ${wordCount} of 14 max (under 15) | Characters: ${entry.length}`);
