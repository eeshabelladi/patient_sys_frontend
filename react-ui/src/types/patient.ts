export type Patient = {
  registrationNo: string;
  firstName: string;
  lastName: string;
  age: number;
  gender: "Female" | "Male" | "Other";
  address: string;
  firstVisitDate: string; // ISO date
};

export type Prescription = {
  date: string; // ISO date
  text: string;
};
