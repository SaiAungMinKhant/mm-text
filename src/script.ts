// Every block of the Myanmar script: Burmese, Shan, Mon, Karen and the others that are written with it.
const LETTERS = "\\u1000-\\u109F\\uA9E0-\\uA9FF\\uAA60-\\uAA7F\\u{116D0}-\\u{116FF}";
const LETTER = new RegExp(`[${LETTERS}]`, "u");
const RUN = new RegExp(
  `([${LETTERS}](?:[${LETTERS}\\u200B-\\u200D\\u2060 ]*[${LETTERS}\\u200B-\\u200D\\u2060])?)`,
  "u",
);

export const hasMyanmar = (text: string) => LETTER.test(text);

/** Cuts a text where it goes from the Myanmar script to another and back. Joined again, it is the same text. */
export const splitMyanmar = (text: string) =>
  text.split(RUN).flatMap((part, i) => (part ? [{ text: part, myanmar: i % 2 === 1 }] : []));
