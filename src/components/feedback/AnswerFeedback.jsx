import React, { useCallback, useEffect, useState } from "react";
import moment from "moment";
import { MessageSquareText, Trash2, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { feedbackItems } from "@/components/feedback/feedbackItems";

const LINK_CLASS =
  "rounded underline decoration-natural underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper";

/**
 * Open the shared Discovery Companion with a reviewable draft.
 * Historical feedback remains available on the account.
 */
export default function AnswerFeedback({ sourceType, sourceKey, sourceLabel, lessonCode = "", promptId = "", getText, className = "", openOnInvite = false }) {
  const { isAuthenticated, navigateToLogin } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (openOnInvite) setOpen(true); }, [openOnInvite]);
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const rows = await base44.entities.AnswerFeedback.filter({ source_key: sourceKey }, "-created_date", 10);
      setItems(rows || []);
    } catch {
      setItems([]);
    }
  }, [sourceKey]);

  useEffect(() => {
    if (open && isAuthenticated && items === null) load();
  }, [open, isAuthenticated, items, load]);

  const openConversation = () => {
    const text = String(getText?.() || "").trim();
    const heading = sourceLabel ? "Context: " + sourceLabel + "\n" : "";
    const draft = heading + (text ? "Help me explore this observation without deciding for me.\n" + text : "Help me understand this activity and find something useful to explore.");
    window.dispatchEvent(new CustomEvent("entrepalooza:companion", {
      detail: { intent: "reflect", draft: draft.slice(0, 4000) },
    }));
  };

  const remove = async (id) => {
    try {
      await base44.entities.AnswerFeedback.delete(id);
      setItems((prev) => (prev || []).filter((item) => item.id !== id));
    } catch {
      setError("That feedback couldn’t be deleted. Try again.");
    }
  };

  const latest = items?.[0] || null;
  const questions = feedbackItems(latest?.questions);
  const currentText = String(getText?.() || "").trim();
  const isOlder = latest && latest.answer_snapshot && latest.answer_snapshot.trim() !== currentText;

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`${LINK_CLASS} inline-flex items-center gap-1.5 text-[12.5px] text-teal-deep hover:text-copper`}
      >
        <MessageSquareText className="h-3 w-3 shrink-0" aria-hidden="true" />
        {open ? "Close the Discovery Companion" : "Ask the Discovery Companion"}
      </button>

      {open ? (
        <section className="mt-2 rounded-lg border border-natural bg-ivory/70 p-4 text-left" aria-label="Discovery Companion feedback">
          <div className="mb-3 flex items-start gap-3 border-b border-natural pb-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-teal-deep" aria-hidden="true"><Compass className="h-5 w-5" /></span>
            <div><p className="text-[15px] font-semibold text-ink">Discovery Companion</p><p className="text-[12.5px] text-ink-soft">A second perspective, not a verdict. You decide what fits.</p></div>
          </div>
          {!isAuthenticated ? (
            <p className="text-[13px] leading-relaxed text-ink-soft">
              Feedback is saved with your account, so it needs you signed in.{" "}
              <button type="button" onClick={navigateToLogin} className={`${LINK_CLASS} text-teal-deep hover:text-copper`}>
                Sign in
              </button>
            </p>
          ) : (
            <>
              <p className="text-[12.5px] leading-relaxed text-ink-soft">
                Explore this observation in the Discovery Companion. Review or edit your drafted message before sending.
              </p>

              {latest ? (
                <div className="mt-3 space-y-2 border-t border-natural pt-3">
                  {isOlder ? (
                    <p className="text-[11.5px] text-ink-faint">This feedback was on an earlier version of your answer.</p>
                  ) : null}
                  {latest.summary ? (
                    <div>
                      <p className="workbook-label text-copper">What you wrote</p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{latest.summary}</p>
                    </div>
                  ) : null}
                  {latest.observations?.length ? (
                    <div>
                      <p className="workbook-label text-copper">What stands out</p>
                      <ul className="mt-1 space-y-1 text-[13.5px] leading-relaxed text-ink-soft">
                        {latest.observations.map((item, i) => (
                          <li key={i} className="flex gap-2">
                            <span aria-hidden="true" className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-copper/70" />
                            <span className="min-w-0">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {questions.length ? (
                    <div>
                      <p className="workbook-label text-copper">If you want to take it further</p>
                      <ul className="mt-1 space-y-1 text-[13.5px] leading-relaxed text-ink-soft">
                        {questions.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-faint">
                    <span>{moment(latest.created_date).format("D MMM YYYY, h:mm a")}</span>
                    <button
                      type="button"
                      onClick={() => remove(latest.id)}
                      className={`${LINK_CLASS} inline-flex items-center gap-1 hover:text-copper`}
                    >
                      <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Delete this feedback
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="sm"
                  onClick={openConversation}
                  className="rounded-full bg-primary text-primary-foreground hover:bg-teal-deep/90"
                >
                  Open in Discovery Companion
                </Button>
                <span role={error ? "alert" : "status"} aria-live="polite" className="text-[12.5px] text-copper">
                  {error}
                </span>
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
