import { describe, expect, it } from "vitest";
import { initialState, transition, stateSchema, scoreHidden, type State } from "./model";
const time = "2026-11-03T10:00:00.000Z";
function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}
function submitted() {
  const s = as(initialState(), "candidate-anna");
  return transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "Original notes",
      generated: "Generated copy",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    time,
    "application-anna",
  );
}
describe("coherent browser scenario", () => {
  it("requires approval and prevents duplicate applications", () => {
    const s = as(initialState(), "candidate-anna");
    const input = {
      type: "submit" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: false,
    };
    expect(() => transition(s, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submitted(), { ...input, consent: true }, time)).toThrow("już wysłana");
    expect(s.applications).toHaveLength(1);
  });
  it("preserves approved sources while profile and notes evolve", () => {
    const s = submitted();
    const app = s.applications.at(-1)!;
    const changed = transition(s, {
      type: "profile",
      value: {
        name: "Updated Name",
        headline: "Updated Headline",
        bio: "Changed",
        location: "Wrocław",
      },
    });
    expect(changed.applications.at(-1)).toEqual(app);
    expect(app.candidateName).toBe("Anna Kowalska");
    expect(app.sourceNotes).toBe("Original notes");
    expect(app.generatedAnswer).toBe("Generated copy");
  });
  it("supports employer review through conversation and continuation without skipping stages", () => {
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "continued", note: "" },
        time,
      ),
    ).toThrow();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      s = transition(
        s,
        { type: "stage", applicationId: "application-anna", stage, note: "Employer note" },
        time,
      );
    expect(s.applications.at(-1)?.stage).toBe("hired");
    expect(s.applications.at(-1)?.events).toHaveLength(6);
  });
  it("rejects another employer’s stage writes and another candidate’s withdrawal", () => {
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-marek"),
        { type: "withdraw", applicationId: "application-anna" },
        time,
      ),
    ).toThrow();
  });
  it("makes withdrawal terminal and keeps drafts and saved jobs person-specific", () => {
    let s = submitted();
    s = transition(s, { type: "withdraw", applicationId: "application-anna" }, time);
    expect(() =>
      transition(
        as(s, "employer-brightlabs"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(s, {
      type: "draft",
      jobId: s.jobs[1].id,
      notes: "Notes",
      generated: "Output",
      answer: "Edited",
    });
    s = transition(s, { type: "toggle_saved", jobId: s.jobs[1].id });
    expect(s.drafts[0].candidateId).toBe("candidate-anna");
    expect(s.saved[0].candidateId).toBe("candidate-anna");
  });
  it("validates broken references, duplicate submissions and invalid histories on import", () => {
    const s = submitted();
    s.applications.push({ ...s.applications.at(-1)!, id: "another-id" });
    expect(stateSchema.safeParse(s).success).toBe(false);
    const broken = submitted();
    broken.applications.at(-1)!.events.push({ stage: "hired", at: time, note: "" });
    broken.applications.at(-1)!.stage = "hired";
    expect(stateSchema.safeParse(broken).success).toBe(false);
    const unknown = initialState();
    unknown.jobs[0].companyId = "missing";
    expect(stateSchema.safeParse(unknown).success).toBe(false);
  });
  it("only publishes own-company jobs and keeps submitted job snapshots unchanged", () => {
    const state = as(submitted(), "employer-brightlabs");
    const updated = { ...state.jobs[0], title: "Updated public role" };
    const result = transition(state, { type: "publish", job: updated });
    expect(result.jobs[0].title).toBe("Updated public role");
    expect(result.applications.at(-1)?.jobTitle).toBe("AI Product Manager");
    expect(() =>
      transition(as(state, "employer-northstar"), { type: "publish", job: updated }),
    ).toThrow();
    expect(() =>
      transition(state, { type: "publish", job: { ...updated, salaryMin: 500, salaryMax: 1 } }),
    ).toThrow();
  });
});

describe("contribution card", () => {
  const card = {
    own: "Sam przygotowałem model danych, agent napisał testy.",
    decision: "Wybrałem prostszy podział, bo skracał wdrożenie o tydzień.",
    verification: "Porównywałem wyniki agenta z ręcznym przykładem po każdej zmianie.",
    mistake: "Pominąłem przypadek pustego pola, zauważyłem go w teście.",
    differently: "Zacząłbym od testów, zanim poproszę agenta o kod.",
  };
  function withCard(contribution: Record<string, string> = card) {
    const s = as(initialState(), "candidate-anna");
    return transition(
      s,
      {
        type: "submit",
        jobId: s.jobs[0].id,
        notes: "",
        generated: "",
        answer: "Approved application with sufficient context.",
        consent: true,
        contribution: contribution as typeof card,
      },
      time,
      "application-anna",
    );
  }
  const review = {
    type: "review" as const,
    applicationId: "application-anna",
    own: 3,
    verification: 2,
    honesty: 3,
    believed: "yes" as const,
  };
  it("stores a complete card and keeps the application valid without one", () => {
    expect(withCard().applications.at(-1)!.contribution).toEqual(card);
    expect(submitted().applications.at(-1)!.contribution).toBeUndefined();
    const empty = withCard({
      own: "",
      decision: "",
      verification: "",
      mistake: "",
      differently: "",
    });
    expect(empty.applications.at(-1)!.contribution).toBeUndefined();
  });
  it("rejects a too short answer but accepts empty ones", () => {
    expect(() => withCard({ ...card, mistake: "za krótko" })).toThrow();
    expect(withCard({ ...card, mistake: "" }).applications.at(-1)!.contribution!.mistake).toBe("");
  });
  it("hides the match score until the employer saves a review, once, before the invitation", () => {
    let s = as(withCard(), "employer-brightlabs");
    const a = () => s.applications.at(-1)!;
    expect(scoreHidden(a())).toBe(true);
    s = transition(s, review, time);
    expect(scoreHidden(a())).toBe(false);
    expect(a().review).toMatchObject({ own: 3, verification: 2, honesty: 3, believed: "yes" });
    expect(() => transition(s, review, time)).toThrow("już zapisana");
  });
  it("does not rate cards that do not exist, wrong scores or other roles", () => {
    expect(() => transition(as(submitted(), "employer-brightlabs"), review, time)).toThrow(
      "przykładu pracy",
    );
    const s = as(withCard(), "employer-brightlabs");
    expect(() => transition(s, { ...review, own: 4 }, time)).toThrow();
    expect(() => transition(as(withCard(), "candidate-anna"), review, time)).toThrow("pracodawcy");
  });
  it("locks the review after the employer invites the candidate", () => {
    let s = as(withCard(), "employer-brightlabs");
    s = transition(s, review, time);
    s = transition(
      s,
      { type: "stage", applicationId: "application-anna", stage: "interview_invited", note: "" },
      time,
    );
    expect(() => transition(s, review, time)).toThrow();
  });
  it("lets the employer invite straight from a submitted application", () => {
    let s = as(initialState(), "employer-brightlabs");
    s = transition(
      s,
      { type: "stage", applicationId: "application-example", stage: "interview_invited", note: "" },
      time,
    );
    expect(s.applications.find((a) => a.id === "application-example")?.stage).toBe(
      "interview_invited",
    );
  });
  it("blocks the invitation until a work example with answers is rated", () => {
    let s = as(withCard(), "employer-brightlabs");
    const invite = {
      type: "stage" as const,
      applicationId: "application-anna",
      stage: "interview_invited" as const,
      note: "",
    };
    expect(() => transition(s, invite, time)).toThrow("Najpierw oceń przykład");
    s = transition(s, review, time);
    s = transition(s, invite, time);
    expect(s.applications.find((a) => a.id === "application-anna")?.stage).toBe(
      "interview_invited",
    );
  });
  it("keeps the legacy draft shape when the card is empty and stores partial text otherwise", () => {
    const s = as(initialState(), "candidate-anna");
    const base = {
      type: "draft" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "x",
    };
    const empty = transition(s, {
      ...base,
      contribution: { ...Object.fromEntries(Object.keys(card).map((k) => [k, ""])) } as typeof card,
    });
    expect(empty.drafts.at(-1)!.contribution).toBeUndefined();
    const partial = transition(s, { ...base, contribution: { ...card, mistake: "krótki" } });
    expect(partial.drafts.at(-1)!.contribution!.mistake).toBe("krótki");
  });
  it("fixes a criterion at 1 when the candidate left that answer empty", () => {
    const s = as(withCard({ ...card, mistake: "" }), "employer-brightlabs");
    const out = transition(s, { ...review, honesty: 3 }, time);
    expect(out.applications.at(-1)!.review).toMatchObject({ own: 3, verification: 2, honesty: 1 });
  });
});
