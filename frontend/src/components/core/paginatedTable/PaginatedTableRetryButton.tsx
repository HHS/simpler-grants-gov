"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { ReactNode, useEffect, useState, useTransition } from "react";
import { Button } from "@trussworks/react-uswds";

type PaginatedTableRetryButtonProps = {
  // announced to screen reader users when a retry finishes and the data still can't be loaded
  failureMessage?: ReactNode;
};

// Shown with the error message when a page of data could not be fetched.
// Re-renders the current route on the server (same page param), so a transient
// API failure can be recovered from without losing the user's place.
export function PaginatedTableRetryButton({
  failureMessage,
}: PaginatedTableRetryButtonProps) {
  const t = useTranslations("PaginatedTable");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [attempts, setAttempts] = useState(0);

  // A successful retry replaces the error (and this button) with the table, which would
  // leave keyboard and screen reader focus on <body>. Move it to the top of the table instead.
  useEffect(() => {
    if (!attempts) {
      return;
    }
    return () => {
      const active = document.activeElement;
      if (active && active !== document.body) {
        return;
      }
      document.querySelector<HTMLElement>(".paginated-table")?.focus();
    };
  }, [attempts]);

  // still mounted after a retry has finished means the server rendered the error again
  let announcement: ReactNode = "";
  if (isPending) {
    announcement = t("retrying");
  } else if (attempts > 0) {
    announcement = failureMessage ?? "";
  }

  return (
    <>
      {/* aria-disabled instead of disabled, so that the button keeps focus while the retry is in flight */}
      <Button
        type="button"
        unstyled
        className="margin-top-1"
        data-testid="paginated-table-retry"
        aria-disabled={isPending}
        onClick={() => {
          if (isPending) {
            return;
          }
          setAttempts((count) => count + 1);
          startTransition(() => {
            router.refresh();
          });
        }}
      >
        {isPending ? t("retrying") : t("retry")}
      </Button>
      <span
        role="status"
        className="usa-sr-only"
        data-testid="paginated-table-retry-status"
      >
        {announcement}
      </span>
    </>
  );
}
