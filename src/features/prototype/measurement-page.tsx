import { useState } from "react";
import { FormSelect } from "@/components/ui/form-select";
import { currentPerson } from "./model";
import {
  BASELINE_CONTINUATION,
  PREDICTS_CONTINUE_FROM,
  measure,
  measureApplications,
} from "./measurement";
import { sampleApplications } from "./measurement-sample";
import { Button } from "@/components/ui/button";
import { PageTitle } from "./shell";
import { usePrototype } from "./store";
import { Field } from "./workspace";

const percent = (value: number | null) =>
  value === null ? "brak danych" : `${Math.round(value * 100)}%`;

/** Below this many cases a percentage is anecdote, so the card says so next to the number. */
const MIN_SAMPLE = 10;

function Metric({
  title,
  value,
  of,
  note,
  n,
}: {
  title: string;
  value: string;
  of: string;
  note?: string;
  n: number;
}) {
  return (
    <article className="prototype-panel contribution-metric">
      <h2>{title}</h2>
      <p className="value">{value}</p>
      <p className="of">{of}</p>
      {n < MIN_SAMPLE && (
        <p className="record-caption">
          <strong>Mała próba (n = {n}).</strong> Poniżej {MIN_SAMPLE} przypadków to nie jest wynik.
        </p>
      )}
      {note && <p className="record-caption">{note}</p>}
    </article>
  );
}

/** Employer view of the four experiment measures. Small n is shown, never hidden. */
export function MeasurementPage() {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const jobs = state.jobs.filter((job) => job.companyId === person.companyId);
  const [jobId, setJobId] = useState("all");
  const [sample, setSample] = useState(false);
  const m = sample
    ? measureApplications(sampleApplications())
    : measure(state, person.companyId!, jobId === "all" ? undefined : jobId);
  const delta =
    m.continuationRate === null
      ? ""
      : ` Baza: ${percent(BASELINE_CONTINUATION)}, różnica ${Math.round((m.continuationRate - BASELINE_CONTINUATION) * 100)} p.p.`;
  return (
    <>
      <PageTitle>Pomiar przykładów pracy z AI</PageTitle>
      <p className="record-caption" style={{ maxWidth: 720 }}>
        Hipoteza: z przykładem pracy z AI pracodawca częściej zaprasza osoby, które po rozmowie
        dostają „idziemy dalej”. To są liczniki z tego przeglądarkowego scenariusza, a nie wynik
        badania. Przy kilku aplikacjach nie wolno wyciągać wniosków.
      </p>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          alignItems: "center",
          margin: "16px 0 0",
        }}
      >
        <Button
          type="button"
          variant="outline"
          aria-pressed={sample}
          onClick={() => setSample(!sample)}
        >
          {sample ? "Wróć do moich danych" : "Pokaż przykładowe dane"}
        </Button>
      </div>
      {sample && (
        <p role="status" className="prototype-panel" style={{ marginTop: 16 }}>
          <strong>Dane syntetyczne.</strong> 24 wymyślone zgłoszenia pokazują układ strony. Nie są
          zapisane w scenariuszu, nie trafiają do eksportu i nie są wynikiem żadnego badania. Filtr
          roli jest wyłączony.
        </p>
      )}
      <div style={{ maxWidth: 360, margin: "20px 0" }}>
        <Field label="Rola">
          <FormSelect
            ariaLabel="Rola"
            disabled={sample}
            value={jobId}
            onValueChange={setJobId}
            options={[
              { value: "all", label: "Wszystkie role" },
              ...jobs.map((job) => ({ value: job.id, label: job.title })),
            ]}
          />
        </Field>
      </div>
      <div className="contribution-metrics" aria-live="polite">
        <Metric
          title="Zgłoszenia z odpowiedziami"
          value={percent(m.coverage)}
          n={m.applications}
          of={`${m.withCard} z ${m.applications} zgłoszeń, w tym ${m.withFullCard} z 5 odpowiedziami`}
        />
        <Metric
          title="Czy wysoka ocena przykładu przewiduje „idziemy dalej”"
          value={
            m.highRated.rate === null || m.lowRated.rate === null
              ? "brak danych"
              : `${percent(m.highRated.rate)} vs ${percent(m.lowRated.rate)}`
          }
          n={m.agreementSample}
          of={`Ocena ≥ ${PREDICTS_CONTINUE_FROM}: ${m.highRated.continued} z ${m.highRated.n}. Ocena poniżej: ${m.lowRated.continued} z ${m.lowRated.n}. Tylko zaproszeni po pierwszej rozmowie.`}
          note={`Jeśli obie liczby są podobne, przykład pracy z AI niczego nie przewiduje. Próg ${PREDICTS_CONTINUE_FROM} z 9 to propozycja. Zgodność z decyzją: ${percent(m.agreement)} (${m.agreementMatches} z ${m.agreementSample}), ale samo „zawsze nie” dałoby ${percent(m.agreementBaseline)}, więc ta liczba nie jest dowodem.`}
        />
        <Metric
          title="„Idziemy dalej” wśród zaproszonych"
          value={percent(m.continuationRate)}
          n={m.resolvedInvited}
          of={`${m.continuedInvited} z ${m.resolvedInvited} zaproszonych po pierwszej rozmowie (zaproszono ${m.invited})`}
          note={`Do porównania z wcześniejszymi rekrutacjami tej roli.${delta}`}
        />
        <Metric
          title="Czy pracodawca uwierzył w opis"
          value={m.reviewed === 0 ? "brak danych" : `${m.believed.yes} tak`}
          n={m.reviewed}
          of={`${m.believed.partly} częściowo, ${m.believed.no} nie, z ${m.reviewed} ocenionych przykładów`}
        />
      </div>
    </>
  );
}
