import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-bold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-[#121214] text-white hover:bg-[#2a2a31]",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border-[1.5px] border-[#121214] bg-white text-[#121214] hover:bg-[#C6F135]",
        secondary:
          "bg-[#C6F135] text-[#121214] hover:brightness-95",
        ghost: "hover:bg-[#ECE8FF] hover:text-[#121214]",
        link: "text-primary underline-offset-4 hover:underline",
        // Mindora Custom Variants
        hero: "bg-gradient-hero font-bold text-white shadow-glow hover:scale-105 hover:shadow-avatar transition-all duration-300 border border-mindora-primary/20",
        glass: "glass text-foreground border-border/20 hover:glass-strong hover:border-border/40 transition-all duration-300",
        crisis: "bg-destructive/90 text-destructive-foreground hover:bg-destructive shadow-lg border border-destructive/30 animate-pulse",
        emotion: "bg-emotion-calm/20 text-emotion-calm border border-emotion-calm/30 hover:bg-emotion-calm/30 transition-colors duration-300",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-full px-4",
        lg: "h-12 rounded-full px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
