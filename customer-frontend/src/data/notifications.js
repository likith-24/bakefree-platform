import { Truck, Gift, CreditCard, PackageCheck, CakeSlice } from "lucide-react";
export const initialNotifs = [
  {
    id: 1,
    type: "Orders",
    title: "Your order is out for delivery",
    body: "Order #BF2026101101 is on its way to you.",
    time: "5 min ago",
    icon: Truck,
  },
  {
    id: 2,
    type: "Offers",
    title: "A little something for you",
    body: "Enjoy 20% off your next dessert order with BAKE20.",
    time: "1 hour ago",
    icon: Gift,
  },
  {
    id: 3,
    type: "Payments",
    title: "Payment confirmed",
    body: "Your demo payment status has been marked successful.",
    time: "3 hours ago",
    icon: CreditCard,
  },
  {
    id: 4,
    type: "Orders",
    title: "Order delivered",
    body: "Your previous order was delivered. We hope you loved it!",
    time: "Yesterday",
    icon: PackageCheck,
  },
  {
    id: 5,
    type: "Offers",
    title: "New arrival: Blueberry Cheesecake",
    body: "Meet your next favourite treat, freshly added to the menu.",
    time: "Yesterday",
    icon: CakeSlice,
  },
];
