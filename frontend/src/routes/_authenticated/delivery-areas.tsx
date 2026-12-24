import { createFileRoute } from '@tanstack/react-router'
import { DeliveryAreas } from '@/features/delivery-areas'

export const Route = createFileRoute('/_authenticated/delivery-areas')({
  component: DeliveryAreas,
})
