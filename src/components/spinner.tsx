import { useLottie } from "lottie-react";
import spinnerAnimation from "@/assets/animations/spinner.json";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  // The app ships lottie-web's light canvas build, which has no SVG renderer.
  const { View } = useLottie({
    animationData: spinnerAnimation,
    loop: true,
    autoplay: true,
    renderer: "canvas",
    className: cn("size-5 shrink-0 dark:invert [&>canvas]:size-full", className),
  });
  return View;
}
