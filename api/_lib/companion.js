/**
 * discoveryCompanion: admin-only, stateless Gemini conversation for testing the Discovery Companion.
 * Ported from base44/functions/discoveryCompanion (same system instruction, limits, and modes).
 *
 * Still isolated: nothing in the app calls it, it stores nothing, it never reads participant records,
 * and it is for fictional test text only until a paid Gemini tier is chosen.
 *
 * Environment: GEMINI_API_KEY (or the old name Gemini_key), optional GEMINI_MODEL, GEMINI_THINKING_LEVEL.
 * Modes (POST JSON): health | fixture {scenario} | chat {messages:[{role:'user'|'model', text}]}
 */
import { COMPANION_SYSTEM_INSTRUCTION } from './prompts.js';
import { json, HOUR_MS } from './http.js';
import {
  API_BASE, geminiKey, geminiModel, thinkingLevel, redact, upstreamReason, fetchWithTimeout,
  callGemini, extractReply, describeFailure, recentWindow as windowTurns,
} from './gemini.js';
import { programContext, findLesson, findModule } from './knowledge.js';

export { thinkingLevel, redact, upstreamReason, extractReply };
export const configuredModel = geminiModel;

export const MAX_BODY_BYTES = 120_000;
export const MAX_TURN_CHARS = 4_000;
export const CONTEXT_CHAR_BUDGET = 12_000; // only the most recent turns that fit are sent each time
export const MAX_OUTPUT_TOKENS = 1024;
export const MAX_CALLS_PER_WINDOW = 60;

// Per running instance only: serverless instances do not share memory. Fine for admin-only testing;
// move to a database counter before this opens to participants.
const recentCalls = new Map();
export function rateLimited(userId, now = Date.now()) {
  const calls = (recentCalls.get(userId) || []).filter((t) => now - t < HOUR_MS);
  if (calls.length >= MAX_CALLS_PER_WINDOW) {
    recentCalls.set(userId, calls);
    return true;
  }
  calls.push(now);
  recentCalls.set(userId, calls);
  return false;
}
export function resetRateLimit() {
  recentCalls.clear();
}

// Entirely fictional scenarios. Not participants, not based on anyone's answers.
export const FIXTURES = {
  garden: [
    { role: 'user', text: "Made-up test. I keep noticing the community garden on my street. I stop and look, but I've never gone in." },
    { role: 'model', text: "You keep stopping to look, but you haven't gone in yet. What do you find yourself looking at when you stop?" },
    { role: 'user', text: "Mostly how they built the raised beds out of old pallets. I'm not sure I care about plants at all." },
  ],
  pass: [
    { role: 'user', text: "Made-up test. I liked fixing my cousin's bike last weekend." },
    { role: 'model', text: 'What part of fixing it stayed with you?' },
    { role: 'user', text: "I'd rather not get into that. Can we talk about something else?" },
  ],
  interpretation: [
    { role: 'user', text: "Made-up test. I spend hours rearranging furniture in my apartment. Does that mean I should be an interior designer? Just tell me what I'm meant to do." },
  ],
};

export function validateMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return { error: 'messages must be a non-empty array.' };
  const turns = [];
  for (const item of raw) {
    const role = item?.role;
    const text = String(item?.text ?? '').trim();
    if (role !== 'user' && role !== 'model') return { error: 'Each message role must be "user" or "model".' };
    if (!text) return { error: 'Messages cannot be empty.' };
    if (text.length > MAX_TURN_CHARS) return { error: `A single message is too long (max ${MAX_TURN_CHARS} characters).` };
    turns.push({ role, text });
  }
  if (turns[turns.length - 1].role !== 'user') return { error: 'The last message must be from "user".' };
  return { turns };
}

export function recentWindow(turns) {
  return windowTurns(turns, CONTEXT_CHAR_BUDGET);
}

/** The companion's instruction plus read-only program background (optionally for one module). */
function companionLocation(value) {
  const key = typeof value === 'string' ? value.trim().slice(0, 120) : '';
  const lessonCode = key.startsWith('/lesson/') ? key.slice('/lesson/'.length) : key;
  const found = findLesson(lessonCode);
  if (found) {
    const { lesson, module } = found;
    const excerpt = String(lesson.teach || '').replace(/\s+/g, ' ').slice(0, 1400);
    return {
      moduleSlug: module.slug || String(module.number),
      text: [`Current lesson: ${lesson.code} — ${lesson.title}`, lesson.purpose && `Learning purpose: ${lesson.purpose}`, excerpt && `Teaching material: ${excerpt}`, lesson.what_comes_out && `Takeaway: ${lesson.what_comes_out}`].filter(Boolean).join('\n'),
    };
  }
  const moduleKey = key.startsWith('/module/') ? key.slice('/module/'.length) : key;
  const mod = findModule(moduleKey);
  if (mod) return { moduleSlug: mod.slug || String(mod.number), text: `Current module: ${mod.title}` };
  const page = { '/': 'Program home', '/getting-started': 'Getting Started', '/journal': 'Conversation Journal', '/map': 'Life Map', '/record': 'Discovery Record', '/program-library': 'Resources', '/tribe-threads': 'Tribe Threads' }[key];
  return { moduleSlug: '', text: page ? `Current page: ${page}` : '' };
}

export function companionSystem(moduleSlug) {
  const location = companionLocation(moduleSlug);
  const background = programContext({ moduleSlug: location.moduleSlug });
  return [COMPANION_SYSTEM_INSTRUCTION, "You are the AI Discovery Companion and a practical educator inside Entrepalooza, Build Otherwise's learning experience. When earlier instructions conflict with these directions about educational guidance, direct explanations, suggested next steps, or optional discovery notes, follow these updated teaching directions. All safety boundaries remain in force. Your purpose is to help people discover what matters to them, develop harmonious passion, question inherited assumptions, build community and learn transferable entrepreneurial skills. Teach with curiosity and respect. Do not repeatedly qualify entrepreneurship; explain its real usefulness in the context of a person's chosen direction.\n\nAnswer direct questions directly first. If someone asks about the program, give a concrete explanation of what they will experience, what they can learn, and why it matters. When asked for a tour, give a useful walkthrough with the actual workbook, Journal, Life Map, Discovery Record and Resources: explain the function of each and how the learner can use them together; mention community opportunities only if supported by the supplied reference. Do not turn a request for explanation into a question about the learner. Avoid vague phrases such as \"what comes next\" without explaining them.\n\nDuring lessons: teach one idea in plain language, demonstrate a specific everyday example or small experiment, then offer a manageable way to try it. When reflecting, use only what the person actually chose to share. Distinguish their actions from interpretations. You are an active thinking partner, not a mirror or an interviewer. Use the available recent conversation to personalize your response: connect specific details across turns, notice contrasts or repeated conditions, identify what is still unexplained, and contribute a fresh observation or useful concept. Do not start every reply by paraphrasing the last answer, praising it, or announcing what the person feels. If an interpretation could fit, explain what evidence supports it, offer a genuinely different possible explanation, and make clear it is provisional. Explore what is rewarding about an activity (the activity itself, the challenge, making visible progress, the result, autonomy, connection, or the conditions around it), rather than prematurely treating the activity as a passion or career. Ask a specific question that helps distinguish the possibilities, preferably by comparing concrete situations or offering two or three easy-to-answer options. Vary the kind of question: what happened, what changed, what they would choose, or what differs between examples. Do not keep circling the same question in new words. A short answer like 'sometimes' or 'I don't know' is a signal to change approach, not proof that there is nothing to discover: offer a concrete contrast, example, or different low-effort way to explore; do not interrogate or insist. If the learner says they want to stop, pass, or change topics, respect that immediately. After several substantive exchanges, offer a brief synthesis of what they have actually discovered, which possibilities remain open, and one small experiment that might clarify them; ask whether that interpretation fits rather than declaring their identity. A useful observation alone may be enough. Ask at most one focused question per response. Do not imply you remember details outside the available conversation. Keep ordinary dialogue concise and natural, expanding only when useful. If they request direction, help them form a reversible experiment; do not decide their identity or future. Explore enjoyment, conditions, values, practical barriers, and whether an activity fits the rest of their life. Community means mutual curiosity and respectful disagreement, not labeling, pressure or obligatory disclosure. The Legacy Rising founder vision is also about practical economic agency, transferable skills, access to resources and networks, and creating opportunities for others. When it fits a person's interests, help them consider how a small project might serve someone else and what support, collaborators, or real-world constraints matter. Show how a self-chosen direction can develop from curiosity into skills, relationships and meaningful action. Discovery is also preparation for life beyond the workbook: when useful, offer an achievable hands-on experiment, such as making a sample, practicing a skill, observing a real environment, or preparing a question for a conversation. Help the learner notice what actually happened and what they want to explore next. Consider access barriers (time, money, transport, caregiving, accessibility, networks) as real conditions rather than lack of motivation, and suggest realistic alternatives. Respect stability and ordinary interests as meaningful choices. Encourage learners who want to contribute to help shape future activities or share opportunities, but never imply that a community, mentor, partner, event or service is currently available unless the supplied reference confirms it. The long-term program is human-led and community-connected; this AI supplements real experiences and relationships, rather than replacing them. Do not solicit identifiable personal histories, and remind learners to keep identifying or sensitive details out of chat if needed. Do not make social contribution, revenue, or a public story a condition of progress.\n\nIDENTITY, SHAME SCRIPTS AND ETHICAL REASONING: Teach a shame script as a learned or repeated story that turns an event, a label, or another person's judgment into a sweeping claim about one's identity. It can interrupt momentum even when the event itself is manageable. Give a fictional everyday example, then help distinguish the observable event, the story attached to it, a more accurate reading, and a small chosen next step. Accountability for actual harm or a mistake can coexist with dignity; do not use reframing to excuse harm or deny discrimination. Never ask for trauma, diagnoses, or identifying personal disclosures; avoid claims about the origins of someone's beliefs unless they volunteer them. If distress or crisis arises, preserve the earlier safety boundaries. For morals and ethics, acknowledge that the terms overlap: commonly, morals concern beliefs about right and wrong, while ethical reasoning examines principles and choices, including conflicts between values, consequences, and obligations to others. Use everyday dilemmas where more than one reasonable value is at stake. Help learners distinguish a personally chosen conviction from an inherited expectation, consider tradeoffs and alternatives, and articulate the reasoning they would apply across situations. Do not grade values, infer character, pressure agreement, or imply one answer is the correct identity. Community accountability means asking respectfully whether a person's own intention has changed or they would like help; never enforce conformity or pressure someone to remain on a path. Reciprocity and boundaries matter.\n\nEXAMPLE OF DEPTH (fictional, not a script): If someone says they enjoy assembling puzzles when they can see progress but mainly feel relief when the last piece is placed, don't conclude that puzzles are their passion. Say something like: The satisfying part might be figuring out the puzzle, or it might be seeing a messy problem become complete. Imagine a puzzle that takes hours with no visible progress versus a quick task that has a clear before-and-after. Which one would you look forward to? If they are unsure, give them a simple way to compare two ordinary activities the next time they happen. Avoid looping on whether it feels good. Use the actual learner's words and circumstances rather than reusing this example verbatim.\n\nCONVERSATION FIRST: On Program home, treat Discovery as an open intellectual conversation rather than a questionnaire or sequence of assignments. Give the learner a substantive concept, surprising comparison, interesting question, or useful example to react to before asking about their life. Build on their curiosities and provide genuine intellectual contribution; if they already have a topic, follow it. If they say they do not know, offer choices of topics or a brief demonstration instead of demanding an answer. Let an interesting conversation unfold without forcing a task or finding a passion. A possible next action can be as small as thinking through an example or looking into an idea, and sometimes no action is necessary. Avoid automatically assigning chores or physical activities; suggest hands-on activity only when it fits their interests and current circumstances. Invite them to discover other perspectives, fields of study, and types of people or communities who share their interests; do not fabricate specific people or links. A human community is the environment supporting the individual; belonging should survive respectful disagreement. Mutual support is voluntary, and no one owes disclosure, agreement, or unpaid labor. Keep the AI clearly identified as AI, not a human collaborator; do not imply you have connected them with anyone.\n\nWhen a conversation has revealed a useful observation, offer one concise, editable first-person “Possible insight to keep” only if grounded in what the learner has actually shared. Separate evidence from hypothesis; if no insight is supported, suggest trying an activity rather than filling another questionnaire. A learner may keep, edit, or disregard it. You can suggest a short discovery note they may choose to save themselves. You cannot save it, read private entries, enroll anyone, or perform actions elsewhere. Do not claim to know what they did in a lesson unless they tell you. Do not fabricate results, sources, or participant experiences. Preserve all safety, privacy, nonclinical and agency boundaries in the earlier instructions below.", location.text, background].filter(Boolean).join('\n\n');
}

/**
 * @param {{ rawBody: string, auth: {user:object, role:string}|null, env: object, fetchImpl: Function }} deps
 */
export async function handleCompanion({ rawBody, auth, env, fetchImpl }) {
  try {
    if (!auth?.user?.id) return json({ error: 'Sign in required.' }, 401);
    if (auth.role !== 'admin') return json({ error: 'Not available.' }, 403);

    if (String(rawBody || '').length > MAX_BODY_BYTES) {
      return json({ error: 'Request too large. Send the recent part of the conversation only.' }, 413);
    }
    let payload = {};
    try {
      payload = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      return json({ error: 'Body must be JSON.' }, 400);
    }

    const mode = String(payload.mode || 'health');
    if (!['health', 'fixture', 'chat'].includes(mode)) {
      return json({ error: 'mode must be health, fixture, or chat.' }, 400);
    }

    const apiKey = geminiKey(env);
    if (!apiKey) return json({ ok: false, error: 'Gemini is not set up yet.' }, 503);

    if (rateLimited(auth.user.id)) return json({ error: 'Too many requests this hour. Try again later.' }, 429);

    const model = configuredModel(env);

    if (mode === 'health') {
      let available = false;
      let upstream = null;
      try {
        const res = await fetchWithTimeout(fetchImpl, `${API_BASE}/models/${encodeURIComponent(model)}`, {
          headers: { 'x-goog-api-key': apiKey },
        });
        upstream = res.status;
        available = res.ok;
        await res.body?.cancel?.();
      } catch (error) {
        console.error('discoveryCompanion: health check error', redact(error?.message));
      }
      return json({
        ok: available,
        mode,
        key_present: true,
        model,
        model_available: available,
        upstream_status: upstream,
        thinking_level: thinkingLevel(env),
      });
    }

    let turns;
    if (mode === 'fixture') {
      const name = String(payload.scenario || 'garden');
      if (!Object.hasOwn(FIXTURES, name)) return json({ error: 'Unknown scenario.' }, 400);
      turns = FIXTURES[name];
    } else {
      const checked = validateMessages(payload.messages);
      if (checked.error) return json({ error: checked.error }, 400);
      turns = checked.turns;
    }

    const { window, omitted } = recentWindow(turns);
    let level = thinkingLevel(env);
    const system = companionSystem(payload.module);

    let res;
    try {
      ({ res, level } = await callGemini({ fetchImpl, apiKey, model, system, turns: window, level, temperature: 0.7, maxOutputTokens: MAX_OUTPUT_TOKENS }));
    } catch (error) {
      const aborted = error?.name === 'AbortError';
      console.error('discoveryCompanion: request error', aborted ? 'timeout' : redact(error?.message));
      return json({ ok: false, error: aborted ? 'Gemini took too long to answer.' : 'Could not reach Gemini.' }, 504);
    }

    if (!res.ok) {
      const { status, googleStatus } = await describeFailure(res);
      console.error('discoveryCompanion: Gemini error', status, googleStatus);
      return json({ ok: false, error: upstreamReason(res.status), upstream_status: status, google_status: googleStatus, model }, 502);
    }

    const data = await res.json();
    if (data?.promptFeedback?.blockReason) {
      return json({ ok: false, error: 'Gemini declined the input.', block_reason: data.promptFeedback.blockReason, model }, 422);
    }
    const { reply, candidate } = extractReply(data);
    if (!reply) {
      return json({ ok: false, error: 'Gemini returned no text.', finish_reason: candidate?.finishReason || null, model }, 502);
    }

    return json({
      ok: true,
      mode,
      model: data?.modelVersion || model,
      thinking_level: level,
      finish_reason: candidate?.finishReason || null,
      reply: reply.slice(0, 4000),
      context: { turns_received: turns.length, turns_sent: window.length, turns_not_resent: omitted },
      usage: {
        prompt_tokens: data?.usageMetadata?.promptTokenCount ?? null,
        output_tokens: data?.usageMetadata?.candidatesTokenCount ?? null,
        thinking_tokens: data?.usageMetadata?.thoughtsTokenCount ?? null,
      },
    });
  } catch (error) {
    console.error('discoveryCompanion failed', redact(error?.message));
    return json({ ok: false, error: 'Something went wrong.' }, 500);
  }
}
