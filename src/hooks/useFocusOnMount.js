import { useEffect, useRef } from 'react';

// Moves focus to an element (usually a step heading) when it appears, so keyboard
// and screen-reader users land at the start of new content after each step changes.
export function useFocusOnMount() {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
