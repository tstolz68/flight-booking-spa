// Announces a failed server request, with an optional retry action.
export default function RequestError({ message, onRetry }) {
  if (!message) return null;
  return (
    <div role="alert" className="error-summary">
      {message}
      {onRetry && (
        <>
          {' '}
          <button type="button" className="button button--link button--inline" onClick={onRetry}>
            Try again
          </button>
        </>
      )}
    </div>
  );
}
