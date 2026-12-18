import { ReactNode } from "react";
import { Alert, AlertText } from "@trussworks/react-uswds";

// Same chrome as the application list error: the caller's message replaces the table.
export const PaginatedTableError = ({ message }: { message: ReactNode }) => {
  return (
    <div className="margin-bottom-15" data-testid="paginated-table-error">
      <Alert slim noIcon type="error">
        <AlertText>{message}</AlertText>
      </Alert>
    </div>
  );
};
