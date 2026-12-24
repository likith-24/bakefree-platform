import { API_BASE_URL } from './productService.js'
import { customerApiFetch } from './authService.js'

async function readError(response, fallback) {
  try {
    const body = await response.json()
    return body.message || body.detail || fallback
  } catch {
    return fallback
  }
}

export async function fetchCustomerOrders({ signal } = {}) {
  const response = await customerApiFetch('/orders', { signal })
  if (!response.ok) throw new Error(await readError(response, `Orders request returned HTTP ${response.status}`))
  const orders = await response.json()
  if (!Array.isArray(orders)) throw new Error('Expected the orders API to return a JSON array.')
  return orders
}

export async function createCustomerOrder(order, idempotencyKey) {
  const response = await customerApiFetch('/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(order),
  })
  if (!response.ok) throw new Error(await readError(response, `Order request returned HTTP ${response.status}`))
  return response.json()
}

export async function createRazorpayOrder(order, idempotencyKey) {
  const response = await customerApiFetch('/orders/razorpay/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(order),
  })
  if (!response.ok) throw new Error(await readError(response, `Payment order request returned HTTP ${response.status}`))
  return response.json()
}

export async function verifyRazorpayPayment(payment) {
  const response = await customerApiFetch('/orders/razorpay/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      razorpayOrderId: payment.razorpay_order_id,
      razorpayPaymentId: payment.razorpay_payment_id,
      razorpaySignature: payment.razorpay_signature,
    }),
  })
  if (!response.ok) throw new Error(await readError(response, `Payment verification returned HTTP ${response.status}`))
  return response.json()
}

export async function cancelRazorpayOrder(razorpayOrderId) {
  const response = await customerApiFetch('/orders/razorpay/cancel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ razorpayOrderId }),
  })
  if (!response.ok) throw new Error(await readError(response, `Payment cancellation returned HTTP ${response.status}`))
}

export function openRazorpayCheckout(order, onPaymentFailure = () => {}) {
  return new Promise((resolve, reject) => {
    const showCheckout = () => {
      if (typeof window.Razorpay !== 'function') {
        reject(new Error('Razorpay Checkout could not be initialized. Please try again.'))
        return
      }
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'BakeFree',
        description: `Order ${order.receipt}`,
        order_id: order.razorpayOrderId,
        prefill: { name: order.customerName || '', email: order.customerEmail || '' },
        theme: { color: '#8c59ff' },
        retry: { enabled: true },
        handler: (payment) => resolve({ type: 'success', payment }),
        modal: { ondismiss: () => resolve({ type: 'dismissed' }) },
      })
      checkout.on('payment.failed', (event) => {
        onPaymentFailure(event?.error?.description || 'Payment did not go through. You can retry in the payment window.')
      })
      checkout.open()
    }

    if (typeof window.Razorpay === 'function') {
      showCheckout()
      return
    }

    const existing = document.querySelector('script[data-razorpay-checkout]')
    if (existing?.dataset.loaded === 'true') {
      showCheckout()
      return
    }
    const script = existing || document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.razorpayCheckout = 'true'
    script.onload = () => {
      script.dataset.loaded = 'true'
      showCheckout()
    }
    script.onerror = () => {
      script.remove()
      reject(new Error('Could not load Razorpay Checkout. Check your connection and retry.'))
    }
    if (!existing) document.body.appendChild(script)
  })
}
