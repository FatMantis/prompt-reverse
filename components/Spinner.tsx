import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  size?: number;
}

export function Spinner({ className, size = 16 }: SpinnerProps) {
  return (
    <span
      className={cn(
        "inline-block animate-spin rounded-full border-2 border-white/20 border-t-white",
        className
      )}
      style={{ width: size, height: size }}
      aria-label="加载中"
      role="status"
    />
  );
}

export default Spinner;
