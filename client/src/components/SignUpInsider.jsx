// client/src/components/SignUpInsider.jsx
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

export default function SignUpInsider() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  // Load signed-in user's profile if available
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirstName("");
        setLastName("");
        setEmail("");
        return;
      }

      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          const { firstName = "", lastName = "", email = user.email || "" } =
            snap.data();
          setFirstName(firstName);
          setLastName(lastName);
          setEmail(email);
          return;
        }
      } catch (e) {
        console.warn("Could not read Firestore user profile:", e?.message);
      }

      // Fallback if no Firestore doc
      const dn = (user.displayName || "").trim();
      const [fn = "", ln = ""] = dn ? dn.split(/\s+/, 2) : [];
      setFirstName(fn);
      setLastName(ln);
      setEmail(user.email || "");
    });

    return () => unsub();
  }, []);

  const handleSubscribe = async () => {
    setMessage({ text: "", type: "" });

    if (!firstName || !lastName || !email) {
      setMessage({ text: "All fields are required.", type: "error" });
      return;
    }

    try {
      setLoading(true);

      const res = await fetch("/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setMessage({
          text:
            data.message ||
            "✅ Successfully subscribed! Check your inbox.",
          type: "success",
        });
      } else {
        setMessage({
          text: data.error || "❌ Subscription failed.",
          type: "error",
        });
      }
    } catch (err) {
      setMessage({ text: "❌ Error connecting to server.", type: "error" });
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
