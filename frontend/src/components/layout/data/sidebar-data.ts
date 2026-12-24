import {
  ClipboardList,
  LayoutDashboard,
  MapPin,
  PackagePlus,
  ShoppingBag,
  Users,
  Warehouse,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'Bakery Admin',
    email: 'admin@bakery.com',
    avatar: '/avatars/01.png',
  },
  teams: [],
  navGroups: [
    {
      title: 'Bakery Management',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: 'Foods',
          url: '/foods',
          icon: ShoppingBag,
        },
        {
          title: 'Add Food',
          url: '/foods/add',
          icon: PackagePlus,
        },
        {
          title: 'Orders',
          url: '/orders',
          icon: ClipboardList,
        },
        {
          title: 'Customers',
          url: '/customers',
          icon: Users,
        },
        {
          title: 'Inventory',
          url: '/inventory',
          icon: Warehouse,
        },
        {
          title: 'Delivery Areas',
          url: '/delivery-areas',
          icon: MapPin,
        },
      ],
    },
  ],
}
