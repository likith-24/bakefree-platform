import axios from 'axios'

export type Food = {
  id: string
  name: string
  category: string
  price: number
  stock: number
  description: string
  imageUrl?: string
}

export type FoodPayload = Omit<Food, 'id' | 'imageUrl'>

export type AdminSummary = {
  totalItems: number
  totalOrders: number
  totalCustomers: number
  totalRevenue: number
  lowStockItems: number
}

export type DeliveryAreas = {
  cities: string[]
}

export type Customer = {
  id: string
  name: string
  email: string
  profilePicture?: string
  authProvider?: string
  phoneNumber?: string | null
  phoneVerified?: boolean
  createdAt?: string
  orderCount: number
  lastOrderAt?: string | null
}

export type OrderItem = {
  productId: string
  name: string
  category: string
  price: number
  qty: number
}

export type BakeryOrder = {
  id: string
  orderNumber: string
  customerId?: string | null
  customerName: string
  customerEmail?: string | null
  customerPhone?: string | null
  deliveryOtpChannel?: string | null
  deliveryConfirmationEmailSent?: boolean
  deliveryConfirmationEmailStatus?: 'QUEUED' | 'PROCESSING' | 'SENT' | 'FAILED' | null
  orderConfirmationEmailSent?: boolean
  orderConfirmationEmailStatus?: 'QUEUED' | 'PROCESSING' | 'SENT' | 'FAILED' | null
  items: OrderItem[]
  address: string
  deliveryCity?: string
  paymentMethod: string
  paymentStatus?: string | null
  status: string
  total: number
  createdAt: string
  updatedAt?: string
}

export const bakeryCategories = [
  'Cakes',
  'Pastries',
  'Ice Cream',
  'Food',
  'Dessert Boxes',
] as const

const rawBaseUrl = (
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  'http://localhost:8080/api'
).replace(/\/+$/, '')

const apiBaseUrl = rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  withCredentials: true,
})

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase()
  if (!['get', 'head', 'options'].includes(method) && !config.headers['X-XSRF-TOKEN']) {
    const { data } = await api.get<{ token: string }>('/auth/csrf')
    config.headers['X-XSRF-TOKEN'] = data.token
  }
  return config
})

export async function getFoods(): Promise<Food[]> {
  const { data } = await api.get<Food[]>(
    '/BakeryManagement'
  )

  return data
}

export async function getFood(
  id: string
): Promise<Food> {
  const { data } = await api.get<Food>(
    `/BakeryManagement/${id}`
  )

  return data
}

export async function createFood(
  payload: FoodPayload,
  image: File
): Promise<Food> {

  const formData = new FormData()

  formData.append(
    'Bakery',
    JSON.stringify(payload)
  )

  formData.append(
    'file',
    image
  )

  const { data } = await api.post<Food>(
    '/BakeryManagement',
    formData,
    {
      timeout: 60000,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  )

  return data
}

export async function updateFood(
  id: string,
  payload: FoodPayload,
  image?: File
): Promise<Food> {

  const formData = new FormData()

  formData.append(
    'Bakery',
    JSON.stringify(payload)
  )

  if (image) {
    formData.append(
      'file',
      image
    )
  }

  const { data } = await api.put<Food>(
    `/BakeryManagement/${id}`,
    formData,
    {
      timeout: 60000,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  )

  return data
}

export async function deleteFood(
  id: string
): Promise<void> {

  await api.delete(
    `/BakeryManagement/${id}`
  )
}

export async function getAdminSummary(): Promise<AdminSummary> {
  const { data } = await api.get<AdminSummary>('/admin/summary')
  return data
}

export async function getAdminCustomers(): Promise<Customer[]> {
  const { data } = await api.get<Customer[]>('/admin/customers')
  return data
}

export async function deleteAdminCustomer(id: string): Promise<void> {
  await api.delete(`/admin/customers/${id}`)
}

export async function getAdminOrders(): Promise<BakeryOrder[]> {
  const { data } = await api.get<BakeryOrder[]>('/admin/orders')
  return data
}

export async function updateAdminOrderStatus(id: string, status: string, deliveryOtp?: string): Promise<BakeryOrder> {
  const { data } = await api.patch<BakeryOrder>(`/admin/orders/${id}/status`, { status, deliveryOtp })
  return data
}

export async function resendDeliveryOtp(id: string): Promise<void> {
  await api.post(`/admin/orders/${id}/delivery-otp/resend`)
}

export async function resendDeliveryConfirmation(id: string): Promise<BakeryOrder> {
  const { data } = await api.post<BakeryOrder>(`/admin/orders/${id}/delivery-confirmation/resend`)
  return data
}

export async function resendOrderConfirmation(id: string): Promise<BakeryOrder> {
  const { data } = await api.post<BakeryOrder>(`/admin/orders/${id}/order-confirmation/resend`)
  return data
}

export async function getAdminDeliveryAreas(): Promise<DeliveryAreas> {
  const { data } = await api.get<DeliveryAreas>('/admin/delivery-areas')
  return data
}

export async function updateAdminDeliveryAreas(cities: string[]): Promise<DeliveryAreas> {
  const { data } = await api.put<DeliveryAreas>('/admin/delivery-areas', { cities })
  return data
}
