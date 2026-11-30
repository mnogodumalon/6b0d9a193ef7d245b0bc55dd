/**
 * usePortraetErstellenFlow — the plumbing of the flow « Aufenthaltsporträt erstellen », generated from the plan.
 *
 * Changes `aufenthalte`: the record to change is picked (`flow.pick('aufenthalte')`), the form is prefilled with its values; asks `portraet_titel`, `portraet_foto`, `geschichten`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = usePortraetErstellenFlow({
 *     steps: { aufenthalte: 1, portraet_titel: 2, portraet_foto: 2, geschichten: 2 },
 *     items: { aufenthalte: r => ({ id: r.id, title: fieldText(r, 'portraet_titel') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     // the record this flow changes: <EntitySelectStep {...flow.picks.aufenthalte.select} {...flow.pick('aufenthalte')} />
 *     <Bound form={flow.forms.aufenthalte} name="portraet_titel" />
 *     <Bound form={flow.forms.aufenthalte} name="portraet_foto" />
 *     <Bound form={flow.forms.aufenthalte} name="geschichten" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { requestWizardStep } from '@/lib/journey/useStepForm';
import { reportReadFailure } from '@/lib/journey/readFailures';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type PortraetErstellenFieldKey = 'aufenthalte' | 'geschichten' | 'portraet_foto' | 'portraet_titel';

export interface PortraetErstellenForms {
  aufenthalte: StepForm<'aufenthalte'>;
}

// Alias so the option generics stay readable.
type Key = PortraetErstellenFieldKey;

export interface PortraetErstellenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    aufenthalte?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    aufenthalte?: (record: JourneyRecord) => boolean;
  };
}

const DEFAULT_STEPS: Record<string, number> = {"aufenthalte": 1, "geschichten": 2, "portraet_foto": 2, "portraet_titel": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const PORTRAETERSTELLEN_REVIEW_STEP = 3;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}
// The picked record as `?record=<id>` in the address — a reload or a shared
// address opens the flow on the same record (J-8). replaceState: no navigation.
function mirrorRecordParam(id: string | null): void {
  try {
    const [base, query = ''] = window.location.hash.split('?');
    const q = new URLSearchParams(query);
    if (id) q.set('record', id); else q.delete('record');
    const qs = q.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${base}${qs ? `?${qs}` : ''}`);
  } catch {
    /* ignore */
  }
}

export function usePortraetErstellenFlow(options: PortraetErstellenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const [aufenthalteTargetId, setAufenthalteTargetId] = useState<string | null>(null);
  const aufenthalte = useStepForm('aufenthalte', {
    fields: ["portraet_titel", "portraet_foto", "geschichten"],
    steps: only(steps, ["portraet_titel", "portraet_foto", "geschichten"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["portraet_titel", "portraet_foto", "geschichten"]),
    messages: only(options.messages as Record<string, string> | undefined, ["portraet_titel", "portraet_foto", "geschichten"]),
  });
  const forms: PortraetErstellenForms = { aufenthalte };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [aufenthalte];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    aufenthalte: useRecordSearch(servicePort, 'aufenthalte', withPickPolicy('aufenthalte', {
      searchFields: ["portraet_titel"] as never,
      where: options.where?.aufenthalte,
      toItem: options.items?.aufenthalte as never,
      includeTaken: true,
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:portraet-erstellen:read:${entity}`);
  const picks = {
    aufenthalte: { ...searches.aufenthalte, select: { ...searches.aufenthalte.select, create: false as boolean, hint: hintFor('aufenthalte', 'aufenthalte', {"conditions": [{"field": "status", "op": "in", "value": ["aktiv", "abgeschlossen"]}, {"field": "portraet_gesendet", "op": "ne", "value": "true"}], "mode": "all"} as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'aufenthalte', entity: 'aufenthalte', form: aufenthalte, label: nounOne('aufenthalte', entityLabel('aufenthalte')), primary: true,
      updates: () => aufenthalteTargetId ?? undefined,
      // the review names the record this step changes; "Ändern" leads back to its pick
      target: () => aufenthalteTargetId
        ? { key: 'target:aufenthalte', label: nounOne('aufenthalte', entityLabel('aufenthalte')), value: picks.aufenthalte.labelOf(aufenthalteTargetId) ?? aufenthalteTargetId, step: steps.aufenthalte }
        : undefined,    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'portraet-erstellen', onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('portraet_titel'); if (v !== null && isEmptyValue(aufenthalte.get('portraet_titel'))) (aufenthalte.set as (k: string, v: unknown) => void)('portraet_titel', coerce(aufenthalte, 'portraet_titel', v)); }
    { const v = linkedParams.get('portraet_foto'); if (v !== null && isEmptyValue(aufenthalte.get('portraet_foto'))) (aufenthalte.set as (k: string, v: unknown) => void)('portraet_foto', coerce(aufenthalte, 'portraet_foto', v)); }
    { const v = linkedParams.get('geschichten'); if (v !== null && isEmptyValue(aufenthalte.get('geschichten'))) (aufenthalte.set as (k: string, v: unknown) => void)('geschichten', coerce(aufenthalte, 'geschichten', v)); }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** The record(s) this flow CHANGES: picked through {...flow.picks.<entity>.select} {...flow.pick('<entity>')};
   *  picking prefills the form with the record's current values, and the plan step updates that record. */
  const targets = {
    aufenthalte: {
      selectedId: aufenthalteTargetId,
      onSelect: (id: string) => {
        setAufenthalteTargetId(id);
        const rec = picks.aufenthalte.recordOf(id);
        if (rec) aufenthalte.reset({ portraet_titel: fieldText(rec, "portraet_titel"), geschichten: fieldText(rec, "geschichten"), });
        // survives a reload: in the draft's side data, and as `?record=` in the address (J-8)
        writeJourneyExtra('portraet-erstellen', 'target:aufenthalte', id);
        mirrorRecordParam(id);
      },
      get record(): JourneyRecord | undefined { return aufenthalteTargetId ? picks.aufenthalte.recordOf(aufenthalteTargetId) : undefined; },
    },
  };
  // Opened for one record — `#/intents/portraet-erstellen?record=<id>`, the dashboard's
  // flowActionFor(): that record is the one to change. Loaded, taken into the
  // pick and selected — when this flow may change it at all (the pick's rule).
  // After a reload the pick comes back the same way: from the address, else
  // from the draft's side data (J-8).
  const [linkedId] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record')
    ?? readJourneyExtra<string>('portraet-erstellen', 'target:aufenthalte'));
  useEffect(() => {
    if (!linkedId) return;
    let on = true;
    void servicePort.get('aufenthalte', linkedId).then(rec => {
      if (!on || !rec) return;
      reportReadFailure('portraet-erstellen:linked', null);
      picks.aufenthalte.adopt(rec);
      targets.aufenthalte.onSelect(rec.id);
      // the link named the record — start after the steps that pick it, without the start screen
      const after = Math.max(...Object.keys(targets).map(k => steps[k] ?? 1)) + 1;
      if (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record') === linkedId) requestWizardStep(after);
    }).catch(() => { if (on) reportReadFailure('portraet-erstellen:linked', 'aufenthalte'); });
    return () => { on = false; reportReadFailure('portraet-erstellen:linked', null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, [linkedId]);
  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: PortraetErstellenFieldKey) => {
    if (field in targets) {
      const t = targets[field as keyof typeof targets];
      return { selectedId: t.selectedId, onSelect: t.onSelect };
    }
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: PortraetErstellenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    && Object.entries(targets).every(([k, t]) => steps[k] !== n || !!t.selectedId);
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); setAufenthalteTargetId(null); writeJourneyExtra('portraet-erstellen', 'target:aufenthalte', null); mirrorRecordParam(null); };

  return {
    slug: 'portraet-erstellen' as const,
    draftKey: 'portraet-erstellen' as const,    entity: 'aufenthalte' as const,
    form: aufenthalte,
    forms, formList, picks, submit, steps, targets,    reviewStep: PORTRAETERSTELLEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type PortraetErstellenFlow = ReturnType<typeof usePortraetErstellenFlow>;
