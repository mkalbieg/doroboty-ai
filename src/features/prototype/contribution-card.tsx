import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_CONTRIBUTION_ANSWER_LENGTH,
  MIN_APPLICATION_ANSWER_LENGTH,
  answeredCount,
  believedLabels,
  contributionQuestions,
  reviewCriteria,
  reviewScoreLabels,
  type Application,
  type Contribution,
  type Review,
} from "./model";

export function contributionProblem(value: string) {
  const length = value.trim().length;
  if (length === 0) return "";
  if (length < MIN_APPLICATION_ANSWER_LENGTH)
    return `Odpowiedź ma ${length} znaków, minimum to ${MIN_APPLICATION_ANSWER_LENGTH}. Dopisz jeszcze ${MIN_APPLICATION_ANSWER_LENGTH - length} albo wyczyść pole.`;
  if (length > MAX_CONTRIBUTION_ANSWER_LENGTH)
    return `Odpowiedź ma ${length} znaków, limit to ${MAX_CONTRIBUTION_ANSWER_LENGTH}. Skróć ją o ${length - MAX_CONTRIBUTION_ANSWER_LENGTH}.`;
  return "";
}
export const firstContributionProblem = (card: Contribution) =>
  contributionQuestions.find(({ key }) => contributionProblem(card[key]));

/** Candidate side: five optional answers, each empty or 20-1200 characters. */
export function ContributionFields({
  value,
  onChange,
  disabled,
  attempted,
}: {
  value: Contribution;
  onChange: (next: Contribution) => void;
  disabled?: boolean;
  attempted: boolean;
}) {
  // Only valid answers count; a too short one is flagged, not credited.
  const count = contributionQuestions.filter(
    ({ key }) => value[key].trim() !== "" && !contributionProblem(value[key]),
  ).length;
  return (
    <section className="application-form-section contribution-form" aria-labelledby="card-title">
      <h3 id="card-title">
        Przykład pracy z AI <span className="contribution-optional">opcjonalny</span>
      </h3>
      <p className="application-help">
        Opisz na jednym realnym projekcie, co zrobiłeś(aś) sam(a). Pracodawca przeczyta to przy
        aplikacji, zanim zdecyduje o rozmowie. Puste pytanie zostanie oznaczone jako „brak
        odpowiedzi”. Każda odpowiedź: {MIN_APPLICATION_ANSWER_LENGTH}–
        {MAX_CONTRIBUTION_ANSWER_LENGTH} znaków. Możesz ją wpisać albo podyktować przez dyktowanie
        systemowe urządzenia.
      </p>
      <p className="contribution-count">Uzupełnione: {count} z 5</p>
      {contributionQuestions.map(({ key, label, hint }, index) => {
        const problem = contributionProblem(value[key]);
        const shown = attempted && problem;
        const id = `contribution-${key}`;
        return (
          <div className="contribution-question" key={key}>
            <label htmlFor={id}>
              <span className="contribution-number" aria-hidden="true">
                {index + 1}
              </span>
              {label}
            </label>
            <p className="application-help" id={`${id}-hint`}>
              {hint}
            </p>
            <Textarea
              id={id}
              disabled={disabled}
              value={value[key]}
              maxLength={3000}
              aria-invalid={shown ? true : undefined}
              aria-describedby={`${id}-hint ${id}-meta`}
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
            />
            <p
              id={`${id}-meta`}
              role={shown ? "alert" : undefined}
              className={shown ? "error-message" : "contribution-meta"}
            >
              {shown
                ? problem
                : `${value[key].trim().length === 0 ? "Puste" : "Wpisano"} · ${value[key].length} / ${MAX_CONTRIBUTION_ANSWER_LENGTH}`}
            </p>
          </div>
        );
      })}
    </section>
  );
}

/** Read-only card for both roles; empty answers are shown explicitly, never hidden. */
export function ContributionView({ card }: { card: Contribution | undefined }) {
  const count = answeredCount(card);
  if (!card || count === 0)
    return (
      <section aria-labelledby="card-view-title" className="contribution-view">
        <h3 id="card-view-title">Przykład pracy z AI</h3>
        <p className="contribution-empty">Kandydat nie dodał przykładu pracy z AI.</p>
      </section>
    );
  return (
    <section aria-labelledby="card-view-title" className="contribution-view">
      <h3 id="card-view-title">Przykład pracy z AI</h3>
      <p className="record-caption">
        Uzupełniono {count} z 5 pytań. Odpowiedzi pochodzą od kandydata i nie były weryfikowane
        przez portal.
      </p>
      <dl>
        {contributionQuestions.map(({ key, label }) => (
          <div key={key} className="contribution-answer">
            <dt>{label}</dt>
            <dd className={card[key] ? undefined : "contribution-missing"}>
              {card[key] || "brak odpowiedzi"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

type ReviewKey = (typeof reviewCriteria)[number]["key"];
const scores = [1, 2, 3] as const;
const believedOrder = ["yes", "partly", "no"] as const;

/** Employer side: three criteria on a 1-3 scale and one belief question, saved once. */
export function ReviewForm({
  application,
  onSave,
  canReview,
}: {
  application: Pick<Application, "review" | "contribution">;
  canReview: boolean;
  onSave: (value: {
    own: number;
    verification: number;
    honesty: number;
    believed: Review["believed"];
  }) => boolean;
}) {
  const uid = useId();
  const blank = (key: ReviewKey) =>
    (application.contribution?.[key === "honesty" ? "mistake" : key] ?? "").trim() === "";
  // A criterion without a candidate answer is fixed at 1: "no answer" is not "weak answer".
  const [values, setValues] = useState<Partial<Record<ReviewKey, number>>>(() =>
    Object.fromEntries(reviewCriteria.filter(({ key }) => blank(key)).map(({ key }) => [key, 1])),
  );
  const [believed, setBelieved] = useState<Review["believed"] | "">("");
  const [attempted, setAttempted] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);
  const savedRef = useRef<HTMLElement>(null);
  const justSaved = useRef(false);
  // The form unmounts on save, so move focus to the saved result instead of losing it.
  useLayoutEffect(() => {
    if (application.review && justSaved.current) {
      savedRef.current?.focus();
      justSaved.current = false;
    }
  }, [application.review]);
  if (answeredCount(application.contribution) === 0) return null;
  if (application.review) {
    const r = application.review;
    return (
      <section
        className="contribution-review"
        aria-labelledby={`${uid}-saved`}
        tabIndex={-1}
        ref={savedRef}
      >
        <h3 id={`${uid}-saved`}>Twoja ocena przykładu pracy z AI</h3>
        <ul className="contribution-review-list">
          {reviewCriteria.map(({ key, label }) => (
            <li key={key}>
              {label}: <strong>{r[key]} z 3</strong> ({reviewScoreLabels[r[key] as 1 | 2 | 3]})
            </li>
          ))}
          <li>
            Wierzę w opis kandydata: <strong>{believedLabels[r.believed]}</strong>
          </li>
        </ul>
        <p className="record-caption">
          Ocena jest zapisana i nie można jej zmienić. Dopiero teraz widoczny jest Match Score.
        </p>
      </section>
    );
  }
  if (!canReview)
    return (
      <section className="contribution-review">
        <h3>Ocena przykładu pracy z AI</h3>
        <p className="record-caption">Oceny nie zapisano przed zaproszeniem na rozmowę.</p>
      </section>
    );
  const firstOpen = reviewCriteria.findIndex(({ key }) => !blank(key));
  const missing = (key: string) => attempted && values[key as "own"] === undefined;
  const complete =
    values.own !== undefined &&
    values.verification !== undefined &&
    values.honesty !== undefined &&
    believed !== "";
  return (
    <section className="contribution-review" aria-labelledby={`${uid}-title`}>
      <h3 id={`${uid}-title`}>Oceń przykład pracy z AI przed decyzją</h3>
      <p className="record-caption" id={`${uid}-hint`}>
        Match Score jest ukryty do zapisania oceny. Skala: 1 – brak dowodu, 2 – częściowo, 3 –
        konkretnie. Ocenę można zapisać raz, przed zaproszeniem na rozmowę.
      </p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setAttempted(true);
          if (!complete) {
            firstRef.current?.focus();
            return;
          }
          justSaved.current = true;
          const saved = onSave({
            own: values.own!,
            verification: values.verification!,
            honesty: values.honesty!,
            believed: believed as Review["believed"],
          });
          if (!saved) justSaved.current = false;
        }}
      >
        {reviewCriteria.map(({ key, label, hint }, row) => (
          <fieldset key={key} className="contribution-scale" aria-describedby={`${uid}-${key}`}>
            <legend>{label}</legend>
            <p className="record-caption" id={`${uid}-${key}`}>
              {blank(key)
                ? "Kandydat nie odpowiedział na to pytanie, więc ocena to 1 (brak odpowiedzi)."
                : hint}
            </p>
            <div className="contribution-choices">
              {scores.map((score) => (
                <label key={score}>
                  <input
                    ref={score === 1 && row === firstOpen ? firstRef : undefined}
                    type="radio"
                    name={`${uid}-${key}`}
                    checked={values[key] === score}
                    disabled={blank(key)}
                    onChange={() => setValues({ ...values, [key]: score })}
                  />
                  <span>
                    {score} · {reviewScoreLabels[score]}
                  </span>
                </label>
              ))}
            </div>
            {missing(key) && (
              <p role="alert" className="error-message">
                Wybierz ocenę dla kryterium „{label}”.
              </p>
            )}
          </fieldset>
        ))}
        <fieldset className="contribution-scale">
          <legend>Czy wierzysz w opis kandydata?</legend>
          <div className="contribution-choices">
            {believedOrder.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name={`${uid}-believed`}
                  checked={believed === option}
                  onChange={() => setBelieved(option)}
                />
                <span>{believedLabels[option]}</span>
              </label>
            ))}
          </div>
          {attempted && believed === "" && (
            <p role="alert" className="error-message">
              Wybierz, czy wierzysz w opis kandydata.
            </p>
          )}
        </fieldset>
        <Button type="submit">Zapisz ocenę i pokaż Match Score</Button>
      </form>
    </section>
  );
}
