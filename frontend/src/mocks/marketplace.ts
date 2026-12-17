import {
  BookOpen,
  Laptop,
  Armchair,
  Shirt,
  Dumbbell,
  PencilRuler,
  Gamepad2,
  Shapes,
} from 'lucide-react';
export const categories = [
  { label: 'Učbeniki in študijsko gradivo', icon: BookOpen, color: 'bg-sage' },
  { label: 'Elektronika', icon: Laptop, color: 'bg-[#dfe8ef]' },
  { label: 'Dom in bivanje', icon: Armchair, color: 'bg-[#f6e2cc]' },
  { label: 'Oblačila', icon: Shirt, color: 'bg-[#ebe3ef]' },
  { label: 'Šport', icon: Dumbbell, color: 'bg-[#e2ead2]' },
  { label: 'Študijski pripomočki', icon: PencilRuler, color: 'bg-[#f3e8c8]' },
  { label: 'Prosti čas', icon: Gamepad2, color: 'bg-[#f2ded7]' },
  { label: 'Ostalo', icon: Shapes, color: 'bg-[#d7e9e5]' },
];
export type Listing = {
  id: string;
  title: string;
  price: number;
  category: string;
  alt: string;
};
export const listings: Listing[] = [
  {
    id: 'headphones',
    title: 'Brezžične slušalke',
    price: 55,
    category: categories[1].label,
    alt: 'Kremne naglavne slušalke z oblazinjenimi ušesniki',
  },
  {
    id: 'books',
    title: 'Komplet učbenikov za 1. letnik FRI',
    price: 32,
    category: categories[0].label,
    alt: 'Trije učbeniki s trdimi platnicami',
  },
  {
    id: 'bag',
    title: 'Platnen nahrbtnik, 20 l',
    price: 24,
    category: categories[3].label,
    alt: 'Peščen nahrbtnik z usnjenimi trakovi',
  },
  {
    id: 'lamp',
    title: 'Nastavljiva namizna svetilka',
    price: 15,
    category: categories[2].label,
    alt: 'Oranžna svetilka z gibljivim stojalom',
  },
  {
    id: 'pencil',
    title: 'Set treh tehničnih svinčnikov',
    price: 7.5,
    category: categories[5].label,
    alt: 'Trije barvni tehnični svinčniki',
  },
  {
    id: 'ball',
    title: 'Košarkarska žoga, velikost 7',
    price: 12,
    category: categories[4].label,
    alt: 'Oranžna košarkarska žoga',
  },
  {
    id: 'camera',
    title: 'Analogni fotoaparat 35 mm',
    price: 65,
    category: categories[6].label,
    alt: 'Črno-srebrn fotoaparat z velikim objektivom',
  },
  {
    id: 'cup',
    title: 'Keramična skodelica',
    price: 5,
    category: categories[7].label,
    alt: 'Zelena skodelica z ročajem',
  },
];
