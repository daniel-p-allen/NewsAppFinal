// client/src/components/SignUpInsider.jsx
import { useEffect, useState } from "react";
import { api } from "../api";
import { useCurrentUser } from "../auth";

export default function SignUpInsider() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  const { user } = useCurrentUser();

  // Prefill from the signed-in user. The Firestore lookup and its displayName
  // fallback are gone: the session already carries the name and address, so
  // there is nothing to go and fetch.
  useEffect(() => {
    setFirstName(user?.firstName ?? "");
    setLastName(user?.lastName ?? "");
    setEmail(user?.email ?? "");
  }, [user]);

  const handleSubscribe = async () => {
    setMessage({ text: "", type: "" });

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
    </section>
  );
}
