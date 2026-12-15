import React from "react"
import { cn } from '@/lib/utils'

const badgeVariants = {
    default: "border-transparent bg-[#002B7F] text-white hover:bg-[#001F5C]",
    secondary: "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/70",
    destructive: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100/80",
    outline: "text-slate-800 border-slate-200 bg-white",
    success: "border-emerald-200 bg-emerald-50 text-[#008000] hover:bg-emerald-100/80",
    warning: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/80",
    blue: "border-blue-200 bg-blue-50 text-[#002B7F] hover:bg-blue-100/80",
    navy: "border-[#002B7F]/20 bg-[#002B7F]/10 text-[#002B7F] hover:bg-[#002B7F]/15",
}

function Badge({ className, variant = "default", ...props }) {
    return (
        <div
            className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2",
                badgeVariants[variant],
                className
            )}
            {...props}
        />
    )
}

export { Badge, badgeVariants }
