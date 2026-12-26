import {
  Children, type ComponentPropsWithRef, type ComponentRef, isValidElement, type ReactNode, useContext, useImperativeHandle,
  useLayoutEffect, useRef, useState,
} from "react";
import {
  PixelRatio, Platform, StyleSheet, Text as OwnText, TextInput as OwnTextInput, type TextInputProps, type TextProps,
} from "react-native";

import { Outer, plain } from "./outer.ts";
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
const hasPart = (node: ReactNode): boolean =>
  Array.isArray(node)
    ? node.some(hasPart)
    : isValidElement<{ children?: ReactNode }>(node) && (!plain.has(node.type) || hasPart(node.props.children));
/** The least line that holds the text. A bigger one in the style stays. */
const tallLine = (lineHeight = 0, fontSize: number, line: number) => Math.max(lineHeight, fontSize * line);

type Growth = Pick<TextProps, "allowFontScaling" | "maxFontSizeMultiplier">;

/** From version 14, Android enlarges a line height less than the letters in it, so enlarged text goes by its font's own line. */
const enlargedBy = ({ allowFontScaling, maxFontSizeMultiplier: most }: Growth) => {
  if (Platform.OS !== "android" || Number(Platform.Version) < 34 || allowFontScaling === false) return 1;
  return Math.max(1, Math.min(PixelRatio.getFontScale(), most || Infinity));
};

// Drawn as nothing in the Myanmar font, so that English alone stands as high as the Myanmar next to it.
const SAME_HEIGHT = "\u200B";

const ENDS = /[\u00A0\u200B-\u200D\u2060]+$/;

/**
 * Android drops the last word when its last letter sticks out of the box. Only no-break spaces keep room at the very edge.
 *
 * shortcut: the endings that need more were found by looking at Noto Sans Myanmar, measure again for a font that reaches further.
 */
function roomAtEnd(words: string) {
  const text = words.replace(ENDS, "");
  if (Platform.OS !== "android" || !hasMyanmar(text.slice(-1))) return SAME_HEIGHT;
  return /ါ်$|့်?$|ဉ$/.test(text) ? "\u00A0\u00A0" : "\u00A0";
}

export type Tall = {
  /** Gives a text without Myanmar script the same line too, for where it stands beside one that has it. */
  tall?: boolean;
};
export type MmTextProps = Fonts & TextProps & Tall & { ref?: ComponentPropsWithRef<typeof OwnText>["ref"] };

/** Text whose Myanmar and other words each keep their own font on one line, in a line tall enough for both. */
export function MmText(props: MmTextProps) {
  return hasPart(props.children) ? <ReadText {...props} /> : <DrawnText {...props} />;
}
plain.add(Text).add(MmText);

/** What a component draws in a text can only be read once it is there. It is put right before it is shown. */
function ReadText({ ref, onTextLayout, ...props }: MmTextProps) {
  const text = useRef<ComponentRef<typeof OwnText>>(null);
  const [words, setWords] = useState("");
  const [biggest, setBiggest] = useState(0);
  const read = () => setWords((text.current?.textContent ?? "").replace(ENDS, ""));
  useLayoutEffect(read);
  useImperativeHandle(ref, () => text.current!, []);
  return (
    <DrawnText
      {...props}
      ref={text}
      read={{ words, biggest, tell: (fontSize) => setBiggest((before) => Math.max(before, fontSize)) }}
      // The component may change its words without this text being drawn again.
      onTextLayout={(event) => {
        read();
        onTextLayout?.(event);
      }}
    />
  );
}

type Read = { words: string; biggest: number; tell: (fontSize: number) => void };

function DrawnText({ font, mmFont, line, tall, style, children, read, ...props }: MmTextProps & { read?: Read }) {
  const outer = useContext(Outer);
  const { fontFamily = font ?? outer?.font, fontSize = outer?.fontSize ?? 14, ...given } = StyleSheet.flatten(style) ?? {};
  useLayoutEffect(() => outer?.tell?.(fontSize));
  const words = read?.words || wordsIn(children);
  const isTall = hasMyanmar(words) || (tall && words !== "");
  const own = { font: fontFamily, mmFont, line: line ?? outer?.line ?? LINE, fontSize, tall: isTall || outer?.tall };
  const lineHeight = own.tall ? tallLine(given.lineHeight ?? outer?.lineHeight, fontSize, own.line) : given.lineHeight;
  // On Android the first text on a line sets its height, whatever comes after it. The font's own line grows with each.
  const isFree = outer?.isFree || Math.max(biggestIn(children), read?.biggest ?? 0) * own.line > (lineHeight ?? Infinity);
  const drawn = { lineHeight: own.tall && (isFree || enlargedBy(props) > 1) ? undefined : lineHeight };
  const inside = { ...own, lineHeight: lineHeight ?? outer?.lineHeight, isFree, tell: outer?.tell ?? read?.tell };
  return (
    <Outer.Provider value={inside}>
      <Text {...props} style={[style, drawn, isTall ? { letterSpacing: 0, fontFamily: mmFont } : { fontFamily }]}>
        {Children.map(children, (child) =>
          isTall && isWords(child)
            ? splitMyanmar(String(child)).map(({ text, myanmar }, i) =>
                myanmar ? text : <Text key={i} style={{ fontFamily }}>{text}</Text>)
            : child)}
        {isTall && !outer && roomAtEnd(words)}
      </Text>
    </Outer.Provider>
  );
}

export type MmTextInputProps = Fonts & TextInputProps & { ref?: ComponentPropsWithRef<typeof OwnTextInput>["ref"] };

/** A field takes one font for all it holds. Its line never changes: on Android it can shut to nothing when that happens. */
export function MmTextInput({ font, mmFont, line = LINE, style, onChangeText, ...props }: MmTextInputProps) {
  const [typed, setTyped] = useState<string>();
  // One that holds texts of its own takes no value beside them.
  const value = props.children ? undefined : (props.value ?? typed ?? props.defaultValue);
  const { fontFamily = font, fontSize = 14, ...given } = StyleSheet.flatten(style) ?? {};
  // shortcut: 0.8 was found by trying up to twice the size, the most Android offers. Measure again if it offers more.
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
