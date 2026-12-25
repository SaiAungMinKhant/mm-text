import { expect, it } from "bun:test";
import { splitMyanmar } from "../src/script.ts";

const shown = (text: string) => splitMyanmar(text).map((part) => (part.myanmar ? `[${part.text}]` : part.text)).join("");

it.each([
  ["Good morning", "Good morning"],
  ["မင်္ဂလာပါ ရန်ကုန်မြို့", "[မင်္ဂလာပါ ရန်ကုန်မြို့]"],
  ["မုန့်ဟင်းခါး Mohinga", "[မုန့်ဟင်းခါး] Mohinga"],
  ["At 7:30 မိုးရွာ၊ Yangon ၂ ရက်။", "At 7:30 [မိုးရွာ၊] Yangon [၂ ရက်။]"],
  ["Shan ၵူၼ်းၵူႊၵေႃႉ, Mon မၞိဟ်ဂမၠိုၚ်, Karen ပှၤကိးဂၤဒဲး", "Shan [ၵူၼ်းၵူႊၵေႃႉ], Mon [မၞိဟ်ဂမၠိုၚ်], Karen [ပှၤကိးဂၤဒဲး]"],
  ["က\u200Bခ\u200B a", "[က\u200Bခ\u200B] a"],
  ["\u{116D0} a", "[\u{116D0}] a"],
  ["", ""],
])("%s", (text, parts) => {
  expect(shown(text)).toBe(parts);
  expect(splitMyanmar(text).map((part) => part.text).join("")).toBe(text);
});
