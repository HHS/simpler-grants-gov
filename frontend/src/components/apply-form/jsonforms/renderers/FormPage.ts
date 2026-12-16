"use client";

import { createContext, useContext } from "react";

/*
  What renderers ask of the page around the form, beyond JSON Forms' own state.
*/

export type FormPageValue = {
  /** Tell the page a list entry was removed, so it can move later entries' warnings up. */
  removeListEntry: (path: string, index: number) => void;
};

const NO_PAGE: FormPageValue = { removeListEntry: () => undefined };

export const FormPage = createContext<FormPageValue>(NO_PAGE);

export const useFormPage = (): FormPageValue => useContext(FormPage);
