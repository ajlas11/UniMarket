export type Listing = {
  location: string;
  condition: 'newItem' | 'used';
  owner?: string;
  sold?: boolean;
  id: string;
  title: string;
  price: number;
  category: string;
  description: string;
  image: string;
  seller: string;
  additionalImages?: { image: string; alt: string }[];
  createdAt: string;
  alt: string;
};
