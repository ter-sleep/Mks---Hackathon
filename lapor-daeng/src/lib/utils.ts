import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ScoreComponents, WeightConfig } from "@/types/resilience";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRecurrenceText(text: string): string {
  return text.replace(/\bkambuh\b/gi, (match) => {
    if (match === match.toUpperCase()) return "MUNCUL KEMBALI";
    if (match[0] === match[0].toUpperCase()) return "Muncul kembali";
    return "muncul kembali";
  });
}

export const DEFAULT_WEIGHTS: WeightConfig = {
  severity: 35,
  reporters: 25,
  recurring: 15,
  age: 15,
  publicFacility: 10,
};

export function calculateIssueScore(
  components: ScoreComponents,
  weights: WeightConfig
): number {
  const totalWeight =
    weights.severity +
    weights.reporters +
    weights.recurring +
    weights.age +
    weights.publicFacility;

  if (totalWeight <= 0) return 0;

  const raw =
    components.severity * (weights.severity / 100) +
    components.reporters * (weights.reporters / 100) +
    components.recurring * (weights.recurring / 100) +
    components.age * (weights.age / 100) +
    components.publicFacility * (weights.publicFacility / 100);

  return Math.round(raw * 100);
}

export function getComponentContribution(
  value0To1: number,
  weightPercent: number
): number {
  return Number((value0To1 * weightPercent).toFixed(1));
}

export interface PriorityMeta {
  level: "tinggi" | "sedang" | "rendah";
  label: string;
  colorHex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
}

export function getPriorityMeta(score: number): PriorityMeta {
  if (score >= 70) {
    return {
      level: "tinggi",
      label: "Tinggi",
      colorHex: "#C0392B",
      bgClass: "bg-[#C0392B]",
      textClass: "text-[#C0392B]",
      borderClass: "border-[#C0392B]",
      badgeClass: "bg-[#FDECEA] text-[#96281B] border-[#C0392B]/40",
    };
  }
  if (score >= 40) {
    return {
      level: "sedang",
      label: "Sedang",
      colorHex: "#F2A900",
      bgClass: "bg-[#F2A900]",
      textClass: "text-[#9A6B00]",
      borderClass: "border-[#F2A900]",
      badgeClass: "bg-[#FEF6E0] text-[#7D5600] border-[#F2A900]/50",
    };
  }
  return {
    level: "rendah",
    label: "Rendah",
    colorHex: "#1A8A7E",
    bgClass: "bg-[#1A8A7E]",
    textClass: "text-[#1A8A7E]",
    borderClass: "border-[#1A8A7E]",
    badgeClass: "bg-[#E6F4F2] text-[#11635A] border-[#1A8A7E]/40",
  };
}
