import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";

export default function Contact() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const submit = async (event) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      await base44.entities.Feedback.create({
        kind: "usability",
        message: message.trim(),
        email: email.trim(),
      });
      setSent(true);
      setMessage("");
      setEmail("");
      toast({ title: "Thank you. Your message has gone to Ashley at Build Otherwise." });
    } catch (error) {
      toast({ title: "That didn't send. Please try again or email start@buildotherwise.org." });
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="space-y-10 sm:space-y-12">
      <header className="rounded-[1.75rem] bg-[#352344] px-6 py-10 text-[#F5F1EA] sm:px-10 sm:py-14">
        <p className="text-sm font-semibold tracking-wide text-[#E9A23B]">Contact Build Otherwise</p>
        <h1 className="mt-4 max-w-[22ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-[#F5F1EA]">Let’s talk.</h1>
        <p className="mt-4 max-w-[65ch] text-[18px] leading-relaxed text-[#F5F1EA]/90">Questions, ideas, feedback and conversations about the work are welcome. Reach out to Ashley Zeck, founder of Build Otherwise.</p>
        <a href="mailto:start@buildotherwise.org" className="mt-5 inline-flex min-h-[48px] items-center rounded-lg bg-primary-soft px-5 py-3 font-semibold text-[#352344]">Email Ashley</a>
      </header>
      <div><h2 className="text-2xl">Send a message</h2><p className="mt-2 text-muted-foreground">No account needed. For research, collaboration or pilot involvement, you can also use the <Link to="/get-involved" className="font-semibold text-accent-ink underline underline-offset-2">Get Involved page</Link>.</p></div>

      <form onSubmit={submit} className="workbook-section max-w-[42rem]">
        <p className="text-[16px] leading-relaxed text-muted-foreground">
          Nothing from your workbook or journal is sent with this message. You decide what to write here.
        </p>

        <label className="mt-5 block text-[16px] font-medium text-foreground" htmlFor="contact-email">
          Your email address <span className="font-normal text-muted-faint">(optional, if you would like a reply)</span>
        </label>
        <Input
          id="contact-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="mt-2"
        />

        <label className="mt-5 block text-[16px] font-medium text-foreground" htmlFor="contact-message">
          Your message
        </label>
        <Textarea
          id="contact-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={5}
          placeholder="A few words are enough."
          className="mt-2 min-h-[7rem]"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={sending || !message.trim()}
            className="rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Send className="mr-2 h-4 w-4" aria-hidden="true" />
            {sending ? "Sending…" : "Send message"}
          </Button>
          {sent ? <span className="text-[15px] text-accent-ink">Received. Thank you.</span> : null}
        </div>
      </form>

      <div className="max-w-[42rem] rounded-xl border border-dashed border-input bg-card p-5">
        <h2 className="text-[17px]">If you need support now</h2>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">
          Entrepalooza is an educational workbook, not therapy or treatment, and this form is not monitored around the
          clock. If you are in crisis or need clinical support, please contact your local emergency services or a
          qualified professional rather than this form.
        </p>
        <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
          In the United States, call or text <a className="underline underline-offset-2" href="tel:988">988</a> for
          24/7 Suicide &amp; Crisis Lifeline support, or visit{" "}
          <a className="underline underline-offset-2" href="https://988lifeline.org/" target="_blank" rel="noopener noreferrer">988lifeline.org</a>.
          For immediate danger, call <a className="underline underline-offset-2" href="tel:911">911</a>.
          For help finding local community services, dial <a className="underline underline-offset-2" href="tel:211">211</a> or visit{" "}
          <a className="underline underline-offset-2" href="https://www.211.org/" target="_blank" rel="noopener noreferrer">211.org</a>.
        </p>
      </div>
    </article>
  );
}