import { expect, it, mock } from "bun:test";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// What stands in for React Native: each text says the font and line it was given.
const flatten = (style: any): any => (Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : style || {});
const phone = { OS: "android", Version: 36, scale: 1 };
const tag = (name: string) => ({ style, children, value }: any) => {
  const { fontFamily, lineHeight } = flatten(style);
  return createElement(name, { title: [fontFamily, lineHeight && Math.round(lineHeight)].join(" ").trim() }, children ?? value);
};
mock.module("react-native", () => ({
  Platform: phone, PixelRatio: { getFontScale: () => phone.scale }, StyleSheet: { flatten }, Text: tag("b"), TextInput: tag("i"),
}));
const { MmText, MmTextInput } = await import("../src/native.tsx");
const shown = (node: ReactNode) => renderToStaticMarkup(node).replaceAll(' title=""', "").replaceAll("\u00A0", "_").replaceAll("\u200B", "|");
const fonts = { font: "E", mmFont: "M" };
const [big, small] = [{ fontSize: 20 }, { fontSize: 10 }];

it.each([
  ["leaves English as it is", <MmText {...fonts} style={small}>Rain</MmText>, '<b title="E">Rain</b>'],
  ["gives each script its font, and room at the end", <MmText {...fonts} style={small}>Rain မိုး</MmText>, '<b title="M 19"><b title="E">Rain </b>မိုး_</b>'],
  ["gives more room to an ending that reaches further", <MmText {...fonts} style={small}>ပေါ်</MmText>, '<b title="M 19">ပေါ်__</b>'],
  ["makes English as tall when told", <MmText {...fonts} tall style={small}>Rain</MmText>, '<b title="M 19"><b title="E">Rain</b>|</b>'],
  ["keeps a taller line", <MmText {...fonts} style={{ lineHeight: 60 }}>မိုး<MmText {...fonts}>မိုး</MmText></MmText>, '<b title="M 60">မိုး<b title="M 60">မိုး</b>_</b>'],
  ["leaves the line to the font around a bigger text", <MmText {...fonts} style={small}>မိုး<MmText {...fonts} style={big}>5</MmText></MmText>, '<b title="M">မိုး<b title="E">5</b>|</b>'],
  ["gives a field its line, whatever is in it", <MmTextInput {...fonts} style={small} value="Rain" />, '<i title="E 19">Rain</i>'],
  ["gives a field one font", <MmTextInput {...fonts} style={small} value="Rain မိုး" />, '<i title="M 19">Rain မိုး</i>'],
])("%s", (_, node, expected) => expect(shown(node)).toBe(expected));

it("leaves the line of enlarged text to the font, unless the app does not let it grow", () => {
  phone.scale = 2;
  expect(shown(<MmText {...fonts} style={small}>မိုး</MmText>)).toBe('<b title="M">မိုး_</b>');
  expect(shown(<MmText {...fonts} allowFontScaling={false} style={small}>မိုး</MmText>)).toBe('<b title="M 19">မိုး_</b>');
  phone.scale = 1;
});
