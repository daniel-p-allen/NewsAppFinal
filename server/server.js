// This is a code comment.
const express = require("express");
const fetch = require("node-fetch");
const path = require("path");
require("dotenv").config();
const sgMail = require("@sendgrid/mail");

const app = express();
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Mailchimp Subscribe Endpoint
app.post("/subscribe", async (req, res) => {
  const { firstName, lastName, email } = req.body;

  if (!firstName || !lastName || !email) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const data = {
    email_address: email,
    status: "subscribed",
    merge_fields: {
      FNAME: firstName,
      LNAME: lastName,
    },
  };

  const url = `https://${process.env.MAILCHIMP_SERVER}.api.mailchimp.com/3.0/lists/${process.env.MAILCHIMP_LIST_ID}/members/`;

  try {
    console.log("Sending data to Mailchimp:", data);
    console.log("Using URL:", url);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `apikey ${process.env.MAILCHIMP_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (response.ok || response.status === 200 || response.status === 201) {
      // If successful send the Sendgrid welcome email
      const msg = {
        to: email,
        from: process.env.EMAIL_FROM,
        templateId: process.env.SENDGRID_TEMPLATE_ID,
        dynamic_template_data: {
          firstName: firstName,
        },
      };

      sgMail
        .send(msg)
        .then(() => {
          console.log("✅ SendGrid welcome email sent");
        })
        .catch((error) => {
          console.error(
            "❌ SendGrid error:",
            error.response?.body || error.message
          );
        });

      return res.status(200).json({ message: "Subscribed successfully!" });
    } else {
      const error = await response.json();
      return res.status(response.status).json({
        error:
          error.detail ||
          JSON.stringify(error) ||
          "Subscription failed.",
      });
    }
  } catch (err) {
    console.error("Error:", err);
    return res
      .status(500)
      .json({ error: "Server error. Please try again later." });
  }
});

// Start Server
app.listen(3000, () => {
  console.log("Server is running on port: 3000");
});
