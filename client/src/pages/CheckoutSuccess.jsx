import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { auth } from "../firebase";
import { getFirestore, doc, setDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function CheckoutSuccess() {
  const db = getFirestore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // safer than updateDoc → creates field if missing
          const userRef = doc(db, "users", user.uid);
          await setDoc(userRef, { isPremium: true }, { merge: true });
          console.log("✅ User marked as premium in Firestore");
        } catch (err) {
          console.error("❌ Error updating premium status:", err);
        }
      } else {
        console.warn("No authenticated user found after checkout.");
      }
    });

    return () => unsubscribe();
  }, [db]);

  return (
    <div className="max-w-xl mx-auto text-center py-16">
      <h1 className="text-3xl font-bold mb-4">Payment Successful</h1>
      <p className="text-gray-600 mb-8">
        Your subscription is now active. Thank you for upgrading!
      </p>

      <Link
        to="/premium/dashboard"
        className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700"
      >
        Go to Premium Dashboard
      </Link>

      <p className="mt-6 text-sm text-gray-500">
        If you are not logged in, please{" "}
        <Link to="/login" className="text-blue-600 underline">
          log in
        </Link>{" "}
        again to access premium features.
      </p>
    </div>
  );
}
