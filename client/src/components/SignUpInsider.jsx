// client/src/components/SignUpInsider.jsx
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api";
import { useCurrentUser } from "../auth";
import ApiCallPreview from "./ApiCallPreview";

export default function SignUpInsider() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });
  const [demo, setDemo] = useState(null);
  const [loading, setLoading] = useState(false);

  const { user } = useCurrentUser();
  const location = useLocation();

  // Prefill from the signed-in user. The Firestore lookup and its displayName
  // fallback are gone: the session already carries the name and address, so
  // there is nothing to go and fetch.
  useEffect(() => {
    setFirstName(user?.firstName ?? "");
    setLastName(user?.lastName ?? "");
    setEmail(user?.email ?? "");
  }, [user]);

  // The footer is part of the shared Layout, so this one component instance
  // lives across every page. Without this, a success message and its demo
  // panel stayed open after navigating to an unrelated page. Clear them on
  // each route change.
  useEffect(() => {
    setMessage({ text: "", type: "" });
    setDemo(null);
  }, [location.pathname]);

  const handleSubscribe = async () => {
    setMessage({ text: "", type: "" });
    setDemo(null);

    if (!firstName || !lastName || !email) {
      setMessage({ text: "All fields are required.", type: "error" });
      return;
    }

    try {
      setLoading(true);

      const data = await api.subscribe({ firstName, lastName, email });

      setMessage({
        text: data?.message || "✅ Successfully subscribed!",
        type: "success",
      });
      // In demo mode the response carries the request a keyed server would have
      // made; showing it is how a reviewer sees the newsletter is wired.
      if (data?.mode === "demo") setDemo(data.request);
    } catch (err) {
      setMessage({
        text: err.message || "❌ Subscription failed.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-gray-100 py-2 px-6 w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-center">
        <label className="font-bold whitespace-nowrap">
          SIGN UP FOR OUR DAILY INSIDER
        </label>

        <input
          type="text"
          placeholder="First Name"
          className="px-2 py-1 border rounded w-1/2 max-w-xs"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />

        <input
          type="text"
          placeholder="Last Name"
          className="px-2 py-1 border rounded w-1/2 max-w-xs"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />

        <input
          type="email"
          placeholder="Email"
          className="px-2 py-1 border rounded w-1/2 max-w-xs"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <button
          className="px-4 py-1 bg-gray-400 rounded disabled:opacity-50"
          onClick={handleSubscribe}
          disabled={loading}
        >
          {loading ? "Submitting..." : "Subscribe"}
        </button>
      </div>

      {message.text && (
        <p
          className={`mt-2 text-sm ${
            message.type === "success" ? "text-green-600" : "text-red-600"
          }`}
        >
          {message.text}
        </p>
      )}

      {demo && (
        <div className="mt-3 mx-auto max-w-2xl border border-amber-300 bg-amber-50 rounded-lg p-4 text-left text-xs text-gray-800">
          <p className="font-semibold text-amber-800 mb-2">
            With keys set, the server would send:
          </p>
          <p className="mb-1 font-medium">Mailchimp — add to the list</p>
          <ApiCallPreview
            endpoint={demo.mailchimp.endpoint}
            params={demo.mailchimp.params}
          />
          <p className="mt-3 mb-1 font-medium">SendGrid — welcome email</p>
          <ApiCallPreview
            endpoint={demo.sendgrid.endpoint}
            params={demo.sendgrid.params}
          />
          <p className="mt-2 text-gray-600">
            The email address is masked; the server never puts it in a log or
            this panel in full.
          </p>
        </div>
      )}
    </section>
  );
}
