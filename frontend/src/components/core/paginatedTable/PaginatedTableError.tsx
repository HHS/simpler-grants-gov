import { ReactNode } from "react";
import { Alert } from "@trussworks/react-uswds";

// Same chrome as the application list error: the caller's message replaces the table.
export const PaginatedTableError = ({ message }: { message: ReactNode }) => {
  return (
    <div className="margin-bottom-15" data-testid="paginated-table-error">
      <Alert slim headingLevel="h6" noIcon type="error">
        {message}
      </Alert>
    </div>
  );
};
