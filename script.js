const apiUrl = "https://fedskillstest.coalitiontechnologies.workers.dev";
const authHeader = "Basic Y29hbGl0aW9uOnNraWxscy10ZXN0"; // Base64 encoded

let patientsData = [];
let selectedPatient = null;
let chart = null;

async function fetchPatients() {
  try {
    const res = await fetch(apiUrl, { headers: { Authorization: authHeader } });
    const data = await res.json();
    patientsData = data;
    console.log(data)

    // Render all patients on left
    renderPatientsList();

    // Select a particular patient (e.g., Jessica Taylor)
    const patient = data.find((p) => p.name === "Jessica Taylor");
    if (patient) {
      selectedPatient = patient;
      renderRightPanel(patient);
      renderBPChart(patient);
      renderVitalsRow(patient);
      renderDiagnosisList(patient);
    }
  } catch (err) {
    console.error("Error fetching patients:", err);
  }
}

function renderPatientsList() {
  const listEl = document.getElementById("patientsList");
  // listEl.innerHTML = '';

  patientsData.forEach((patient) => {
    const div = document.createElement("div");
    div.className = "patient";
    div.innerHTML = `
      <img src="${patient.profile_picture}" alt="Profile">
      <div class="patientInfo">
        <div class="name">${patient.name}</div>
        <div class="details">${patient.gender}, ${patient.age} yrs</div>
      </div>
    `;
    div.addEventListener("click", () => selectPatient(patient));
    listEl.appendChild(div);
  });
}

// Right panel only shows the particular patient
function renderRightPanel(patient) {
  const detailsEl = document.getElementById("patientDetails");
  const dob = new Date(patient.date_of_birth).toLocaleDateString();

  detailsEl.innerHTML = `

    <div class="patientBox">
      <img src="${patient.profile_picture}" alt="Profile">
      <h2>${patient.name}</h2>

      <div class="detailItem">
        <i>📅</i>
        <div>
          <div class="detailLabel">Date of Birth</div>
          <div class="detailValue">${dob}</div>
        </div>
      </div>
      <div class="detailItem">
        <i>🚻</i>
        <div>
          <div class="detailLabel">Gender</div>
          <div class="detailValue">${patient.gender}</div>
        </div>
      </div>
      <div class="detailItem">
        <i>📞</i>
        <div>
          <div class="detailLabel">Contact</div>
          <div class="detailValue">${patient.phone_number}</div>
        </div>
      </div>
      <div class="detailItem">
        <i>⚠️</i>
        <div>
          <div class="detailLabel">Emergency Contact</div>
          <div class="detailValue">${patient.emergency_contact}</div>
        </div>
      </div>

      <button class="infoBtn">Show All Information</button>
    </div>
<div class="labBox">
  <h3>Lab Results</h3>
  <div class="labList">
    ${patient.lab_results
      .map(
        (result) => `
      <div class="labItem">

        <span class="labName">${result}</span>
        <span class="downloadIcon">⬇️</span>
      </div>
    `
      )
      .join("")}
  </div>
</div>
  `;
  console.log(patient.lab_results)
}

// Center panel functions for chart, vitals row, and diagnosis remain the same

// Chart for Blood Pressure vs Month
function renderBPChart(patient) {
  const fixedMonths = [
    "October 2023",
    "November 2023",
    "December 2023",
    "January 2024",
    "February 2024",
    "March 2024",
  ];

  // Map diagnosis history (reversed so oldest → newest)
  const historyMap = {};
  [...patient.diagnosis_history].reverse().forEach((h) => {
    historyMap[`${h.month} ${h.year}`] = h;
  });

  // Prepare chart data
  const systolicData = fixedMonths.map((m) =>
    historyMap[m] ? historyMap[m].blood_pressure.systolic.value : null
  );
  const diastolicData = fixedMonths.map((m) =>
    historyMap[m] ? historyMap[m].blood_pressure.diastolic.value : null
  );

  // Latest values (last valid entry)
  const lastIndex = fixedMonths.findLastIndex((m) => historyMap[m]);
  const latestSystolic = lastIndex !== -1 ? systolicData[lastIndex] : null;
  const latestDiastolic = lastIndex !== -1 ? diastolicData[lastIndex] : null;

  const ctx = document.getElementById("bpChart").getContext("2d");
  if (chart) chart.destroy();
  document.getElementById("systolicVal").textContent = latestSystolic || "--";
  document.getElementById("diastolicVal").textContent = latestDiastolic || "--";

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: fixedMonths,
      datasets: [
        {
          label: "Systolic",
          data: systolicData,
          borderColor: "#e11d48",
          backgroundColor: "rgba(225,29,72,0.2)",
          tension: 0.4,
          pointRadius: 5,
          pointHoverRadius: 7,
        },
        {
          label: "Diastolic",
          data: diastolicData,
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59,130,246,0.2)",
          tension: 0.4,
          pointRadius: 5,
          pointHoverRadius: 7,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: "top" },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${ctx.formattedValue} mmHg`,
          },
        },
        annotation: {
          annotations: {
            systolicLabel: {
              type: "label",
              xValue: fixedMonths[fixedMonths.length - 1],
              yValue: latestSystolic,
              backgroundColor: "rgba(225,29,72,0.9)",
              content: [`${latestSystolic} mmHg`],
              color: "#fff",
            },
            diastolicLabel: {
              type: "label",
              xValue: fixedMonths[fixedMonths.length - 1],
              yValue: latestDiastolic,
              backgroundColor: "rgba(59,130,246,0.9)",
              content: [`${latestDiastolic} mmHg`],
              color: "#fff",
            },
          },
        },
      },
      scales: {
        y: {
          min: 60,
          max: 180,
          title: { display: true },
        },
        x: {
          title: { display: true },
        },
      },
    },
  });
}

// Vitals row: Heart rate, Resp Rate, Temperature
function renderVitalsRow(patient) {
  const vitalsEl = document.getElementById("vitalsRow");
  const latest = patient.diagnosis_history[0]; // most recent month
  vitalsEl.innerHTML = `
  <div class="vitalItem">
      <img src="./Images/HeartBPM@2x.png" alt="Heart" width="96" height="96">
      <div>Heart Rate</div>
      <div>${latest.heart_rate.value} bpm</div>
            <div>Normal</div>
    </div>
    <div class="vitalItem">
      <img src="./Images/respiratory rate@2x.png" alt="Heart" width="96" height="96">
      <div>Resp Rate</div>
      <div>${latest.respiratory_rate.value} /min</div>
            <div>Normal</div>
    </div>
    <div class="vitalItem">
      <img src="./Images/temperature@2x.png" alt="Heart" width="96" height="96">
      <div>Temperature</div>
      <div>${latest.temperature.value} °F</div>
            <div>Lower than Average</div>
    </div>
  `;
}

// Diagnosis list
function renderDiagnosisList(patient) {
  const diagEl = document.getElementById("diagnosisList");

  diagEl.innerHTML = `
    <h3>Diagnosis List</h3>
    <table class="diagTable">
      <thead>
        <tr>
          <th>Problem/Diagnosis</th>
          <th>Description</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${patient.diagnostic_list
          .map(
            (d) => `
          <tr>
            <td>${d.name}</td>
            <td>${d.description}</td>
            <td>${d.status}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

fetchPatients();
