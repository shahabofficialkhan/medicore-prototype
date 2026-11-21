export const profileThemes = ["teal", "blue", "plum"] as const;
export type ProviderKind = "doctor" | "hospital";
export type ProfileTheme = (typeof profileThemes)[number];
export type ProfileDraft = {
  name: string;
  area: string;
  specialty: string;
  description: string;
};
export type ProfileFields = ProfileDraft & { theme: ProfileTheme; photo: string };
export type ProviderProfile = ProfileFields & {
  id: string;
  kind: ProviderKind;
  published: boolean;
};

export const draftLimits = { name: 100, area: 80, specialty: 100, description: 1200 };

export function readDraft(value: unknown): ProfileDraft | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const draft = { name: "", area: "", specialty: "", description: "" };
  for (const field of Object.keys(draftLimits) as Array<keyof ProfileDraft>) {
    if (typeof input[field] !== "string" || input[field].trim().length > draftLimits[field]) return null;
    draft[field] = input[field].trim();
  }
  return draft;
}

export function isProviderKind(value: unknown): value is ProviderKind {
  return value === "doctor" || value === "hospital";
}
