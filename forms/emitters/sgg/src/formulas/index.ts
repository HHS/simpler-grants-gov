/*
  simpler-forms' `@Populate.value` values, emitted as the API's `expression` and `prefill` rules.

  - index.ts   `Formulas`, which `ruleSchema()` asks for each field's rule as it walks the form
  - paths.ts   an answer's place in the emitted data
  - rules.ts   the API rule for each calculation, and how it writes the result
*/
import type { Model, ModelProperty, Program } from "@typespec/compiler";
import {
  expressionFields,
  expressionJson,
  jsonPropertyName,
  resolvePopulation,
  type Population,
} from "simpler-forms";

import { reportDiagnostic, stateKeys } from "../lib.js";
import { origin, unindexed, type Place } from "./paths.js";
import { expressionRule, stageRule, type Json } from "./rules.js";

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
    private readonly form: Model,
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
    if (population.when && this.conditionReadsSources(population)) {
      this.unsupported(
        prop,
        "its condition reads Sources, and the API checks a condition against the form's answers",
      );
      return undefined;
    }
    if (stage && population.sources.length)
      return this.prefill(prop, population, stage);
    if (!stage) {
      this.unsupported(prop, `it runs in stage ${population.stage.name}`);
      return undefined;
    }
    const rule = expressionRule(this.p, population);
    if (population.order > 1) rule.order = population.order;
    return { [stage]: { ...rule, ...this.condition(population) } };
  }

  /** Return the rule's `when`: the value's condition, if it has one. */
  private condition(population: Population): Json {
    return population.when ? { when: population.when.json as Json } : {};
  }

  private conditionReadsSources(population: Population): boolean {
    const sources = population.sources[0]?.model;
    return expressionFields(population.when!.expression).some(
      (f) => f.input === sources,
    );
  }

  /**
   * Return the `prefill` rule for a value read from `Sources`, which the API evaluates
   * against the sources alone. Report a value that also reads the form's answers.
   */
  private prefill(
    prop: ModelProperty,
    population: Population,
    stage: string,
  ): Json | undefined {
    const sources = population.sources[0].model;
    if (
      expressionFields(population.expression).some((f) => f.input !== sources)
    ) {
      this.unsupported(
        prop,
        "it reads the form's answers and Sources together, and the prefill rule reads only Sources",
      );
      return undefined;
    }
    if (!this.p.stateMap(stateKeys.priority).has(this.form))
      this.once(prop, (target) =>
        reportDiagnostic(this.p, {
          code: "prefill-without-priority",
          target,
          format: { name: prop.name },
        }),
      );
    return {
      [stage]: {
        rule: "prefill",
        expression: expressionJson(population.expression, { name: this.key }),
        ...(population.order > 1 ? { order: population.order } : {}),
        ...this.condition(population),
      },
    };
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

/** The population phase of an answer the API fills itself, if it has one. */
function populated(
  p: Program,
  prop: ModelProperty,
): "pre" | "post" | undefined {
  if (p.stateMap(stateKeys.prePopulation).has(prop)) return "pre";
  if (p.stateMap(stateKeys.postPopulation).has(prop)) return "post";
  return undefined;
}
