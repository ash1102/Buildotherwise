import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import ContactFeedback from "@/pages/Contact";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";

const ROLES = [
  {
    value: "partner",
    label: "A partner organization",
    hint: "Community groups, reentry and recovery programs, workforce and education partners.",
    prompt: "What does your organization do, and what kind of partnership do you have in mind?",
    askOrg: true,
  },
  {
    value: "volunteer",
    label: "A researcher, educator, or individual collaborator",
    hint: "Help shape the learning design, evaluation, technology, or curriculum.",
    prompt: "Tell us a little about yourself and what you’d like to help with.",
    askOrg: false,
  },
  {
    value: "fiscal_sponsor",
    label: "A fiscal sponsor or funder",
    hint: "Build Otherwise is not yet a registered nonprofit and is working toward fiscal sponsorship.",
    prompt: "Tell us about your organization or fund and what you’d like to talk about.",
    askOrg: true,
  },
  {
    value: "participant",
    label: "Someone interested in the program",
    hint: "Questions about Entrepalooza or the pilot.",
    prompt: "What would you like to know?",
    askOrg: false,
  },
  {
    value: "other",
    label: "A general inquiry",
    hint: "Questions, press, feedback, or anything that doesn’t fit above.",
    prompt: "What’s on your mind?",
    askOrg: true,
  },
];

const VOLUNTEER_INTERESTS = [
  "Reviewing lessons",
  "Testing the workbook",
  "Research or evaluation",
  "Design or tech",
  "Outreach and connections",
  "Something else",
];

const EMPTY = { name: "", email: "", organization: "", message: "", website: "" };

export default function GetInvolved() {
  const { hash } = useLocation();
  const [role, setRole] = useState("");
  const [fields, setFields] = useState(EMPTY);
  const [interests, setInterests] = useState([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const current = ROLES.find((item) => item.value === role);
  const ready = role && fields.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()) && fields.message.trim();

  const update = (key) => (event) => setFields((value) => ({ ...value, [key]: event.target.value }));
  const toggleInterest = (item) =>
    setInterests((list) => (list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item]));

  const submit = async (event) => {
    event.preventDefault();
    if (!ready) return;
    setSending(true);
    const payload = {
      reaching_out_as: role,
      name: fields.name.trim(),
      email: fields.email.trim(),
      organization: current?.askOrg ? fields.organization.trim() : "",
      interests: role === "volunteer" ? interests : [],
      message: fields.message.trim(),
      website: fields.website,
    };
    try {
      try {
        const response = await base44.functions.invoke("submitInquiry", payload);
        if (response?.data?.error) throw new Error(response.data.error);
      } catch (functionError) {
        // If the notifier is unavailable, still save the message so nothing is lost.
        if (payload.website) throw functionError;
        const { website, ...record } = payload;
        await base44.entities.Inquiry.create({ ...record, status: "new", email_notified: false });
      }
      setSent(true);
      setFields(EMPTY);
      setInterests([]);
      toast({ title: "Thank you. Your message was received." });
    } catch (error) {
      toast({ title: "That didn’t send. Please try again or email start@buildotherwise.org." });
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="space-y-10 sm:space-y-12">
      <header className="rounded-[1.75rem] bg-[#352344] px-6 py-10 text-[#F5F1EA] sm:px-10 sm:py-14">
        <p className="text-sm font-semibold tracking-wide text-[#E9A23B]">Get involved · Build Otherwise</p>
        <h1 className="mt-4 max-w-[21ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-[#F5F1EA]">Help shape what comes next.</h1>
        <p className="mt-4 max-w-[65ch] text-[18px] leading-relaxed text-[#F5F1EA]/90">We’re preparing our first participant pilot, and we want to build it with people who care about self-discovery, practical education and community-defined success. Whether you have expertise, a question or a different perspective, we’d love to hear from you.</p>
      </header>
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-primary-wash p-5"><h2 className="text-xl">Research &amp; education</h2><p className="mt-2 text-sm text-muted-foreground">Help shape meaningful learning activities and participant-led evaluation.</p></div>
        <div className="rounded-2xl bg-accent p-5"><h2 className="text-xl">Community partners</h2><p className="mt-2 text-sm text-muted-foreground">Explore how the program could complement existing community work.</p></div>
        <div className="rounded-2xl border border-border bg-card p-5"><h2 className="text-xl">Contributors</h2><p className="mt-2 text-sm text-muted-foreground">Bring your perspective, skills, questions, or interest in participating.</p></div>
      </section>
      <div><h2 className="text-2xl">Start a conversation</h2><p className="mt-2 text-muted-foreground">No account needed. Choose the option that best describes how you’d like to connect, or email <a href="mailto:start@buildotherwise.org" className="font-medium text-accent-ink underline underline-offset-2">start@buildotherwise.org</a>.</p></div>

      {sent ? (
        <div className="workbook-section max-w-[42rem]" role="status">
          <h2 className="text-[18px]">Message received</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">
            Your message has been received. Ashley can follow up using the email address you provided.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSent(false);
              setRole("");
            }}
            className="mt-4 rounded-md"
          >
            Send another message
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="workbook-section max-w-[42rem]">
          <fieldset>
            <legend className="text-[16px] font-medium text-foreground">I’m reaching out as…</legend>
            <div className="mt-3 grid gap-2">
              {ROLES.map((item) => (
                <label
                  key={item.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition ${
                    role === item.value ? "border-primary bg-secondary" : "border-input bg-card hover:bg-secondary"
                  }`}
                >
                  <input
                    type="radio"
                    name="reaching_out_as"
                    value={item.value}
                    checked={role === item.value}
                    onChange={() => setRole(item.value)}
                    className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
                  />
                  <span>
                    <span className="block text-[16px] text-foreground">{item.label}</span>
                    <span className="block text-[14px] leading-snug text-muted-foreground">{item.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {current ? (
            <div className="mt-6 space-y-5">
              <div>
                <label className="block text-[16px] font-medium text-foreground" htmlFor="gi-name">
                  Your name
                </label>
                <Input id="gi-name" value={fields.name} onChange={update("name")} autoComplete="name" className="mt-2" />
              </div>

              <div>
                <label className="block text-[16px] font-medium text-foreground" htmlFor="gi-email">
                  Email address
                </label>
                <Input
                  id="gi-email"
                  type="email"
                  value={fields.email}
                  onChange={update("email")}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="mt-2"
                />
              </div>

              {current.askOrg ? (
                <div>
                  <label className="block text-[16px] font-medium text-foreground" htmlFor="gi-org">
                    Organization <span className="font-normal text-muted-faint">(optional)</span>
                  </label>
                  <Input
                    id="gi-org"
                    value={fields.organization}
                    onChange={update("organization")}
                    autoComplete="organization"
                    className="mt-2"
                  />
                </div>
              ) : null}

              {role === "volunteer" ? (
                <fieldset>
                  <legend className="text-[16px] font-medium text-foreground">
                    What would you like to help with? <span className="font-normal text-muted-faint">(optional)</span>
                  </legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {VOLUNTEER_INTERESTS.map((item) => (
                      <label key={item} className="flex cursor-pointer items-center gap-2 text-[15px] text-foreground">
                        <input
                          type="checkbox"
                          checked={interests.includes(item)}
                          onChange={() => toggleInterest(item)}
                          className="h-4 w-4 accent-[hsl(var(--primary))]"
                        />
                        {item}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <div>
                <label className="block text-[16px] font-medium text-foreground" htmlFor="gi-message">
                  {current.prompt}
                </label>
                <Textarea
                  id="gi-message"
                  value={fields.message}
                  onChange={update("message")}
                  rows={5}
                  placeholder="A few sentences are enough."
                  className="mt-2 min-h-[7rem]"
                />
              </div>

              <div className="hidden" aria-hidden="true">
                <label htmlFor="gi-website">Leave this empty</label>
                <input id="gi-website" tabIndex={-1} autoComplete="off" value={fields.website} onChange={update("website")} />
              </div>

              <p className="text-[14px] leading-relaxed text-muted-foreground">
                Your message is submitted to Build Otherwise so we can respond. Please avoid including confidential personal information.
              </p>

              <Button
                type="submit"
                disabled={sending || !ready}
                className="rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                {sending ? "Sending…" : "Send message"}
              </Button>
            </div>
          ) : null}
        </form>
      )}

      <details id="feedback" open={hash === "#feedback" || undefined} className="scroll-mt-24 max-w-[42rem] rounded-2xl border border-border bg-card p-5 sm:p-6">
        <summary className="cursor-pointer font-semibold text-foreground">Share feedback without giving your name or email</summary>
        <p className="mt-2 text-sm text-muted-foreground">Have a workbook concern or suggestion? You can send feedback without providing contact details.</p>
        <div className="mt-5"><ContactFeedback /></div>
      </details>
    </article>
  );
}
