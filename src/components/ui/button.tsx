import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes, Ref } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "text";
  ref?: Ref<HTMLButtonElement>;
};

export function Button({
  variant = "primary",
  className,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "pressable inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-md px-4 text-[17px] leading-6 font-semibold",
        variant === "primary" &&
          "bg-brand-strong text-white shadow-cta hover:bg-brand-pressed disabled:bg-disabled disabled:text-disabled-text disabled:shadow-none",
        variant === "secondary" &&
          "border border-line bg-page text-ink hover:bg-subtle disabled:text-disabled-text",
        variant === "text" && "min-h-11 bg-transparent text-ink shadow-none hover:bg-subtle",
        className,
      )}
      {...props}
    />
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
};

export function IconButton({ label, className, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "pressable inline-flex size-12 items-center justify-center rounded-full text-ink",
        className,
      )}
      {...props}
    />
  );
}
