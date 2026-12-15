/**
 * Fictional, AI-generated adult stand-in models. None of them is a real person.
 * Label them as such everywhere they appear.
 */
export interface DemoModel {
  id: string;
  /** Path under /public. */
  image: string;
  label: string;
}

export const demoModels: DemoModel[] = [
  { id: "model-a", image: "/models/model-a.jpg", label: "Fictional AI-generated model A" },
  { id: "model-b", image: "/models/model-b.jpg", label: "Fictional AI-generated model B" },
  { id: "model-c", image: "/models/model-c.jpg", label: "Fictional AI-generated model C" },
];

export function getDemoModel(id: string): DemoModel | undefined {
  return demoModels.find((m) => m.id === id);
}
