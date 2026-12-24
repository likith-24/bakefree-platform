import { useCallback, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, ClipboardList, PackagePlus, RefreshCw, ShoppingBag, Users, Warehouse } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { getAdminOrders, getAdminSummary, type AdminSummary, type BakeryOrder } from '@/lib/api'

const money = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
const labelStatus = (status: string) => status.replace(/_/g, ' ').toLocaleLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())

export function Dashboard() {
  const [summary, setSummary] = useState<AdminSummary>()
  const [orders, setOrders] = useState<BakeryOrder[]>([])
  const [loading, setLoading] = useState(true)
  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true)
      const [nextSummary, nextOrders] = await Promise.all([getAdminSummary(), getAdminOrders()])
      setSummary(nextSummary)
      setOrders(nextOrders.slice(0, 6))
    } catch {
      toast.error('Could not load live bakery data. Check the backend connection and your admin session.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => {
    let active = true
    Promise.all([getAdminSummary(), getAdminOrders()])
      .then(([nextSummary, nextOrders]) => {
        if (active) { setSummary(nextSummary); setOrders(nextOrders.slice(0, 6)) }
      })
      .catch(() => toast.error('Could not load live bakery data. Check the backend connection and your admin session.'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return <>
    <Header>
      <div className='flex min-w-0 flex-1 items-center'><h2 className='hidden text-sm font-semibold sm:block'>Bakery Admin</h2></div>
      <Search /><ThemeSwitch /><ProfileDropdown />
    </Header>
    <Main>
      <div className='mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div><h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1><p className='text-muted-foreground'>Live overview of your bakery, orders, and customers.</p></div>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' onClick={() => void loadDashboard()} disabled={loading}><RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh</Button>
          <Button asChild><Link to='/foods/add'><PackagePlus /> Add Food</Link></Button>
          <Button variant='outline' asChild><Link to='/orders'><ClipboardList /> Orders</Link></Button>
        </div>
      </div>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <MetricCard title='Products' value={summary?.totalItems.toLocaleString() ?? (loading ? '…' : '—')} icon={<ShoppingBag />} detail={`${summary?.lowStockItems ?? 0} low in stock`} />
        <MetricCard title='Orders' value={summary?.totalOrders.toLocaleString() ?? (loading ? '…' : '—')} icon={<ClipboardList />} detail='Customer orders recorded' />
        <MetricCard title='Customers' value={summary?.totalCustomers.toLocaleString() ?? (loading ? '…' : '—')} icon={<Users />} detail='Registered customer accounts' />
        <MetricCard title='Order value' value={summary ? money(summary.totalRevenue) : loading ? '…' : '—'} icon={<span className='text-lg'>₹</span>} detail='Captured online payments and cash-on-delivery orders' />
      </div>

      <div className='mt-4 grid min-w-0 gap-4 xl:grid-cols-7'>
        <Card className='min-w-0 xl:col-span-5'>
          <CardHeader className='flex flex-row items-center justify-between gap-3'><CardTitle>Recent orders</CardTitle><Button variant='link' className='h-auto shrink-0 px-0' asChild><Link to='/orders'>View all <ArrowRight /></Link></Button></CardHeader>
          <CardContent><div className='overflow-x-auto'>
            <table className='w-full min-w-[620px] text-sm'>
              <thead><tr className='border-b text-left text-muted-foreground'><th className='pb-3 font-medium'>Order</th><th className='pb-3 font-medium'>Customer</th><th className='pb-3 font-medium'>Items</th><th className='pb-3 font-medium'>Total</th><th className='pb-3 font-medium'>Status</th></tr></thead>
              <tbody>{loading ? <tr><td colSpan={5} className='py-8 text-center text-muted-foreground'>Loading orders…</td></tr> : orders.length === 0 ? <tr><td colSpan={5} className='py-8 text-center text-muted-foreground'>No customer orders yet.</td></tr> : orders.map((order) => <tr key={order.id} className='border-b last:border-0'>
                <td className='py-3 font-medium'>{order.orderNumber || order.id}</td><td className='py-3'>{order.customerName || 'Deleted customer'}</td>
                <td className='max-w-48 truncate py-3'>{order.items.map((item) => `${item.name} × ${item.qty}`).join(', ')}</td><td className='py-3'>{money(order.total)}</td><td className='py-3'><OrderStatus status={order.status} /></td>
              </tr>)}</tbody>
            </table>
          </div></CardContent>
        </Card>
        <Card className='xl:col-span-2'><CardHeader><CardTitle>Quick actions</CardTitle></CardHeader><CardContent className='grid gap-3'>
          <ActionCard href='/foods' title='Manage products' description='Search, update photos, categories, and stock.' icon={<ShoppingBag />} />
          <ActionCard href='/inventory' title='Review inventory' description='Find low and out-of-stock products.' icon={<Warehouse />} />
          <ActionCard href='/orders' title='Process orders' description='Find orders quickly and update their status.' icon={<ClipboardList />} />
          <ActionCard href='/customers' title='Manage customers' description='Search accounts and remove customer access.' icon={<Users />} />
        </CardContent></Card>
      </div>
    </Main>
  </>
}

function MetricCard({ title, value, detail, icon }: { title: string; value: string; detail: string; icon: React.ReactNode }) {
  return <Card><CardHeader className='flex flex-row items-center justify-between gap-2 pb-2'><CardTitle className='text-sm font-medium text-muted-foreground'>{title}</CardTitle><div className='text-muted-foreground'>{icon}</div></CardHeader><CardContent><div className='break-words text-2xl font-bold'>{value}</div><p className='text-xs text-muted-foreground'>{detail}</p></CardContent></Card>
}
function OrderStatus({ status }: { status: string }) {
  const variant = status === 'CANCELLED' ? 'destructive' : status === 'PLACED' || status === 'PREPARING' ? 'secondary' : 'default'
  return <Badge variant={variant}>{labelStatus(status)}</Badge>
}
function ActionCard({ href, title, description, icon }: { href: string; title: string; description: string; icon: React.ReactNode }) {
  return <Button asChild variant='outline' className='h-auto min-w-0 justify-start p-4 text-left'><Link to={href}><span className='mr-3 rounded-md bg-muted p-2'>{icon}</span><span className='min-w-0'><span className='block font-semibold'>{title}</span><span className='block truncate text-xs font-normal text-muted-foreground'>{description}</span></span></Link></Button>
}
