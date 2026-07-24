import React from "react";

// Without this, an unexpected render error takes the whole app to a blank white
// screen. React only catches those in a class component with these lifecycles,
// so this one exists solely to show a fallback and a way back instead.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Logged for a developer; never shown to the user.
    console.error("Render error:", error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto px-6 py-20 text-center">
          <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
          <p className="text-gray-600 mb-6">
            The page hit an unexpected error. Reloading usually fixes it.
          </p>
          <a
            href="/"
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Back to home
          </a>
        </div>
      );
    }

    return this.props.children;
  }
}
