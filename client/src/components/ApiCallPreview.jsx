// Renders one API call — endpoint and parameters — as the server described it.
// Shared by the checkout and newsletter demo panels so "show the real request"
// looks the same everywhere and is written once. The server builds the object,
// including any redaction, so nothing is formatted or masked here.
export default function ApiCallPreview({ endpoint, params }) {
  return (
    <pre className="bg-white border rounded p-3 overflow-x-auto text-xs leading-relaxed">
      {endpoint}
      {"\n"}
      {Object.entries(params)
        .map(([key, value]) => `${key}: ${value}`)
        .join("\n")}
    </pre>
  );
}
