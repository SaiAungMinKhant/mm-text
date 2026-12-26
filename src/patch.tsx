import { useContext } from "react";
import { Platform, TextInput } from "react-native";

import { type Fonts, MmText, MmTextInput, type MmTextInputProps, type MmTextProps } from "./native.tsx";
import { Outer } from "./outer.ts";

declare const require: (name: "react-native") => object;

/**
 * Makes every Text and TextInput of an app an MmText and an MmTextInput. Call it once, before anything else is imported.
 *
 * shortcut: it replaces what react-native exports, so a new version of React Native can break it, and it misses
 * Animated.Text and Button, which take Text from inside React Native. Use MmText there.
 */
export function patchText(fonts: Fonts) {
  // On the web, markMyanmar does this for the whole page.
  if (Platform.OS === "web") return;
  const PatchedText = (props: Partial<MmTextProps>) => {
    const { font, mmFont, line } = useContext(Outer) ?? fonts;
    return <MmText font={font} mmFont={mmFont} line={line} {...props} />;
  };
  const PatchedInput = (props: Partial<MmTextInputProps>) => <MmTextInput {...fonts} {...props} />;
  PatchedText.displayName = "Text";
  PatchedInput.displayName = "TextInput";
  PatchedInput.State = TextInput.State;
  Object.defineProperty(require("react-native"), "Text", { get: () => PatchedText });
  Object.defineProperty(require("react-native"), "TextInput", { get: () => PatchedInput });
}

declare module "react-native" {
  interface TextProps extends Partial<Fonts> {
    tall?: boolean;
  }
  interface TextInputProps extends Partial<Fonts> {}
}
