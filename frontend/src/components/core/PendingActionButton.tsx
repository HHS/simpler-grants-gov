import { ReactNode } from "react";
import { Button } from "@trussworks/react-uswds";

import Spinner from "src/components/core/Spinner";

/**
 * A button for an action that takes a moment to finish, such as confirming a
 * removal in a modal.
 *
 * Unlike swapping in a separate loading button, the same button stays mounted
 * while the action is pending, so it keeps keyboard focus. While pending it is
 * `aria-disabled` rather than `disabled` (a disabled element drops focus),
 * ignores further activation so the action cannot run twice, and announces
 * `pendingText` through a polite status message.
 */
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
            <Spinner />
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
