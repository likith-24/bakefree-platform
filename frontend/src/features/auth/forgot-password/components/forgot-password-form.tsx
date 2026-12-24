
import { useState, type FormHTMLAttributes } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { requestPasswordReset } from '@/lib/auth-api'

const formSchema = z.object({
  email: z.email({
    error: (iss) =>
      iss.input === '' ? 'Please enter your email.' : undefined,
  }),
})

type ForgotPasswordFormProps = FormHTMLAttributes<HTMLFormElement>

export function ForgotPasswordForm({
  className,
  ...props
}: ForgotPasswordFormProps) {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)

    const email = data.email.trim().toLowerCase()

    try {
      await requestPasswordReset(email)

      toast.success(
        'If an eligible account exists, a reset code has been sent.'
      )

      await navigate({
        to: '/reset-password',
        search: { email },
      })
    } catch {
      toast.error(
        'Unable to request a password reset. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid w-full gap-5', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="grid gap-2">
              <FormLabel>Email address</FormLabel>

              <FormControl>
                <Input
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  autoFocus
                  disabled={isLoading}
                  className="h-11"
                  {...field}
                />
              </FormControl>

              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="mt-1 h-11 w-full"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              Sending code
              <Loader2 className="animate-spin" />
            </>
          ) : (
            <>
              Continue
              <ArrowRight />
            </>
          )}
        </Button>

        <div className="flex justify-center pt-1">
          <Button
            asChild
            type="button"
            variant="ghost"
            className="text-muted-foreground"
            disabled={isLoading}
          >
            <Link to="/sign-in">
              <ArrowLeft />
              Back to Sign In
            </Link>
          </Button>
        </div>
      </form>
    </Form>
  )
}
