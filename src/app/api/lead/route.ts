import { NextResponse } from "next/server";

import type { Attribution } from "@/lib/attribution";
import { emptyLead, forwardLead } from "@/lib/leads";
import { isValidPhoto, MAX_PHOTOS } from "@/lib/photos";
import { scoreLead } from "@/lib/spam";

/**
 * Website form intake — a thin adapter over the vendor-neutral lead kernel
 * (src/lib/leads.ts). Validates, normalizes to a `LeadRecord`, and forwards
 * to the configured webhook (Google Sheet → renter). Re-pointing to a new
 * renter is a webhook-side change; this code never changes.
 *
 * Spam defense, in layers:
 *   1. Honeypot field    — drops dumb bots outright.
 *   2. Required fields   — name + dialable phone.
 *   3. scoreLead()       — grades B2B outreach (SEO/web-design/SaaS pitches),
 *                          which is what actually fills this form. It SCORES,
 *                          it does not block: every row still reaches the
 *                          Sheet with its score and reasons, and the Apps
 *                          Script suppresses only the email. A misfire is
 *                          therefore visible and recoverable, never deleted.
 *
 * The sender always gets a 200 either way, so a spammer can't iterate against
 * the filter to find what gets through.
 *
 * If volume ever outgrows this, add Cloudflare Turnstile here (verify the
 * token server-side before forwarding).
 */

type LeadBody = {
  name?: string;
  phone?: string;
  email?: string;
  service?: string;
  town?: string;
  message?: string;
  company?: string; // honeypot
  attribution?: Attribution | null;
  photos?: unknown; // base64 JPEGs, shrunk in the browser
  photosMissed?: unknown; // set when the form had to resend without photos
};

export async function POST(request: Request) {
  let body: LeadBody;
  try {
    body = (await request.json()) as LeadBody;
  } catch {
    return NextResponse.json(
      { data: null, error: "Invalid request body", status: 400 },
      { status: 400 }
    );
  }

  // Honeypot filled → bot. Return success so the bot learns nothing.
  if (body.company && body.company.trim() !== "") {
    return NextResponse.json({ data: { ok: true }, error: null, status: 200 });
  }

  const name = (body.name ?? "").toString().trim().slice(0, 200);
  const phone = (body.phone ?? "").toString().trim().slice(0, 40);
  if (!name || !phone) {
    return NextResponse.json(
      { data: null, error: "Name and phone are required", status: 400 },
      { status: 400 }
    );
  }
  // must contain at least 7 digits to be a dialable number
  if ((phone.match(/\d/g) ?? []).length < 7) {
    return NextResponse.json(
      { data: null, error: "Enter a valid phone number", status: 400 },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").toString().trim().slice(0, 200);
  const service = (body.service ?? "").toString().trim().slice(0, 100);
  const town = (body.town ?? "").toString().trim().slice(0, 100);
  const message = (body.message ?? "").toString().trim().slice(0, 2000);

  const verdict = scoreLead({ name, phone, email, service, town, message });

  // A bad photo is dropped, never a reason to reject the lead.
  const sentPhotos = Array.isArray(body.photos) ? body.photos : [];
  const photos = sentPhotos.slice(0, MAX_PHOTOS).filter(isValidPhoto);
  const photosMissed =
    sentPhotos.length > photos.length || Number(body.photosMissed) > 0;
  const photoNote = photosMissed
    ? "[Some photos didn't come through. Ask the customer to text them.]"
    : "";

  const a = body.attribution ?? null;
  const lead = emptyLead({
    type: "form",
    name,
    phone,
    email,
    service,
    town,
    message: [message, photoNote].filter(Boolean).join("\n\n"),
    photos,
    spam: verdict.spam,
    spamScore: verdict.score,
    spamReasons: verdict.reasons,
    source: a?.source ?? "",
    medium: a?.medium ?? "",
    campaign: a?.campaign ?? "",
    gclid: a?.gclid ?? "",
    referrer: a?.referrer ?? "",
    landingPage: a?.landingPage ?? "",
  });

  try {
    await forwardLead(lead);
  } catch (err) {
    console.error("[lead] Webhook forward failed:", err);
    return NextResponse.json(
      { data: null, error: "Could not deliver lead", status: 502 },
      { status: 502 }
    );
  }

  return NextResponse.json({ data: { ok: true }, error: null, status: 200 });
}
