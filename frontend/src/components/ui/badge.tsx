import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
  {
    variants: {
      variant: {
        default: "border-transparent bg-teal-50 text-teal-700",
        ink: "border-transparent bg-ink-900 text-white",
        amber: "border-transparent bg-amber-100 text-amber-600",
        outline: "border-border bg-white text-ink-900",
        demo: "border-amber-600/30 bg-amber-100 text-amber-600",
        success: "border-transparent bg-emerald-100 text-emerald-800",
        muted: "border-transparent bg-paper-dark text-muted",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
