import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Table, Pagination } from '@components/ui';
import { fetchApplications } from '@api/applications';

const PAGE_SIZE = 25;

export const ApplicationsList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get('page') || '1', 10);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchApplications({ page, limit: PAGE_SIZE }).then((res) => {
      setData(res);
      setLoading(false);
    });
  }, [page]);

  const handlePageChange = (newPage: number) => {
    setSearchParams({ page: newPage.toString() });
  };

  return (
    <div>
      <Table data={data.items} loading={loading} />
      <Pagination 
        currentPage={page} 
        totalItems={data.total} 
        pageSize={PAGE_SIZE} 
        onPageChange={handlePageChange} 
      />
    </div>
  );
};