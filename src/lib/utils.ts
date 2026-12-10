import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const viCollator = new Intl.Collator("vi", {
  sensitivity: "variant",
  numeric: true,
});

/**
 * Sorts Vietnamese full names by standard school roll-call order:
 * Tên (last token: An, Bảo, Bình...) -> Họ (first token) -> Tên đệm (middle tokens).
 */
export function compareVietnameseStudentName(
  fullNameA: string,
  fullNameB: string
): number {
  const partsA = fullNameA.trim().split(/\s+/).filter(Boolean);
  const partsB = fullNameB.trim().split(/\s+/).filter(Boolean);

  const givenA = partsA[partsA.length - 1] ?? "";
  const givenB = partsB[partsB.length - 1] ?? "";
  const cmpGiven = viCollator.compare(givenA, givenB);
  if (cmpGiven !== 0) return cmpGiven;

  const familyA = partsA[0] ?? "";
  const familyB = partsB[0] ?? "";
  const cmpFamily = viCollator.compare(familyA, familyB);
  if (cmpFamily !== 0) return cmpFamily;

  const middleA = partsA.slice(1, -1).join(" ");
  const middleB = partsB.slice(1, -1).join(" ");
  const cmpMiddle = viCollator.compare(middleA, middleB);
  if (cmpMiddle !== 0) return cmpMiddle;

  return viCollator.compare(fullNameA.trim(), fullNameB.trim());
}
