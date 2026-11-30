import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Besitzer {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    besitzer_vorname?: string;
    besitzer_nachname?: string;
    email?: string;
    telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    notfallkontakt_name?: string;
    notfallkontakt_telefon?: string;
    bemerkungen?: string;
  };
}

export interface Hunde {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    hund_name?: string;
    besitzer?: RecordUrl; // applookup -> URL zu 'Besitzer' Record
    rasse?: string;
    geschlecht?: LookupValue;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    gewicht_kg?: number;
    kastriert?: boolean;
    chipnummer?: string;
    impfstatus?: LookupValue;
    tierarzt?: string;
    futter_medikamente?: string;
    besonderheiten?: string;
  };
}

export interface Aufenthalte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    hund?: RecordUrl; // applookup -> URL zu 'Hunde' Record
    anreise?: string; // Format: YYYY-MM-DD oder ISO String
    abreise?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    unterbringung?: LookupValue;
    zusatzleistungen?: LookupValue[];
    preis?: number;
    interne_notizen?: string;
    portraet_titel?: string;
    portraet_foto?: string;
    geschichten?: string;
    portraet_gesendet?: boolean;
  };
}

export interface Reservierungsanfragen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    anfrage_vorname?: string;
    anfrage_nachname?: string;
    anfrage_email?: string;
    anfrage_telefon?: string;
    anfrage_hund_name?: string;
    anfrage_hund_rasse?: string;
    wunsch_von?: string; // Format: YYYY-MM-DD oder ISO String
    wunsch_bis?: string; // Format: YYYY-MM-DD oder ISO String
    nachricht?: string;
    bearbeitungsstatus?: LookupValue;
    antwortnotiz?: string;
  };
}

export const APP_IDS = {
  BESITZER: '6b0d99f9ba25084f6987f8a6',
  HUNDE: '6b0d99fed7b3dbf5a2019a1c',
  AUFENTHALTE: '6b0d99ff9726fd005215a8cd',
  RESERVIERUNGSANFRAGEN: '6b0d9a000d33617b041e28e1',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'hunde': {
    geschlecht: [{ key: "ruede", get label() { return lookupLabel('hunde', 'geschlecht', "ruede") ?? "Rüde"; } }, { key: "huendin", get label() { return lookupLabel('hunde', 'geschlecht', "huendin") ?? "Hündin"; } }],
    impfstatus: [{ key: "vollstaendig", get label() { return lookupLabel('hunde', 'impfstatus', "vollstaendig") ?? "Vollständig geimpft"; } }, { key: "teilweise", get label() { return lookupLabel('hunde', 'impfstatus', "teilweise") ?? "Teilweise geimpft"; } }, { key: "nicht_geimpft", get label() { return lookupLabel('hunde', 'impfstatus', "nicht_geimpft") ?? "Nicht geimpft"; } }],
  },
  'aufenthalte': {
    status: [{ key: "geplant", get label() { return lookupLabel('aufenthalte', 'status', "geplant") ?? "Geplant"; } }, { key: "aktiv", get label() { return lookupLabel('aufenthalte', 'status', "aktiv") ?? "Aktiv"; } }, { key: "abgeschlossen", get label() { return lookupLabel('aufenthalte', 'status', "abgeschlossen") ?? "Abgeschlossen"; } }, { key: "storniert", get label() { return lookupLabel('aufenthalte', 'status', "storniert") ?? "Storniert"; } }],
    unterbringung: [{ key: "einzelzimmer", get label() { return lookupLabel('aufenthalte', 'unterbringung', "einzelzimmer") ?? "Einzelzimmer"; } }, { key: "gruppenhaltung", get label() { return lookupLabel('aufenthalte', 'unterbringung', "gruppenhaltung") ?? "Gruppenhaltung"; } }, { key: "familienanschluss", get label() { return lookupLabel('aufenthalte', 'unterbringung', "familienanschluss") ?? "Familienanschluss"; } }],
    zusatzleistungen: [{ key: "hundebad", get label() { return lookupLabel('aufenthalte', 'zusatzleistungen', "hundebad") ?? "Hundebad"; } }, { key: "training", get label() { return lookupLabel('aufenthalte', 'zusatzleistungen', "training") ?? "Training"; } }, { key: "medikamentengabe", get label() { return lookupLabel('aufenthalte', 'zusatzleistungen', "medikamentengabe") ?? "Medikamentengabe"; } }, { key: "abholservice", get label() { return lookupLabel('aufenthalte', 'zusatzleistungen', "abholservice") ?? "Abholservice"; } }],
  },
  'reservierungsanfragen': {
    bearbeitungsstatus: [{ key: "neu", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "neu") ?? "Neu"; } }, { key: "in_pruefung", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "in_pruefung") ?? "In Prüfung"; } }, { key: "bestaetigt", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "bestaetigt") ?? "Bestätigt"; } }, { key: "abgelehnt", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "abgelehnt") ?? "Abgelehnt"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'besitzer': {
    'besitzer_vorname': 'string/text',
    'besitzer_nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'notfallkontakt_name': 'string/text',
    'notfallkontakt_telefon': 'string/tel',
    'bemerkungen': 'string/textarea',
  },
  'hunde': {
    'hund_name': 'string/text',
    'besitzer': 'applookup/select',
    'rasse': 'string/text',
    'geschlecht': 'lookup/radio',
    'geburtsdatum': 'date/date',
    'gewicht_kg': 'number',
    'kastriert': 'bool',
    'chipnummer': 'string/text',
    'impfstatus': 'lookup/select',
    'tierarzt': 'string/text',
    'futter_medikamente': 'string/textarea',
    'besonderheiten': 'string/textarea',
  },
  'aufenthalte': {
    'hund': 'applookup/select',
    'anreise': 'date/date',
    'abreise': 'date/date',
    'status': 'lookup/select',
    'unterbringung': 'lookup/select',
    'zusatzleistungen': 'multiplelookup/checkbox',
    'preis': 'number',
    'interne_notizen': 'string/textarea',
    'portraet_titel': 'string/text',
    'portraet_foto': 'file',
    'geschichten': 'string/textarea',
    'portraet_gesendet': 'bool',
  },
  'reservierungsanfragen': {
    'anfrage_vorname': 'string/text',
    'anfrage_nachname': 'string/text',
    'anfrage_email': 'string/email',
    'anfrage_telefon': 'string/tel',
    'anfrage_hund_name': 'string/text',
    'anfrage_hund_rasse': 'string/text',
    'wunsch_von': 'date/date',
    'wunsch_bis': 'date/date',
    'nachricht': 'string/textarea',
    'bearbeitungsstatus': 'lookup/select',
    'antwortnotiz': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateBesitzer = StripLookup<Besitzer['fields']>;
export type CreateHunde = StripLookup<Hunde['fields']>;
export type CreateAufenthalte = StripLookup<Aufenthalte['fields']>;
export type CreateReservierungsanfragen = StripLookup<Reservierungsanfragen['fields']>;