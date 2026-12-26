import { createContext } from "react";

import type { Fonts } from "./native.tsx";

type Taken = Fonts & {
  fontSize: number;
  lineHeight?: number;
  /** It has the line for Myanmar script. */
  tall?: boolean;
  /** It goes by its font's own line, for the bigger text in it. */
  isFree?: boolean;
};

/** What a text inside another text takes over from it. */
export const Outer = createContext<Taken | null>(null);
