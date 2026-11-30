/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - besitzer: besitzer_vorname (Vorname), besitzer_nachname (Nachname), telefon (Telefon)
 *   - hunde: hund_name (Name des Hundes), besitzer (Besitzer)
 *   - aufenthalte: hund (Hund), anreise (Anreise), abreise (Abreise), status (Status)
 *   - reservierungsanfragen: anfrage_vorname (Vorname), anfrage_nachname (Nachname), anfrage_email (E-Mail), anfrage_hund_name (Name des Hundes), wunsch_von (Gewünschte Anreise), wunsch_bis (Gewünschte Abreise)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "besitzer": "besitzer_vorname" | "besitzer_nachname" | "email" | "telefon" | "strasse" | "hausnummer" | "plz" | "ort" | "notfallkontakt_name" | "notfallkontakt_telefon" | "bemerkungen";
  "hunde": "hund_name" | "besitzer" | "rasse" | "geschlecht" | "geburtsdatum" | "gewicht_kg" | "kastriert" | "chipnummer" | "impfstatus" | "tierarzt" | "futter_medikamente" | "besonderheiten";
  "aufenthalte": "hund" | "anreise" | "abreise" | "status" | "unterbringung" | "zusatzleistungen" | "preis" | "interne_notizen" | "portraet_titel" | "portraet_foto" | "geschichten" | "portraet_gesendet";
  "reservierungsanfragen": "anfrage_vorname" | "anfrage_nachname" | "anfrage_email" | "anfrage_telefon" | "anfrage_hund_name" | "anfrage_hund_rasse" | "wunsch_von" | "wunsch_bis" | "nachricht" | "bearbeitungsstatus" | "antwortnotiz";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  besitzer: { besitzer_vorname: "Bitte den Vornamen eingeben.", besitzer_nachname: "Bitte den Nachnamen eingeben.", telefon: "Bitte eine Telefonnummer eingeben." },
  hunde: { hund_name: "Bitte den Namen des Hundes eingeben.", besitzer: "Bitte einen Besitzer auswählen." },
  aufenthalte: { hund: "Bitte einen Hund auswählen.", anreise: "Bitte das Anreisedatum wählen.", abreise: "Bitte das Abreisedatum wählen.", status: "Bitte einen Status wählen." },
  reservierungsanfragen: { anfrage_vorname: "Bitte den Vornamen eingeben.", anfrage_nachname: "Bitte den Nachnamen eingeben.", anfrage_email: "Bitte eine E-Mail-Adresse eingeben.", anfrage_hund_name: "Bitte den Namen des Hundes eingeben.", wunsch_von: "Bitte die gewünschte Anreise wählen.", wunsch_bis: "Bitte die gewünschte Abreise wählen." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
