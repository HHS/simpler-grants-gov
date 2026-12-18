import "simpler-forms";

/** The stages the API populates answers in, for `@Populate.value`. */
namespace Population;

/**
 * `pre` runs before validation, when the application starts and on every save. `post` runs
 * when the application is submitted.
 */
enum Stage {
  pre,
  post,
}
