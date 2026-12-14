import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#0B3A5B]/20 bg-[#EEF3F6] text-[#0B3A5B]",
        navy: "border-[#0B3A5B] bg-[#0B3A5B] text-white",
        teal: "border-[#1A8A7E]/40 bg-[#E6F4F2] text-[#11635A]",
        high: "border-[#C0392B]/40 bg-[#FDECEA] text-[#96281B]",
        medium: "border-[#F2A900]/60 bg-[#FEF6E0] text-[#7D5600]",
        low: "border-[#1A8A7E]/40 bg-[#E6F4F2] text-[#11635A]",
        simulasi:
          "border-[#0B3A5B]/30 bg-[#FEF6E0] text-[#0B3A5B] tracking-wide uppercase text-[11px]",
        muted: "border-[#5B6B7B]/30 bg-[#EEF3F6] text-[#5B6B7B]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
