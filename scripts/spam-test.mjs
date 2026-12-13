/**
 * Validates the lead spam scorer in BOTH directions.
 *
 * A check that only ever passes is worthless, and one that cries wolf is worse
 * than none — so this asserts that real-sounding leads stay CLEAN and that
 * real B2B pitches get FLAGGED. The "trap" cases exist because a
 * pressure-washing customer can legitimately write "rank mildew smell",
 * "foot traffic", "lead paint" and "I saw your website".
 *
 * Usage:  node --experimental-strip-types scripts/spam-test.mjs
 */

import { scoreLead, SPAM_THRESHOLD } from "../src/lib/spam.ts";

let passed = 0;
let failed = 0;

function check(label, lead, shouldFlag) {
  const v = scoreLead(lead);
  const ok = v.spam === shouldFlag;
  if (ok) passed++;
  else failed++;
  const mark = ok ? "PASS" : "FAIL";
  const want = shouldFlag ? "flag" : "clean";
  console.log(
    `${mark}  [${String(v.score).padStart(2)}] want ${want.padEnd(5)} ${label}`
  );
  if (!ok || process.env.VERBOSE) {
    console.log(`        reasons: ${v.reasons || "(none)"}`);
  }
}

console.log(`Threshold: score >= ${SPAM_THRESHOLD} is flagged\n`);
console.log("── Real leads (must stay CLEAN) ─────────────────────────────");

check("typical driveway inquiry", {
  name: "Angela Price", phone: "(251) 555-0134", email: "angela@gmail.com",
  service: "Driveway & Concrete Cleaning", town: "Mobile",
  message: "My driveway is green and the sidewalk has mildew. Can you give me a quote?",
}, false);

check("short, no dropdowns picked", {
  name: "Mike", phone: "251-555-0182",
  message: "How much to wash a two story house?",
}, false);

check("out-of-state owner of a local rental (hardest real case)", {
  name: "Karen Mitchell", phone: "614-555-0199", email: "kmitchell@yahoo.com",
  message:
    "We own a rental property in Fairhope and the vinyl siding has gotten pretty green on the shaded side. " +
    "The deck out back needs attention too, it has turned gray and some boards have mildew. We live in Ohio " +
    "and would like this handled before our next guests arrive in March. Please let me know what you would " +
    "charge and whether you need someone on site when you come out.",
}, false);

check('trap: customer says "I saw your website"', {
  name: "Dana Whitfield", phone: "2515550147", town: "Daphne",
  message: "I saw your website and would like my fence cleaned. When can you come out?",
}, false);

check("trap: rank / traffic / lead paint / monthly in one message", {
  name: "Ray Boudreaux", phone: "251-555-0121", service: "House Washing",
  message:
    "There is a rank mildew smell on the north side. The driveway gets a lot of foot traffic and the old " +
    "shed may have lead paint on it. Would you quote monthly service at $150 per month?",
}, false);

check("trap: long but genuine, out of area, no dropdowns", {
  name: "Priscilla Hodge", phone: "404-555-0188",
  message:
    "Good afternoon. I am handling the sale of my late mother's house on Dauphin Island and the whole exterior " +
    "needs attention before photos are taken next month. The vinyl siding is covered in green algae on three " +
    "sides, the concrete driveway has rust stains near the hose bib, and the screened porch has not been " +
    "touched in years. There is also a detached garage with a metal roof that has streaking. I will not be in " +
    "town for the work but my brother can let you in and I can pay by card over the phone. Could someone come " +
    "out and look at it, and let me know roughly what the whole job would run and how long it would take?",
}, false);

console.log("\n── B2B outreach (must be FLAGGED) ───────────────────────────");

check("SaaS pitch with link", {
  name: "Jordan at FollowThrough Systems", phone: "415-555-0102",
  email: "jordan@followthrough.io",
  message:
    "Hi, I noticed your business is getting leads but may be losing them to slow follow-up. Our AI-powered " +
    "platform texts every lead within 60 seconds. Free trial, cancel anytime, $97/mo after. Book a demo at " +
    "https://followthrough.io/demo — reply no thanks if not interested.",
}, true);

check("short SEO pitch, no link", {
  name: "Growth Labs", phone: "888-555-0170", email: "team@growthlabs.co",
  message:
    "Hi, I noticed your website isn't ranking on the first page of Google for pressure washing in Mobile. " +
    "We help local contractors fix that. Interested?",
}, true);

check("SEO pitch, local-looking phone, personal name", {
  name: "Chris Daniels", phone: "251-555-0190", email: "chris@rankfirst.net",
  message:
    "Quick question about your Google business profile. Your competitors are outranking you for the keywords " +
    "that matter. I ran an audit and found some easy wins on backlinks.",
}, true);

check("web design pitch", {
  name: "Priya Sharma", phone: "347-555-0163",
  message:
    "Hello! I came across your site and thought the web design could use a refresh to improve your conversion " +
    "rate. We specialize in websites for home service businesses. Can we schedule a call this week?",
}, true);

check("long agency pitch with opt-out", {
  name: "Marcus Webb", phone: "702-555-0144", email: "marcus@apexdigitalmedia.com",
  message:
    "Hi there, I will keep this brief. We are a digital marketing agency that works with pressure washing " +
    "companies across the southeast. We guarantee results in 90 days: more leads, better search rankings and " +
    "a measurable ROI. Our case studies show an average of 40 additional booked jobs per month. We handle " +
    "SEO, Google Ads and lead generation under one roof, white label if you prefer. Happy to send over a " +
    "proposal, no obligation. If this is not a fit, just reply stop and I will take you off the list.",
}, true);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
