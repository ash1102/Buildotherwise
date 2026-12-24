import React from "react";
import Prose from "@/components/workbook/Prose";
import ReplyForm from "./ReplyForm";
import ReplyList from "./ReplyList";

export default function ThreadCard({ thread, moduleLabel, replies, user, onChanged, onPosted, ping }) {
  const open = thread.status !== "coming_later";

  return (
    <article className="workbook-card p-5">
      <span className="workbook-label">{moduleLabel}</span>
      <h3 className="mt-2 text-[19px] leading-snug">{thread.title}</h3>

      <div className="mt-4 rounded-lg border border-dashed border-input bg-secondary p-4">
        <p className="mt-1.5 text-[18px] font-semibold leading-snug text-foreground">{thread.prompt}</p>
      </div>

      {thread.practice || thread.guidance ? <details className="mt-3 rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm text-accent-ink">A little more context</summary>{thread.practice?<Prose text={thread.practice} className="mt-2"/>:null}{thread.guidance?<p className="mt-2 text-sm text-muted-foreground">{thread.guidance}</p>:null}</details>:null}

      {open ? (
        <>
          <ReplyList replies={replies} thread={thread} user={user} onDeleted={onChanged} onPosted={onPosted || onChanged} />
          <ReplyForm thread={thread} user={user} onPosted={onPosted || onChanged} ping={ping} />
        </>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed border-input bg-card p-4 text-[16px] leading-relaxed text-muted-foreground">
          Not open yet. This part of the program is still being written, so replies are closed here for now.
        </p>
      )}
    </article>
  );
}