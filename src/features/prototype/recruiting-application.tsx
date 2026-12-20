import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ApplicationRecord } from "./application-record";
import {
  nextStages,
  reviewable,
  scoreHidden,
  stageLabels,
  type Application,
  type Stage,
} from "./model";
import { ReviewForm } from "./contribution-card";
import { usePrototype } from "./store";

// Button captions that differ from the status the button saves.
const actionLabels: Partial<Record<Stage, string>> = {
  interview_invited: "Zaproś na rozmowę",
  rejected: "Odrzuć aplikację",
};

export function RecruitingApplication({ application }: { application: Application }) {
  const { state, run } = usePrototype();
  const [note, setNote] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLSpanElement>(null);
  const pendingFocus = useRef(false);
  const company = state.companies.find((item) => item.id === application.companyId);
  const availableStages = nextStages[application.stage];
  const inviteWaitsForReview = scoreHidden(application);

  useLayoutEffect(() => {
    if (pendingFocus.current) {
      statusRef.current?.focus();
      pendingFocus.current = false;
    }
  }, [application.stage]);

  return (
    <>
      <ApplicationRecord
        application={application}
        companyName={company?.name ?? ""}
        audience="employer"
        history={application.events}
        statusRef={statusRef}
        footer={
          availableStages.length > 0 ? (
            <>
              <p className="record-caption">Notatka zapisze się w historii po zmianie etapu.</p>
              <div className="record-actions">
                {availableStages.map((stage) => {
                  const blocked = stage === "interview_invited" && inviteWaitsForReview;
                  return (
                    <Button
                      key={stage}
                      variant={stage === "rejected" ? "outline" : "default"}
                      disabled={blocked}
                      aria-describedby={blocked ? "invite-blocked-hint" : undefined}
                      onClick={() => {
                        if (run({ type: "stage", applicationId: application.id, stage, note })) {
                          setNote("");
                          setAnnouncement(`Zapisano etap: ${stageLabels[stage]}.`);
                          pendingFocus.current = true;
                        }
                      }}
                    >
                      {actionLabels[stage] ?? stageLabels[stage]}
                    </Button>
                  );
                })}
              </div>
              {inviteWaitsForReview ? (
                <p className="record-caption" id="invite-blocked-hint">
                  Zaproszenie będzie dostępne po zapisaniu oceny przykładu pracy z AI.
                </p>
              ) : null}
            </>
          ) : (
            <p className="record-caption">
              {stageLabels[application.stage]}. Brak kolejnych działań w tym procesie.
            </p>
          )
        }
      >
        <ReviewForm
          application={application}
          canReview={reviewable(application.stage)}
          onSave={(value) => {
            const saved = run({ type: "review", applicationId: application.id, ...value });
            if (saved)
              setAnnouncement(
                "Zapisano ocenę przykładu pracy z AI. Match Score jest już widoczny.",
              );
            return saved;
          }}
        />
        {availableStages.length > 0 ? (
          <>
            <h3>
              <label htmlFor="recruiting-note">Notatka rekrutacyjna</label>
            </h3>
            <p className="record-caption" id="recruiting-note-hint">
              Widoczna tylko pracodawcy w tym scenariuszu.
            </p>
            <Textarea
              id="recruiting-note"
              aria-label="Notatka rekrutacyjna (widoczna pracodawcy)"
              aria-describedby="recruiting-note-hint"
              maxLength={12000}
              rows={4}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Co warto sprawdzić w rozmowie?"
            />
          </>
        ) : null}
      </ApplicationRecord>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
