# SETUP-TODO — Great White Pressure Washing

The single source of "what's left" to take this rebuild live on
`greatwhitepressurewashing.com`. Everything maps to one config file:
**`src/config/site.ts`** unless noted.

Unlike the other rank-and-rent sites, this one has a REAL business behind it
(Dylan's). That unlocks things the phantom-brand sites can't do yet: a
legitimate Google Business Profile, real reviews, and real job photos. Those
are the highest-impact items on this list.

---

## Before launch — DONE (site is live)

- [x] **Deployed to Vercel**, repo `conklbm/great-white-pressure-washing-website`.
- [x] **Lead webhook live and verified end-to-end 2026-07-30.** Apps Script →
      Google Sheet + email, notifying both Dylan and Brooks. Two marked test
      leads confirmed: row written, email delivered, and the attribution
      columns (`source`, `gclid`, `landingPage`) carried through intact.
      **Delete the two `TEST LEAD` rows** when convenient.
      Editing the script later: change the code, save, then
      **Deploy → Manage deployments → pencil → Version: New version → Deploy.**
      Saving alone never updates the live `/exec` URL — it runs a frozen
      snapshot. Editing the deployment in place keeps the same URL, so Vercel
      never needs touching again.
- [x] **GA4** — `G-QN5PNW3Z2F`, live on all pages, production builds only so
      local dev traffic stays out of the property.
      - [ ] Mark `phone_click` and `form_submit` as key events in the GA4 UI.
            Both already fire; `phone_click` carries a placement parameter
            (header / hero / sticky bar / per-town / per-service).
- [x] **Search Console** — verified as a **Domain property** via DNS TXT, so
      it covers apex + www + subdomains and needs no code change.
      - [ ] **Submit `/sitemap.xml`.** This was deliberately held until the
            canonical direction was fixed; it's now safe.
- [x] **Domain live on Vercel**, canonical is **www** with the apex
      308-redirecting to it. Audit passes clean: canonical, sitemap, and
      robots all agree, the site is indexable, and the `.vercel.app` alias
      serves nothing. Re-run any time:
      ```bash
      bash ~/.claude/scripts/check-domain.sh greatwhitepressurewashing.com /services/house-soft-washing great-white-pressure-washing-websit.vercel.app
      ```

## Still open

- [ ] **Republish the Apps Script to turn on spam filtering and job photos.**
      `scripts/leads-apps-script.gs`
      now adds three columns (`Spam`, `Spam Score`, `Spam Reasons`) and skips the
      email when `spam === true`. The site already sends those fields, so until
      the script is republished the new columns stay blank and every pitch keeps
      emailing. Steps:
      1. Open the Sheet → **Extensions → Apps Script**, paste the current
         contents of `scripts/leads-apps-script.gs` over the old code, save.
         **Keep the live `CONFIG` values** (notification emails, any secret).
         Then pick `setupPhotos` in the function menu, click **Run**, and
         approve Drive access. Do this BEFORE step 2: publishing without the
         approval breaks every lead. Share the new "Lead Photos" Drive folder
         with Dylan so the Sheet links open for him.
      2. **Deploy → Manage deployments → pencil → Version: New version → Deploy.**
         Saving alone runs a frozen snapshot; this is the step that matters.
         Editing the existing deployment keeps the same `/exec` URL, so Vercel
         needs no change.
      3. In the Sheet, add two **filter views** (Data → Filter views → Create new):
         - *Leads* — filter `Spam` to show only `FALSE` (and blanks, for the old rows)
         - *Spam* — filter `Spam` to show only `TRUE`
         Filter views are per-person, so they don't change what Dylan sees.
      4. Send one test pitch through the live form and confirm: row appears with
         a score, **no email arrives**.
      5. Send one test lead with a photo and confirm: photo attached to the
         email, and a working link in the `Photos` column.

      Do all this before the photo form goes live. The old script ignores
      photos, so they would be lost without any error.
- [ ] **Skim the flagged rows for the first couple of weeks.** Sort by `Spam Score`
      and check nothing real got caught. The cutoff is `SPAM_THRESHOLD` in
      `src/lib/spam.ts` (currently 5); real leads in testing scored 0–4 and
      pitches 8–18, so there's room, but tune it from the actual rows rather
      than from guesses. `npm run test:spam` must still pass after any change —
      it asserts both directions (real leads stay clean, pitches get flagged).

- [ ] **Confirm the real host stays indexable.**
      `src/proxy.ts` noindexes only known-disposable hosts (`.vercel.app`,
      localhost, raw IPs …), so the real domain can't be caught by it even if
      `siteConfig.url` is wrong — but verify anyway, because a live site
      stuck on noindex is invisible and silent. One command checks both
      sides plus canonical/sitemap/robots agreement:
      ```bash
      bash ~/.claude/scripts/check-domain.sh greatwhitepressurewashing.com /services/house-soft-washing great-white-pressure-washing-websit.vercel.app
      ```
      Want: `✓ indexable` for the real domain and `✓ platform host … is
      noindexed`. Re-run it after any change to `proxy.ts` or the domain.
- [ ] **Publish the business email?** `siteConfig.email` is empty, so the site
      cleanly omits it everywhere. `dylan@greatwhitepressurewashing.com` is a
      live Google Workspace mailbox (confirmed via MX), so it *works* — the
      only question is whether to show it publicly. Setting it adds the
      address to the footer, contact page, legal pages, and schema.
- [ ] **Add an SPF record** for the domain. It has none. Doesn't affect
      *receiving* (so lead notifications are unaffected), but it will hurt
      deliverability of mail Dylan *sends* customers from that address.
- [ ] **Confirm the pricing envelope with Dylan.** Exactly ONE place on the
      site quotes numbers: the homepage FAQ, which says most jobs start
      around $200 and run to $1,000+ depending on size and complexity
      (`src/app/page.tsx`). Every service-page FAQ deliberately avoids hard
      figures and instead explains what drives that service's price, so
      Dylan is never boxed into a number and nothing goes stale. Keep it
      that way — if you add a figure anywhere, make sure it sits inside the
      $200–$1,000+ envelope, or the pages will contradict each other.

## High-impact now (real business = real levers)

- [x] **Google Business Profile — it exists.**
      <https://maps.app.goo.gl/dRNk4c31rrZh5mxB6>. It's linked from the site's
      `LocalBusiness` JSON-LD via `sameAs` (`src/config/site.ts` → `social`),
      which is how Google ties this domain to that listing. Remaining work
      inside the GBP dashboard:
      - [ ] **Confirm the phone is exactly (251) 454-6704** — it must match
            the site and schema character for character. (I could not read it
            programmatically; Maps doesn't serve it in HTML.) Same for the
            business name, which already matches.
      - [ ] Confirm it's set up as a **service-area business** with the
            address hidden — the listing looks like one, and the site's
            schema deliberately emits no `streetAddress` to match. If a
            street address is ever shown there, add it to `siteConfig.address`
            so the two don't disagree.
      - [ ] Primary category **Pressure Washing Service**; add Cleaning
            Service as secondary.
      - [ ] Set the service area to the 9 towns this site covers
            (Mobile County: Mobile, Tillmans Corner, Theodore, Semmes,
            Saraland; Baldwin: Daphne, Spanish Fort, Fairhope, Foley).
      - [ ] Upload the job photos and set hours.
      - [ ] Grab the **review request link** from the dashboard ("Ask for
            reviews") — it's a `g.page/r/…` URL. Save it here; it's what
            Dylan texts customers, and it's what the future reviews section
            will link to.
- [ ] **More job photos from Dylan.** Four real before/afters are already in
      (pulled off his live site): brick soft wash — used in the hero and on
      house washing — plus a driveway and a construction-site washdown.
      Still unphotographed, so those service pages run text-only: **roof
      cleaning, deck/fence, brick & masonry, gutters, and rust removal.**
      Ask Dylan to shoot before/afters on those jobs, then add each to
      `Service.photo` in `src/content/services.ts` (only where the photo
      genuinely shows that service). Upload them to the GBP too.
- [ ] **A working photo of Dylan.** The current one (`/dylan-douglas.jpg`,
      on the homepage and About page) is a hunting photo — authentically
      local, but not him working. A shot of him with the equipment or
      mid-job would convert better; keep the hunting one for social.
- [ ] **Real reviews — and he's already paying for the tool to get them.**
      No review section ships (nothing fabricated), which is the single
      biggest gap on the site. Reviews drive both the GBP's local ranking and
      the conversion decision.
      **Switch on Review Multiplier in QuoteIQ** — automated Google review
      requests, and it's *included* in his Beginner plan, currently unused.
      Point it at the `g.page/r/…` link from the GBP task above. That turns
      review collection into something that happens automatically after every
      job instead of something Dylan has to remember.
      Once a handful of genuine reviews exist, add a reviews section to the
      homepage and service pages quoting them, plus a "leave us a review" CTA.
- [ ] **Trust specifics.** If/when Dylan is insured, add "Insured" to the hero
      trust list and About page — commercial clients ask for a certificate.
      Never ship it unverified.

## To strengthen ranking

- [ ] **Deepen town pages** with anything Dylan learns on the ground (specific
      subdivisions served, real job stories). Uniqueness is the moat —
      content lives in `src/content/towns.ts`.
- [ ] **Publish from the blog runway** (~1–2/month, all fresh writing —
      NEVER reuse posts from the sister Mobile Bay site):
      1. Pressure washing cost guide for the Mobile Bay Area (what drives price)
      2. Soft washing vs pressure washing: which does your house need?
      3. How often should you wash your house on the Gulf Coast?
      4. Roof black streaks explained — and why you never pressure wash shingles
      5. Getting ready for hurricane season: exterior cleaning checklist
      6. Vacation rental curb appeal: what beach-house owners should clean between seasons
      7. Spring pollen in Mobile: when to schedule your wash
      8. HOA mildew notice? Here's how to handle it fast
      9. Paver patios: cleaning without blowing out the joint sand
      10. Oxidized vinyl siding: what cleaning can and can't fix
      11. Gutter brightening vs gutter cleaning — the difference
      12. Pressure washing before painting: why prep matters here
      13. Driveway oil stains: what lifts and what won't
      14. Post-construction washdowns: what builders leave behind
      15. Commercial storefronts: how often to clean, and what it costs
- [ ] Consider 1–2 more area pages ONLY with genuinely unique content
      (candidates: Grand Bay, Bay Minette, Loxley, Robertsdale, Dauphin Island).

## QuoteIQ — the software Dylan actually quotes and invoices in

<https://myquoteiq.com> — a home-service CRM (estimates, invoicing,
scheduling, payments). He's on the **Beginner plan, $74.99/mo**. Researched
2026-07-30. This is where his work actually happens, so the site should feed
it, not compete with it.

**No automated path from the site into QuoteIQ on his plan.** Checked: no
documented API, Zapier, or webhooks at any tier, and the two features that
would capture leads directly — **InstaQuote** (self-quoting widget you embed
on your site) and **InstaSchedule** (self-booking) — are **excluded from
Beginner** and need Pro at $149.99/mo. Also gated: ClientHub texting, and
Email & Text Automation.

- [ ] **Do nothing about integration for now.** Dylan retypes a name and
      phone into QuoteIQ when he acts on a lead — roughly 30 seconds, and
      he's opening it anyway to build the estimate. Against that, Pro costs
      +$900/yr. At a few leads a week the ROI is clearly negative.
- [ ] **If you ever do consider Pro / InstaQuote, know the trade:** an
      embedded third-party widget would replace our form and almost
      certainly drop the `utm_source`/`gclid`/referrer/landing-page
      attribution the site captures on every lead. That data is how you learn
      which town and service pages produce paying work — the whole reason for
      building 40 pages. Don't trade it away lightly. Revisit only if lead
      volume makes manual entry genuinely painful.
- [ ] **Included on Beginner and worth using now:**
      - **Review Multiplier** — automated Google review requests. See the
        reviews item above; this is the highest-value unused thing he owns.
      - **MapMeasure Pro** — satellite property measurement, so he can price
        driveways and roofs from an address without a visit. Worth knowing
        the site's "a call, text, or photo prices most jobs same-day" copy is
        accurate rather than overpromising.
      - **AI Estimator** (photo → quote), consumer financing (Affirm/Klarna
        — marginal at $200–$1,000 jobs, may matter on whole-property work).
- [ ] **Whenever the destination changes**, it's one webhook URL. The lead
      kernel (`src/lib/leads.ts`) is vendor-neutral by design — if QuoteIQ
      ships an API, or he upgrades, or leads should fan out to both the Sheet
      and the CRM, point `LEAD_WEBHOOK_URL` at a Make.com scenario and the
      site never changes.

## Later / structural

- [ ] **AI phone answering (the Twilio path).** The vendor-neutral lead
      kernel and Twilio call routes are built and dormant. If Dylan wants an
      AI agent answering/qualifying calls later: buy a Twilio number, front
      it with the AI service, forward to Dylan's line, and point the number
      in `siteConfig.phone` at it — calls then log to the same Sheet as form
      leads. Playbook: `LEAD-TRACKING.md`.
- [ ] **Rank-and-rent optionality.** The infrastructure keeps the standard
      properties: phone/webhook/forwarding are each one config change, so if
      the arrangement ever changes (e.g., Dylan sells the business or
      graduates and the lead flow gets rented to someone else), it's a
      config swap, not a rebuild.
- [ ] **Legal review.** Skim `/privacy` and `/terms` — update the processor
      list when adding tools (Twilio/AI answering, automation).
