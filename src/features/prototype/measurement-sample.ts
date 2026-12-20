import type { Contribution, Review, Stage } from "./model";
import type { Measured } from "./measurement";

/**
 * Synthetic applications that only demonstrate the measurement page. They are built in memory,
 * never stored, exported or mixed with the scenario, and they are not a result of any study.
 */
type Path = "new" | "reviewed" | "early_reject" | "invited" | "talked" | "stopped" | "continued";
const paths: Record<Path, Stage[]> = {
  new: ["submitted"],
  reviewed: ["submitted", "reviewed"],
  early_reject: ["submitted", "reviewed", "rejected"],
  invited: ["submitted", "reviewed", "interview_invited"],
  talked: ["submitted", "reviewed", "interview_invited", "first_conversation_held"],
  stopped: ["submitted", "reviewed", "interview_invited", "first_conversation_held", "rejected"],
  continued: ["submitted", "reviewed", "interview_invited", "first_conversation_held", "continued"],
};
const line = "Przykładowa odpowiedź z danych syntetycznych, tylko do pokazania układu.";
const card = (answers: 0 | 3 | 5): Contribution | undefined =>
  answers === 0
    ? undefined
    : {
        own: line,
        decision: answers === 5 ? line : "",
        verification: line,
        mistake: answers === 5 ? line : "",
        differently: answers === 5 ? line : "",
      };

// [answers in card, [own, verification, honesty, believed] or null, path]
type Spec = [0 | 3 | 5, [number, number, number, Review["believed"]] | null, Path];
const specs: Spec[] = [
  // Reviewed, invited and decided after the first conversation: 6 rated >=7, 4 rated <7.
  [5, [3, 3, 3, "yes"], "continued"],
  [5, [3, 2, 2, "partly"], "continued"],
  [5, [3, 3, 2, "yes"], "continued"],
  [5, [2, 3, 2, "partly"], "stopped"],
  [5, [3, 3, 3, "yes"], "stopped"],
  [3, [3, 2, 3, "yes"], "stopped"],
  [5, [2, 2, 1, "no"], "stopped"],
  [3, [1, 2, 2, "partly"], "stopped"],
  [5, [2, 2, 2, "partly"], "continued"],
  [3, [1, 1, 1, "no"], "stopped"],
  // Invited, conversation outcome still open.
  [5, [3, 2, 2, "yes"], "invited"],
  [5, [2, 1, 2, "partly"], "talked"],
  // Reviewed, not invited.
  [3, [1, 2, 1, "no"], "early_reject"],
  [5, [2, 2, 1, "partly"], "early_reject"],
  [5, [3, 2, 3, "yes"], "reviewed"],
  // Card added, not reviewed yet.
  [5, null, "new"],
  [3, null, "new"],
  [5, null, "new"],
  // No card.
  [0, null, "new"],
  [0, null, "new"],
  [0, null, "early_reject"],
  [0, null, "early_reject"],
  [0, null, "new"],
  [0, null, "reviewed"],
];
export function sampleApplications(): Measured[] {
  return specs.map(([answers, rating, path], index) => {
    const stages = paths[path];
    const day = (n: number) =>
      `2026-10-${String(1 + (index % 20)).padStart(2, "0")}T${String(8 + n).padStart(2, "0")}:00:00.000Z`;
    return {
      contribution: card(answers),
      review: rating
        ? {
            own: rating[0],
            verification: rating[1],
            honesty: rating[2],
            believed: rating[3],
            at: day(1),
          }
        : undefined,
      stage: stages.at(-1)!,
      events: stages.map((stage, n) => ({ stage, at: day(n), note: "" })),
    };
  });
}
