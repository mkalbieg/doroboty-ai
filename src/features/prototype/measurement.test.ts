import { describe, expect, it } from "vitest";
import { initialState, transition, type State } from "./model";
import { measure, outcomeAfterConversation, reviewTotal } from "./measurement";

const card = {
  own: "Sam przygotowałem model danych, agent napisał testy.",
  decision: "Wybrałem prostszy podział, bo skracał wdrożenie o tydzień.",
  verification: "Porównywałem wyniki agenta z ręcznym przykładem po każdej zmianie.",
  mistake: "Pominąłem przypadek pustego pola, zauważyłem go w teście.",
  differently: "Zacząłbym od testów, zanim poproszę agenta o kod.",
};
const t = (n: number) => `2026-11-0${n}T10:00:00.000Z`;
const pick = (s: State, id: string) => transition(s, { type: "select_person", id });

/** Anna applies with a card; an employer reviews, invites, holds the conversation and decides. */
function journey(
  s: State,
  candidate: string,
  appId: string,
  scores: [number, number, number],
  final: "continued" | "rejected",
) {
  s = pick(s, candidate);
  s = transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: true,
      contribution: card,
    },
    t(1),
    appId,
  );
  s = pick(s, "employer-brightlabs");
  s = transition(
    s,
    {
      type: "review",
      applicationId: appId,
      own: scores[0],
      verification: scores[1],
      honesty: scores[2],
      believed: "yes",
    },
    t(2),
  );
  for (const [stage, day] of [
    ["reviewed", 3],
    ["interview_invited", 4],
    ["first_conversation_held", 5],
    [final, 6],
  ] as const)
    s = transition(s, { type: "stage", applicationId: appId, stage, note: "" }, t(day));
  return s;
}
describe("measurement", () => {
  it("returns null shares instead of zero when there is no data", () => {
    const s = initialState();
    const m = measure(s, s.companies[0].id);
    expect(m.coverage === null || m.coverage === 0).toBe(true);
    expect(m.continuationRate).toBeNull();
    expect(m.agreement).toBeNull();
  });
  it("computes coverage, continuation among invited and agreement with the decision", () => {
    let s = initialState();
    const company = s.people.find((p) => p.id === "employer-brightlabs")!.companyId!;
    s = journey(s, "candidate-anna", "app-a", [3, 3, 2], "continued");
    const total = (id: string) => reviewTotal(s.applications.find((a) => a.id === id)!);
    expect(total("app-a")).toBe(8);
    const m = measure(s, company, s.jobs[0].id);
    expect(m.withCard).toBe(1);
    expect(m.reviewed).toBe(1);
    expect(m.invited).toBe(1);
    expect(m.continuationRate).toBe(1);
    expect(m.agreement).toBe(1);
    expect(m.agreementBaseline).toBe(0);
    expect(m.highRated).toEqual({ n: 1, continued: 1, rate: 1 });
    expect(m.lowRated).toEqual({ n: 0, continued: 0, rate: null });
    expect(m.believed.yes).toBe(1);
  });
  it("classifies outcomes only after the first conversation", () => {
    const events = (...stages: string[]) =>
      stages.map((stage) => ({ stage, at: t(1), note: "" })) as never;
    expect(outcomeAfterConversation({ events: events("submitted", "rejected") })).toBe("open");
    expect(
      outcomeAfterConversation({
        events: events("submitted", "reviewed", "interview_invited", "first_conversation_held"),
      }),
    ).toBe("open");
    expect(
      outcomeAfterConversation({
        events: events(
          "submitted",
          "reviewed",
          "interview_invited",
          "first_conversation_held",
          "rejected",
        ),
      }),
    ).toBe("stopped");
  });
});

describe("synthetic sample", () => {
  it("gives the demo page enough cases and shows why plain agreement is weak", async () => {
    const { sampleApplications } = await import("./measurement-sample");
    const { measureApplications } = await import("./measurement");
    const m = measureApplications(sampleApplications());
    expect(m.applications).toBe(24);
    expect(m.withCard).toBe(18);
    expect(m.resolvedInvited).toBe(10);
    expect(m.continuedInvited).toBe(4);
    expect(m.highRated).toEqual({ n: 6, continued: 3, rate: 0.5 });
    expect(m.lowRated).toEqual({ n: 4, continued: 1, rate: 0.25 });
    expect(m.agreement).toBe(0.6);
    expect(m.agreementBaseline).toBe(0.6);
  });
});
