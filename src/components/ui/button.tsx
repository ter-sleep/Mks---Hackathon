import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3A5B] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#1A8A7E] text-white hover:bg-[#147268] shadow-sm",
        navy: "bg-[#0B3A5B] text-white hover:bg-[#072942] shadow-sm",
        destructive: "bg-[#C0392B] text-white hover:bg-[#A32F23]",
        outline:
          "border-2 border-[#0B3A5B] bg-white text-[#0B3A5B] hover:bg-[#EEF3F6]",
        secondary:
          "bg-[#EEF3F6] text-[#0B3A5B] border border-[#0B3A5B]/20 hover:bg-[#DCEAE5]",
        ghost: "text-[#0B3A5B] hover:bg-[#EEF3F6]",
        link: "text-[#1A8A7E] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
