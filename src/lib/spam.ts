/**
 * B2B-outreach scoring for inbound form leads.
 *
 * The problem this solves: the form gets pitched to far more often than it
 * gets used. SEO agencies, web designers and SaaS vendors fill it out because
 * it is the only contact channel on the site.
 *
 * The core heuristic: **a pitch talks about your business, a customer talks
 * about their property.** Real leads say "my driveway", "green on my siding",
 * "my fence". Pitches say "your rankings", "your competitors", "more leads".
 *
 * Design rules, in order of importance:
 *  1. NOTHING IS BLOCKED. This only scores. The row always reaches the Sheet,
 *     with the score and the reasons beside it, so a misfire is visible and
 *     recoverable rather than silently deleted.
 *  2. NO SINGLE SIGNAL DECIDES. Everything is weighted and summed. The vocab
 *     groups are capped so one jargon-heavy sentence can't carry a verdict.
 *  3. PATTERNS MUST BE UNAMBIGUOUS FOR A PRESSURE-WASHING CUSTOMER. This is
 *     why bare "traffic" (foot traffic, traffic film on concrete), bare "rank"
 *     (rank mildew smell) and "per month" (monthly service) are NOT matched,
 *     and why "your website" scores 1 instead of 3 — "I saw your website" is
 *     something a real customer writes.
 *
 * Tune THRESHOLD from the real data in the Sheet, not from guesses.
 */

export const SPAM_THRESHOLD = 5;

/** Area codes in or adjacent to the service area (Mobile Bay + the coast). */
const LOCAL_AREA_CODES = new Set([
  "205", "251", "256", "334", "659", "938", // Alabama (incl. overlays)
  "850", // Florida panhandle
  "228", // Mississippi gulf coast
]);

/**
 * Marketing/SEO vocabulary. A homeowner asking about a driveway has no reason
 * to use any of these. Each phrase here was checked against the question
 * "could a pressure-washing customer plausibly write this?"
 */
const SEO_PATTERNS: Array<[RegExp, string]> = [
  [/\bseo\b/i, "SEO"],
  [/\brank(ing|ings)\b/i, "ranking"],
  [/\brank\s+(higher|#|no\.?\s*1|number\s*1|first|on\s+google|in\s+google)/i, "rank higher"],
  [/\bfirst page\b/i, "first page"],
  [/\bpage (one|1) of google\b/i, "page one of Google"],
  [/\bsearch (engine|results|rankings)/i, "search engine/results"],
  [/\bbacklinks?\b/i, "backlinks"],
  [/\bweb(site)? design\b/i, "web design"],
  [/\bnoticed your\b/i, '"noticed your"'],
  [/\bcame across your\b/i, '"came across your"'],
  [/\bgoogle business profile\b/i, "Google Business Profile"],
  [/\borganic (traffic|search|results)\b/i, "organic traffic"],
  [/\bweb(site)? traffic\b/i, "website traffic"],
  [/\bmore (leads|customers|clients|calls|bookings)\b/i, "more leads/customers"],
  [/\bdigital marketing\b/i, "digital marketing"],
  [/\blead gen(eration)?\b/i, "lead generation"],
  [/\bkeywords?\b/i, "keywords"],
  [/\bgoogle ads\b/i, "Google Ads"],
  [/\bconversion rate\b/i, "conversion rate"],
];

/**
 * SaaS / cold-pitch vocabulary — the shape of an outreach email rather than
 * an inquiry. Includes the opt-out language pitches bolt onto the end, which
 * is one of the most reliable tells there is.
 */
const PITCH_PATTERNS: Array<[RegExp, string]> = [
  [/\bfree trial\b/i, "free trial"],
  [/\b(book|schedule|set up)\s+a\s+(demo|call|time|chat)\b/i, "book a demo/call"],
  [/\$\s?\d[\d,]*\s*\/?\s*(mo\b|month)/i, "$/month pricing"],
  [/\bcancel ?anytime\b/i, "cancel anytime"],
  [/\bunsubscribe\b/i, "unsubscribe"],
  [/\bopt[- ]?out\b/i, "opt-out"],
  [/\breply\s+(no|stop|unsubscribe)\b/i, '"reply no/stop"'],
  [/\bnot interested\b/i, '"not interested"'],
  [/\bno obligation\b/i, "no obligation"],
  [/\bour (software|platform|tool|agency|service helps|team can)\b/i, "our platform/agency"],
  [/\bwe (help|work with|partner with|specialize in)\b/i, "we help/work with"],
  [/\bcase stud(y|ies)\b/i, "case study"],
  [/\bwhite[- ]?label\b/i, "white label"],
  [/\bai[- ]powered\b/i, "AI-powered"],
  [/\bcohort\b/i, "cohort"],
  [/\broi\b/i, "ROI"],
  [/\bb2b\b/i, "B2B"],
  [/\bguarantee(d)?\s+(results|leads|rankings)\b/i, "guaranteed results"],
];

/**
 * Second person aimed at the BUSINESS. "your website" is deliberately absent
 * here and scored separately at 1 — a real customer writes "I saw your
 * website". These phrases have no customer-side reading.
 */
const YOUR_BUSINESS = /\byour (business|company|competitors|rankings?|online presence|brand|google (business )?(profile|listing)|current (website|site|provider))\b/i;

/** Tokens that make a "name" read as a vendor rather than a person. */
const COMPANY_NAME =
  /\b(systems?|solutions?|agency|media|marketing|seo|digital|labs?|ventures?|group|consulting|technolog(y|ies)|software|llc|inc\.?|ltd\.?|co\.)\b/i;

const URL_PATTERN = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|ai|biz|info|xyz|agency|site|online)\b)/i;

export type SpamVerdict = {
  spam: boolean;
  score: number;
  reasons: string;
};

type ScorableLead = {
  name?: string;
  phone?: string;
  email?: string;
  service?: string;
  town?: string;
  message?: string;
};

/** Sum a capped vocabulary group: 2 points per distinct hit, max 4. */
function scoreGroup(
  text: string,
  patterns: Array<[RegExp, string]>
): { points: number; hits: string[] } {
  const hits: string[] = [];
  for (const [re, label] of patterns) {
    if (re.test(text)) hits.push(label);
  }
  return { points: Math.min(hits.length * 2, 4), hits };
}

/** Extract a US area code, or null when the number isn't parseable as one. */
function areaCode(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return digits.slice(0, 3);
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1, 4);
  return null;
}

/**
 * Score a form submission. Pure and side-effect free so it can be reasoned
 * about and tested without a network call.
 */
export function scoreLead(lead: ScorableLead): SpamVerdict {
  const message = (lead.message ?? "").trim();
  const name = (lead.name ?? "").trim();
  const haystack = `${message} ${lead.email ?? ""}`;

  let score = 0;
  const reasons: string[] = [];

  // A link in the message is the single strongest tell. No customer sends one.
  if (URL_PATTERN.test(message)) {
    score += 5;
    reasons.push("URL in message");
  }

  const seo = scoreGroup(haystack, SEO_PATTERNS);
  if (seo.points) {
    score += seo.points;
    reasons.push(`marketing/SEO terms: ${seo.hits.join(", ")}`);
  }

  const pitch = scoreGroup(haystack, PITCH_PATTERNS);
  if (pitch.points) {
    score += pitch.points;
    reasons.push(`pitch language: ${pitch.hits.join(", ")}`);
  }

  if (YOUR_BUSINESS.test(message)) {
    score += 3;
    reasons.push("addresses our business, not their property");
  } else if (/\byour (website|site)\b/i.test(message)) {
    // Weak on its own — a real customer says "I saw your website".
    score += 1;
    reasons.push('mentions "your website"');
  }

  if (message.length > 600) {
    score += 2;
    reasons.push(`long message (${message.length} chars)`);
  }

  if (!(lead.service ?? "").trim() && !(lead.town ?? "").trim()) {
    score += 1;
    reasons.push("no service or town selected");
  }

  const ac = areaCode(lead.phone ?? "");
  if (ac && !LOCAL_AREA_CODES.has(ac)) {
    score += 1;
    reasons.push(`out-of-area phone (${ac})`);
  }

  if (COMPANY_NAME.test(name)) {
    score += 2;
    reasons.push("company-shaped name");
  }

  return {
    spam: score >= SPAM_THRESHOLD,
    score,
    reasons: reasons.join("; "),
  };
}
