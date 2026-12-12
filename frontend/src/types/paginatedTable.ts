export type PaginatedTablePage<T> = {
  data: T[];
  totalPages: number;
  totalRecords: number;
};
