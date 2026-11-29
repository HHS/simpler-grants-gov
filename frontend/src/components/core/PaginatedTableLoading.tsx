import Spinner from "src/components/core/Spinner";

export const PaginatedTableLoading = ({ message }: { message: string }) => (
  <div role="status" className="padding-y-4">
    <span aria-hidden="true">
      <Spinner className="margin-right-2" />
    </span>
    {message}
  </div>
);
