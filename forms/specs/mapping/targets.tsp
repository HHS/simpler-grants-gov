import "simpler-forms";

using SimplerForms;

/** The other representations a form is mapped to. Not a JSON Schema namespace, so nothing here is emitted as a schema. */
@Mapping.targets(Target)
namespace Mappings;

/** Each member is one mapping, written by the emitter `tspconfig.yaml` configures with it. */
enum Target {
  /** The Grants.gov XML, written by `form-library-xml` as the XML mapping. */
  grantsGovXml,

  /** The common model that other forms copy answers from, written by `simpler-forms-sgg`. */
  commonModel,
}
