import { useEffect, useState } from 'react';

// Like useState, but remembers the value in localStorage between visits.
export function useStoredState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : JSON.parse(saved);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable; the filter then just isn't remembered.
    }
  }, [key, value]);

  return [value, setValue];
}
