import React, { useState } from "react";
import useCurriculum from "@/hooks/useCurriculum";
import { savedLineCount, sourcesFromAnswers } from "@/lib/discovery";
import { useDiscoveries } from "@/lib/discoveries";
import { useJournalEntries } from "@/lib/journal";
import { useCarried, useDecisions, useLifeMap, useStepState, useWorkbook } from "@/lib/workbook";
import { buildChoiceTally, buildTrail } from "@/lib/discoveryMap";
import MapTrail from "@/components/map/MapTrail";
import ChoiceTally from "@/components/map/ChoiceTally";

export default function DiscoveryMapPage() {
  const { modules, lessonsByOrder, lessonsByCode, loading } = useCurriculum();
  const { answers } = useWorkbook();
  const decisions = useDecisions();
  const states = useStepState();
  const carried = useCarried();
  const map = useLifeMap();
  const journal = useJournalEntries();
  const discoveries = useDiscoveries();
  const [showTrail, setShowTrail] = useState(false);

  if (loading) {
    return <p className="py-10 text-[16px] text-muted-faint">Opening your map…</p>;
  }

  const trail = buildTrail({ modules, lessonsByOrder, answers, decisions, states, carried });
  const { decisionRows, routeRows } = buildChoiceTally({ decisions, states, lessonsByCode });
  const eligible = sourcesFromAnswers(answers, lessonsByCode, journal);
  const allLines = savedLineCount(answers);
  const mapLines = Object.values(map || {}).reduce((count, list) => count + (Array.isArray(list) ? list.length : 0), 0);

  return (
    <div className="space-y-5">
      <div><h2 className="text-xl font-semibold">Learning progress</h2><p className="mt-1 text-sm text-muted-foreground">Review recorded choices and your path through the lessons. This shows activity, not a score.</p></div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {[[allLines,"Workbook lines"],[eligible.length,"Observations"],[journal.length,"Journal entries"],[discoveries.length,"Discoveries"],[mapLines,"Life Map lines"]].map(([count,label])=><div key={label} className="rounded-lg border bg-card p-3"><strong className="block text-xl">{count}</strong><span className="text-sm text-muted-foreground">{label}</span></div>)}
      </div>
      {decisionRows.length || routeRows.length ? (
        <section>
          <h2 className="workbook-label">Choices you recorded</h2>
          <div className="mt-3">
            <ChoiceTally decisionRows={decisionRows} routeRows={routeRows} />
          </div>
        </section>
      ) : null}

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="workbook-label">Workbook learning path</h2>
          <button
            type="button"
            aria-expanded={showTrail}
            onClick={() => setShowTrail((value) => !value)}
            className="text-[15px] font-medium text-accent-ink underline underline-offset-2"
          >
            {showTrail ? "Hide the trail" : "Show the trail"}
          </button>
        </div>
        {showTrail ? (
          <div className="mt-4">
            <MapTrail trail={trail} />
          </div>
        ) : (
          <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">
            Every open module in order, with the steps you have touched. Open it when you want the whole path at
            once.
          </p>
        )}
      </section>
    </div>
  );
}