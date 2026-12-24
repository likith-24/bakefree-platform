import { createFileRoute } from '@tanstack/react-router'
import { Foods } from '@/features/foods'

export const Route = createFileRoute('/_authenticated/foods/')({ component: Foods })
