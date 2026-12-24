import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FoodForm } from './food-form'
import { getFood, type Food } from '@/lib/api'

export function EditFood() {
  const { foodId } = useParams({ from: '/_authenticated/foods/edit/$foodId' })
  const navigate = useNavigate()
  const [food, setFood] = useState<Food>()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void getFood(foodId)
      .then(setFood)
      .catch(() => {
        toast.error('Could not load this food.')
        void navigate({ to: '/foods' })
      })
      .finally(() => setLoading(false))
  }, [foodId, navigate])

  if (loading) {
    return <div className='py-12 text-center text-muted-foreground'>Loading food...</div>
  }

  if (!food) return null

  return (
    <div className='grid gap-6'>
      <div className='flex items-center gap-3'>
        <Button variant='ghost' size='icon' asChild><Link to='/foods'><ArrowLeft /></Link></Button>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>Edit Food</h1>
          <p className='text-muted-foreground'>Update food details and optionally replace the image.</p>
        </div>
      </div>

      <FoodForm
        mode='edit'
        foodId={food.id}
        initial={{
          name: food.name,
          category: food.category,
          price: String(food.price),
          stock: String(food.stock),
          description: food.description,
          image: food.imageUrl,
        }}
      />
    </div>
  )
}
