import { Router } from "express";

import { db } from "../db.js";

export const subscribeRoutes = Router();

// One rule, applied to both services: if the key is absent the feature runs a
// clearly-labelled demo path, and nothing throws. This is what closes D6 — the
// old route fetched https://undefined.api.mailchimp.com/... with no key, which
// failed, so the newsletter was dead in any deployment that lacked one.
const hasMailchimp = Boolean(process.env.MAILCHIMP_API_KEY);
const hasSendGrid = Boolean(process.env.SENDGRID_API_KEY);

// Personal data never reaches a log or a shared panel in full (D7). The address
// is masked at the point it is first handled, not assembled whole and trimmed
// later: "daniel@example.com" becomes "d***@example.com".
export function redactEmail(email) {
  const [local, domain] = String(email).split("@");
  if (!domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

// The request a fully-keyed server would send, built once so the demo panel
// shows the real thing rather than a hand-copied approximation. The email is
// already redacted here. Verified against the live docs on 2026-07-24; see
// docs/DESIGN.md §5.
function describeRequests({ firstName, lastName, email }) {
  const masked = redactEmail(email);

  return {
    mailchimp: {
      endpoint: `POST https://${
        process.env.MAILCHIMP_SERVER || "<server>"
      }.api.mailchimp.com/3.0/lists/${
        process.env.MAILCHIMP_LIST_ID || "<list_id>"
      }/members`,
      params: {
        email_address: masked,
        status: "subscribed",
        "merge_fields.FNAME": firstName,
        "merge_fields.LNAME": lastName,
      },
    },
    sendgrid: {
      endpoint: "POST https://api.sendgrid.com/v3/mail/send",
      params: {
        to: masked,
        template_id: process.env.SENDGRID_TEMPLATE_ID || "d-…",
        "dynamic_template_data.firstName": firstName,
      },
    },
  };
}

const upsertSubscriber = db.prepare(
  `INSERT INTO subscribers (email, firstName, lastName, createdAt)
   VALUES (?, ?, ?, ?)
   ON CONFLICT(email) DO UPDATE SET firstName = excluded.firstName,
                                    lastName  = excluded.lastName`
);

subscribeRoutes.post("/", async (req, res) => {
  const { firstName, lastName, email } = req.body ?? {};

  if (!firstName || !lastName || !email) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const normalised = String(email).trim().toLowerCase();

  // Recorded locally in every mode. In demo mode SQLite is the store; in live
  // mode Mailchimp is, and keeping a local copy as well lets the site count its
  // own subscribers without a round trip.
  upsertSubscriber.run(normalised, firstName, lastName, Date.now());

  // Demo path — no Mailchimp key. Nothing is sent anywhere.
  if (!hasMailchimp) {
    // A log line proves the flow ran, and carries only the masked address.
    console.log(`Newsletter: recorded ${redactEmail(normalised)} (demo mode, nothing sent)`);

    return res.json({
      mode: "demo",
      message: "You're subscribed. This is a demo — no email was sent and no key is set.",
      request: describeRequests({ firstName, lastName, email: normalised }),
    });
  }

  // Live path — subscribe through Mailchimp, then send the welcome email if
  // SendGrid is also configured.
  const url = `https://${process.env.MAILCHIMP_SERVER}.api.mailchimp.com/3.0/lists/${process.env.MAILCHIMP_LIST_ID}/members`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `apikey ${process.env.MAILCHIMP_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email_address: normalised,
        status: "subscribed",
        merge_fields: { FNAME: firstName, LNAME: lastName },
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return res
        .status(response.status)
        .json({ error: error.detail || "Subscription failed." });
    }

    if (hasSendGrid) {
      await sendWelcomeEmail({ firstName, email: normalised });
    }

    return res.json({ mode: "live", message: "Subscribed successfully!" });
  } catch {
    // The upstream error is not forwarded verbatim: it can carry request
    // context, and the address is in scope here.
    return res
      .status(502)
      .json({ error: "Could not reach the subscription service." });
  }
});

// SendGrid is imported lazily and only when a key is set, so a keyless clone
// never needs the package to run the demo. sgMail.setApiKey(undefined) throws
// on its own string check, which used to crash the server at import — the exact
// no-keys case this rewrite exists for.
async function sendWelcomeEmail({ firstName, email }) {
  try {
    const { default: sgMail } = await import("@sendgrid/mail");
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);

    await sgMail.send({
      to: email,
      from: process.env.EMAIL_FROM,
      templateId: process.env.SENDGRID_TEMPLATE_ID,
      dynamic_template_data: { firstName },
    });
    console.log(`Newsletter: welcome email sent to ${redactEmail(email)}`);
  } catch (error) {
    // A failed welcome email must not fail the subscription — the person is
    // already on the list. The address is redacted even in the error path.
    console.error(
      `Newsletter: welcome email to ${redactEmail(email)} failed:`,
      error?.response?.body || error?.message
    );
  }
}
