import { useCallback, useEffect, useState } from 'react'
import { MapPin, Plus, RefreshCw, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getAdminDeliveryAreas, updateAdminDeliveryAreas } from '@/lib/api'

function apiErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string; detail?: string; title?: string } } }).response
    if (response?.data?.message || response?.data?.detail || response?.data?.title) {
      return response.data.message || response.data.detail || response.data.title || 'Request failed.'
    }
  }
  return 'Could not reach the backend. Check that the API is running and try again.'
}

export function DeliveryAreas() {
  const [cities, setCities] = useState<string[]>([])
  const [cityInput, setCityInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const settings = await getAdminDeliveryAreas()
      setCities(Array.isArray(settings.cities) ? settings.cities : [])
    } catch (error) {
      toast.error(apiErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getAdminDeliveryAreas()
      .then((settings) => { if (active) setCities(Array.isArray(settings.cities) ? settings.cities : []) })
      .catch((error: unknown) => { if (active) toast.error(apiErrorMessage(error)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function addCity() {
    const city = cityInput.trim().replace(/\s+/g, ' ')
    if (!city) return
    if (cities.some((entry) => entry.localeCompare(city, undefined, { sensitivity: 'base' }) === 0)) {
      toast.info(`${city} is already in your delivery area list.`)
      return
    }
    if (cities.length >= 100) {
      toast.error('You can add up to 100 delivery cities.')
      return
    }
    setCities((current) => [...current, city])
    setCityInput('')
  }

  async function save() {
    try {
      setSaving(true)
      const settings = await updateAdminDeliveryAreas(cities)
      setCities(settings.cities)
      toast.success('Delivery areas updated. The customer site now uses this list.')
    } catch (error) {
      toast.error(apiErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return <div className='grid min-w-0 gap-6'>
    <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Delivery areas</h1>
        <p className='text-muted-foreground'>Choose the cities where BakeFree can accept and deliver customer orders.</p>
      </div>
      <div className='flex gap-2'>
        <Button variant='outline' onClick={() => void load()} disabled={loading || saving}>
          <RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh
        </Button>
        <Button onClick={() => void save()} disabled={loading || saving}>
          <Save /> {saving ? 'Saving…' : 'Save areas'}
        </Button>
      </div>
    </div>

    <div className='grid gap-4 sm:grid-cols-3'>
      <Card><CardHeader className='pb-2'><CardTitle className='text-sm font-medium text-muted-foreground'>Active delivery cities</CardTitle></CardHeader><CardContent><p className='text-2xl font-bold'>{cities.length}</p><p className='text-xs text-muted-foreground'>Customers can select these cities</p></CardContent></Card>
      <Card><CardHeader className='pb-2'><CardTitle className='text-sm font-medium text-muted-foreground'>Checkout protection</CardTitle></CardHeader><CardContent><p className='text-2xl font-bold'>Enabled</p><p className='text-xs text-muted-foreground'>The API checks every new order</p></CardContent></Card>
      <Card><CardHeader className='pb-2'><CardTitle className='text-sm font-medium text-muted-foreground'>Customer experience</CardTitle></CardHeader><CardContent><p className='text-2xl font-bold'>Live</p><p className='text-xs text-muted-foreground'>Unavailable locations get a coming-soon page</p></CardContent></Card>
    </div>

    <Card>
      <CardHeader>
        <CardTitle>Serviceable cities</CardTitle>
        <CardDescription>Only customers in these cities can place an order. Changes take effect as soon as you save.</CardDescription>
      </CardHeader>
      <CardContent className='grid gap-5'>
        <form className='flex w-full gap-2 sm:max-w-xl' onSubmit={(event) => { event.preventDefault(); addCity() }}>
          <Input value={cityInput} onChange={(event) => setCityInput(event.target.value)} placeholder='Add a city, e.g. Vijayawada' aria-label='City name' maxLength={80} />
          <Button type='submit' variant='secondary' disabled={!cityInput.trim() || cities.length >= 100}><Plus /> Add city</Button>
        </form>
        <div className='flex flex-wrap gap-2' aria-live='polite'>
          {loading ? <p className='py-5 text-sm text-muted-foreground'>Loading delivery settings…</p> : cities.length === 0 ? <div className='rounded-xl border border-dashed p-6 text-sm text-muted-foreground'><MapPin className='mb-2 size-5' />No cities selected. Saving an empty list pauses new customer orders everywhere.</div> : cities.map((city) => <Badge key={city} variant='secondary' className='gap-1.5 py-1.5 pl-3 pr-1.5 text-sm'>{city}<button type='button' onClick={() => setCities((current) => current.filter((entry) => entry !== city))} className='grid size-6 place-items-center rounded-full hover:bg-background/80' aria-label={`Remove ${city}`}><X className='size-3.5' /></button></Badge>)}
        </div>
        <p className='text-xs text-muted-foreground'>City names are matched without case sensitivity. Add each location you are ready to serve; visitors elsewhere will see the BakeFree coming-soon experience.</p>
      </CardContent>
    </Card>
  </div>
}
