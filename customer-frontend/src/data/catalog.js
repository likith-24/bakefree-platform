import {
  Compass,
  CakeSlice,
  Croissant,
  IceCream,
  Utensils,
  Gift,
} from "lucide-react";
export const demoProducts = [
  {
    id: 1,
    name: "Chocolate Truffle Cake",
    category: "Cakes",
    price: 799,
    rating: 4.8,
    reviews: 126,
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=92",
    tag: "Bestseller",
    desc: "Rich, deeply chocolatey layers finished with silky ganache, chocolate curls and seasonal berries.",
    time: "35–45 min",
    veg: true,
  },
  {
    id: 2,
    name: "Red Velvet Delight",
    category: "Cakes",
    price: 849,
    rating: 4.7,
    reviews: 94,
    image:
      "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=1000&q=92",
    tag: "Customer favourite",
    desc: "Soft red velvet sponge layered with a cloud of cream-cheese frosting.",
    time: "35–45 min",
    veg: true,
  },
  {
    id: 3,
    name: "Blueberry Cheesecake",
    category: "Cakes",
    price: 749,
    rating: 4.6,
    reviews: 72,
    image:
      "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=1000&q=92",
    tag: "New",
    desc: "Creamy baked cheesecake with bright blueberry compote and buttery biscuit base.",
    time: "40–50 min",
    veg: true,
  },
  {
    id: 4,
    name: "Ferrero Rocher Cake",
    category: "Cakes",
    price: 999,
    rating: 4.8,
    reviews: 83,
    image:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1000&q=92",
    tag: "Premium",
    desc: "Hazelnut praline, chocolate sponge and a crisp chocolate shell in every bite.",
    time: "40–50 min",
    veg: true,
  },
  {
    id: 5,
    name: "Strawberry Dream",
    category: "Cakes",
    price: 799,
    rating: 4.7,
    reviews: 61,
    image:
      "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=1000&q=92",
    tag: "Seasonal",
    desc: "A light vanilla sponge with fresh strawberries and whipped cream.",
    time: "30–40 min",
    veg: true,
  },
  {
    id: 6,
    name: "Lotus Biscoff Cake",
    category: "Cakes",
    price: 949,
    rating: 4.8,
    reviews: 58,
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=92",
    tag: "Trending",
    desc: "Caramelised biscuit cream, crunchy cookie crumble and soft vanilla layers.",
    time: "35–45 min",
    veg: true,
  },
  {
    id: 7,
    name: "Butter Croissant",
    category: "Pastries",
    price: 149,
    rating: 4.5,
    reviews: 42,
    image:
      "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1000&q=92",
    tag: "Fresh today",
    desc: "Golden, flaky, buttery layers baked fresh in small batches.",
    time: "20–30 min",
    veg: true,
  },
  {
    id: 8,
    name: "Pistachio Éclair",
    category: "Pastries",
    price: 189,
    rating: 4.6,
    reviews: 35,
    image:
      "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=1000&q=92",
    tag: "Chef's pick",
    desc: "Delicate choux pastry filled with pistachio cream and finished with glaze.",
    time: "20–30 min",
    veg: true,
  },
  {
    id: 9,
    name: "Berry Gelato",
    category: "Ice Cream",
    price: 229,
    rating: 4.6,
    reviews: 49,
    image:
      "https://images.unsplash.com/photo-1560008581-09826d1de69e?auto=format&fit=crop&w=1000&q=92",
    tag: "Cool treat",
    desc: "Smooth berry gelato with a bright fruit finish, served in a chilled cup.",
    time: "25–35 min",
    veg: true,
  },
  {
    id: 10,
    name: "Chocolate Sundae",
    category: "Ice Cream",
    price: 249,
    rating: 4.7,
    reviews: 56,
    image:
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=1000&q=92",
    tag: "Popular",
    desc: "Chocolate and vanilla scoops, warm fudge and a little crunch.",
    time: "25–35 min",
    veg: true,
  },
  {
    id: 11,
    name: "Classic Cheeseburger",
    category: "Food",
    price: 299,
    rating: 4.5,
    reviews: 88,
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=92",
    tag: "Comfort food",
    desc: "A juicy grilled patty with melted cheese, crisp lettuce and our house sauce.",
    time: "25–35 min",
    veg: false,
  },
  {
    id: 12,
    name: "Celebration Dessert Box",
    category: "Dessert Boxes",
    price: 699,
    rating: 4.9,
    reviews: 31,
    image:
      "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=1000&q=92",
    tag: "Gift-ready",
    desc: "A curated box of mini cakes, truffles and petite pastries made to share.",
    time: "35–45 min",
    veg: true,
  },
];
export const cats = [
  {
    name: "All",
    icon: Compass,
  },
  {
    name: "Cakes",
    icon: CakeSlice,
  },
  {
    name: "Pastries",
    icon: Croissant,
  },
  {
    name: "Ice Cream",
    icon: IceCream,
  },
  {
    name: "Food",
    icon: Utensils,
  },
  {
    name: "Dessert Boxes",
    icon: Gift,
  },
];
export const money = (n) => "₹" + Number(n).toLocaleString("en-IN");

// Responsive variants for Unsplash assets; S3 URLs stay unchanged unless the backend
// already provides width-specific variants. Keep image URLs stable between renders.
// Warm the browser image cache when a product card is approached.
// URLs are kept exactly as returned by the API, including stable S3 presigned URLs.
