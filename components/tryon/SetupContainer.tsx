"use client";

import { useBudget } from "@/lib/tryon/useBudget";
import { SetupView, type SetupViewProps } from "./SetupView";

/** Mounts the budget check only while the setup step is on screen (fresh numbers each time). */
export function SetupContainer(props: Omit<SetupViewProps, "budget">) {
  const budget = useBudget();
  return <SetupView {...props} budget={budget} />;
}
