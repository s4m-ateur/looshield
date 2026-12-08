import type { Workload } from "@/lib/heat";

export type JobId = "delivery" | "construction" | "farm" | "vendor";

export type Job = {
  id: JobId;
  label: string;
  icon: string;
  workload: Workload;
  workloadLabel: string;
};

export const JOBS: Job[] = [
  { id: "delivery", label: "Delivery rider", icon: "🛵", workload: "moderate", workloadLabel: "Moderate work" },
  { id: "construction", label: "Construction worker", icon: "🏗️", workload: "heavy", workloadLabel: "Heavy work" },
  { id: "farm", label: "Farmer / farm labour", icon: "🌾", workload: "heavy", workloadLabel: "Heavy work" },
  { id: "vendor", label: "Street vendor / outdoor guard", icon: "🧺", workload: "light", workloadLabel: "Light work" },
];

export const DEFAULT_JOB: JobId = "delivery";

export const jobById = (id: JobId): Job => JOBS.find((j) => j.id === id) ?? JOBS[0];
