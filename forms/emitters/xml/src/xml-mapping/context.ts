import {
  resolveEncodedName,
  type Enum,
  type EnumMember,
  type Model,
  type ModelProperty,
  type Program,
} from "@typespec/compiler";
import { getNs, $lib as xmlLib } from "@typespec/xml";

/** An XML namespace from `@Xml.ns`: its URI and prefix. */
export type Namespace = NonNullable<ReturnType<typeof getNs>>;

/** The inputs every step of building one form's XML mapping needs. */
export interface MappingContext {
  program: Program;
  /** The mapping being built, e.g. `Mappings.grantsGov`. */
  mapping: EnumMember;
  /** The form the mapping reads. */
  form: Model;
  /** A property's JSON name, in the form's casing: the key `mappingDocument` writes it under. */
  name: (prop: ModelProperty) => string;
  /** The root element's namespace. Elements in it are written without a prefix. */
  rootNs: Namespace;
}

/**
 * Where an element's fields are read, as `mappingDocument` reads them: a model, and that
 * model's path below the response, or below the current item inside an `$each`, whose list
 * is in `root`. An `If` fills an object from `then` or `else`, each read in its own scope.
 */
export interface ReadScope {
  from: Model;
  prefix: string;
  root?: Model;
  then?: ReadScope;
  else?: ReadScope;
}

/**
 * Return the mapping key for an element or attribute: its XML name, with a prefix when it's
 * in another namespace than the root.
 */
export function elementKey(
  ctx: MappingContext,
  prop: ModelProperty | Model,
  attribute = false,
): string {
  const name = resolveEncodedName(ctx.program, prop, "application/xml");
  const ns =
    getNs(ctx.program, prop) ??
    (prop.kind === "ModelProperty" && prop.model
      ? getNs(ctx.program, prop.model)
      : undefined);
  // An attribute is unqualified unless prefixed, so it always takes one.
  if (attribute) return `@${ns?.prefix ?? ctx.rootNs.prefix}:${name}`;
  return ns && ns.namespace !== ctx.rootNs.namespace
    ? `${ns.prefix}:${name}`
    : name;
}

/** Every namespace the enum that declares the root's namespace declares, by prefix. */
export function declaredNamespaces(
  program: Program,
  rootNs: { namespace: string; prefix: string },
): Record<string, string> {
  const enums = program.stateSet(xmlLib.stateKeys.nsDeclaration) as Set<Enum>;
  for (const declarations of enums) {
    const members = [...declarations.members.values()];
    if (
      !members.some(
        (m) => m.name === rootNs.prefix && m.value === rootNs.namespace,
      )
    )
      continue;
    return Object.fromEntries(members.map((m) => [m.name, String(m.value)]));
  }
  return { [rootNs.prefix]: rootNs.namespace };
}
