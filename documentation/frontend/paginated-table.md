# Paginated table pattern

`PaginatedTable` is the server-facing pattern for a page that fetches one
paginated dataset and presents it with the shared responsive table and USWDS
pagination controls. The server owns the fetch and data transformation; the
small client shell owns the URL interaction and pending state.

## Server usage

The server wrapper accepts a page number from the route's `searchParams` and a
page fetcher with this shape:

```ts
type PaginatedResult<T> = {
  data: T[];
  totalPages: number;
  totalRecords: number;
};

type FetchPage<T> = (page: number) => Promise<PaginatedResult<T>>;
```

Its reusable inputs are:

```ts
{
  fetchPage,
  page,
  headerContent,
  getRowData,
  getRowKey,
  errorMessage,
  emptyState,
  loadingMessage,
  lastPageMessage,
  label,
  paginationLabel,
  renderSummary,
}
```

`headerContent` and `getRowData` use the existing
`TableWithResponsiveHeader` cell model. `getRowKey` should return a stable
identifier from the record rather than the row index. `renderSummary` can use
`totalRecords` to show the result count without coupling the table to a
specific API response.

The wrapper treats a missing or invalid `page` as page 1. If the requested page
is past `totalPages`, it fetches the last page once, renders that data, and
shows `lastPageMessage` while the client shell replaces the `page` query
parameter. The retry is deliberately bounded to one correction so a changing
dataset cannot create a fetch loop.

Keep the URL as the source of truth for the page. The client control preserves
unrelated query parameters, exposes an accessible pagination label, and guards
navigation while a transition is pending. There should be only one paginated
table per page in this first iteration because the page number is shared in the
URL.

## States and boundaries

Provide an explicit loading message, error message, and empty state. The error
state should preserve the existing authentication behavior of the page: an
authentication and permission errors still bubble to the route's auth boundary,
while data-fetch failures render the supplied error message in place of the table.
Next.js redirect, not-found, and dynamic-rendering signals also propagate.

The callbacks that fetch and transform records stay in server components. Do
not pass fetch or row-mapping functions or API credentials through the client
boundary. The client shell receives pagination values, localized messages, and
the server-rendered table through its `children` slot.

The Storybook examples use synthetic rows to demonstrate the existing table
before pagination, page 1, multiple pages, last-page correction, loading,
error, empty, mobile, and tablet states. Any screenshots from these stories are
mock fixtures: they do not call a live API or represent real user data. Manual
screen-reader review, design review, and authenticated UAT are still required.
The application list is the first integration; its automated tests mock the API.
