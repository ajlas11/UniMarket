export interface PublicListing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: { slug: string; name: string };
  condition: 'new' | 'used';
  sold: boolean;
  location: string;
  images: { url: string; alt: string }[];
  seller: { id: number; name: string };
  createdAt: Date;
}
export interface ListingPage {
  items: PublicListing[];
  total: number;
  page: number;
  pages: number;
}
export interface ListingInput {
  title: string;
  description: string;
  price: number;
  category: string;
  condition: 'new' | 'used';
  location: string;
}
export type ListingUpdate = Partial<ListingInput> & { sold?: boolean };
export interface ListingQuery {
  q: string;
  category: string;
  minPrice?: number;
  maxPrice?: number;
  sort: 'newest' | 'oldest' | 'asc' | 'desc';
  page: number;
  seller?: number;
}
