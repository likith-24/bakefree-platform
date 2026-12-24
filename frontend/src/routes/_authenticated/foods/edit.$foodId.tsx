import { createFileRoute } from '@tanstack/react-router'
import { EditFood } from '@/features/foods/edit'

export const Route = createFileRoute('/_authenticated/foods/edit/$foodId')({ component: EditFood })
