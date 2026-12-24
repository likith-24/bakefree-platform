import { Link, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export function ForbiddenError() {
  const { history } = useRouter()
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2'>
        <h1 className='text-[7rem] leading-tight font-bold'>403</h1>
        <span className='font-medium'>Admin access required</span>
        <p className='text-center text-muted-foreground'>
          This account does not have permission to open the admin workspace.
          <br /> Sign in with an administrator account to continue.
        </p>
        <div className='mt-6 flex gap-4'>
          <Button variant='outline' onClick={() => history.go(-1)}>
            Go Back
          </Button>
          <Button asChild>
            <Link to='/sign-in'>Admin Sign-in</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
