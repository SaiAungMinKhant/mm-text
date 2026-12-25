import { Children, createContext, isValidElement, useContext, useState, type ReactNode } from "react";
import {
  PixelRatio, Platform, StyleSheet, Text as OwnText, TextInput as OwnTextInput, type TextInputProps, type TextProps,
} from "react-native";

import { hasMyanmar, splitMyanmar } from "./script.ts";

// Kept from the start: patchText puts others in their place.
const Text = OwnText;
const TextInput = OwnTextInput;

export type Fonts = {
  /** The family for everything that is not Myanmar script, unless the style names one. */
  font?: string;
  /** The family for Myanmar script. */
  mmFont: string;
  /** Line height where there is Myanmar script, as a multiple of the text size. */
  line?: number;
};

const LINE = 1.9;
const isWords = (child: ReactNode) => typeof child === "number" || (typeof child === "string" && child !== "");
const wordsIn = (node: ReactNode): string => {
  if (isWords(node)) return String(node);
  if (Array.isArray(node)) return node.map(wordsIn).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? wordsIn(node.props.children) : "";
};
/** The least line that holds the text. A bigger one in the style stays. */
const tallLine = (lineHeight = 0, fontSize: number, line: number) => ({
  lineHeight: Math.max(lineHeight, fontSize * line),
  letterSpacing: 0,
});

/**
 * From version 14, Android enlarges a line height less than the letters in it. Enlarged text goes by its font's own line
 * then. A field that isn't told its line is measured too short, so it gets one that makes up for the difference.
 */
const isEnlarged = () => Platform.OS === "android" && Number(Platform.Version) >= 34 && PixelRatio.getFontScale() > 1;
const textLine = (...at: Parameters<typeof tallLine>) =>
  isEnlarged() ? { lineHeight: undefined, letterSpacing: 0 } : tallLine(...at);
const enlargedBy = () => (isEnlarged() ? 1 + (PixelRatio.getFontScale() - 1) * 0.8 : 1);

/** What a text inside another text takes over from it. */
export const Outer = createContext<(Fonts & { fontSize: number }) | null>(null);

// Drawn as nothing in the Myanmar font, so that English alone stands as high as the Myanmar next to it.
const SAME_HEIGHT = "\u200B";

/**
 * Android measures how far a text runs, not how far its last letter sticks out, and drops the last word when that
 * doesn't fit. Spaces at the end are measured and never drawn: most letters need a little, a few endings much more.
 */
function roomAtEnd(text: string) {
  if (Platform.OS !== "android" || !hasMyanmar(text.slice(-1))) return SAME_HEIGHT;
  return /ါ်$|့်?$|ဉ$/.test(text) ? "  " : "\u200A\u200A";
}

export type MmTextProps = Fonts &
  TextProps & {
    /** Gives a text without Myanmar script the same line too, for where it stands beside one that has it. */
    tall?: boolean;
  };

/** Text whose Myanmar and other words each keep their own font on one line, in a line tall enough for both. */
export function MmText({ font, mmFont, line = LINE, tall, style, children, ...props }: MmTextProps) {
  const outer = useContext(Outer);
  const { fontFamily = font, fontSize = outer?.fontSize ?? 14, lineHeight } = StyleSheet.flatten(style) ?? {};
  const words = wordsIn(children);
  const own = { font: fontFamily, mmFont, line, fontSize };
  if (!hasMyanmar(words) && !(tall && words))
    return <Outer.Provider value={own}><Text {...props} style={[style, { fontFamily }]}>{children}</Text></Outer.Provider>;
  return (
    <Outer.Provider value={own}>
      <Text {...props} style={[style, textLine(lineHeight, fontSize, line), { fontFamily: mmFont }]}>
        {Children.map(children, (child) =>
          isWords(child)
            ? splitMyanmar(String(child)).map(({ text, myanmar }, at) =>
                myanmar ? text : <Text key={at} style={{ fontFamily }}>{text}</Text>)
            : child)}
        {!outer && roomAtEnd(words)}
      </Text>
    </Outer.Provider>
  );
}

export type MmTextInputProps = Fonts & TextInputProps;

/**
 * A field takes one font for all it holds, so it changes as soon as there is Myanmar script in it. Its line never
 * changes: on Android a field whose line changes while it is typed in can shut to nothing.
 */
export function MmTextInput({ font, mmFont, line = LINE, style, onChangeText, ...props }: MmTextInputProps) {
  const [typed, setTyped] = useState(props.defaultValue);
  const value = props.value ?? typed;
  const { fontFamily = font, fontSize = 14, lineHeight } = StyleSheet.flatten(style) ?? {};
  return (
    <TextInput
      {...props}
      // React Native puts the default text back when the font changes, unless it is told what is in the field.
      value={value}
      onChangeText={(text) => {
        setTyped(text);
        onChangeText?.(text);
      }}
      style={[
        style,
        tallLine(lineHeight, fontSize, line * enlargedBy()),
        { fontFamily: hasMyanmar(value || props.placeholder || "") ? mmFont : fontFamily },
      ]}
    />
  );
}
