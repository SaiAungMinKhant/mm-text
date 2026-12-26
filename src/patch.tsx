import { useContext } from "react";
import { Platform, TextInput } from "react-native";

import { type Fonts, MmText, MmTextInput, type MmTextInputProps, type MmTextProps, type Tall } from "./native.tsx";
import { Outer, plain } from "./outer.ts";

declare const require: (name: "react-native") => object;

/**
 * Makes every Text and TextInput of an app an MmText and an MmTextInput. Call it once, before anything else is imported.
 *
 * shortcut: misses Animated.Text and Button, use MmText there; look again at each new version of React Native.
 */
export function patchText(fonts: Fonts) {
  // On the web, markMyanmar does this for the whole page.
  if (Platform.OS === "web") return;
  const PatchedText = (props: Partial<MmTextProps>) => {
    const { font, mmFont, line } = useContext(Outer) ?? fonts;
    return <MmText font={font} mmFont={mmFont} line={line} {...props} />;
  };
  const PatchedInput = (props: Partial<MmTextInputProps>) => <MmTextInput {...fonts} {...props} />;
  plain.add(PatchedText);
  PatchedText.displayName = "Text";
  PatchedInput.displayName = "TextInput";
  PatchedInput.State = TextInput.State;
  Object.defineProperty(require("react-native"), "Text", { get: () => PatchedText });
  Object.defineProperty(require("react-native"), "TextInput", { get: () => PatchedInput });
}

declare module "react-native" {
  interface TextProps extends Partial<Fonts>, Tall {}
  interface TextInputProps extends Partial<Fonts> {}
}
