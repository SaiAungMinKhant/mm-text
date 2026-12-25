import { Children, useState, type ReactNode } from "react";
import { PixelRatio, Platform, StyleSheet, Text, TextInput, type TextInputProps, type TextProps } from "react-native";

import { hasMyanmar, splitMyanmar } from "./script.ts";

type Fonts = {
  /** The family for everything that is not Myanmar script. */
  font?: string;
  /** The family for Myanmar script. */
  mmFont: string;
  /** Line height where there is Myanmar script, as a multiple of the text size. */
  line?: number;
};

const LINE = 1.9;
const isWords = (child: ReactNode) => typeof child === "number" || (typeof child === "string" && child !== "");
const tallLine = (style: TextProps["style"], line: number) => ({
  lineHeight: (StyleSheet.flatten(style)?.fontSize ?? 14) * line,
  letterSpacing: 0,
});

/**
 * From version 14, Android enlarges a line height less than the letters in it. Enlarged text goes by its font's own line
 * then. A field that isn't told its line is measured too short, so it gets one that makes up for the difference.
 */
const isEnlarged = () => Platform.OS === "android" && Number(Platform.Version) >= 34 && PixelRatio.getFontScale() > 1;
const textLine = (style: TextProps["style"], line: number) =>
  isEnlarged() ? { lineHeight: undefined, letterSpacing: 0 } : tallLine(style, line);
const fieldLine = (style: TextProps["style"], line: number) =>
  tallLine(style, isEnlarged() ? line * (1 + (PixelRatio.getFontScale() - 1) * 0.8) : line);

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
  const words = Children.toArray(children).filter(isWords).join("");
  if (!hasMyanmar(words) && !(tall && words))
    return <Text {...props} style={[style, { fontFamily: font }]}>{children}</Text>;
  return (
    <Text {...props} style={[style, textLine(style, line), { fontFamily: mmFont }]}>
      {Children.map(children, (child) =>
        isWords(child)
          ? splitMyanmar(String(child)).map(({ text, myanmar }, at) =>
              myanmar ? text : <Text key={at} style={{ fontFamily: font }}>{text}</Text>)
          : child)}
      {roomAtEnd(words)}
    </Text>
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
  return (
    <TextInput
      {...props}
      // React Native puts the default text back when the font changes, unless it is told what is in the field.
      value={value}
      onChangeText={(text) => {
        setTyped(text);
        onChangeText?.(text);
      }}
      style={[style, fieldLine(style, line), { fontFamily: hasMyanmar(value || props.placeholder || "") ? mmFont : font }]}
    />
  );
}
