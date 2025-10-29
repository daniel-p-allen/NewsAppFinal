// Import BrowserRouter to set up page navigation.
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Import page components for routing.
import HomePage from "./pages/HomePage";
import NewPostPage from "./pages/NewPostPage";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import FindQuestion from "./pages/FindQuestion";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

// Import new premium-related pages
import PricingPlans from "./pages/PricingPlans";
import PaymentPage from "./pages/PaymentPage";
import PremiumDashboard from "./pages/PremiumDashboard";
import ArticleDetailPage from "./pages/ArticleDetailPage";
import CheckoutSuccess from "./pages/CheckoutSuccess";
import "./App.css";

function App() {
  return (
    <Router>
      <Routes>
        {/* Wrap all routes with Layout so NavBar + Footer are always shown */}
        <Route element={<Layout />}>
          {/* Home page */}
          <Route path="/" element={<HomePage />} />
          
          
          {/* New Post page (requires login) */}
          <Route
            path="/post"
            element={
              <ProtectedRoute>
                <NewPostPage />
              </ProtectedRoute>
            }
          />

          {/* Login page */}
          <Route path="/login" element={<Login />} />

          {/* Signup page */}
          <Route path="/signup" element={<SignUp />} />

          {/* Detail page */}
          <Route path="/articles/:id" element={<ArticleDetailPage />} />

          {/* Find Questions page (requires login) */}
          <Route
            path="/find-question"
            element={
              <ProtectedRoute>
                <FindQuestion />
              </ProtectedRoute>
            }
          />

          {/* Pricing plans page (requires login) */}
          <Route
            path="/plans"
            element={
              <ProtectedRoute>
                <PricingPlans />
              </ProtectedRoute>
            }
          />

          {/* Payment page (redirects to Stripe checkout) */}
          <Route
            path="/pay"
            element={
              <ProtectedRoute>
                <PaymentPage />
              </ProtectedRoute>
            }
          />
          
          {/* New success page route */}
          <Route path="/checkout-success" element={<CheckoutSuccess />} />
          {/* Premium dashboard (only visible after upgrade) */}
          <Route
            path="/premium/dashboard"
            element={
              <ProtectedRoute>
                <PremiumDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback for unknown routes */}
          <Route path="*" element={<HomePage />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
