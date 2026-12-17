export type Listing = {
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
