/**
 * Aufenthaltsporträt erstellen — 5-Schritt-Wizard.
 * Steps: 1) Aufenthalt auswählen → 2) Titel eintragen → 3) Foto hochladen → 4) Kleine Geschichten schreiben → 5) Prüfen & speichern.
 * Reads: aufenthalte (hund, anreise, abreise, status, portraet_titel). Writes: aufenthalte (portraet_titel, portraet_foto, geschichten — Update).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldDate, fieldLookup, fieldText } from '@/lib/journey';
import { usePortraetErstellenFlow } from '@/lib/journey/flows/PortraetErstellen';
import { tx } from '@/i18n';

function shortDate(iso: string | null): string {
  if (!iso) return '?';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy');
  } catch {
    return iso;
  }
}

export default function PortraetErstellenPage() {
  const [step, setStep] = useState(1);
  const flow = usePortraetErstellenFlow({
    steps: { aufenthalte: 1, portraet_titel: 2, portraet_foto: 3, geschichten: 4 },
    items: {
      aufenthalte: (a, ctx) => ({
        id: a.id,
        title: ctx.ref('hund') ?? tx('Aufenthalt ohne Hund'),
        subtitle: tx`${shortDate(fieldDate(a, 'anreise'))} – ${shortDate(fieldDate(a, 'abreise'))}`,
        status: fieldLookup(a, 'status') ?? undefined,
      }),
    },
  });

  return (
    <IntentWizardShell
      title={tx('Aufenthaltsporträt erstellen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Titel, Foto und kleine Geschichten für die Besitzer festhalten.'),
        needs: [tx('Ein Foto des Hundes'), tx('Ein paar Erlebnisse aus dem Aufenthalt')],
      }}
    >
      <WizardStep label={tx('Aufenthalt')} description={tx('Für welchen Aufenthalt entsteht das Porträt?')}>
        <EntitySelectStep
          {...flow.picks.aufenthalte.select}
          {...flow.pick('aufenthalte')}
          searchPlaceholder={tx('Hund suchen …')}
        />
      </WizardStep>
      <WizardStep label={tx('Titel')} description={tx('Gib dem Porträt eine kurze, schöne Überschrift.')} needs={['aufenthalte']}>
        <div className="space-y-4">
          <Bound form={flow.forms.aufenthalte} name="portraet_titel" placeholder={tx('z. B. Max und der Sommer am See')} />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Foto')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Foto')} description={tx('Lade das schönste Foto vom Aufenthalt hoch.')} needs={['aufenthalte']}>
        <div className="space-y-4">
          <Bound form={flow.forms.aufenthalte} name="portraet_foto" />
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Geschichten')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Geschichten')} description={tx('Erzähl den Besitzern, was ihr Hund erlebt hat.')} needs={['aufenthalte']}>
        <div className="space-y-4">
          <Bound
            form={flow.forms.aufenthalte}
            name="geschichten"
            rows={8}
            placeholder={tx('Heute hat er zum ersten Mal …')}
          />
          <StepNav onBack={() => setStep(3)} onNext={() => flow.validateStep(4)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Das Porträt wird beim Aufenthalt gespeichert und kann danach an die Besitzer gesendet werden.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          title={fieldText(flow.submit.result.primary, 'portraet_titel') || tx('Porträt gespeichert')}
          next={[
            { label: tx('Porträt senden'), href: '#/intents/portraet-senden' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Als Nächstes kannst du das Porträt an die Besitzer senden.')}
        />
      )}
    </IntentWizardShell>
  );
}
