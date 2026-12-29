import type { LanguageCode } from "../types";
import { en, hi, hinglish, mr } from "./group1";
import { gu, bn, ta, te } from "./group2";
import { kn, ml, pa, or } from "./group3";
import type { TranslationStrings } from "./types";

export {
  LANGUAGES,
  DEFAULT_INCLUSIONS_EN,
  DEFAULT_REFUND_EN,
  formatTemplate,
  type LanguageOption,
  type TranslationStrings,
} from "./types";

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en,
  hi,
  hinglish,
  mr,
  gu,
  bn,
  ta,
  te,
  kn,
  ml,
  pa,
  or,
};

export function translateInclusion(item: string, t: TranslationStrings): string {
  const key = item.trim().toLowerCase();
  if (key.includes("mattress")) return t.incMattress;
  if (key.includes("blanket")) return t.incBlankets;
  if (key.includes("dome")) return t.incDomeTent;
  if (key.includes("waterproof")) return t.incWaterproofTent;
  if (key.includes("lantern") || key.includes("light")) return t.incLantern;
  if (key.includes("drinking")) return t.incDrinkingWater;
  if (key.includes("hot water")) return t.incHotWater;
  if (key.includes("toilet")) return t.incToiletNearby;
  return item;
}
