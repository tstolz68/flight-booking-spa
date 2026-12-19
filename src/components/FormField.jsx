import { cloneElement } from 'react';

// Wires a label, input, and inline error together so the error is announced
// with the field (aria-describedby) and the field is flagged as invalid.
export default function FormField({ id, label, error, children }) {
  const errorId = `${id}-error`;
  const control = cloneElement(children, {
    id,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': error ? errorId : undefined,
  });

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {control}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
