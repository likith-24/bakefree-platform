export type Food = {
  id: string
  name: string
  category: string
  price: number
  stock: number
  status: 'Available' | 'Out of Stock'
  description: string
  imageUrl?: string
}

export function getFoodStatus(stock: number): Food['status'] {
  return stock > 0 ? 'Available' : 'Out of Stock'
}

export function normalizeFoodCategory(category: string): string {
  const normalized = category.trim().toLocaleLowerCase().replace(/[ _-]/g, '')
  if (['cake', 'cakes', 'cupcake', 'cupcakes', 'muffin', 'muffins'].includes(normalized)) return 'Cakes'
  if (['pastry', 'pastries'].includes(normalized)) return 'Pastries'
  if (['icecream', 'gelato'].includes(normalized)) return 'Ice Cream'
  if (['food', 'bread', 'burger', 'sandwich'].includes(normalized)) return 'Food'
  if (['dessert', 'desserts', 'dessertbox', 'dessertboxes'].includes(normalized)) return 'Dessert Boxes'
  return category
}
