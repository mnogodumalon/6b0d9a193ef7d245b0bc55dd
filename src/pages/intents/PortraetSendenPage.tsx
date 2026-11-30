/**
 * Porträt senden — 3-Schritt-Wizard.
 * Steps: 1) Aufenthalt mit fertigem Porträt auswählen → 2) Porträt prüfen → 3) Als gesendet markieren (Prüfen & bestätigen).
 * Reads: aufenthalte (hund, portraet_titel, portraet_foto, geschichten, portraet_gesendet). Writes: aufenthalte.portraet_gesendet (update, fester Wert true).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldRef } from '@/lib/journey';
import { usePortraetSendenFlow } from '@/lib/journey/flows/PortraetSenden';
import { tx } from '@/i18n';

export default function PortraetSendenPage() {
  const [step, setStep] = useState(1);
  const flow = usePortraetSendenFlow({
    steps: { aufenthalte: 1 },
    items: {
      aufenthalte: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'portraet_titel') || ctx.ref('hund') || tx('Porträt ohne Titel'),
        subtitle: ctx.ref('hund'),
      }),
    },
    where: {
      aufenthalte: r => fieldText(r, 'portraet_titel') !== '' && r.fields.portraet_gesendet !== true,
    },
  });

  const pick = flow.pick('aufenthalte');
  const selectedId = pick.selectedId as string | undefined | null;
  const record = selectedId ? flow.picks.aufenthalte.recordOf(selectedId) : undefined;
  const foto = record && typeof record.fields.portraet_foto === 'string' ? (record.fields.portraet_foto as string) : '';
  const hundName = record ? flow.picks.aufenthalte.refLabel(record, 'hund') : undefined;

  return (
    <IntentWizardShell
      title={tx('Porträt senden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ein fertiges Porträt als an den Besitzer gesendet vermerken.'),
        needs: [tx('Ein Aufenthalt mit fertigem Porträt')],
      }}
    >
      <WizardStep label={tx('Aufenthalt')} description={tx('Wähle den Aufenthalt, dessen Porträt fertig ist.')}>
        <EntitySelectStep
          {...flow.picks.aufenthalte.select}
          {...pick}
          searchPlaceholder={tx('Titel des Porträts …')}
          emptyText={tx('Kein fertiges Porträt wartet auf den Versand. Erstelle zuerst ein Porträt.')}
        />
      </WizardStep>

      <WizardStep label={tx('Porträt prüfen')} description={tx('Schau dir das Porträt noch einmal an, bevor du es als gesendet vermerkst.')}>
        {record ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              {foto && (
                <img src={foto} alt={fieldText(record, 'portraet_titel')} className="max-h-80 w-full object-cover" />
              )}
              <div className="space-y-2 p-4">
                {hundName && <p className="text-sm text-muted-foreground">{hundName}</p>}
                <h3 className="text-lg font-semibold text-foreground">
                  {fieldText(record, 'portraet_titel') || tx('Ohne Titel')}
                </h3>
                {fieldText(record, 'geschichten') ? (
                  <p className="whitespace-pre-line text-sm text-foreground">{fieldText(record, 'geschichten')}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">{tx('Keine Geschichten hinterlegt.')}</p>
                )}
              </div>
            </div>
            <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Prüfen')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Als gesendet markieren')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            confirmLabel={tx('Als gesendet markieren')}
            items={[{ key: 'portraet_gesendet', label: tx('Porträt gesendet'), value: tx('Ja') }]}
            whatHappensNext={tx('Das Porträt gilt danach als an den Besitzer gesendet.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          facts={[{ label: tx('Porträt gesendet'), value: tx('Ja') }]}
          actions={{ copy: false, print: false }}
          next={[
            { label: tx('Weiteres Porträt senden'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Porträt erstellen'), href: '#/intents/portraet-erstellen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
