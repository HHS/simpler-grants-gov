"use client";

import { useEffect, useRef } from "react";

/**
 * Call `onChange` with the select's value each time the applicant changes the select with
 * this id. An uncontrolled SGG select doesn't report its changes, so read them from the
 * browser's change event instead. Pass no id to listen to nothing.
 */
export const useSelectChange = (
  id: string | undefined,
  onChange: ((value: string) => void) | undefined,
): void => {
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });
  useEffect(() => {
    if (!id) return;
    const listener = (event: Event) => {
      if (event.target instanceof HTMLSelectElement && event.target.id === id) {
        latest.current?.(event.target.value);
      }
    };
    document.addEventListener("change", listener);
    return () => document.removeEventListener("change", listener);
  }, [id]);
};
