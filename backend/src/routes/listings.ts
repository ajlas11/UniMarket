import express, { Router } from 'express';

type Listing = {
  id: number;
  title: string;
  description: string;
  price: number;
  category: string;
  createdAt: string;
};

const listings: Listing[] = [];
let nextId = 1;

export const listingsRouter = Router();
listingsRouter.use(express.json());

listingsRouter.get('/', (req, res) => {
  const { q, category, minPrice, maxPrice } = req.query;
  let result = [...listings].reverse();

  if (typeof q === 'string') {
    result = result.filter((l) => l.title.toLowerCase().includes(q.toLowerCase()));
  }
  if (typeof category === 'string' && category) {
    result = result.filter((l) => l.category === category);
  }
  if (minPrice) result = result.filter((l) => l.price >= Number(minPrice));
  if (maxPrice) result = result.filter((l) => l.price <= Number(maxPrice));

  res.json(result);
});

listingsRouter.get('/:id', (req, res) => {
  const listing = listings.find((l) => l.id === Number(req.params.id));
  if (!listing) {
    res.status(404).json({ error: 'Oglas ne obstaja.' });
    return;
  }
  res.json(listing);
});

listingsRouter.post('/', (req, res) => {
  const { title, description, price, category } = req.body ?? {};

  if (
    typeof title !== 'string' || !title.trim() ||
    typeof description !== 'string' || !description.trim() ||
    typeof category !== 'string' || !category.trim() ||
    typeof price !== 'number' || !Number.isFinite(price) || price < 0
  ) {
    res.status(400).json({ error: 'Preverite vnesene podatke.' });
    return;
  }

  const listing: Listing = {
    id: nextId++,
    title: title.trim(),
    description: description.trim(),
    price,
    category: category.trim(),
    createdAt: new Date().toISOString(),
  };
  listings.push(listing);
  res.status(201).json(listing);
});