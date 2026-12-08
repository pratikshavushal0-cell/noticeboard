import * as React from 'react'
import { cn } from '@/lib/utils'

const Alert = React.forwardRef(
  ({ className, variant = 'default', ...props }, ref) => {
    const styles = {
      default: 'border-slate-200 bg-slate-50 text-slate-800',
      success: 'border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]',
      destructive: 'border-[#fecdd3] bg-[#fff1f2] text-[#9f1239]',
    }
    return (
      <div
        ref={ref}
        role="alert"
        className={cn(
          'relative flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-sm',
          styles[variant] || styles.default,
          className
        )}
        {...props}
      />
    )
  }
)
Alert.displayName = 'Alert'

export { Alert }
