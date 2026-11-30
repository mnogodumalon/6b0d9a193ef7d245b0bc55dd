// Auto-generated. Per-entity form-enhancements config for "Hunde".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["hund_name", "besitzer", {"row": ["rasse", "geschlecht"], "cols": "2fr 1fr"}, {"row": ["geburtsdatum", "gewicht_kg"], "cols": "1fr 1fr"}, {"row": ["impfstatus", "kastriert"], "cols": "2fr 1fr"}, "chipnummer", "tierarzt", "futter_medikamente", "besonderheiten"],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
