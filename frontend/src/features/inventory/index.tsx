import { useCallback, useEffect, useMemo, useState } from 'react'
import { ImageOff, RefreshCw, Search } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getFoods, type Food } from '@/lib/api'
import { getFoodStatus, normalizeFoodCategory } from '@/features/foods/data'

export function Inventory() {
  const [foods, setFoods] = useState<Food[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setFoods(await getFoods())
    } catch {
      toast.error('Could not load product inventory. Check the backend connection.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => {
    let active = true
    getFoods()
      .then((data) => { if (active) setFoods(data) })
      .catch(() => toast.error('Could not load product inventory. Check the backend connection.'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return foods.filter((food) => `${food.name} ${normalizeFoodCategory(food.category)}`.toLocaleLowerCase().includes(query))
  }, [foods, search])
  const lowStock = foods.filter((food) => food.stock > 0 && food.stock <= 5).length
  const outOfStock = foods.filter((food) => food.stock <= 0).length
  const units = foods.reduce((sum, food) => sum + Math.max(0, Number(food.stock) || 0), 0)

  return <div className='grid min-w-0 gap-6'>
    <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
      <div><h1 className='text-2xl font-bold tracking-tight'>Inventory</h1><p className='text-muted-foreground'>Monitor stock for products shown in the customer menu.</p></div>
      <Button variant='outline' onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh</Button>
    </div>

    <div className='grid gap-4 sm:grid-cols-3'>
      <Stat title='Product units' value={units.toLocaleString()} detail={`${foods.length} listed products`} />
      <Stat title='Low stock' value={lowStock.toLocaleString()} detail='1–5 units remaining' />
      <Stat title='Out of stock' value={outOfStock.toLocaleString()} detail='Needs restocking' />
    </div>

    <Card><CardHeader><CardTitle>Product stock</CardTitle></CardHeader><CardContent>
      <div className='relative mb-4 w-full sm:max-w-md'><Search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='Search product or category' className='pl-9' /></div>
      <div className='grid gap-3 md:hidden'>
        {loading ? <p className='py-8 text-center text-muted-foreground'>Loading inventory…</p> : visible.length === 0 ? <p className='py-8 text-center text-muted-foreground'>No matching products.</p> : visible.map((food) => <article key={food.id} className='flex min-w-0 items-center gap-3 rounded-xl border p-3'>
          <div className='grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted'>{food.imageUrl ? <img src={food.imageUrl} alt={food.name} className='size-full object-cover' loading='lazy' /> : <ImageOff className='size-5 text-muted-foreground' />}</div>
          <div className='min-w-0 flex-1'><p className='truncate font-semibold'>{food.name}</p><p className='text-sm text-muted-foreground'>{normalizeFoodCategory(food.category)} · {food.stock} units</p></div>
          <Badge variant={food.stock <= 0 ? 'destructive' : food.stock <= 5 ? 'secondary' : 'default'}>{food.stock <= 0 ? 'Out' : food.stock <= 5 ? 'Low' : 'In stock'}</Badge>
          <Button variant='outline' size='sm' asChild><Link to='/foods/edit/$foodId' params={{ foodId: food.id }}>Edit</Link></Button>
        </article>)}
      </div>
      <div className='hidden overflow-x-auto md:block'><table className='w-full min-w-[680px] text-sm'>
        <thead><tr className='border-b text-left text-muted-foreground'><th className='px-3 py-3 font-medium'>Product</th><th className='px-3 py-3 font-medium'>Category</th><th className='px-3 py-3 font-medium'>Units</th><th className='px-3 py-3 font-medium'>Stock status</th><th className='px-3 py-3 text-right font-medium'>Action</th></tr></thead>
        <tbody>{loading ? <tr><td colSpan={5} className='px-3 py-10 text-center text-muted-foreground'>Loading inventory…</td></tr> : visible.length === 0 ? <tr><td colSpan={5} className='px-3 py-10 text-center text-muted-foreground'>No matching products.</td></tr> : visible.map((food) => <tr key={food.id} className='border-b last:border-0'>
          <td className='px-3 py-3'><div className='flex items-center gap-3'><div className='grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-muted'>{food.imageUrl ? <img src={food.imageUrl} alt={food.name} className='size-full object-cover' loading='lazy' /> : <ImageOff className='size-4 text-muted-foreground' />}</div><span className='font-medium'>{food.name}</span></div></td>
          <td className='px-3 py-3'>{normalizeFoodCategory(food.category)}</td><td className='px-3 py-3'>{food.stock}</td><td className='px-3 py-3'><Badge variant={getFoodStatus(food.stock) === 'Available' ? 'default' : 'destructive'}>{getFoodStatus(food.stock)}</Badge></td><td className='px-3 py-3 text-right'><Button size='sm' variant='outline' asChild><Link to='/foods/edit/$foodId' params={{ foodId: food.id }}>Update stock</Link></Button></td>
        </tr>)}</tbody>
      </table></div>
    </CardContent></Card>
  </div>
}

function Stat({ title, value, detail }: { title: string; value: string; detail: string }) {
  return <Card><CardHeader className='pb-2'><CardTitle className='text-sm font-medium text-muted-foreground'>{title}</CardTitle></CardHeader><CardContent><p className='text-2xl font-bold'>{value}</p><p className='text-xs text-muted-foreground'>{detail}</p></CardContent></Card>
}
