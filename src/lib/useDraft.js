import { useState } from 'react';

/**
 * A local copy of saved content for a form: what's typed, whether it
 * changed, the field errors from saving, undo, and "now saved".
 */
export function useDraft(saved) {
  const [base, setBase] = useState(saved);
  const [draft, setDraft] = useState(saved);
  const [errors, setErrors] = useState({});
  return {
    draft,
    setDraft,
    errors,
    setErrors,
    dirty: JSON.stringify(draft) !== JSON.stringify(base),
    undo: () => {
      setDraft(base);
      setErrors({});
    },
    /** Marks it saved; pass what the server stored if it tidied the values. */
    saved: (value = draft) => {
      setBase(value);
      setDraft(value);
    },
  };
}
