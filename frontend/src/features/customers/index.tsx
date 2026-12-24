import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { RefreshCw, Search, Trash2, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { deleteAdminCustomer, getAdminCustomers, type Customer } from '@/lib/api'

const shortDate = (value?: string | null) => value ? new Date(value).toLocaleDateString() : '—'

export function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const loadInFlight = useRef<Promise<void> | null>(null)

  const load = useCallback(async () => {
    if (loadInFlight.current) return loadInFlight.current
    const request = (async () => {
      try {
        setLoading(true)
        setLoadError('')
        setCustomers(await getAdminCustomers())
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined
        const message = status === 401
          ? 'Your admin session has expired. Sign in again to load customers.'
          : status === 403
            ? 'This account does not have administrator access to customer records.'
            : status === undefined
              ? 'Could not reach the backend. Check that the API and MongoDB are running.'
              : 'The backend could not load customer records. Try again.'
        setLoadError(message)
        toast.error(message)
      } finally {
        setLoading(false)
        loadInFlight.current = null
      }
    })()
    loadInFlight.current = request
    return request
  }, [])
  useEffect(() => {
    void load()
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }
    window.addEventListener('focus', refreshWhenVisible)
    return () => {
      window.removeEventListener('focus', refreshWhenVisible)
    }
  }, [load])

  const visibleCustomers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return customers.filter((customer) => `${customer.name} ${customer.email} ${customer.phoneNumber || ''}`.toLocaleLowerCase().includes(query))
  }, [customers, search])

  async function removeCustomer(customer: Customer) {
    if (!window.confirm(`Delete ${customer.name || customer.email}'s account? Their order totals and items will remain in order history with the customer identity removed.`)) return
    try {
      setDeletingId(customer.id)
      await deleteAdminCustomer(customer.id)
      setCustomers((current) => current.filter((item) => item.id !== customer.id))
      toast.success('Customer account deleted. Order history has been anonymized.')
    } catch {
      toast.error('Could not delete this customer account.')
    } finally { setDeletingId('') }
  }

  function DeleteButton({ customer }: { customer: Customer }) {
    return <Button variant='outline' size='sm' className='text-destructive hover:text-destructive' disabled={Boolean(deletingId)} onClick={() => void removeCustomer(customer)}>
      <Trash2 /> {deletingId === customer.id ? 'Deleting…' : 'Delete account'}
    </Button>
  }

  return <div className='grid min-w-0 gap-6'>
    <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
      <div><h1 className='text-2xl font-bold tracking-tight'>Customers</h1><p className='text-muted-foreground'>Find customer accounts, view order activity, or remove account access.</p></div>
      <Button variant='outline' onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh</Button>
    </div>
    <Card><CardContent className='pt-6'>
      {loadError ? <div role='alert' className='mb-4 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between'><p>{loadError}</p><Button variant='outline' size='sm' onClick={() => void load()} disabled={loading}>Try again</Button></div> : null}
      <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='relative w-full sm:max-w-md'><Search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='Search name, email, or phone' className='pl-9' /></div>
        <p className='text-sm text-muted-foreground'>{visibleCustomers.length} customers</p>
      </div>

      <div className='grid gap-3 md:hidden'>
        {loading ? <p className='py-8 text-center text-muted-foreground'>Loading customers…</p> : visibleCustomers.length === 0 ? <p className='py-8 text-center text-muted-foreground'>{loadError ? 'Customer data is unavailable.' : 'No customer accounts found.'}</p> : visibleCustomers.map((customer) => <div key={customer.id} className='grid min-w-0 gap-3 rounded-xl border p-4'>
          <div className='flex min-w-0 items-center gap-3'><span className='grid size-10 shrink-0 place-items-center rounded-full bg-muted'><UserRound className='size-5 text-muted-foreground' /></span><div className='min-w-0'><p className='truncate font-semibold'>{customer.name || 'Customer'}</p><p className='truncate text-sm text-muted-foreground'>{customer.email}</p></div></div>
          <div className='flex flex-wrap items-center gap-2 text-sm'><Badge variant='secondary'>{customer.orderCount} orders</Badge><span className='text-muted-foreground'>Joined {shortDate(customer.createdAt)}</span></div>
          {customer.phoneNumber ? <p className='text-sm text-muted-foreground'>☎ {customer.phoneNumber}{customer.phoneVerified ? ' · verified' : ''}</p> : null}
          <DeleteButton customer={customer} />
        </div>)}
      </div>

      <div className='hidden overflow-x-auto md:block'>
        <table className='w-full min-w-[820px] text-sm'>
          <thead><tr className='border-b text-left text-muted-foreground'><th className='px-3 py-3 font-medium'>Customer</th><th className='px-3 py-3 font-medium'>Phone</th><th className='px-3 py-3 font-medium'>Sign-in</th><th className='px-3 py-3 font-medium'>Orders</th><th className='px-3 py-3 font-medium'>Last order</th><th className='px-3 py-3 font-medium'>Joined</th><th className='px-3 py-3 text-right font-medium'>Account</th></tr></thead>
          <tbody>{loading ? <tr><td colSpan={7} className='px-3 py-10 text-center text-muted-foreground'>Loading customers…</td></tr> : visibleCustomers.length === 0 ? <tr><td colSpan={7} className='px-3 py-10 text-center text-muted-foreground'>{loadError ? 'Customer data is unavailable.' : 'No customer accounts found.'}</td></tr> : visibleCustomers.map((customer) => <tr key={customer.id} className='border-b last:border-0'>
            <td className='px-3 py-4'><span className='block font-medium'>{customer.name || 'Customer'}</span><span className='text-xs text-muted-foreground'>{customer.email}</span></td><td className='px-3 py-4'>{customer.phoneNumber || '—'}{customer.phoneVerified ? <span className='block text-xs text-emerald-600'>Verified</span> : null}</td>
            <td className='px-3 py-4'>{customer.authProvider || 'Email'}</td><td className='px-3 py-4'>{customer.orderCount}</td><td className='px-3 py-4'>{shortDate(customer.lastOrderAt)}</td><td className='px-3 py-4'>{shortDate(customer.createdAt)}</td><td className='px-3 py-4 text-right'><DeleteButton customer={customer} /></td>
          </tr>)}</tbody>
        </table>
      </div>
    </CardContent></Card>
  </div>
}
