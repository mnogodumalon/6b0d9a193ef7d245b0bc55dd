/**
 * Aufenthalt planen — 4-Schritt-Wizard + Prüfen.
 * Steps: 1) Hund wählen → 2) Anreise/Abreise → 3) Unterbringung & Zusatzleistungen → 4) Preis & Notizen → Prüfen & anlegen.
 * Reads: hunde (Auswahl), aufenthalte (Belegung des Hundes). Writes: aufenthalte (status = geplant).
 * Composes: IntentWizardShell, EntitySelectStep, AvailabilityRangePicker, Bound, Field, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldLookup, fieldText, optionsOf, useOccupancy } from '@/lib/journey';
import { useAufenthaltPlanenFlow } from '@/lib/journey/flows/AufenthaltPlanen';
import { tx } from '@/i18n';

export default function AufenthaltPlanenPage() {
  const [step, setStep] = useState(1);
  const flow = useAufenthaltPlanenFlow({
    steps: { hund: 1, anreise: 2, abreise: 2, unterbringung: 3, zusatzleistungen: 3, preis: 4, interne_notizen: 4 },
    items: {
      hund: r => ({
        id: r.id,
        title: fieldText(r, 'hund_name'),
        subtitle: [fieldText(r, 'rasse'), fieldLookup(r, 'impfstatus')?.label].filter(Boolean).join(' · '),
      }),
    },
    where: { hund: r => fieldLookup(r, 'impfstatus')?.key !== 'nicht_geimpft' },
  });

  const form = flow.forms.aufenthalte;
  const hundId = (form.get('hund') as string | undefined) ?? null;
  const belegung = useOccupancy(flow.port, 'aufenthalte', { resource: hundId });

  const zusatzOptions = optionsOf('aufenthalte', 'zusatzleistungen');
  const zusatzValue = Array.isArray(form.get('zusatzleistungen')) ? (form.get('zusatzleistungen') as string[]) : [];
  const toggleZusatz = (key: string) => {
    const next = zusatzValue.includes(key) ? zusatzValue.filter(k => k !== key) : [...zusatzValue, key];
    form.set('zusatzleistungen', next);
  };

  return (
    <IntentWizardShell
      title={tx('Aufenthalt planen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Lege für einen Hund einen neuen Aufenthalt mit Zeitraum und Unterbringung an.'),
        needs: [tx('Name des Hundes'), tx('Anreise- und Abreisedatum')],
      }}
    >
      <WizardStep label={tx('Hund')} description={tx('Für welchen Hund planst du den Aufenthalt?')}>
        <EntitySelectStep
          {...flow.picks.hund.select}
          {...flow.pick('hund')}
          searchPlaceholder={tx('Name oder Rasse …')}
          emptyText={tx('Kein Hund mit ausreichendem Impfschutz gefunden.')}
        />
      </WizardStep>

      <WizardStep label={tx('Zeitraum')} description={tx('Anreise und Abreise wählen — belegte Nächte sind ausgegraut.')} needs={['hund']}>
        <div className="space-y-4">
          <Field form={form} name="anreise">
            <AvailabilityRangePicker {...form.range('anreise', 'abreise', { blocked: belegung.blocked })} />
          </Field>
          <StepNav onBack={() => setStep(1)} onNext={() => form.validate(['anreise', 'abreise'])} nextStepLabel={tx('Unterbringung')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Unterbringung')} description={tx('Wo schläft der Hund und was soll er zusätzlich bekommen?')}>
        <div className="space-y-5">
          <Bound form={form} name="unterbringung" />
          <Field form={form} name="zusatzleistungen">
            <div className="flex flex-wrap gap-2">
              {zusatzOptions.map(o => {
                const on = zusatzValue.includes(o.key);
                return (
                  <button
                    key={o.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleZusatz(o.key)}
                    className={`flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                      on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {on && <IconCheck size={16} className="shrink-0" />}
                    {o.label}
                  </button>
                );
              })}
            </div>
          </Field>
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Preis und Notizen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Preis & Notizen')} description={tx('Preis festlegen und interne Hinweise für das Team festhalten.')}>
        <div className="space-y-4">
          <Bound form={form} name="preis" hint={tx('In Euro, z. B. 240')} />
          <Bound form={form} name="interne_notizen" rows={4} />
          <StepNav onBack={() => setStep(3)} onNext={() => flow.validateStep(4)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Status'), value: tx('Geplant') }]}
            whatHappensNext={tx('Der Aufenthalt wird als „geplant“ angelegt und belegt den Zeitraum für diesen Hund.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          whatHappensNext={tx('Als Nächstes kannst du ein Porträt für die Besitzer vorbereiten.')}
          next={[
            { label: tx('Porträt erstellen'), href: '#/intents/portraet-erstellen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
