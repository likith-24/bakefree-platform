import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { bakeryCategories, createFood, updateFood } from '@/lib/api'
import { normalizeFoodCategory } from './data'

type FoodFormProps = {
  mode?: 'add' | 'edit'
  foodId?: string
  initial?: {
    name: string
    category: string
    price: string
    stock: string
    description: string
    image?: string
  }
}

export function FoodForm({ mode = 'add', foodId, initial }: FoodFormProps) {
  const navigate = useNavigate()
  const [name, setName] = useState(initial?.name ?? '')
  const [category, setCategory] = useState(initial ? normalizeFoodCategory(initial.category) : 'Cakes')
  const [price, setPrice] = useState(initial?.price ?? '')
  const [stock, setStock] = useState(initial?.stock ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [imageFile, setImageFile] = useState<File>()
  const [image, setImage] = useState(initial?.image ?? '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    return () => {
      if (image.startsWith('blob:')) URL.revokeObjectURL(image)
    }
  }, [image])

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5MB or smaller.')
      event.target.value = ''
      return
    }

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      toast.error('Only PNG and JPG images are supported.')
      event.target.value = ''
      return
    }

    if (image.startsWith('blob:')) URL.revokeObjectURL(image)
    setImageFile(file)
    setImage(URL.createObjectURL(file))
  }

  function removeImage() {
    if (image.startsWith('blob:')) URL.revokeObjectURL(image)
    setImage('')
    setImageFile(undefined)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) {
      toast.error('Food name is required.')
      return
    }

    const parsedPrice = Number(price)
    const parsedStock = Number(stock)

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      toast.error('Enter a valid price.')
      return
    }

    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      toast.error('Enter a valid stock quantity.')
      return
    }

    if (mode === 'add' && !imageFile) {
      toast.error('Please select a food image.')
      return
    }

    try {
      setSaving(true)

      const payload = {
        name: name.trim(),
        category,
        price: parsedPrice,
        stock: parsedStock,
        description: description.trim(),
      }

      if (mode === 'edit' && foodId) {
        await updateFood(foodId, payload, imageFile)
        toast.success('Food updated successfully.')
      } else {
        await createFood(payload, imageFile!)
        toast.success('Food added successfully.')
      }

      await navigate({ to: '/foods' })
    } catch (error: any) {
      let message = 'Could not save the food. Please check your network and try again.'
      if (error?.code === 'ECONNABORTED' || (typeof error?.message === 'string' && error.message.toLowerCase().includes('timeout'))) {
        message = 'The upload timed out. Please verify your internet connection and try again.'
      } else if (error?.response?.data?.message) {
        message = error.response.data.message
      } else if (error?.message) {
        message = error.message
      }

      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='grid gap-6 lg:grid-cols-[1fr_340px]'>
      <Card>
        <CardHeader><CardTitle>Food Details</CardTitle></CardHeader>
        <CardContent className='grid gap-5'>
          <div className='grid gap-2'>
            <Label htmlFor='food-name'>Food Name</Label>
            <Input id='food-name' value={name} onChange={(e) => setName(e.target.value)} placeholder='Chocolate Cake' />
          </div>

          <div className='grid gap-5 sm:grid-cols-2'>
            <div className='grid gap-2'>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue placeholder='Select category' /></SelectTrigger>
                <SelectContent>
                  {bakeryCategories.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className='grid gap-2'>
              <Label htmlFor='price'>Price (₹)</Label>
              <Input id='price' type='number' min='0' step='0.01' value={price} onChange={(e) => setPrice(e.target.value)} placeholder='450' />
            </div>
          </div>

          <div className='grid gap-2'>
            <Label htmlFor='stock'>Stock Quantity</Label>
            <Input id='stock' type='number' min='0' step='1' value={stock} onChange={(e) => setStock(e.target.value)} placeholder='20' />
          </div>

          <div className='grid gap-2'>
            <Label htmlFor='description'>Description</Label>
            <Textarea id='description' value={description} onChange={(e) => setDescription(e.target.value)} placeholder='Describe the food item...' className='min-h-32' />
          </div>

          <div className='flex gap-2'>
            <Button type='submit' disabled={saving}>
              {saving ? (imageFile ? 'Uploading & saving...' : 'Saving...') : mode === 'add' ? 'Add Food' : 'Update Food'}
            </Button>
            <Button type='button' variant='outline' onClick={() => void navigate({ to: '/foods' })} disabled={saving}>Cancel</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Food Image</CardTitle></CardHeader>
        <CardContent>
          {image ? (
            <div className='relative overflow-hidden rounded-lg border bg-muted'>
              <img src={image} alt='Food preview' className='aspect-square w-full object-cover' />
              <Button type='button' variant='destructive' size='icon' className='absolute right-2 top-2' onClick={removeImage}>
                <X /><span className='sr-only'>Remove image</span>
              </Button>
            </div>
          ) : (
            <label htmlFor='food-image' className='flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed bg-muted/30 p-6 text-center transition hover:bg-muted'>
              <ImagePlus className='mb-3 size-10 text-muted-foreground' />
              <span className='font-medium'>Upload food image</span>
              <span className='mt-1 text-xs text-muted-foreground'>PNG, JPG or JPEG (Max 5MB)</span>
              <Input id='food-image' type='file' accept='image/png,image/jpeg' className='hidden' onChange={handleImageChange} />
            </label>
          )}
          <p className='mt-3 text-xs text-muted-foreground'>
            {mode === 'edit' ? 'Leave the existing image unchanged or select a replacement.' : 'The image is uploaded to AWS S3.'}
          </p>
        </CardContent>
      </Card>
    </form>
  )
}
