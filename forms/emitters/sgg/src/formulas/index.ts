/*
  simpler-forms' `@Populate.value` calculations, emitted as the API's named population rules.

  - index.ts   `Formulas`, which `ruleSchema()` asks for each field's rule as it walks the form
  - check.ts   which calculations the API's rules can run
  - paths.ts   an answer's place in the emitted data
  - rules.ts   the API rule for each calculation, and the value types it reads
*/
import type { Model, ModelProperty, Program } from "@typespec/compiler";
import {
  jsonPropertyName,
  resolvePopulation,
  type Population,
} from "simpler-forms";

import { reportDiagnostic } from "../lib.js";
import { calculationProblem, populated } from "./check.js";
import { origin, unindexed, type Place } from "./paths.js";
import { apiRule, stageRule, type Json } from "./rules.js";

export type { Place, Scope } from "./paths.js";

/**
 * The `@Populate.value` calculations in one form, keyed by the answer's path. The API runs
 * them in `order`, so a total of totals runs after the totals it adds up.
 */
export class Formulas {
  private readonly byPath = new Map<string, Population>();
  private readonly key: (prop: ModelProperty) => string;
  /** Calculations already reported, so a model used at several places reports once. */
  private readonly reported = new Set<ModelProperty>();

  constructor(
    private readonly p: Program,
    form: Model,
    casing: "preserve" | "snake",
  ) {
    this.key = (prop) => jsonPropertyName(p, prop, casing);
    // simpler-forms' `$onValidate` reports the population's diagnostics.
    const { populations } = resolvePopulation(p, form, { name: this.key });
    for (const population of populations)
      this.byPath.set(population.path.map(this.key).join("."), population);
  }

  /** Return the rule for the answer at `place`, or undefined when it isn't calculated. */
  rules(prop: ModelProperty, place: Place): Json | undefined {
    const population = this.byPath.get(unindexed(place.at.join(".")));
    if (!population) return undefined;
    const phase = populated(this.p, prop);
    if (phase) {
      this.once(prop, (target) =>
        reportDiagnostic(this.p, {
          code: "conflicting-formula",
          target,
          format: { name: prop.name, phase },
        }),
      );
      return undefined;
    }
    const stage = stageRule(population.stage);
    const problem =
      (stage ? undefined : `it runs in stage ${population.stage.name}`) ??
      calculationProblem(this.p, population);
    const rule = problem ? undefined : apiRule(population, this.key);
    if (!stage || !rule) {
      this.unsupported(prop, problem ?? "the API has no rule for it");
      return undefined;
    }
    if (population.order > 1) rule.order = population.order;
    return { [stage]: rule };
  }

  /** Report a calculation on an attachment, whose answer is an upload's id. */
  rejectAttachment(prop: ModelProperty, place: Place): void {
    if (this.byPath.has(unindexed(place.at.join("."))))
      this.unsupported(
        prop,
        "it's an attachment, which the API doesn't calculate",
      );
  }

  private unsupported(prop: ModelProperty, reason: string): void {
    this.once(prop, (target) =>
      reportDiagnostic(this.p, {
        code: "unsupported-formula",
        target,
        format: { name: prop.name, reason },
      }),
    );
  }

  /** Report a problem with a calculation once, however many places its model is used at. */
  private once(
    prop: ModelProperty,
    report: (target: ModelProperty) => void,
  ): void {
    const original = origin(prop);
    if (this.reported.has(original)) return;
    this.reported.add(original);
    report(original);
  }
}
