import { useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import { tx } from '@/i18n';
import { useStepForm, useJourneySubmit, useOccupancy } from '@/lib/journey';
import { usePublicPage } from '@/lib/journey/usePublicPage';
import type { PublicJourneyPort } from '@/lib/journey/publicPort';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { Bound } from '@/components/blocks/Bound';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { LoadProblem } from '@/components/blocks/LoadProblem';

const SLUG = 'reservierungsanfrage';
const DRAFT_KEY = 'reservierungsanfrage';

function AnfrageWizard({ port }: { port: PublicJourneyPort }) {
  const [step, setStep] = useState(1);
  const occupancy = useOccupancy(port, 'aufenthalte');

  const anfrage = useStepForm('reservierungsanfragen', {
    fields: [
      'wunsch_von', 'wunsch_bis',
      'anfrage_vorname', 'anfrage_nachname', 'anfrage_email', 'anfrage_telefon',
      'anfrage_hund_name', 'anfrage_hund_rasse', 'nachricht',
    ],
    steps: {
      wunsch_von: 1, wunsch_bis: 1,
      anfrage_vorname: 2, anfrage_nachname: 2, anfrage_email: 2, anfrage_telefon: 2,
      anfrage_hund_name: 2, anfrage_hund_rasse: 2, nachricht: 2,
    },
    autoComplete: true,
  });

  const submit = useJourneySubmit(
    port,
    [{ key: 'anfrage', entity: 'reservierungsanfragen', form: anfrage, primary: true }],
    { draftKey: DRAFT_KEY },
  );

  if (submit.result) {
    return (
      <div data-journey-success="">
        <SuccessStep
          result={submit.result}
          forms={[anfrage]}
          submit={submit}
          title={tx('Anfrage gesendet')}
          whatHappensNext={tx('Wir prüfen deinen Wunschzeitraum und melden uns per E-Mail bei dir.')}
          restartLabel={tx('Weitere Anfrage stellen')}
        />
      </div>
    );
  }

  const steps = [
    { label: tx('Zeitraum'), description: tx('Wähle An- und Abreise — belegte Nächte sind gesperrt.') },
    { label: tx('Deine Daten'), description: tx('Wer bist du und welcher Hund kommt mit?') },
    { label: tx('Prüfen') },
  ];

  return (
    <IntentWizardShell
      steps={steps}
      currentStep={step}
      onStepChange={setStep}
      back={false}
      forms={[anfrage]}
      draftKey={DRAFT_KEY}
    >
      {step === 1 && (
        <div className="space-y-4">
          {occupancy.error && <LoadProblem onRetry={occupancy.reload} />}
          <AvailabilityRangePicker {...anfrage.range('wunsch_von', 'wunsch_bis', { blocked: occupancy.blocked })} />
          <StepNav
            hideBack
            onNext={() => anfrage.validate(['wunsch_von', 'wunsch_bis'])}
            nextStepLabel={tx('Deine Daten')}
          />
        </div>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <Bound form={anfrage} name="anfrage_vorname" />
          <Bound form={anfrage} name="anfrage_nachname" />
          <Bound form={anfrage} name="anfrage_email" />
          <Bound form={anfrage} name="anfrage_telefon" />
          <Bound form={anfrage} name="anfrage_hund_name" />
          <Bound form={anfrage} name="anfrage_hund_rasse" />
          <Bound form={anfrage} name="nachricht" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => anfrage.validate([
              'anfrage_vorname', 'anfrage_nachname', 'anfrage_email', 'anfrage_telefon',
              'anfrage_hund_name', 'anfrage_hund_rasse', 'nachricht',
            ])}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      )}
      {step === 3 && (
        <SummaryStep
          forms={[anfrage]}
          submit={submit}
          whatHappensNext={tx('Wir prüfen deinen Wunschzeitraum und melden uns per E-Mail bei dir.')}
        />
      )}
    </IntentWizardShell>
  );
}

export default function Reservierungsanfrage() {
  const pub = usePublicPage(SLUG);

  if (pub.status === 'loading') return <PublicShell loading />;
  if (pub.status !== 'ready' || !pub.port) return <PublicShell unavailable />;

  return (
    <PublicShell title={pub.title || tx('Reservierungsanfrage')} description={pub.description || undefined}>
      <AnfrageWizard port={pub.port} />
    </PublicShell>
  );
}
