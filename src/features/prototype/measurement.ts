import { answeredCount, type Application, type State } from "./model";

/** The fields the counters need; synthetic samples can provide just these. */
export type Measured = Pick<Application, "contribution" | "review" | "events" | "stage">;

/** Baseline share of invited candidates who continue after the first conversation (from the brief). */
export const BASELINE_CONTINUATION = 0.3;
/** Proposal, not validated: a review total at or above this predicts "idziemy dalej". Total range is 3-9. */
export const PREDICTS_CONTINUE_FROM = 7;

export type Outcome = "continued" | "stopped" | "open";

export function reviewTotal(a: Pick<Measured, "review">) {
  return a.review ? a.review.own + a.review.verification + a.review.honesty : null;
}
/** Outcome after the first conversation only; rejection before the conversation does not count. */
export function outcomeAfterConversation(a: Pick<Application, "events">): Outcome {
  const stages = a.events.map((e) => e.stage);
  if (!stages.includes("first_conversation_held")) return "open";
  if (stages.includes("continued") || stages.includes("hired")) return "continued";
  return stages.includes("rejected") ? "stopped" : "open";
}
const share = (part: number, whole: number) => (whole === 0 ? null : part / whole);

export type Measurement = {
  applications: number;
  withCard: number;
  withFullCard: number;
  coverage: number | null;
  reviewed: number;
  believed: { yes: number; partly: number; no: number };
  invited: number;
  resolvedInvited: number;
  continuedInvited: number;
  continuationRate: number | null;
  agreementSample: number;
  agreementMatches: number;
  agreement: number | null;
  /** Share of decided cases that stopped: what an "always no" guess would score as agreement. */
  agreementBaseline: number | null;
  highRated: { n: number; continued: number; rate: number | null };
  lowRated: { n: number; continued: number; rate: number | null };
};

/** Metrics for one employer's company, optionally narrowed to one job. Counts keep n visible. */
export function measure(state: State, companyId: string, jobId?: string): Measurement {
  return measureApplications(
    state.applications.filter((a) => a.companyId === companyId && (!jobId || a.jobId === jobId)),
  );
}
export function measureApplications(all: Measured[]): Measurement {
  const apps = all.filter((a) => a.stage !== "withdrawn");
  const withCard = apps.filter((a) => answeredCount(a.contribution) > 0);
  const reviewed = apps.filter((a) => a.review);
  const invited = apps.filter((a) => a.events.some((e) => e.stage === "interview_invited"));
  const resolved = invited.filter((a) => outcomeAfterConversation(a) !== "open");
  const continued = resolved.filter((a) => outcomeAfterConversation(a) === "continued");
  const sample = reviewed.filter((a) => outcomeAfterConversation(a) !== "open");
  const matches = sample.filter(
    (a) =>
      (reviewTotal(a) ?? 0) >= PREDICTS_CONTINUE_FROM ===
      (outcomeAfterConversation(a) === "continued"),
  );
  const group = (list: typeof sample) => {
    const continued = list.filter((a) => outcomeAfterConversation(a) === "continued").length;
    return { n: list.length, continued, rate: share(continued, list.length) };
  };
  const believed = { yes: 0, partly: 0, no: 0 };
  for (const a of reviewed) believed[a.review!.believed]++;
  return {
    applications: apps.length,
    withCard: withCard.length,
    withFullCard: apps.filter((a) => answeredCount(a.contribution) === 5).length,
    coverage: share(withCard.length, apps.length),
    reviewed: reviewed.length,
    believed,
    invited: invited.length,
    resolvedInvited: resolved.length,
    continuedInvited: continued.length,
    continuationRate: share(continued.length, resolved.length),
    agreementSample: sample.length,
    agreementMatches: matches.length,
    agreement: share(matches.length, sample.length),
    agreementBaseline: share(
      sample.filter((a) => outcomeAfterConversation(a) === "stopped").length,
      sample.length,
    ),
    highRated: group(sample.filter((a) => (reviewTotal(a) ?? 0) >= PREDICTS_CONTINUE_FROM)),
    lowRated: group(sample.filter((a) => (reviewTotal(a) ?? 0) < PREDICTS_CONTINUE_FROM)),
  };
}
