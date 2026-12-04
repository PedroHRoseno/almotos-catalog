import { cn } from "@/lib/utils";

const ARM = "M0 -6 V-46 M0 -30 L-11 -40 M0 -30 L11 -40 M0 -17 L-8 -25 M0 -17 L8 -25";

/** Floco geométrico de 6 braços do kit de Natal (system-design-almotos/campanhas/natal). */
export function Snowflake({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="-50 -50 100 100"
      className={cn("shrink-0 fill-none stroke-current", className)}
      strokeWidth={7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <path key={deg} d={ARM} transform={`rotate(${deg})`} />
      ))}
      <path d="M0 -7 L6.1 -3.5 L6.1 3.5 L0 7 L-6.1 3.5 L-6.1 -3.5 Z" />
    </svg>
  );
}
