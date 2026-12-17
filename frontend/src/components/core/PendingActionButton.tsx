import { ReactNode } from "react";
import { Button } from "@trussworks/react-uswds";

import Spinner from "src/components/core/Spinner";

// Stays mounted and uses aria-disabled rather than disabled while pending, so
// keyboard focus isn't lost when the action starts
export function PendingActionButton({
  isPending,
  pendingText,
  onClick,
  testId,
  children,
}: {
  isPending: boolean;
  pendingText: string;
  onClick: () => void;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <>
      <Button
        type="button"
        aria-disabled={isPending || undefined}
        onClick={isPending ? undefined : onClick}
        data-testid={testId}
      >
        {isPending ? (
          <>
            <span aria-hidden="true">
              <Spinner />
            </span>
            {pendingText}
          </>
        ) : (
          children
        )}
      </Button>
      <span role="status" className="usa-sr-only">
        {isPending ? pendingText : ""}
      </span>
    </>
  );
}
