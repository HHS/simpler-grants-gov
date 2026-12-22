import "simpler-forms";

import "#questions/person/index.tsp";

using SimplerForms;

/**
 * Help text for answers that forms copy from the Application cover sheet, one text per
 * common model field, and layouts that apply it to a name or address. Use `Locked` for a
 * field that is always read-only, and `Editable` for a field that is read-only only when the
 * cover sheet has a value to copy.
 */
namespace CommonModel.PrefillHelp;

/** Help for fields that are always read-only. */
namespace Locked {
  namespace Applicant {
    const name = "Pre-populated from the Application cover sheet. The legal name of the applicant organization.";
  }

  namespace Project {
    const title = "Pre-populated from the Application cover sheet. The title of the project.";
  }
}
