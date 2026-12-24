import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Edit, ImageOff, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { bakeryCategories, deleteFood, getFoods } from '@/lib/api'
import { getFoodStatus, normalizeFoodCategory, type Food } from './data'

export function Foods() {
  const [foods, setFoods] = useState<Food[]>([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getFoods()
      .then((data) => { if (active) setFoods(data.map((food) => ({ ...food, status: getFoodStatus(food.stock) }))) })
      .catch(() => toast.error('Could not load foods. Make sure the backend is running.'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const filteredFoods = useMemo(
    () =>
      foods.filter(
        (food) =>
          (food.name.toLowerCase().includes(search.toLowerCase()) ||
            food.category.toLowerCase().includes(search.toLowerCase())) &&
          (categoryFilter === 'ALL' || normalizeFoodCategory(food.category) === categoryFilter)
      ),
    [foods, search, categoryFilter]
  )

  async function handleDelete(food: Food) {
    if (!window.confirm(`Delete "${food.name}"? This also removes its S3 image.`)) return

    try {
      await deleteFood(food.id)
      setFoods((current) => current.filter((item) => item.id !== food.id))
      toast.success('Food deleted successfully.')
    } catch {
      toast.error('Could not delete the food.')
    }
  }

  return (
    <div className='grid gap-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>Foods</h1>
          <p className='text-muted-foreground'>Manage bakery products and their inventory.</p>
        </div>
        <Button asChild>
          <Link to='/foods/add'><Plus /> Add Food</Link>
        </Button>
      </div>

      <Card>
        <CardContent className='pt-6'>
          <div className='mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]'>
            <div className='relative flex-1'>
              <Search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder='Search foods...'
                className='pl-9'
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger><SelectValue placeholder='All categories' /></SelectTrigger>
              <SelectContent><SelectItem value='ALL'>All categories</SelectItem>{bakeryCategories.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className='grid gap-3 md:hidden'>
            {loading ? <p className='py-8 text-center text-muted-foreground'>Loading products…</p> : filteredFoods.length === 0 ? <p className='py-8 text-center text-muted-foreground'>No matching products.</p> : filteredFoods.map((food) => (
              <article key={food.id} className='grid min-w-0 gap-3 rounded-xl border p-3'>
                <div className='flex min-w-0 items-center gap-3'>
                  <div className='grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg border bg-muted'>
                    {food.imageUrl ? <img src={food.imageUrl} alt={food.name} className='size-full object-cover' loading='lazy' /> : <ImageOff className='size-5 text-muted-foreground' />}
                  </div>
                  <div className='min-w-0 flex-1'><h3 className='truncate font-semibold'>{food.name}</h3><p className='truncate text-sm text-muted-foreground'>{normalizeFoodCategory(food.category)}</p><p className='mt-1 font-medium'>₹{food.price}</p></div>
                  <Badge variant={getFoodStatus(food.stock) === 'Available' ? 'default' : 'secondary'}>{getFoodStatus(food.stock)}</Badge>
                </div>
                <div className='flex items-center justify-between gap-3 border-t pt-3'><span className='text-sm text-muted-foreground'>Stock: {food.stock}</span><div className='flex gap-2'>
                  <Button variant='outline' size='sm' asChild><Link to='/foods/edit/$foodId' params={{ foodId: food.id }}><Edit /> Edit</Link></Button>
                  <Button variant='outline' size='sm' className='text-destructive hover:text-destructive' onClick={() => void handleDelete(food)}><Trash2 /><span className='sr-only'>Delete {food.name}</span></Button>
                </div></div>
              </article>
            ))}
          </div>

          <div className='hidden overflow-x-auto md:block'>
            <table className='w-full min-w-[760px] text-sm'>
              <thead>
                <tr className='border-b text-left text-muted-foreground'>
                  <th className='px-3 py-3 font-medium'>#</th>
                  <th className='px-3 py-3 font-medium'>Food Name</th>
                  <th className='px-3 py-3 font-medium'>Category</th>
                  <th className='px-3 py-3 font-medium'>Price</th>
                  <th className='px-3 py-3 font-medium'>Stock</th>
                  <th className='px-3 py-3 font-medium'>Status</th>
                  <th className='px-3 py-3 text-right font-medium'>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className='px-3 py-8 text-center text-muted-foreground'>Loading foods...</td></tr>
                ) : filteredFoods.length === 0 ? (
                  <tr><td colSpan={7} className='px-3 py-8 text-center text-muted-foreground'>No foods found.</td></tr>
                ) : (
                  filteredFoods.map((food) => (
                    <tr key={food.id} className='border-b last:border-0'>
                      <td className='px-3 py-4 text-muted-foreground'>{food.id}</td>
                      <td className='px-3 py-4'>
                        <div className='flex items-center gap-3'>
                          <div className='grid size-11 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted'>{food.imageUrl ? <img src={food.imageUrl} alt={food.name} className='size-full object-cover' loading='lazy' /> : <ImageOff className='size-4 text-muted-foreground' />}</div>
                          <span className='font-medium'>{food.name}</span>
                        </div>
                      </td>
                      <td className='px-3 py-4'>{food.category}</td>
                      <td className='px-3 py-4'>₹{food.price}</td>
                      <td className='px-3 py-4'>{food.stock}</td>
                      <td className='px-3 py-4'>
                        <Badge variant={getFoodStatus(food.stock) === 'Available' ? 'default' : 'secondary'}>
                          {getFoodStatus(food.stock)}
                        </Badge>
                      </td>
                      <td className='px-3 py-4'>
                        <div className='flex justify-end gap-2'>
                          <Button variant='outline' size='sm' asChild>
                            <Link to='/foods/edit/$foodId' params={{ foodId: food.id }}><Edit /> Edit</Link>
                          </Button>
                          <Button
                            variant='outline'
                            size='sm'
                            className='text-destructive hover:text-destructive'
                            onClick={() => void handleDelete(food)}
                          >
                            <Trash2 /> Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
