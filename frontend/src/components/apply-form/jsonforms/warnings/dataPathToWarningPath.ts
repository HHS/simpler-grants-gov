/** Convert `people.0.phones` to `$.people[0].phones`, the path format of the API's warnings. */
export const dataPathToWarningPath = (path: string | undefined): string =>
  `$${(path ?? "")
    .split(".")
    .filter(Boolean)
    .map((segment) => (/^\d+$/.test(segment) ? `[${segment}]` : `.${segment}`))
    .join("")}`;
