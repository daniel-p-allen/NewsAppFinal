import { Router } from "express";
import sgMail from "@sendgrid/mail";

export const subscribeRoutes = Router();

// Carried over from the original server.js so the newsletter keeps working
// while the API is being built. The demo/real split and the missing-backend
// problem (D6) are M5's job. Three things changed even now:
//
//   1. setApiKey is only called when there is a key. sgMail.setApiKey(undefined)
//      throws on the string check, which crashed the server at import time —
//      exactly the no-keys case this rewrite is for.
//   2. node-fetch is gone. fetch is global from Node 18 on, and the dependency
//      was a CommonJS module in a package that is now ESM.
//   3. The line that logged the subscriber's name and email is deleted (D7).
//      It was not going to be carried across a commit: personal data does not
//      go to a log, and "we'll fix it at M5" is not a reason to write it again.
const hasSendGrid = Boolean(process.env.SENDGRID_API_KEY);
if (hasSendGrid) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

subscribeRoutes.post("/", async (req, res) => {
  const { firstName, lastName, email } = req.body ?? {};

  if (!firstName || !lastName || !email) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const data = {
    email_address: email,
    status: "subscribed",
    merge_fields: { FNAME: firstName, LNAME: lastName },
  };

  const url = `https://${process.env.MAILCHIMP_SERVER}.api.mailchimp.com/3.0/lists/${process.env.MAILCHIMP_LIST_ID}/members/`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `apikey ${process.env.MAILCHIMP_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (response.ok) {
      if (hasSendGrid) {
        sgMail
          .send({
            to: email,
            from: process.env.EMAIL_FROM,
            templateId: process.env.SENDGRID_TEMPLATE_ID,
            dynamic_template_data: { firstName },
          })
          .then(() => console.log("SendGrid welcome email sent"))
          .catch((error) =>
            console.error("SendGrid error:", error.response?.body || error.message)
          );
      }
      return res.status(200).json({ message: "Subscribed successfully!" });
    }

    const error = await response.json().catch(() => ({}));
    return res
      .status(response.status)
      .json({ error: error.detail || "Subscription failed." });
  } catch {
    return res
      .status(500)
      .json({ error: "Server error. Please try again later." });
  }
});
