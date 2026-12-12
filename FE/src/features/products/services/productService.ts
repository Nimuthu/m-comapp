import { ApiError, apiRequest } from '@/services/api/client';

import type { ProductDetails, ProductPage, ProductSearch } from '../products.types';

type ProductDetailsResponse = Partial<ProductDetails> & { success?: boolean; message?: string };

// Calls to the product endpoints of the Hercey API (BE/docs/backend-api.md, "Product API").
export const productService = {
  // Approved products, 12 per page, newest first unless sortValue says otherwise.
  async search({ searchQuery = '', categories = [], sortValue = 'latest', firstResult = 0 }: ProductSearch) {
    const page = await apiRequest<Partial<ProductPage>>('/product/advanced-search', {
      method: 'POST',
      body: { searchQuery, categories, sortValue, firstResult, availability: 'All' },
    });
    return {
      allProductCount: page?.allProductCount ?? 0,
      productList: page?.productList ?? [],
    } satisfies ProductPage;
  },

  async getById(productId: number): Promise<ProductDetails> {
    const res = await apiRequest<ProductDetailsResponse>(`/product/single-product?id=${productId}`);
    if (!res?.success || res.id === undefined) {
      throw new ApiError(res?.message ?? 'Product not found.', 404);
    }
    return {
      id: res.id,
      title: res.title ?? '',
      description: res.description ?? '',
      category: res.category,
      images: res.images ?? [],
      stockList: res.stockList ?? [],
    };
  },
};
