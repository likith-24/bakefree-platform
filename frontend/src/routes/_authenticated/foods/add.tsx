import { createFileRoute } from '@tanstack/react-router'
import { AddFood } from '@/features/foods/add'

export const Route = createFileRoute('/_authenticated/foods/add')({ component: AddFood })
