export const demoAreas = [
  { id: "johar-town", label: "Johar Town", aliases: ["Johar"] },
  { id: "gulberg", label: "Gulberg", aliases: [] },
  { id: "model-town", label: "Model Town", aliases: [] },
  { id: "dha", label: "DHA", aliases: ["Defence"] }
] as const;

export const demoSpecialties = [
  { id: "general-physician", label: "General Physician", aliases: ["general practitioner", "family doctor", "physician", "GP", "general"] },
  { id: "dermatologist", label: "Dermatologist", aliases: ["skin specialist", "skin doctor", "dermatology"] },
  { id: "pediatrician", label: "Pediatrician", aliases: ["paediatrician", "child specialist", "children's doctor", "pediatrics"] },
  { id: "ent-specialist", label: "ENT Specialist", aliases: ["ENT doctor", "ENT", "ear nose and throat"] }
] as const;

type DemoProvider = {
  key: string;
  firstName: string;
  area: (typeof demoAreas)[number]["id"];
  specialty: (typeof demoSpecialties)[number]["id"];
  clinic: string;
  times: readonly string[];
  legacySlotIds?: Readonly<Record<string, string>>;
};

// These fictional clinics publish the same template of opening times each day.
export const demoProviders: readonly DemoProvider[] = [
  { key: "amina", firstName: "Amina", area: "johar-town", specialty: "general-physician", clinic: "Example Clinic", times: ["10:00", "17:30", "18:00"], legacySlotIds: { "17:30": "01", "18:00": "02" } },
  { key: "hira", firstName: "Hira", area: "johar-town", specialty: "pediatrician", clinic: "Example Clinic", times: ["10:30", "14:00", "17:45"] },
  { key: "saad", firstName: "Saad", area: "johar-town", specialty: "ent-specialist", clinic: "Demo Community Hospital", times: ["11:00", "15:00", "19:00"] },
  { key: "bilal", firstName: "Bilal", area: "gulberg", specialty: "dermatologist", clinic: "Fictional Health Centre", times: ["11:00", "18:15", "19:00"], legacySlotIds: { "18:15": "03" } },
  { key: "zara", firstName: "Zara", area: "gulberg", specialty: "general-physician", clinic: "Fictional Health Centre", times: ["09:30", "14:30", "18:30"] },
  { key: "omar", firstName: "Omar", area: "gulberg", specialty: "pediatrician", clinic: "Main Boulevard Demo Clinic", times: ["10:00", "13:30", "17:30"] },
  { key: "noor", firstName: "Noor", area: "model-town", specialty: "general-physician", clinic: "Central Park Demo Clinic", times: ["09:00", "14:00", "17:30"] },
  { key: "farah", firstName: "Farah", area: "model-town", specialty: "dermatologist", clinic: "Central Park Demo Clinic", times: ["10:30", "15:30", "18:00"] },
  { key: "taha", firstName: "Taha", area: "model-town", specialty: "ent-specialist", clinic: "Link Road Demo Clinic", times: ["11:30", "16:00", "19:00"] },
  { key: "sana", firstName: "Sana", area: "dha", specialty: "general-physician", clinic: "Defence Demo Clinic", times: ["09:00", "13:00", "17:00"] },
  { key: "nadia", firstName: "Nadia", area: "dha", specialty: "dermatologist", clinic: "Defence Demo Clinic", times: ["11:30", "16:30", "19:00"] },
  { key: "rayan", firstName: "Rayan", area: "dha", specialty: "pediatrician", clinic: "Phase Five Demo Clinic", times: ["10:00", "14:30", "18:00"] }
];

export function demoDoctorName(provider: DemoProvider): string {
  return `Dr. ${provider.firstName} Example`;
}
