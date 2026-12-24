import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FoodForm } from './food-form'

export function AddFood() {
  return (
    <div className='grid gap-6'>
      <div className='flex items-center gap-3'>
        <Button variant='ghost' size='icon' asChild><Link to='/foods'><ArrowLeft /></Link></Button>
        <div><h1 className='text-2xl font-bold tracking-tight'>Add Food</h1><p className='text-muted-foreground'>Add a new food item to your bakery catalog.</p></div>
      </div>
      <FoodForm />
    </div>
  )
}
