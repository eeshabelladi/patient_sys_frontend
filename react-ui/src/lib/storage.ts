import type { Patient, Prescription } from "@/types/patient";

const PATIENTS_KEY = "patients";
const RX_KEY = "prescriptions";

export function loadPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(PATIENTS_KEY);
    if (!raw) return seedPatients();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (_) {}
  return seedPatients();
}

export function savePatients(patients: Patient[]) {
  localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients));
}

export function loadPrescriptions(): Record<string, Prescription[]> {
  try {
    const raw = localStorage.getItem(RX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) { return {}; }
}

export function savePrescriptions(rx: Record<string, Prescription[]>) {
  localStorage.setItem(RX_KEY, JSON.stringify(rx));
}

function seedPatients(): Patient[] {
  const seed: Patient[] = [
    { registrationNo: "REG-0001", firstName: "Aisha", lastName: "Khan", age: 29, gender: "Female", address: "123 Willow Street", firstVisitDate: "2025-01-12" },
    { registrationNo: "REG-0002", firstName: "David", lastName: "Ngugi", age: 41, gender: "Male", address: "45 Nairobi Ave", firstVisitDate: "2024-11-03" },
    { registrationNo: "REG-0003", firstName: "Mei", lastName: "Lin", age: 36, gender: "Female", address: "9 Orchard Road", firstVisitDate: "2025-03-21" }
  ];
  savePatients(seed);
  return seed;
}


