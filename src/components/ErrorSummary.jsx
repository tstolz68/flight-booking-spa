export default function ErrorSummary({ count, subject }) {
  if (count === 0) return null;
  return (
    <div role="alert" className="error-summary">
      There {count === 1 ? 'is 1 problem' : `are ${count} problems`} with {subject}. Please fix the
      highlighted fields.
    </div>
  );
}
