import en, { type Dict } from "./en";
import ru from "./ru";
import uz from "./uz";
import type { Locale } from "./config";

const dictionaries: Record<Locale, Dict> = { en, ru, uz };

export const getDictionary = (locale: Locale): Dict => dictionaries[locale];
export type { Dict };
