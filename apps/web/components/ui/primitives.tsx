"use client";

import React, { useCallback } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Toaster, toast as sonnerToast } from "sonner";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ---- BUTTON ----
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "emerald" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<string, string> = {
      primary:
        "bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-500/20 border border-indigo-500/40",
      secondary:
        "bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700",
      emerald:
        "bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-500/20 border border-emerald-500/40",
      outline:
        "border border-slate-300 dark:border-slate-700 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100",
      ghost:
        "bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300",
      danger:
        "bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-500/40",
    };

    const sizes: Record<string, string> = {
      sm: "h-8 px-3 text-xs rounded-md",
      md: "h-9 px-4 text-sm rounded-lg",
      lg: "h-11 px-5 text-sm rounded-lg",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

// ---- CARD ----
export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ---- BADGE ----
export function Badge({
  className,
  variant = "default",
  children,
}: {
  className?: string;
  variant?: "default" | "indigo" | "emerald" | "amber" | "rose" | "slate";
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    default: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700",
    indigo: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30",
    emerald: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    rose: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    slate: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

// ---- INPUT & TEXTAREA ----
export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F19] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/60",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F19] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/60",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

// ---- SKELETON ----
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800/80",
        className
      )}
    />
  );
}

// ---- SONNER TOAST PROVIDER & HOOK ----
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        richColors
        theme="dark"
        toastOptions={{
          className: "border border-slate-700 bg-[#111827] text-slate-100",
        }}
      />
    </>
  );
}

export function useToast() {
  const toast = useCallback(
    (opts: { title: string; description?: string; type: "success" | "error" | "info" }) => {
      if (opts.type === "success") {
        sonnerToast.success(opts.title, { description: opts.description });
      } else if (opts.type === "error") {
        sonnerToast.error(opts.title, { description: opts.description });
      } else {
        sonnerToast.info(opts.title, { description: opts.description });
      }
    },
    []
  );

  return { toast };
}
