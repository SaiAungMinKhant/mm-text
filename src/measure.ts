/** What reaches furthest up and down in Burmese and Mon. Shan and Karen stay within it. */
const TALL = ["န္တျြွှူ", "ကျွန်ုပ်", "ဂ္ဂြိုဟ်", "ဥ္ဈ", "ဤ", "ကြောင့်", "သန္နိဌာန်", "မၞိဟ်ဂမၠိုၚ်"];
const SIZE = 1000;

/**
 * The line height that a pair of fonts needs. `whole` is safe in a box that cuts what sticks out of it, `apart` only
 * keeps one line from touching the next.
 */
export async function measureLine(latin: string, myanmar: string) {
  const [a, b] = [`${SIZE}px "${latin}"`, `${SIZE}px "${myanmar}"`];
  const found = await Promise.all([document.fonts.load(a, "A"), document.fonts.load(b, TALL.join(""))]);
  if (!found[1].length) throw new Error(`The page has no font called "${myanmar}" with Myanmar letters`);
  const pen = document.createElement("canvas").getContext("2d")!;
  // Both, as on the page: without the first font it is the second that sets the line.
  pen.font = `${a}, "${myanmar}"`;
  const { fontBoundingBoxAscent, fontBoundingBoxDescent } = pen.measureText("A");
  // The first font sits in the middle of the line, and this is how far its baseline is below that middle.
  const middle = (fontBoundingBoxAscent - fontBoundingBoxDescent) / 2;
  pen.font = b;
  const ink = TALL.map((text) => pen.measureText(text));
  const above = Math.max(...ink.map((m) => m.actualBoundingBoxAscent));
  const below = Math.max(...ink.map((m) => m.actualBoundingBoxDescent));
  // Browsers round the parts of a line to whole pixels, so a little is added.
  const up = (n: number) => Math.ceil(n * 100 + 2) / 100;
  return {
    whole: up((2 * Math.max(above - middle, below + middle)) / SIZE),
    apart: up((above + below) / SIZE),
  };
}
