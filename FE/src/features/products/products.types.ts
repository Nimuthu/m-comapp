// One card in the product list (the server sends one per approved stock batch).
export type ProductSummary = {
  productId: number;
  title: string;
  price: number;
  qty: number;
  images: string[]; // server-relative paths, see utils/imageUrl.ts
};

export type ProductPage = {
  allProductCount: number; // matches across all pages
  productList: ProductSummary[];
};

export type ProductSort = 'latest' | 'oldest' | 'price-asc' | 'price-desc' | 'alpha-asc' | 'alpha-desc';

export type ProductSearch = {
  searchQuery?: string;
  categories?: string[]; // category names, e.g. ["Tea"]; empty means all
  sortValue?: ProductSort;
  firstResult?: number; // offset for paging
};

export type ProductStock = {
  stock_id: number;
  price: number;
  quantity: number;
  discount?: number;
};

export type ProductDetails = {
  id: number;
  title: string;
  description: string; // HTML from the web store's editor
  category?: string;
  images: string[];
  stockList: ProductStock[];
};
