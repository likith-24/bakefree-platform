import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FileBox, Mail, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getAdminOrders, getFoods, resendDeliveryConfirmation, resendDeliveryOtp, resendOrderConfirmation, updateAdminOrderStatus, type BakeryOrder, type Food } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const statuses = ['PAYMENT_PENDING', 'PAYMENT_VERIFYING', 'PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']
const labelStatus = (status: string) => status.replace(/_/g, ' ').toLocaleLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
const money = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
const date = (value: string) => value ? new Date(value).toLocaleString() : '—'
const receiptEligible = (order: BakeryOrder) => !['PAYMENT_PENDING', 'PAYMENT_VERIFYING', 'CANCELLED'].includes(order.status)
  && (order.paymentMethod !== 'RAZORPAY' || order.paymentStatus === 'CAPTURED')

export function Orders() {
  const [orders, setOrders] = useState<BakeryOrder[]>([])
  const [foods, setFoods] = useState<Food[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const [deliveryOtpOrder, setDeliveryOtpOrder] = useState<BakeryOrder | null>(null)
  const [deliveryOtp, setDeliveryOtp] = useState('')
  const [resendingOtp, setResendingOtp] = useState(false)
  const [resendingConfirmationId, setResendingConfirmationId] = useState('')
  const [resendingOrderEmailId, setResendingOrderEmailId] = useState('')
  const actionLocksRef = useRef(new Set<string>())

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const [orderData, foodData] = await Promise.all([getAdminOrders(), getFoods()])
      setOrders(orderData)
      setFoods(foodData)
    } catch {
      toast.error('Could not load orders or product photos. Check the backend connection.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => {
    let active = true
    Promise.all([getAdminOrders(), getFoods()])
      .then(([orderData, foodData]) => {
        if (active) { setOrders(orderData); setFoods(foodData) }
      })
      .catch(() => toast.error('Could not load orders or product photos. Check the backend connection.'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const productImages = useMemo(() => new Map(foods.map((food) => [food.id, food.imageUrl])), [foods])
  const visibleOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return orders.filter((order) => {
      const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter
      const searchData = [order.orderNumber, order.customerName, order.customerEmail, order.customerPhone, order.deliveryCity, ...order.items.map((item) => item.name)].join(' ').toLocaleLowerCase()
      return matchesStatus && (!query || searchData.includes(query))
    })
  }, [orders, search, statusFilter])

  async function changeStatus(order: BakeryOrder, status: string, otp?: string): Promise<boolean> {
    const lockKey = `status:${order.id}`
    if (order.status === status || savingId || actionLocksRef.current.has(lockKey)) return false
    actionLocksRef.current.add(lockKey)
    try {
      setSavingId(order.id)
      const updated = await updateAdminOrderStatus(order.id, status, otp)
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item))
      toast.success(`${updated.orderNumber || 'Order'} updated to ${labelStatus(updated.status)}.`)
      return true
    } catch {
      toast.error('Could not update this order. Refresh the list and try again.')
      return false
    } finally {
      actionLocksRef.current.delete(lockKey)
      setSavingId('')
    }
  }

  async function confirmDelivered() {
    if (!deliveryOtpOrder || deliveryOtp.length !== 6) return
    const updated = await changeStatus(deliveryOtpOrder, 'DELIVERED', deliveryOtp)
    if (updated) {
      setDeliveryOtpOrder(null)
      setDeliveryOtp('')
    }
  }

  async function resendOtp() {
    const lockKey = `otp:${deliveryOtpOrder?.id || ''}`
    if (!deliveryOtpOrder || resendingOtp || actionLocksRef.current.has(lockKey)) return
    actionLocksRef.current.add(lockKey)
    try {
      setResendingOtp(true)
      await resendDeliveryOtp(deliveryOtpOrder.id)
      toast.success('A fresh delivery code was sent to the customer.')
    } catch {
      toast.error('Could not resend the delivery code. Check the order status and email/SMS configuration.')
    } finally {
      actionLocksRef.current.delete(lockKey)
      setResendingOtp(false)
    }
  }

  async function resendDeliveryEmail(order: BakeryOrder) {
    const lockKey = `confirmation:${order.id}`
    if (actionLocksRef.current.has(lockKey)) return
    actionLocksRef.current.add(lockKey)
    try {
      setResendingConfirmationId(order.id)
      const updated = await resendDeliveryConfirmation(order.id)
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item))
      toast.success('Delivery confirmation email queued.')
    } catch {
      toast.error('Could not send the confirmation email. Check SMTP settings and retry.')
    } finally {
      actionLocksRef.current.delete(lockKey)
      setResendingConfirmationId('')
    }
  }

  async function resendOrderEmail(order: BakeryOrder) {
    const lockKey = `order-confirmation:${order.id}`
    if (actionLocksRef.current.has(lockKey)) return
    actionLocksRef.current.add(lockKey)
    try {
      setResendingOrderEmailId(order.id)
      const updated = await resendOrderConfirmation(order.id)
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item))
      toast.success('Order receipt email queued.')
    } catch {
      toast.error('Could not queue the order receipt email. Check SMTP settings and retry.')
    } finally {
      actionLocksRef.current.delete(lockKey)
      setResendingOrderEmailId('')
    }
  }

  function OrderStatusSelect({ order }: { order: BakeryOrder }) {
    const unpaidRazorpay = order.paymentMethod === 'RAZORPAY' && order.paymentStatus !== 'CAPTURED'
    const allowedStatuses = unpaidRazorpay
      ? order.status === 'PAYMENT_PENDING' ? ['PAYMENT_PENDING', 'CANCELLED'] : [order.status]
      : statuses.filter((status) => status !== 'PAYMENT_PENDING' && status !== 'PAYMENT_VERIFYING')
    return <Select value={order.status} onValueChange={(value) => {
      if (value === 'DELIVERED' && order.status === 'OUT_FOR_DELIVERY') {
        setDeliveryOtpOrder(order)
        setDeliveryOtp('')
        return
      }
      void changeStatus(order, value)
    }} disabled={savingId === order.id || Boolean(savingId)}>
      <SelectTrigger className='w-full min-w-36 sm:w-44' disabled={savingId === order.id || Boolean(savingId) || order.status === 'PAYMENT_VERIFYING'}><SelectValue /></SelectTrigger>
      <SelectContent>{allowedStatuses.map((status) => <SelectItem key={status} value={status}>{labelStatus(status)}</SelectItem>)}</SelectContent>
    </Select>
  }

  return <div className='grid min-w-0 gap-6'>
    <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
      <div><h1 className='text-2xl font-bold tracking-tight'>Orders</h1><p className='text-muted-foreground'>Search customer orders and keep their status current.</p></div>
      <Button variant='outline' onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh</Button>
    </div>
    <Card><CardContent className='pt-6'>
      <div className='mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]'>
        <div className='relative'><Search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='Search order, customer, or product' className='pl-9' /></div>
        <Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger><SelectValue placeholder='Filter by status' /></SelectTrigger><SelectContent><SelectItem value='ALL'>All statuses</SelectItem>{statuses.map((status) => <SelectItem key={status} value={status}>{labelStatus(status)}</SelectItem>)}</SelectContent></Select>
      </div>

      <div className='grid gap-3 md:hidden'>
        {loading ? <p className='py-8 text-center text-muted-foreground'>Loading orders…</p> : visibleOrders.length === 0 ? <p className='py-8 text-center text-muted-foreground'>No matching orders.</p> : visibleOrders.map((order) => <div key={order.id} className='grid min-w-0 gap-3 rounded-xl border p-4'>
          <div className='flex min-w-0 items-center gap-3'>
            {order.items[0] && productImages.get(order.items[0].productId) ? <img src={productImages.get(order.items[0].productId)} alt={order.items[0].name} className='size-12 shrink-0 rounded-lg border object-cover' loading='lazy' /> : <span className='grid size-12 shrink-0 place-items-center rounded-lg bg-muted'><FileBox className='size-5 text-muted-foreground' /></span>}
          <div className='min-w-0'><p className='truncate font-semibold'>{order.orderNumber || order.id}</p><p className='truncate text-sm text-muted-foreground'>{order.customerName || 'Deleted customer'}{order.customerEmail ? ` · ${order.customerEmail}` : ''}{order.customerPhone ? ` · ${order.customerPhone}` : ''}</p></div>
          </div>
          <div className='text-sm'><p className='font-medium'>{money(order.total)}</p><p className='text-muted-foreground'>{order.items.map((item) => `${item.name} × ${item.qty}`).join(', ')}</p><p className='mt-1 text-xs text-muted-foreground'>{order.deliveryCity || order.address} · {date(order.createdAt)} · {order.paymentMethod || 'DEMO'}{order.paymentStatus ? ` · ${labelStatus(order.paymentStatus)}` : ''} · OTP: {order.deliveryOtpChannel || 'EMAIL'}</p></div>
          <OrderStatusSelect order={order} />
          {receiptEligible(order) && !order.orderConfirmationEmailSent ? order.orderConfirmationEmailStatus === 'QUEUED' || order.orderConfirmationEmailStatus === 'PROCESSING' ? <p className='flex items-center gap-2 text-xs text-muted-foreground'><Mail className='size-4' /> Receipt email queued</p> : <Button variant='outline' size='sm' onClick={() => void resendOrderEmail(order)} disabled={resendingOrderEmailId === order.id}><Mail /> {resendingOrderEmailId === order.id ? 'Queueing…' : 'Retry receipt email'}</Button> : null}
          {order.status === 'DELIVERED' && !order.deliveryConfirmationEmailSent ? order.deliveryConfirmationEmailStatus === 'QUEUED' || order.deliveryConfirmationEmailStatus === 'PROCESSING' ? <p className='flex items-center gap-2 text-xs text-muted-foreground'><Mail className='size-4' /> Confirmation email queued</p> : <Button variant='outline' size='sm' onClick={() => void resendDeliveryEmail(order)} disabled={resendingConfirmationId === order.id}><Mail /> {resendingConfirmationId === order.id ? 'Queueing…' : 'Retry email'}</Button> : null}
        </div>)}
      </div>

      <div className='hidden overflow-x-auto md:block'>
        <table className='w-full min-w-[1040px] text-sm'>
          <thead><tr className='border-b text-left text-muted-foreground'><th className='px-3 py-3 font-medium'>Order</th><th className='px-3 py-3 font-medium'>Customer</th><th className='px-3 py-3 font-medium'>Products</th><th className='px-3 py-3 font-medium'>Delivery city</th><th className='px-3 py-3 font-medium'>Total</th><th className='px-3 py-3 font-medium'>Placed</th><th className='px-3 py-3 font-medium'>Payment</th><th className='px-3 py-3 font-medium'>Status</th></tr></thead>
          <tbody>{loading ? <tr><td colSpan={8} className='px-3 py-10 text-center text-muted-foreground'>Loading orders…</td></tr> : visibleOrders.length === 0 ? <tr><td colSpan={8} className='px-3 py-10 text-center text-muted-foreground'>No matching orders.</td></tr> : visibleOrders.map((order) => <tr key={order.id} className='border-b last:border-0'>
            <td className='px-3 py-4 font-medium'>{order.orderNumber || order.id}</td><td className='px-3 py-4'><span className='block'>{order.customerName || 'Deleted customer'}</span><span className='text-xs text-muted-foreground'>{order.customerEmail}</span>{order.customerPhone ? <span className='block text-xs text-muted-foreground'>{order.customerPhone}</span> : null}</td>
            <td className='px-3 py-4'><div className='flex max-w-64 items-center gap-2'>{order.items[0] && productImages.get(order.items[0].productId) && <img src={productImages.get(order.items[0].productId)} alt='' className='size-9 shrink-0 rounded-md object-cover' loading='lazy' />}<span className='line-clamp-2'>{order.items.map((item) => `${item.name} × ${item.qty}`).join(', ')}</span></div></td>
            <td className='px-3 py-4'>{order.deliveryCity || order.address || '—'}</td>
            <td className='px-3 py-4 font-medium'>{money(order.total)}</td><td className='px-3 py-4'>{date(order.createdAt)}</td><td className='px-3 py-4'>{order.paymentMethod || 'DEMO'}{order.paymentStatus ? <span className='block text-xs text-muted-foreground'>{labelStatus(order.paymentStatus)}</span> : null}</td><td className='px-3 py-4'><div className='grid gap-2'><OrderStatusSelect order={order} />{receiptEligible(order) && !order.orderConfirmationEmailSent ? order.orderConfirmationEmailStatus === 'QUEUED' || order.orderConfirmationEmailStatus === 'PROCESSING' ? <p className='flex items-center gap-2 text-xs text-muted-foreground'><Mail className='size-4' /> Receipt email queued</p> : <Button variant='outline' size='sm' onClick={() => void resendOrderEmail(order)} disabled={resendingOrderEmailId === order.id}><Mail /> {resendingOrderEmailId === order.id ? 'Queueing…' : 'Retry receipt email'}</Button> : null}{order.status === 'DELIVERED' && !order.deliveryConfirmationEmailSent ? order.deliveryConfirmationEmailStatus === 'QUEUED' || order.deliveryConfirmationEmailStatus === 'PROCESSING' ? <p className='flex items-center gap-2 text-xs text-muted-foreground'><Mail className='size-4' /> Confirmation email queued</p> : <Button variant='outline' size='sm' onClick={() => void resendDeliveryEmail(order)} disabled={resendingConfirmationId === order.id}><Mail /> {resendingConfirmationId === order.id ? 'Queueing…' : 'Retry confirmation email'}</Button> : null}</div></td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className='mt-3 text-xs text-muted-foreground'>{visibleOrders.length} of {orders.length} orders</p>
    </CardContent></Card>
    <Dialog open={Boolean(deliveryOtpOrder)} onOpenChange={(open) => { if (!open && !savingId) { setDeliveryOtpOrder(null); setDeliveryOtp('') } }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'><ShieldCheck className='size-5 text-primary' /> Confirm delivery</DialogTitle>
          <DialogDescription>Enter the one-time code sent to {deliveryOtpOrder?.deliveryOtpChannel === 'SMS' ? deliveryOtpOrder?.customerPhone : deliveryOtpOrder?.customerEmail}. It does not expire, but it works once for this order. The order cannot be marked delivered without it.</DialogDescription>
        </DialogHeader>
        <Input inputMode='numeric' autoComplete='one-time-code' maxLength={6} value={deliveryOtp} onChange={(event) => setDeliveryOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder='6-digit delivery code' />
        <button type='button' className='justify-self-start text-sm text-primary underline-offset-4 hover:underline' onClick={() => void resendOtp()} disabled={resendingOtp}>{resendingOtp ? 'Sending…' : 'Resend code'}</button>
        <DialogFooter>
          <Button variant='outline' onClick={() => { setDeliveryOtpOrder(null); setDeliveryOtp('') }} disabled={Boolean(savingId)}>Cancel</Button>
          <Button onClick={() => void confirmDelivered()} disabled={deliveryOtp.length !== 6 || Boolean(savingId)}>{savingId ? 'Checking…' : 'Verify & mark delivered'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
}
