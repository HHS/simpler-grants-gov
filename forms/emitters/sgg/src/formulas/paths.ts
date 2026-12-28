import type { Model, ModelProperty } from "@typespec/compiler";

/** An answer's location in the emitted data: its path, and whether any part of it is a list. */
export interface Place {
  at: string[];
  inList: boolean;
  /** The path of the innermost list whose item contains the answer, if any. */
  list?: string[];
}

/** A model the walk is inside, and where. The last one is the model a field is on. */
export interface Scope {
  model: Model;
  place: Place;
}

/** The property a copy made by `model … is` or a spread was made from. */
export function origin(prop: ModelProperty): ModelProperty {
  while (prop.sourceProperty) prop = prop.sourceProperty;
  return prop;
}

/** Remove list indexes from a path, so an answer can be matched to its calculation. */
export const unindexed = (path: string) => path.replace(/\[[^\]]*\]/g, "");
