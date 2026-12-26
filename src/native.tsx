import { Children, type ComponentPropsWithRef, isValidElement, useContext, useState, type ReactNode } from "react";
import {
  PixelRatio, Platform, StyleSheet, Text as OwnText, TextInput as OwnTextInput, type TextInputProps, type TextProps,
} from "react-native";

import { Outer } from "./outer.ts";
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
const biggestIn = (node: ReactNode): number => {
  if (Array.isArray(node)) return Math.max(0, ...node.map(biggestIn));
  if (!isValidElement<{ children?: ReactNode; style?: TextProps["style"] }>(node)) return 0;
  return Math.max(StyleSheet.flatten(node.props.style)?.fontSize ?? 0, biggestIn(node.props.children));
};
/** The least line that holds the text. A bigger one in the style stays. */
const tallLine = (lineHeight = 0, fontSize: number, line: number) => Math.max(lineHeight, fontSize * line);

type Growth = Pick<TextProps, "allowFontScaling" | "maxFontSizeMultiplier">;

/**
 * From version 14, Android enlarges a line height less than the letters in it. Enlarged text goes by its font's own line
 * then. A field that isn't told its line is measured too short, so it gets one that makes up for the difference.
 */
const enlargedBy = ({ allowFontScaling, maxFontSizeMultiplier: most }: Growth) => {
  if (Platform.OS !== "android" || Number(Platform.Version) < 34 || allowFontScaling === false) return 1;
  return Math.max(1, Math.min(PixelRatio.getFontScale(), most || Infinity));
};

// Drawn as nothing in the Myanmar font, so that English alone stands as high as the Myanmar next to it.
const SAME_HEIGHT = "\u200B";

/**
 * Android measures how far a text runs, not how far its last letter sticks out, and drops the last word when that
 * doesn't fit. Most letters need a little room, a few endings much more. The spaces are no-break ones: others don't
 * count where the text ends right at the edge.
 */
function roomAtEnd(words: string) {
  const text = words.replace(/[\u200B-\u200D\u2060]+$/, "");
  if (Platform.OS !== "android" || !hasMyanmar(text.slice(-1))) return SAME_HEIGHT;
  return /ါ်$|့်?$|ဉ$/.test(text) ? "\u00A0\u00A0" : "\u00A0";
}

export type MmTextProps = Fonts &
  TextProps & {
    ref?: ComponentPropsWithRef<typeof OwnText>["ref"];
    /** Gives a text without Myanmar script the same line too, for where it stands beside one that has it. */
    tall?: boolean;
  };

/** Text whose Myanmar and other words each keep their own font on one line, in a line tall enough for both. */
export function MmText({ font, mmFont, line, tall, style, children, ...props }: MmTextProps) {
  const outer = useContext(Outer);
  const { fontFamily = font ?? outer?.font, fontSize = outer?.fontSize ?? 14, ...given } = StyleSheet.flatten(style) ?? {};
  const words = wordsIn(children);
  const isTall = hasMyanmar(words) || (tall && words !== "");
  const own = { font: fontFamily, mmFont, line: line ?? outer?.line ?? LINE, fontSize, tall: isTall || outer?.tall };
  const lineHeight = own.tall ? tallLine(given.lineHeight ?? outer?.lineHeight, fontSize, own.line) : given.lineHeight;
  // On Android the first text on a line sets its height, whatever comes after it. The font's own line grows with each.
  const isFree = outer?.isFree || biggestIn(children) * own.line > (lineHeight ?? Infinity);
  const drawn = { lineHeight: own.tall && (isFree || enlargedBy(props) > 1) ? undefined : lineHeight };
  const inside = { ...own, lineHeight: lineHeight ?? outer?.lineHeight, isFree };
  if (!isTall)
    return <Outer.Provider value={inside}><Text {...props} style={[style, drawn, { fontFamily }]}>{children}</Text></Outer.Provider>;
  return (
    <Outer.Provider value={inside}>
      <Text {...props} style={[style, drawn, { letterSpacing: 0, fontFamily: mmFont }]}>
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

export type MmTextInputProps = Fonts & TextInputProps & { ref?: ComponentPropsWithRef<typeof OwnTextInput>["ref"] };

/**
 * A field takes one font for all it holds, so it changes as soon as there is Myanmar script in it. Its line never
 * changes: on Android a field whose line changes while it is typed in can shut to nothing.
 */
export function MmTextInput({ font, mmFont, line = LINE, style, onChangeText, ...props }: MmTextInputProps) {
  const [typed, setTyped] = useState<string>();
  // One that holds texts of its own takes no value beside them.
  const value = props.children ? undefined : (props.value ?? typed ?? props.defaultValue);
  const { fontFamily = font, fontSize = 14, ...given } = StyleSheet.flatten(style) ?? {};
  const lineHeight = tallLine(given.lineHeight, fontSize, line * (1 + (enlargedBy(props) - 1) * 0.8));
  const field = (
    <TextInput
      {...props}
      // React Native puts the default text back when the font changes, unless it is told what is in the field.
      value={value}
      // An empty field without a hint is measured without its line, and would grow at the first letter.
      placeholder={props.placeholder || SAME_HEIGHT}
      onChangeText={(text) => {
        setTyped(text);
        onChangeText?.(text);
      }}
      style={[
        style,
        { lineHeight, letterSpacing: 0 },
        { fontFamily: hasMyanmar(value || wordsIn(props.children) || props.placeholder || "") ? mmFont : fontFamily },
      ]}
    />
  );
  const inside = { font: fontFamily, mmFont, line, fontSize, lineHeight, tall: true };
  return props.children ? <Outer.Provider value={inside}>{field}</Outer.Provider> : field;
}
