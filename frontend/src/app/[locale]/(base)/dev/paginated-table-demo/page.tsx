import PaginatedTableDemo from "src/app/[locale]/(base)/dev/paginated-table-demo/_components/PaginatedTableDemo";

import { Suspense } from "react";

/**
 * Local demo page for the general use PaginatedTable component (#8011).
 * Development only — not linked from the app. Pick a state with the `demo`
 * query parameter: default, single, loading, error, empty, lastpage, or
 * before. The page number is read from the `page` query parameter.
 */
export default function PaginatedTableDemoPage() {
  return (
    <div className="grid-container">
      <h1>PaginatedTable demo</h1>
      <p>
        Development-only demo of the general use PaginatedTable component. Use{" "}
        <code>?demo=default</code> (multi-page), <code>?demo=single</code>,{" "}
        <code>?demo=loading</code>, <code>?demo=error</code>,{" "}
        <code>?demo=empty</code>, <code>?demo=lastpage</code>, or{" "}
        <code>?demo=before</code> to switch states. Navigate with the pagination
        controls or the <code>?page=</code> query parameter.
      </p>
      <Suspense>
        <PaginatedTableDemo />
      </Suspense>
    </div>
  );
}
