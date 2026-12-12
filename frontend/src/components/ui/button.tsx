import Link from "next/link";

type Variant = "primary" | "secondary" | "success" | "outline" | "outline-light" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-white shadow-sm hover:bg-accent-dark",
  secondary: "bg-navy text-white hover:bg-navy-2",
  success: "bg-success text-white hover:bg-green-700",
  outline: "border border-slate-200 bg-white text-ink hover:bg-slate-50",
  "outline-light": "border border-white/25 text-white hover:bg-white/10",
  danger: "border border-red-200 bg-white text-danger hover:bg-red-50",
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const buttonClass = (variant: Variant = "primary", className = "") => `${BASE} ${VARIANTS[variant]} ${className}`;

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ href, variant = "primary", className = "", children }: {
  href: string; variant?: Variant; className?: string; children: React.ReactNode;
}) {
  return <Link href={href} className={buttonClass(variant, className)}>{children}</Link>;
}
