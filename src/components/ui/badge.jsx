import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-slate-100 text-slate-800',
        primary: 'border-transparent bg-[#243b70] text-white',
        secondary: 'border-slate-200 bg-slate-50 text-slate-700',
        destructive: 'border-transparent bg-[#ffe4ea] text-[#9f1239]',
        success: 'border-transparent bg-[#d9f8ec] text-[#047857]',
        outline: 'border-slate-200 bg-white text-slate-700',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge }
