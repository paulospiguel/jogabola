import { createElement } from "react";
import { GoalNet } from "@/components/arena/motion/goal-net";
import { useToast as useToastPrimitive } from "@/components/ui/use-toast";

export function useToast() {
  const { toast: toastPrimitive } = useToastPrimitive();

  const toast = {
    /** Achievements that move the user to another screen. Never blocks it. */
    goal: (message: string) => {
      toastPrimitive({
        title: message,
        description: createElement(GoalNet, { className: "mx-0 max-w-20" }),
        variant: "success",
      });
    },
    success: (message: string, description?: string) => {
      toastPrimitive({
        title: message,
        description,
        variant: "success",
      });
    },
    error: (message: string, description?: string) => {
      toastPrimitive({
        title: message,
        description,
        variant: "destructive",
      });
    },
    info: (message: string, description?: string) => {
      toastPrimitive({
        title: message,
        description,
        variant: "info",
      });
    },
    warning: (message: string, description?: string) => {
      toastPrimitive({
        title: message,
        description,
        variant: "warning",
      });
    },
  };

  return { toast };
}
