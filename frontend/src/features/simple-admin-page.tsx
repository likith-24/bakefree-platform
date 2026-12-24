import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function SimpleAdminPage({ title, description }: { title: string; description: string }) {
  return (
    <div className='grid gap-6'>
      <div><h1 className='text-2xl font-bold tracking-tight'>{title}</h1><p className='text-muted-foreground'>{description}</p></div>
      <Card><CardHeader><CardTitle>{title} Management</CardTitle></CardHeader><CardContent className='text-sm text-muted-foreground'>This page is prepared as the frontend shell. Backend data and operations can be connected later.</CardContent></Card>
    </div>
  )
}
