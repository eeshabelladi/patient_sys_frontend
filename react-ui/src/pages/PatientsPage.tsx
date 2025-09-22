import { useMemo, useState } from "react";
import type { Patient, Prescription } from "@/types/patient";
import { DataTable, type DataTableColumn } from "@/components/ui/basic-data-table";
import { PatientForm } from "@/components/PatientForm";
import { PrescriptionModal } from "@/components/PrescriptionModal";
import { loadPatients, savePatients, loadPrescriptions, savePrescriptions } from "@/lib/storage";

export function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>(() => loadPatients());
  const [prescriptionsByReg, setPrescriptionsByReg] = useState<Record<string, Prescription[]>>(() => loadPrescriptions());
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [rxOpen, setRxOpen] = useState(false);
  const [rxPatient, setRxPatient] = useState<Patient | null>(null);
  const [actionsPatient, setActionsPatient] = useState<Patient | null>(null);
  const [actionsPos, setActionsPos] = useState<{ x: number; y: number } | null>(null);

  const columns: DataTableColumn<Patient>[] = [
    { key: "registrationNo", header: "Reg. No", sortable: true },
    { key: "firstName", header: "First Name", sortable: true, filterable: true },
    { key: "lastName", header: "Last Name", sortable: true, filterable: true },
    { key: "age", header: "Age", sortable: true },
    { key: "gender", header: "Gender", sortable: true },
    { key: "address", header: "Address", filterable: true },
    { key: "firstVisitDate", header: "First Visit", sortable: true, render: (v) => new Date(v).toLocaleDateString() },
    {
      key: "_actions",
      header: "",
      width: "160px",
      render: (_v, row) => (
        <div className="flex gap-2 justify-end">
          <button className="px-3 py-1.5 text-sm border rounded-md hover:bg-gray-100" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
          <button className="px-3 py-1.5 text-sm border rounded-md hover:bg-gray-100" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>Delete</button>
        </div>
      )
    }
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => p.registrationNo.toLowerCase().includes(q));
  }, [patients, search]);

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(p: Patient) {
    setEditing(p);
    setFormOpen(true);
  }
  function handleSave(patient: Patient, editingOriginal?: string) {
    setPatients((prev) => {
      const list = [...prev];
      const idx = editingOriginal ? list.findIndex((x) => x.registrationNo === editingOriginal) : -1;
      if (idx >= 0) {
        // migrate prescriptions if reg changed
        if (editingOriginal && editingOriginal !== patient.registrationNo && prescriptionsByReg[editingOriginal]) {
          setPrescriptionsByReg((rx) => {
            const next = { ...rx, [patient.registrationNo]: rx[editingOriginal] };
            delete next[editingOriginal];
            savePrescriptions(next);
            return next;
          });
        }
        list[idx] = patient;
      } else {
        list.unshift(patient);
      }
      savePatients(list);
      return list;
    });
    setFormOpen(false);
  }
  function handleDelete(p: Patient) {
    if (!confirm("Delete this patient?")) return;
    setPatients((prev) => {
      const list = prev.filter((x) => x.registrationNo !== p.registrationNo);
      savePatients(list);
      return list;
    });
    if (prescriptionsByReg[p.registrationNo]) {
      setPrescriptionsByReg((rx) => {
        const next = { ...rx };
        delete next[p.registrationNo];
        savePrescriptions(next);
        return next;
      });
    }
  }
  function openRx(p: Patient) {
    setRxPatient(p);
    setRxOpen(true);
  }
  function addRx(rx: Prescription) {
    if (!rxPatient) return;
    setPrescriptionsByReg((prev) => {
      const list = [rx, ...(prev[rxPatient.registrationNo] || [])];
      const next = { ...prev, [rxPatient.registrationNo]: list };
      savePrescriptions(next);
      return next;
    });
  }

  return (
    <div className="max-w-6xl w-[95%] mx-auto py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Patients</h1>
        <p className="text-muted-foreground">Manage registrations and prescriptions</p>
      </header>
      <div className="flex flex-col md:flex-row gap-3 items-end md:items-center mb-4">
        <div className="flex-1 max-w-md">
          <label className="block text-sm mb-1">Search by Registration No</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type a registration number..." className="w-full border rounded-xl px-3 py-2" />
        </div>
        <button onClick={openAdd} className="px-3 py-2 border rounded-md bg-black text-white">Add New Patient</button>
      </div>

      <div className="border rounded-2xl overflow-hidden">
        <DataTable
          data={filtered}
          columns={columns}
          searchable={false}
          itemsPerPage={10}
          onRowClick={(row) => openRx(row)}
          emptyMessage={search ? "No patients found" : "No data available"}
        />
      </div>

      <PatientForm open={formOpen} initial={editing} onClose={() => setFormOpen(false)} onSubmit={handleSave} />
      <PrescriptionModal open={rxOpen} patient={rxPatient} items={rxPatient ? (prescriptionsByReg[rxPatient.registrationNo] || []) : []} onAdd={addRx} onClose={() => setRxOpen(false)} />

      {/* Popover removed: actions now inline in the table; clicking a row opens prescription */}
    </div>
  );
}


