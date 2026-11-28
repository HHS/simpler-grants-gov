"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@trussworks/react-uswds";

// Shown with the error message when a page of data could not be fetched.
// Re-renders the current route on the server (same page param), so a transient
// API failure can be recovered from without losing the user's place.
export function PaginatedTableRetryButton() {
  const t = useTranslations("PaginatedTable");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      unstyled
      className="margin-top-1"
      data-testid="paginated-table-retry"
      disabled={isPending}
      aria-disabled={isPending}
      onClick={() => {
        startTransition(() => {
          router.refresh();
        });
      }}
    >
      {isPending ? t("retrying") : t("retry")}
    </Button>
  );
}
