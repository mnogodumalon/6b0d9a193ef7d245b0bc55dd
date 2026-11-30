/**
 * Reservierungsanfrage bearbeiten — 5-Schritt-Wizard.
 * Steps: 1) Offene Anfrage wählen → 2) Anfrage prüfen & Antwortnotiz → 3) Bestätigen → 4) Hund & Zeitraum → 5) Prüfen & anlegen.
 * Reads: reservierungsanfragen, hunde, aufenthalte (Belegung). Writes: reservierungsanfragen (antwortnotiz, update), aufenthalte (create).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, AvailabilityRangePicker, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { fieldText, fieldDate, fieldLookup, useOccupancy } from '@/lib/journey';
import { useAnfrageBearbeitenFlow } from '@/lib/journey/flows/AnfrageBearbeiten';
import { formatDate } from '@/lib/formatters';
import { tx } from '@/i18n';

export default function AnfrageBearbeitenPage() {
  const [step, setStep] = useState(1);
  const flow = useAnfrageBearbeitenFlow({
    steps: { reservierungsanfragen: 1, antwortnotiz: 2, hund: 4, anreise: 4, abreise: 4 },
    items: {
      reservierungsanfragen: r => ({
        id: r.id,
        title: `${fieldText(r, 'anfrage_vorname')} ${fieldText(r, 'anfrage_nachname')}`.trim(),
        subtitle: tx`${fieldText(r, 'anfrage_hund_name')} · ${formatDate(fieldDate(r, 'wunsch_von') ?? '')} – ${formatDate(fieldDate(r, 'wunsch_bis') ?? '')}`,
      }),
      hund: r => ({
        id: r.id,
        title: fieldText(r, 'hund_name'),
        subtitle: fieldText(r, 'rasse'),
      }),
    },
    where: {
      reservierungsanfragen: r => {
        const s = fieldLookup(r, 'bearbeitungsstatus')?.key;
        return !s || s === 'neu' || s === 'in_pruefung';
      },
      hund: r => fieldLookup(r, 'impfstatus')?.key !== 'nicht_geimpft',
    },
  });

  const aufenthalt = flow.forms.aufenthalte;
  const hundId = (aufenthalt.get('hund') as string | null) ?? null;
  const belegung = useOccupancy(flow.port, 'aufenthalte', { resource: hundId });
  const anfrage = flow.targets.reservierungsanfragen.record;

  return (
    <IntentWizardShell
      title={tx('Reservierungsanfrage bearbeiten')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine neue Anfrage prüfen, bestätigen und den Aufenthalt anlegen.'),
        needs: [tx('Die offene Anfrage'), tx('Den Hund im System')],
      }}
    >
      <WizardStep label={tx('Anfrage')} description={tx('Welche offene Anfrage möchtest du bearbeiten?')}>
        <EntitySelectStep
          {...flow.picks.reservierungsanfragen.select}
          {...flow.pick('reservierungsanfragen')}
          searchPlaceholder={tx('Name oder Hund suchen …')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Prüfen')}
        heading={tx('Anfrage prüfen')}
        description={tx('Lies die Anfrage und halte deine Antwort intern fest.')}
        needs={['reservierungsanfragen']}
      >
        <div className="space-y-4">
          {anfrage && (
            <div className="rounded-2xl border border-border bg-card p-4 space-y-1 text-sm overflow-hidden">
              <p className="font-medium text-foreground">
                {`${fieldText(anfrage, 'anfrage_vorname')} ${fieldText(anfrage, 'anfrage_nachname')}`.trim()}
              </p>
              <p className="text-muted-foreground break-words">
                {fieldText(anfrage, 'anfrage_email')} {fieldText(anfrage, 'anfrage_telefon')}
              </p>
              <p className="text-foreground">
                {tx`Hund: ${fieldText(anfrage, 'anfrage_hund_name')} ${fieldText(anfrage, 'anfrage_hund_rasse')}`}
              </p>
              <p className="text-foreground">
                {tx`Wunschzeitraum: ${formatDate(fieldDate(anfrage, 'wunsch_von') ?? '')} – ${formatDate(fieldDate(anfrage, 'wunsch_bis') ?? '')}`}
              </p>
              {fieldText(anfrage, 'nachricht') && (
                <p className="text-muted-foreground whitespace-pre-wrap break-words">{fieldText(anfrage, 'nachricht')}</p>
              )}
            </div>
          )}
          <Bound form={flow.forms.reservierungsanfragen} name="antwortnotiz" rows={3} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Entscheiden')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Entscheiden')}
        heading={tx('Anfrage bestätigen')}
        description={tx('Bestätigen legt im nächsten Schritt den Aufenthalt an.')}
        needs={['reservierungsanfragen']}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-muted p-4 text-sm text-foreground">
            {tx('Mit „Bestätigen“ wählst du den Hund und legst den Aufenthalt mit Status „geplant“ an. Möchtest du die Anfrage nicht annehmen, geh zurück und schließe den Ablauf ohne Bestätigung — dann wird nichts angelegt.')}
          </div>
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => true}
            nextLabel={tx('Bestätigen')}
            nextStepLabel={tx('Hund & Zeitraum')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Aufenthalt')}
        heading={tx('Hund und Zeitraum')}
        description={tx('Wähle den Hund und prüfe An- und Abreise — belegte Nächte sind gesperrt.')}
        needs={['reservierungsanfragen']}
      >
        <div className="space-y-4">
          <EntitySelectStep
            {...flow.picks.hund.select}
            {...flow.pick('hund')}
            searchPlaceholder={tx('Hund suchen …')}
            emptyText={tx('Kein passender Hund gefunden. Prüfe den Impfstatus oder lege den Hund an.')}
          />
          {hundId && (
            <AvailabilityRangePicker {...aufenthalt.range('anreise', 'abreise', { blocked: belegung.blocked })} />
          )}
          <StepNav
            onBack={() => setStep(3)}
            onNext={() => flow.validateStep(4)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Anlegen')} heading={tx('Alles richtig?')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Status des Aufenthalts'), value: tx('Geplant') }]}
            whatHappensNext={tx('Die Antwortnotiz wird gespeichert und der Aufenthalt als „geplant“ angelegt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Aufenthalt planen'), href: '#/intents/aufenthalt-planen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
