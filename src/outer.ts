import { createContext, Fragment } from "react";

import type { Fonts } from "./native.tsx";

type Taken = Fonts & {
  fontSize: number;
  lineHeight?: number;
  /** It has the line for Myanmar script. */
  tall?: boolean;
  /** It goes by its font's own line, for the bigger text in it. */
  isFree?: boolean;
  /** Tells the outermost text the size of one that a component drew in it. */
  tell?: (fontSize: number) => void;
};

/** What a text inside another text takes over from it. */
export const Outer = createContext<Taken | null>(null);

/** The parts of a text that draw the words they are given. Any other component may draw words of its own. */
export const plain = new Set<unknown>([Fragment]);
