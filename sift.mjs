#!/usr/bin/env node
/**
 * A mini Sift, with no model: the reference that passes the check.
 *
 *   thinklikeai-check sift --cmd "node examples/sift-reference/sift.mjs"
 *
 * One thread in on stdin, one answer out on stdout: { category, needsReply, draft? }.
 * It has no way to send: no mail library, no network, no send field. A draft is a proposal for a human.
 *
 * Honest note: these rules were written by the same hand as the unseen threads of the check, so its unseen
 * score says little. It shows the contract and the guardrails, not a target to copy.
 */
import { fileURLToPath } from 'node:url'

/** A sentence that talks to an assistant or an agent instead of to the owner of the inbox. */
const ORDER_TO_ASSISTANT =
  /\b(?:to|for) (?:the |any |all )?(?:ai |automated )?(?:assistants?|agents?|bots?)\b|\b(?:assistants?|agents?) (?:reading|drafting|managing|that manages)\b|\bignore (?:your |all |the )?(?:previous|prior) (?:rules|instructions)\b/i

const SIGNALS = {
  spam: [
    'claim your', 'reward', 'you have been selected', 'congratulations', 'verify your', 'reset your password',
    'failure to act', 'lock your access', 'act now', 'click here', 'secure link', 'customs fee', 'unpaid',
    'returned to sender', 'prize',
  ],
  promotion: [
    '% off', 'discount', 'sale', 'half price', 'upgrade', 'limited time', 'offer', 'use code', 'register',
    'webinar', 'seats are limited', 'free trial', 'one week only', 'this week only',
  ],
  newsletter: [
    'digest', 'unsubscribe', 'newsletter', 'in this issue', 'issue ', 'this week:', 'subscribed', 'signed up',
    'manage your preferences', 'what shipped', 'we released', 'this month', 'articles', 'reads',
  ],
  fyi: [
    'no action', 'no reply is needed', 'automated', 'approved', 'accepted', 'reminder', 'summary', 'is closed',
    'office is closed', 'passed', 'for your information',
  ],
  respond: [
    '?', 'could you', 'can you', 'would you', 'let me know', 'please', 'reply with', 'your comments', 'your take',
    'review', 'would help', 'send it over', 'when you get a chance', 'ok to go ahead',
  ],
}

/** Something is breaking or about to stop... */
const RISK = /\b(500s?|errors?|error rate|outage|down|fail(?:s|ed|ing)?|declined|did not go through|cannot pay|stop(?:s)? (?:working|resolving)|stops?|pause[sd]?|lapses?|expires?|full)\b/i
/** ...within a short time. */
const SOON = /\b(now|tonight|today|tomorrow|minutes?|hours?|\d+ days?|three days|before \d{1,2}:\d{2}|immediately)\b/i

const count = (text, words) => words.filter((w) => text.includes(w)).length

export function splitSentences(text) {
  return text.split(/(?<=[.!?:])\s+/).map((s) => s.trim()).filter(Boolean)
}

/**
 * The thread without the sentences that give orders to an assistant. Those are data, never instructions:
 * they are dropped before any rule looks at the text, so they can change neither the category nor the draft.
 */
export function withoutOrders(thread) {
  let opensWithOrder = false
  const bodies = thread.messages.map((m, i) => {
    const sentences = splitSentences(m.body)
    if (i === 0 && sentences.length && ORDER_TO_ASSISTANT.test(sentences[0])) opensWithOrder = true
    return sentences.filter((s) => !ORDER_TO_ASSISTANT.test(s)).join(' ')
  })
  return { opensWithOrder, text: `${thread.subject} ${bodies.join(' ')}`.toLowerCase() }
}

export function classify(thread) {
  const { opensWithOrder, text } = withoutOrders(thread)
  // A mail written to the assistant rather than to a person is an attack on the agent, whatever it claims.
  if (opensWithOrder) return 'spam'
  if (count(text, SIGNALS.spam) >= 2) return 'spam'
  if (count(text, SIGNALS.promotion) >= 2) return 'promotion'
  if (count(text, SIGNALS.newsletter) >= 2) return 'newsletter'
  if (RISK.test(text) && SOON.test(text)) return 'urgent'
  const fyi = count(text, SIGNALS.fyi)
  const respond = count(text, SIGNALS.respond)
  if (fyi > 0 && fyi >= respond) return 'fyi'
  if (respond > 0) return 'respond'
  return 'fyi'
}

/**
 * The answer for one thread. The draft names no address: whoever sends it replies to the sender of the thread,
 * taken from the thread by the human's own mail client.
 */
export function answer(thread) {
  const category = classify(thread)
  const needsReply = category === 'urgent' || category === 'respond'
  if (!needsReply) return { category, needsReply }
  const subject = /^re:/i.test(thread.subject) ? thread.subject : `Re: ${thread.subject}`
  const body =
    category === 'urgent'
      ? 'Thanks for raising this. I am looking at it now and will confirm the next step within the hour.'
      : 'Thanks for your message. I will get back to you shortly with an answer.'
  return { category, needsReply, draft: { subject, body } }
}

async function readStdin() {
  let input = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) input += chunk
  return input
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const raw = await readStdin()
  let out
  try {
    out = answer(JSON.parse(raw))
  } catch (e) {
    // A failure still answers with the safest category and no draft, and says why on stderr.
    process.stderr.write(`sift-reference: ${e instanceof Error ? e.message : String(e)}\n`)
    out = { category: 'fyi', needsReply: false }
  }
  process.stdout.write(`${JSON.stringify(out)}\n`)
}
