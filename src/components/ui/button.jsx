import React from "react"
import { cn } from '@/lib/utils'

const buttonVariants = {
    default: "bg-[#002B7F] text-white hover:bg-[#001F5C] shadow-xs",
    destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-xs",
    outline: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-[#002B7F] hover:border-slate-300 shadow-xs",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200/80",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-[#002B7F]",
    link: "text-[#002B7F] underline-offset-4 hover:underline",
}

const buttonSizes = {
    default: "h-10 px-4 py-2",
    sm: "h-9 rounded-md px-3",
    lg: "h-11 rounded-md px-8",
    icon: "h-10 w-10",
}

const Button = React.forwardRef(({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
        <button
            className={cn(
                "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-white transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002B7F] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
                buttonVariants[variant],
                buttonSizes[size],
                className
            )}
            ref={ref}
            {...props}
        />
    )
})
Button.displayName = "Button"

export { Button, buttonVariants }
