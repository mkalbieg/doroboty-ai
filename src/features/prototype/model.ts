import { z } from "zod";
import marketplace from "./data/marketplace.json" with { type: "json" };
import people from "./data/people.json" with { type: "json" };
import type { JobWithCompany } from "@/features/jobs/types";

const id = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
const shortText = z.string().trim().min(1).max(200);
const text = z.string().trim().max(12000);
export const MIN_APPLICATION_ANSWER_LENGTH = 20;
export const MAX_CONTRIBUTION_ANSWER_LENGTH = 1200;
export const contributionQuestions = [
  {
    key: "own",
    label: "Co zrobiłeś(aś) Ty, a co zrobił agent?",
    hint: "Opisz podział pracy na jednym konkretnym przykładzie.",
  },
  {
    key: "decision",
    label: "Jaką decyzję podjąłeś(aś) i dlaczego?",
    hint: "Wybierz decyzję, która zmieniła wynik, i napisz, co ją uzasadniało.",
  },
  {
    key: "verification",
    label: "Jak sprawdzałeś(aś) pracę agenta?",
    hint: "Co dokładnie porównywałeś(aś), jak często i z czym.",
  },
  {
    key: "mistake",
    label: "Jaki błąd popełniłeś(aś) i jak go zauważyłeś(aś)?",
    hint: "Własny błąd, nie błąd agenta. Napisz, co go ujawniło.",
  },
  {
    key: "differently",
    label: "Co zrobiłbyś(abyś) teraz inaczej?",
    hint: "Jedna konkretna zmiana w sposobie pracy.",
  },
] as const;
export type ContributionKey = (typeof contributionQuestions)[number]["key"];
const contributionAnswer = z.string().trim().max(MAX_CONTRIBUTION_ANSWER_LENGTH);
const submittedContributionAnswer = contributionAnswer.refine(
  (value) => value === "" || value.length >= MIN_APPLICATION_ANSWER_LENGTH,
  { message: "Odpowiedź jest za krótka." },
);
const contributionFields = {
  own: contributionAnswer,
  decision: contributionAnswer,
  verification: contributionAnswer,
  mistake: contributionAnswer,
  differently: contributionAnswer,
};
/** Draft cards may hold partial text; a submitted card has empty or complete answers. */
export const contributionDraftSchema = z.object(contributionFields);
export const contributionSchema = z.object({
  own: submittedContributionAnswer,
  decision: submittedContributionAnswer,
  verification: submittedContributionAnswer,
  mistake: submittedContributionAnswer,
  differently: submittedContributionAnswer,
});
export type Contribution = z.infer<typeof contributionSchema>;
export const emptyContribution = (): Contribution => ({
  own: "",
  decision: "",
  verification: "",
  mistake: "",
  differently: "",
});
export function answeredCount(card: Contribution | undefined) {
  return card ? contributionQuestions.filter(({ key }) => card[key].trim() !== "").length : 0;
}
const score13 = z.number().int().min(1).max(3);
export const reviewCriteria = [
  { key: "own", label: "Wkład własny", hint: "Czy widać, co zrobił(a) kandydat(ka), a co agent." },
  {
    key: "verification",
    label: "Weryfikacja",
    hint: "Czy kandydat(ka) sprawdzał(a) pracę agenta.",
  },
  { key: "honesty", label: "Uczciwość o błędzie", hint: "Czy błąd jest konkretny i własny." },
] as const;
export const reviewScoreLabels = { 1: "brak dowodu", 2: "częściowo", 3: "konkretnie" } as const;
export const believedLabels = { yes: "tak", partly: "częściowo", no: "nie" } as const;
/** Employer judgement saved before inviting; the match score stays hidden until it exists. */
export const reviewSchema = z.object({
  own: score13,
  verification: score13,
  honesty: score13,
  believed: z.enum(["yes", "partly", "no"]),
  at: z.iso.datetime(),
});
export type Review = z.infer<typeof reviewSchema>;
const companySchema = z.object({
  id,
  slug: id,
  name: shortText,
  summary: text,
  description: text,
  websiteUrl: z.string().max(500),
  location: shortText,
  sizeLabel: shortText,
  logoUrl: z
    .string()
    .regex(/^\/(?!\/)/)
    .optional(),
});
export const jobSchema = z
  .object({
    id,
    slug: id,
    companyId: id,
    title: shortText,
    summary: text.min(10),
    description: text.min(30),
    category: z.enum(["build", "apply", "lead"]),
    function: z.enum(["product", "engineering", "data", "design", "marketing", "operations"]),
    remoteStatus: z.enum(["onsite", "hybrid", "remote"]),
    locations: z.array(shortText).min(1).max(10),
    coordinates: z
      .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
      .optional(),
    seniority: z.enum(["junior", "mid", "senior", "lead"]),
    contract: z.enum(["employment", "b2b", "mandate"]),
    salaryMin: z.number().nonnegative().optional(),
    salaryMax: z.number().nonnegative().optional(),
    salaryCurrency: z.enum(["PLN", "EUR"]).optional(),
    salaryPeriod: z.enum(["month", "year"]).optional(),
    salaryKind: z.enum(["gross", "net"]).optional(),
    publicationStatus: z.enum(["draft", "review", "published", "hidden", "expired", "archived"]),
    publishedAt: z.iso.datetime(),
    expiryAt: z.iso.datetime(),
    verificationStatus: z.enum(["unverified", "editorial", "employer_verified"]),
    sourceBrief: text.optional(),
    generatedDescription: text.optional(),
  })
  .refine(
    (job) =>
      job.salaryMin === undefined || job.salaryMax === undefined || job.salaryMin <= job.salaryMax,
    { path: ["salaryMax"], message: "Salary maximum must not be below minimum" },
  );
export const profileSchema = z.object({
  name: shortText,
  headline: shortText,
  bio: text,
  location: shortText,
});
const personSchema = profileSchema.extend({
  id,
  role: z.enum(["candidate", "employer", "operator"]),
  companyId: id.optional(),
  cv: text,
  exampleScore: z.number().int().min(0).max(100),
  exampleSummary: text,
});
export const stages = [
  "submitted",
  "reviewed",
  "interview_invited",
  "first_conversation_held",
  "continued",
  "rejected",
  "withdrawn",
  "hired",
] as const;
export type Stage = (typeof stages)[number];
export const stageLabels: Record<Stage, string> = {
  submitted: "Aplikacja wysłana",
  reviewed: "W przeglądzie",
  interview_invited: "Zaproszenie na rozmowę",
  first_conversation_held: "Pierwsza rozmowa odbyta",
  continued: "Kolejny etap",
  rejected: "Proces zakończony",
  withdrawn: "Wycofana",
  hired: "Zatrudnienie",
};
export const nextStages: Record<Stage, Stage[]> = {
  submitted: ["reviewed", "interview_invited", "rejected"],
  reviewed: ["interview_invited", "rejected"],
  interview_invited: ["first_conversation_held", "rejected"],
  first_conversation_held: ["continued", "rejected"],
  continued: ["hired", "rejected"],
  rejected: [],
  withdrawn: [],
  hired: [],
};
const applicationSchema = z.object({
  id,
  candidateId: id,
  jobId: id,
  companyId: id,
  jobTitle: shortText,
  candidateName: shortText,
  cv: text.min(20),
  answer: text.min(MIN_APPLICATION_ANSWER_LENGTH),
  sourceNotes: text,
  generatedAnswer: text,
  score: z.number().int().min(0).max(100),
  summary: text,
  contribution: contributionSchema.optional(),
  review: reviewSchema.optional(),
  stage: z.enum(stages),
  events: z
    .array(z.object({ stage: z.enum(stages), at: z.iso.datetime(), note: text }))
    .min(1)
    .max(30),
});
const draftSchema = z.object({
  candidateId: id,
  jobId: id,
  notes: text,
  generated: text,
  answer: text,
  contribution: contributionDraftSchema.optional(),
});
export const stateSchema = z
  .object({
    version: z.literal(1),
    activePersonId: id.nullable(),
    companies: z.array(companySchema).min(1).max(200),
    jobs: z.array(jobSchema).min(1).max(1000),
    people: z.array(personSchema).min(1).max(100),
    applications: z.array(applicationSchema).max(2000),
    saved: z.array(z.object({ candidateId: id, jobId: id })).max(5000),
    drafts: z.array(draftSchema).max(1000),
  })
  .superRefine((s, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });
    for (const list of [s.companies, s.jobs, s.people, s.applications]) {
      if (new Set(list.map((x) => x.id)).size !== list.length) problem("Duplicate identifiers");
    }
    if (
      new Set(s.jobs.map((x) => x.slug)).size !== s.jobs.length ||
      new Set(s.companies.map((x) => x.slug)).size !== s.companies.length
    )
      problem("Duplicate slugs");
    const companyIds = new Set(s.companies.map((x) => x.id));
    const jobs = new Map(s.jobs.map((x) => [x.id, x]));
    const candidates = new Set(s.people.filter((x) => x.role === "candidate").map((x) => x.id));
    if (s.activePersonId !== null && !s.people.some((x) => x.id === s.activePersonId))
      problem("Unknown active person");
    for (const p of s.people)
      if (p.role === "employer" && (!p.companyId || !companyIds.has(p.companyId)))
        problem("Unknown employer company");
    for (const j of s.jobs) if (!companyIds.has(j.companyId)) problem("Unknown job company");
    const keys = new Set<string>();
    for (const a of s.applications) {
      const key = `${a.candidateId}:${a.jobId}`;
      if (
        !candidates.has(a.candidateId) ||
        jobs.get(a.jobId)?.companyId !== a.companyId ||
        keys.has(key)
      )
        problem("Invalid application reference");
      keys.add(key);
      if (a.events[0]?.stage !== "submitted" || a.events.at(-1)?.stage !== a.stage)
        problem("Invalid application history");
      for (let i = 1; i < a.events.length; i++) {
        const before = a.events[i - 1];
        const after = a.events[i];
        if (!(
          nextStages[before.stage].includes(after.stage) ||
          (after.stage === "withdrawn" &&
            !["hired", "rejected", "withdrawn"].includes(before.stage))
        ))
          problem("Invalid stage transition");
        if (after.at < before.at) problem("Invalid event order");
      }
    }
    for (const list of [s.saved, s.drafts]) {
      const pairs = new Set<string>();
      for (const item of list) {
        const key = `${item.candidateId}:${item.jobId}`;
        if (!candidates.has(item.candidateId) || !jobs.has(item.jobId) || pairs.has(key))
          problem("Invalid candidate/job reference");
        pairs.add(key);
      }
    }
  });
export type State = z.infer<typeof stateSchema>;
export type Person = State["people"][number];
export type Application = State["applications"][number];
export type Action =
  | { type: "select_person"; id: string | null }
  | { type: "profile"; value: z.infer<typeof profileSchema> }
  | { type: "toggle_saved"; jobId: string }
  | {
      type: "draft";
      jobId: string;
      notes: string;
      generated: string;
      answer: string;
      contribution?: z.input<typeof contributionDraftSchema>;
    }
  | {
      type: "submit";
      jobId: string;
      notes: string;
      generated: string;
      answer: string;
      consent: boolean;
      contribution?: z.input<typeof contributionSchema>;
    }
  | {
      type: "review";
      applicationId: string;
      own: number;
      verification: number;
      honesty: number;
      believed: Review["believed"];
    }
  | { type: "stage"; applicationId: string; stage: Stage; note: string }
  | { type: "withdraw"; applicationId: string }
  | { type: "publish"; job: z.infer<typeof jobSchema> }
  | { type: "company"; name: string; description: string };

export function initialState(): State {
  const state = stateSchema.parse({
    version: 1,
    activePersonId: null,
    ...marketplace,
    people,
    applications: [],
    saved: [],
    drafts: [],
  });
  const bob = state.people.find((x) => x.id === "candidate-marek")!;
  const job = state.jobs[0];
  state.applications.push({
    id: "application-example",
    candidateId: bob.id,
    jobId: job.id,
    companyId: job.companyId,
    jobTitle: job.title,
    candidateName: bob.name,
    cv: bob.cv,
    answer:
      "Pracowałem nad automatyzacją obsługi zgłoszeń. Poprowadziłem badania z użytkownikami i wdrożenie, które skróciło czas odpowiedzi o 25%. Chętnie opowiem o decyzjach i ograniczeniach tego projektu.",
    sourceNotes: "",
    generatedAnswer: "",
    score: bob.exampleScore,
    summary: bob.exampleSummary,
    stage: "submitted",
    events: [{ stage: "submitted", at: "2026-11-02T09:00:00.000Z", note: "" }],
  });
  return stateSchema.parse(state);
}
const hasAnswers = (card: z.input<typeof contributionDraftSchema>) =>
  Object.values(card).some((value) => value.trim() !== "");
/** The review is a pre-decision judgement, so it is only open before an invitation. */
export const reviewable = (stage: Stage) => stage === "submitted" || stage === "reviewed";
/** Blind rule: with an unrated contribution card the employer does not see the match score. */
export const scoreHidden = (a: Pick<Application, "contribution" | "review">) =>
  answeredCount(a.contribution) > 0 && !a.review;
export function publishedJobs(state: State): JobWithCompany[] {
  return state.jobs
    .filter((x) => x.publicationStatus === "published")
    .map((job) => ({ ...job, company: state.companies.find((x) => x.id === job.companyId)! }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
export function currentPerson(state: State) {
  return state.people.find((x) => x.id === state.activePersonId);
}
export function transition(
  state: State,
  action: Action,
  now = new Date().toISOString(),
  newId: string = crypto.randomUUID(),
): State {
  const s = structuredClone(state);
  const person = currentPerson(s);
  const fail = (message: string): never => {
    throw new Error(message);
  };
  const candidate = () => {
    if (person?.role !== "candidate") return fail("Wybierz profil kandydata.");
    return person;
  };
  const employer = () => {
    if (person?.role !== "employer") return fail("Wybierz profil pracodawcy.");
    return person;
  };
  if (action.type === "select_person") {
    if (action.id !== null && !s.people.some((x) => x.id === action.id))
      fail("Nie znaleziono osoby.");
    s.activePersonId = action.id;
  } else if (action.type === "profile")
    Object.assign(candidate(), profileSchema.parse(action.value));
  else if (action.type === "toggle_saved") {
    const p = candidate();
    if (!s.jobs.some((x) => x.id === action.jobId)) fail("Nie znaleziono oferty.");
    const index = s.saved.findIndex((x) => x.candidateId === p.id && x.jobId === action.jobId);
    if (index >= 0) s.saved.splice(index, 1);
    else s.saved.push({ candidateId: p.id, jobId: action.jobId });
  } else if (action.type === "draft") {
    const p = candidate();
    const draft = draftSchema.parse({
      candidateId: p.id,
      jobId: action.jobId,
      notes: action.notes,
      generated: action.generated,
      answer: action.answer,
      // Keep the legacy draft shape unless the candidate actually wrote something in the card.
      contribution:
        action.contribution && hasAnswers(action.contribution) ? action.contribution : undefined,
    });
    s.drafts = s.drafts.filter((x) => !(x.candidateId === p.id && x.jobId === action.jobId));
    s.drafts.push(draft);
  } else if (action.type === "submit") {
    const p = candidate();
    const job = s.jobs.find((x) => x.id === action.jobId && x.publicationStatus === "published");
    if (!job) return fail("Oferta nie jest dostępna.");
    if (!action.consent) fail("Zatwierdź treść i zgodę na przesłanie aplikacji.");
    if (s.applications.some((x) => x.candidateId === p.id && x.jobId === job.id))
      fail("Aplikacja na tę ofertę została już wysłana.");
    s.applications.push(
      applicationSchema.parse({
        id: newId,
        candidateId: p.id,
        jobId: job.id,
        companyId: job.companyId,
        jobTitle: job.title,
        candidateName: p.name,
        cv: p.cv,
        answer: action.answer,
        sourceNotes: action.notes,
        generatedAnswer: action.generated,
        score: p.exampleScore,
        summary: p.exampleSummary,
        contribution:
          action.contribution && hasAnswers(action.contribution)
            ? contributionSchema.parse(action.contribution)
            : undefined,
        stage: "submitted",
        events: [{ stage: "submitted", at: now, note: "" }],
      }),
    );
    s.drafts = s.drafts.filter((x) => !(x.candidateId === p.id && x.jobId === job.id));
  } else if (action.type === "review") {
    const p = employer();
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application || application.companyId !== p.companyId)
      return fail("Nie znaleziono aplikacji.");
    if (!application.contribution || answeredCount(application.contribution) === 0)
      return fail("Ta aplikacja nie zawiera przykładu pracy z AI.");
    if (application.review) fail("Ocena przykładu pracy z AI została już zapisana.");
    if (!reviewable(application.stage)) fail("Ocenę zapisuje się przed zaproszeniem na rozmowę.");
    // A criterion without a candidate answer is always 1, so "no answer" never looks like "weak answer".
    const card = application.contribution;
    const scored = (value: number, answer: string) => (answer.trim() === "" ? 1 : value);
    application.review = reviewSchema.parse({
      own: scored(action.own, card.own),
      verification: scored(action.verification, card.verification),
      honesty: scored(action.honesty, card.mistake),
      believed: action.believed,
      at: now,
    });
  } else if (action.type === "stage" || action.type === "withdraw") {
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application) return fail("Nie znaleziono aplikacji.");
    const stage = action.type === "withdraw" ? "withdrawn" : action.stage;
    if (action.type === "withdraw") {
      const p = candidate();
      if (
        application.candidateId !== p.id ||
        ["hired", "rejected", "withdrawn"].includes(application.stage)
      )
        fail("Nie można wycofać tej aplikacji.");
    } else {
      const p = employer();
      if (application.companyId !== p.companyId || !nextStages[application.stage].includes(stage))
        fail("Ta zmiana etapu nie jest dostępna.");
      // The work example can only be rated before the invitation, so inviting first would
      // leave Match Score hidden with no way to rate. Rate, then invite.
      if (stage === "interview_invited" && scoreHidden(application))
        fail("Najpierw oceń przykład pracy z AI, potem zaproś na rozmowę.");
    }
    application.stage = stage;
    application.events.push({ stage, at: now, note: action.type === "stage" ? action.note : "" });
  } else if (action.type === "publish") {
    const p = employer();
    const job = jobSchema.parse(action.job);
    if (job.companyId !== p.companyId) fail("Wybierz ofertę własnej firmy.");
    const index = s.jobs.findIndex((x) => x.id === job.id);
    if (index >= 0) {
      if (s.jobs[index].companyId !== p.companyId) fail("Nie można zmienić tej oferty.");
      s.jobs[index] = job;
    } else s.jobs.unshift(job);
  } else if (action.type === "company") {
    const p = employer();
    Object.assign(
      s.companies.find((x) => x.id === p.companyId)!,
      { name: shortText.parse(action.name), description: text.parse(action.description) },
    );
  }
  return stateSchema.parse(s);
}
