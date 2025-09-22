(() => {
  const STORAGE_KEY = "patients";

  /** @type {Array<{registrationNo:string, firstName:string, lastName:string, age:number, gender:string, address:string, firstVisitDate:string}>} */
  let patients = [];
  /** @type {Record<string, Array<{date:string, text:string}>>} */
  let prescriptionsByReg = {};

  const searchInput = document.getElementById("searchInput");
  const tbody = document.getElementById("patientsTbody");
  const emptyState = document.getElementById("emptyState");
  let searchActivated = false;

  const regNoEl = document.getElementById("regNo");
  const firstNameEl = document.getElementById("firstName");
  const lastNameEl = document.getElementById("lastName");
  const ageEl = document.getElementById("age");
  const genderEl = document.getElementById("gender");
  const addressEl = document.getElementById("address");
  const firstVisitEl = document.getElementById("firstVisit");
  const patientForm = document.getElementById("patientForm");

  const toastEl = document.getElementById("appToast");
  const toastBodyEl = document.getElementById("toastBody");
  const toastCloseBtn = document.getElementById("toastCloseBtn");

  function showToast(message, type = "success") {
    // Self-hosted toast, no external libs
    toastEl.style.backgroundColor = type === "success" ? "#198754" : type === "warning" ? "#ffc107" : "#dc3545";
    toastBodyEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2500);
  }

  function loadPatients() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          patients = parsed;
          // Try load prescriptions sidecar
          try {
            const rx = localStorage.getItem("prescriptions");
            prescriptionsByReg = rx ? JSON.parse(rx) : {};
          } catch (_) { prescriptionsByReg = {}; }
          return;
        }
      }
    } catch (err) {
      // fall through to seed
    }
    // Seed data for first run
    patients = [
      {
        registrationNo: "REG-0001",
        firstName: "Aisha",
        lastName: "Khan",
        age: 29,
        gender: "Female",
        address: "123 Willow Street",
        firstVisitDate: "2025-01-12"
      },
      {
        registrationNo: "REG-0002",
        firstName: "David",
        lastName: "Ngugi",
        age: 41,
        gender: "Male",
        address: "45 Nairobi Ave",
        firstVisitDate: "2024-11-03"
      },
      {
        registrationNo: "REG-0003",
        firstName: "Mei",
        lastName: "Lin",
        age: 36,
        gender: "Female",
        address: "9 Orchard Road",
        firstVisitDate: "2025-03-21"
      }
    ];
    savePatients();
    savePrescriptions();
  }

  function savePatients() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  }
  function savePrescriptions() {
    localStorage.setItem("prescriptions", JSON.stringify(prescriptionsByReg));
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      if (!isNaN(d)) {
        return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
      }
    } catch (_) {}
    return iso;
  }

  function renderPatients(list) {
    tbody.innerHTML = "";
    if (!list || list.length === 0) {
      if (searchActivated) {
        emptyState.classList.remove("d-none");
      } else {
        emptyState.classList.add("d-none");
      }
      return;
    }
    emptyState.classList.add("d-none");
    const fragment = document.createDocumentFragment();
    list.forEach((p) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="fw-semibold">${escapeHtml(p.registrationNo)}</td>
        <td>${escapeHtml(p.firstName)}</td>
        <td>${escapeHtml(p.lastName)}</td>
        <td>${Number(p.age)}</td>
        <td>${escapeHtml(p.gender)}</td>
        <td>${escapeHtml(p.address)}</td>
        <td>${formatDate(p.firstVisitDate)}</td>
      `;
      tr.dataset.regno = p.registrationNo;
      tr.classList.add("patient-row");
      fragment.appendChild(tr);
    });
    tbody.appendChild(fragment);
    wireRowActions();
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function applySearchFilter() {
    const q = (searchInput.value || "").trim().toLowerCase();
    if (!q) {
      searchActivated = false;
      renderPatients(patients);
      return;
    }
    searchActivated = true;
    const filtered = patients.filter((p) => p.registrationNo.toLowerCase().includes(q));
    renderPatients(filtered);
  }

  // Row actions popover
  let popoverEl = null;
  function closePopover() {
    if (popoverEl) {
      popoverEl.remove();
      popoverEl = null;
      document.removeEventListener("click", handleDocClick, true);
    }
  }
  function handleDocClick(e) {
    if (popoverEl && !popoverEl.contains(e.target)) {
      closePopover();
    }
  }
  function wireRowActions() {
    document.querySelectorAll("tr.patient-row").forEach((row) => {
      row.addEventListener("click", (e) => {
        const rect = row.getBoundingClientRect();
        closePopover();
        popoverEl = document.createElement("div");
        popoverEl.className = "actions-popover";
        popoverEl.style.top = `${rect.bottom + window.scrollY + 6}px`;
        popoverEl.style.left = `${rect.left + window.scrollX + 10}px`;
        popoverEl.innerHTML = `
          <button class="btn btn-primary" data-action="edit">Edit</button>
          <button class="btn btn-primary" data-action="delete">Delete</button>
          <button class="btn btn-primary" data-action="rx">Prescription</button>
        `;
        document.body.appendChild(popoverEl);
        document.addEventListener("click", handleDocClick, true);

        const reg = row.dataset.regno;
        popoverEl.addEventListener("click", (evt) => {
          const action = evt.target.closest("button")?.dataset.action;
          if (!action) return;
          evt.stopPropagation();
          if (action === "edit") openEdit(reg);
          if (action === "delete") deletePatient(reg);
          if (action === "rx") openPrescription(reg);
          closePopover();
        });
      });
    });
  }

  function openEdit(regNo) {
    const p = patients.find((x) => x.registrationNo === regNo);
    if (!p) return;
    regNoEl.value = p.registrationNo;
    firstNameEl.value = p.firstName;
    lastNameEl.value = p.lastName;
    ageEl.value = String(p.age);
    genderEl.value = p.gender;
    addressEl.value = p.address;
    firstVisitEl.value = p.firstVisitDate;
    regNoEl.setAttribute("data-editing", "true");
    regNoEl.setAttribute("data-original", p.registrationNo);
    openModal();
  }

  function deletePatient(regNo) {
    if (!confirm("Delete this patient?")) return;
    patients = patients.filter((p) => p.registrationNo !== regNo);
    delete prescriptionsByReg[regNo];
    savePatients();
    savePrescriptions();
    applySearchFilter();
    showToast("Patient deleted.");
  }

  // Prescription modal
  const prescriptionModalEl = document.getElementById("prescriptionModal");
  const closePrescriptionModalBtn = document.getElementById("closePrescriptionModal");
  const cancelPrescriptionModalBtn = document.getElementById("cancelPrescriptionModal");
  const prescriptionPatientSummary = document.getElementById("prescriptionPatientSummary");
  const prescriptionTbody = document.getElementById("prescriptionTbody");
  const rxDateEl = document.getElementById("rxDate");
  const rxTextEl = document.getElementById("rxText");
  const addPrescriptionBtn = document.getElementById("addPrescriptionBtn");
  let activeRxReg = null;
  function openPrescription(regNo) {
    const p = patients.find((x) => x.registrationNo === regNo);
    if (!p) return;
    activeRxReg = regNo;
    const rx = prescriptionsByReg[regNo] || [];
    prescriptionPatientSummary.innerHTML = `
      <span class="name">${escapeHtml(p.firstName + " " + p.lastName)}</span>
      <span>Reg: ${escapeHtml(p.registrationNo)}</span>
      <span>Age: ${Number(p.age)}</span>
      <span>Gender: ${escapeHtml(p.gender)}</span>
    `;
    renderPrescriptionRows(rx);
    rxDateEl.valueAsDate = new Date();
    rxTextEl.value = "";
    prescriptionModalEl.classList.add("show");
    prescriptionModalEl.removeAttribute("aria-hidden");
  }
  function closePrescription() {
    prescriptionModalEl.classList.remove("show");
    prescriptionModalEl.setAttribute("aria-hidden", "true");
  }
  function renderPrescriptionRows(rx) {
    prescriptionTbody.innerHTML = rx.map(r => `<tr><td>${formatDate(r.date)}</td><td>${escapeHtml(r.text)}</td></tr>`).join("");
  }
  addPrescriptionBtn.addEventListener("click", () => {
    if (!activeRxReg) return;
    const date = rxDateEl.value || new Date().toISOString().slice(0,10);
    const text = rxTextEl.value.trim();
    if (!text) { showToast("Prescription cannot be empty", "danger"); return; }
    const list = prescriptionsByReg[activeRxReg] || [];
    list.unshift({ date, text });
    prescriptionsByReg[activeRxReg] = list;
    savePrescriptions();
    renderPrescriptionRows(list);
    rxTextEl.value = "";
    showToast("Prescription added.");
  });
  closePrescriptionModalBtn.addEventListener("click", closePrescription);
  cancelPrescriptionModalBtn.addEventListener("click", closePrescription);
  prescriptionModalEl.addEventListener("click", (e) => { if (e.target === prescriptionModalEl) closePrescription(); });

  function clearFormValidation() {
    [regNoEl, firstNameEl, lastNameEl, ageEl, genderEl, addressEl, firstVisitEl].forEach((el) => {
      el.classList.remove("is-invalid");
    });
  }

  function validateForm() {
    clearFormValidation();
    let valid = true;
    const reg = regNoEl.value.trim();
    const first = firstNameEl.value.trim();
    const last = lastNameEl.value.trim();
    const age = Number(ageEl.value);
    const gender = genderEl.value;
    const address = addressEl.value.trim();
    const firstVisitDate = firstVisitEl.value;

    if (!reg) {
      regNoEl.classList.add("is-invalid");
      valid = false;
    } else if (patients.some((p) => p.registrationNo.toLowerCase() === reg.toLowerCase())) {
      regNoEl.classList.add("is-invalid");
      valid = false;
    }
    if (!first) {
      firstNameEl.classList.add("is-invalid");
      valid = false;
    }
    if (!last) {
      lastNameEl.classList.add("is-invalid");
      valid = false;
    }
    if (!Number.isFinite(age) || age < 0 || age > 120) {
      ageEl.classList.add("is-invalid");
      valid = false;
    }
    if (!gender) {
      genderEl.classList.add("is-invalid");
      valid = false;
    }
    if (!address) {
      addressEl.classList.add("is-invalid");
      valid = false;
    }
    if (!firstVisitDate) {
      firstVisitEl.classList.add("is-invalid");
      valid = false;
    }

    return {
      valid,
      value: {
        registrationNo: reg,
        firstName: first,
        lastName: last,
        age,
        gender,
        address,
        firstVisitDate
      }
    };
  }

  function resetForm() {
    patientForm.reset();
    clearFormValidation();
  }

  // Event listeners
  searchInput.addEventListener("input", applySearchFilter);
  const addPatientBtn = document.getElementById("addPatientBtn");
  const patientModalEl = document.getElementById("patientModal");
  const closePatientModalBtn = document.getElementById("closePatientModal");
  const cancelPatientModalBtn = document.getElementById("cancelPatientModal");
  function openModal() {
    if (patientModalEl) {
      patientModalEl.classList.add("show");
      patientModalEl.removeAttribute("aria-hidden");
    }
  }
  function closeModal() {
    if (patientModalEl) {
      patientModalEl.classList.remove("show");
      patientModalEl.setAttribute("aria-hidden", "true");
    }
  }
  addPatientBtn.addEventListener("click", openModal);
  closePatientModalBtn.addEventListener("click", closeModal);
  cancelPatientModalBtn.addEventListener("click", closeModal);
  patientModalEl.addEventListener("click", (e) => {
    if (e.target === patientModalEl) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
  toastCloseBtn.addEventListener("click", () => toastEl.classList.remove("show"));

  patientForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const { valid, value } = validateForm();
    if (!valid) {
      showToast("Please fix the highlighted fields.", "danger");
      return;
    }
    const isEditing = regNoEl.getAttribute("data-editing") === "true";
    if (isEditing) {
      const original = regNoEl.getAttribute("data-original");
      const idx = patients.findIndex(p => p.registrationNo === original);
      if (idx !== -1) {
        // If registration number changed, migrate prescriptions
        if (original !== value.registrationNo && prescriptionsByReg[original]) {
          prescriptionsByReg[value.registrationNo] = prescriptionsByReg[original];
          delete prescriptionsByReg[original];
          savePrescriptions();
        }
        patients[idx] = value;
      }
    } else {
      patients.unshift(value);
    }
    savePatients();
    applySearchFilter();
    showToast("Patient added successfully.");
    closeModal();
    resetForm();
    regNoEl.removeAttribute("data-editing");
    regNoEl.removeAttribute("data-original");
  });

  // Initialize
  loadPatients();
  renderPatients(patients);
})();


