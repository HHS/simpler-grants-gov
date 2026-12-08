// The JS that implements the `extern dec` declarations below.
import "../dist/src/index.js";

using TypeSpec.Reflection;

// Mapping decorators this emitter supports before simpler-forms ships them. Delete each one
// here when the simpler-forms release that `forms/` uses declares it: the specs don't change.
namespace SimplerForms.Mapping;

/**
 * In mapping `mapping`, fill this target property from `source` while its `@Mapping.when`
 * conditions don't hold. A model-typed property's own elements read their fields relative to
 * whichever source applies.
 *
 * ```typespec
 * @Mapping.from(xml, Contacts.projectDirector)
 * @Mapping.when(PointOfContact.sameAsProjectDirector, Operator.equals, true)
 * @Mapping.otherwise(xml, Contacts.pointOfContact)
 * contactPerson?: ContactPerson;
 * ```
 */
extern dec otherwise(
  target: ModelProperty,
  mapping: EnumMember,
  source: ModelProperty
);
