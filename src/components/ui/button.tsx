import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
  children: ReactNode;
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md border font-semibold transition focus:outline-none focus:ring-2 focus:ring-leaf/30 disabled:pointer-events-none disabled:opacity-50",
        variant === "primary" &&
          "border-leaf bg-leaf text-white shadow-sm hover:border-emerald-700 hover:bg-emerald-700",
        variant === "secondary" &&
          "border-line bg-white text-ink shadow-sm hover:border-emerald-200 hover:bg-emerald-50",
        variant === "ghost" && "border-transparent bg-transparent text-zinc-700 hover:bg-zinc-100",
        variant === "danger" && "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
        size === "sm" && "h-9 px-3 text-sm",
        size === "md" && "h-10 px-4 text-sm",
        size === "icon" && "h-10 w-10 p-0",
        className
      )}
      {...props}
    />
  );
}
