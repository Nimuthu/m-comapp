import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { ProductSummary } from '../products.types';
import { productService } from '../services/productService';

type ProductFilters = {
  searchQuery: string;
  category: string | null; // null = all categories
};

// Loads the product list for the current search and category, with
// pull-to-refresh and "load the next 12 when the user scrolls to the end".
export function useProducts({ searchQuery, category }: ProductFilters) {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Each new search gets a number; replies from older searches are ignored,
  // so fast typing can never show results for an old search term.
  const latestRequest = useRef(0);

  const fetchPage = useCallback(
    (firstResult: number) =>
      productService.search({ searchQuery, categories: category ? [category] : [], firstResult }),
    [searchQuery, category],
  );

  const loadFirstPage = useCallback(
    async (isPullToRefresh = false) => {
      const requestId = ++latestRequest.current;
      if (isPullToRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setProducts([]); // new filters: show the spinner, not the old results
      }
      setError('');
      try {
        const page = await fetchPage(0);
        if (requestId !== latestRequest.current) return;
        setProducts(page.productList);
        setTotalCount(page.allProductCount);
      } catch (err) {
        if (requestId !== latestRequest.current) return;
        setError(getErrorMessage(err));
      } finally {
        if (requestId === latestRequest.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [fetchPage],
  );

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (isLoading || isRefreshing || isLoadingMore || products.length >= totalCount) return;
    const requestId = latestRequest.current;
    setIsLoadingMore(true);
    try {
      const page = await fetchPage(products.length);
      if (requestId !== latestRequest.current) return;
      setProducts((current) => [...current, ...page.productList]);
      setTotalCount(page.allProductCount);
    } catch {
      // Keep the products already shown; scrolling to the end again retries.
    } finally {
      setIsLoadingMore(false);
    }
  }, [fetchPage, isLoading, isRefreshing, isLoadingMore, products.length, totalCount]);

  return {
    products,
    totalCount,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    refresh: () => loadFirstPage(true),
    retry: () => loadFirstPage(),
    loadMore,
  };
}
