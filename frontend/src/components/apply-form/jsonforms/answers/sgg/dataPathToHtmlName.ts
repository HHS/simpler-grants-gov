/**
 * Convert `people.0.bio` to `people[0]--bio`, the HTML field name the save action shapes back
 * into `people[0].bio`. Add an index for each list level: `a.0.b.1.c` -> `a[0]--b[1]--c`.
 */
export const dataPathToHtmlName = (path: string | undefined): string =>
  (path ?? "")
    .split(".")
    .filter(Boolean)
    .reduce(
      (name, segment) =>
        /^\d+$/.test(segment)
          ? `${name}[${segment}]`
          : name
            ? `${name}--${segment}`
            : segment,
      "",
    );
