// Auto-generated. Per-entity form-enhancements config for "Reservierungsanfragen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["anfrage_vorname", "anfrage_nachname"]}, "anfrage_email", "anfrage_hund_name", {"row": ["wunsch_von", "wunsch_bis"]}, "bearbeitungsstatus", "anfrage_telefon", "anfrage_hund_rasse", "nachricht", "antwortnotiz"],
  defaults: {
    'wunsch_von': { kind: 'today' },
    'wunsch_bis': { kind: 'todayOffset', days: 3 },
  },
  computed: {
    '_anfrage_dauer_tage': { kind: 'dateDiff', from: 'wunsch_von', to: 'wunsch_bis', unit: 'days' },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
