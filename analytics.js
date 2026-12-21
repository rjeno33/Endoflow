
const API_URL = "https://endoflow-api.coloncompanion.workers.dev";

const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");
const roomFilter = document.getElementById("roomFilter");
const runAnalysisButton = document.getElementById("runAnalysisButton");
const analyticsResults = document.getElementById("analyticsResults");

// SET DEFAULT DATE RANGE

const today = new Date();
const todayString =
    today.getFullYear() + "-" +
    String(today.getMonth() + 1).padStart(2, "0") + "-" +
    String(today.getDate()).padStart(2, "0");

startDateInput.value = todayString;
endDateInput.value = todayString;


// FORMAT SECONDS

function formatDuration(seconds) {

    if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
        return "—";
    }

    const roundedSeconds = Math.round(seconds);

    const hours = Math.floor(roundedSeconds / 3600);
    const minutes = Math.floor((roundedSeconds % 3600) / 60);
    const remainingSeconds = roundedSeconds % 60;

    if (hours > 0) {
        return (
            String(hours).padStart(2, "0") + ":" +
            String(minutes).padStart(2, "0") + ":" +
            String(remainingSeconds).padStart(2, "0")
        );
    }

    return (
        String(minutes).padStart(2, "0") + ":" +
        String(remainingSeconds).padStart(2, "0")
    );
}


// FORMAT PERCENTAGE

function formatPercentage(value) {

    if (value === null || value === undefined || !Number.isFinite(value)) {
        return "—";
    }

    return value.toFixed(1) + "%";
}


// CREATE SUMMARY CARD

function createSummaryCard(label, value, description) {

    return `
        <article class="summary-card">
            <div class="summary-label">${label}</div>
            <div class="summary-value">${value}</div>
            <div class="summary-description">${description}</div>
        </article>
    `;
}


// CREATE INTERVAL STATISTICS

function createIntervalCard(title, stats) {

    if (!stats) {
        return "";
    }

    return `
        <article class="interval-card">
            <h4>${title}</h4>

            <div class="interval-average">
                ${formatDuration(stats.averageSeconds)}
                <span>AVERAGE</span>
            </div>

            <div class="interval-details">
                <div>
                    <span>MEDIAN</span>
                    <strong>${formatDuration(stats.medianSeconds)}</strong>
                </div>

                <div>
                    <span>MINIMUM</span>
                    <strong>${formatDuration(stats.minimumSeconds)}</strong>
                </div>

                <div>
                    <span>MAXIMUM</span>
                    <strong>${formatDuration(stats.maximumSeconds)}</strong>
                </div>

                <div>
                    <span>OBSERVATIONS</span>
                    <strong>${stats.count}</strong>
                </div>

                <div>
                    <span>TOTAL TIME</span>
                    <strong>${formatDuration(stats.totalSeconds)}</strong>
                </div>
            </div>
        </article>
    `;
}


// CREATE ROOM ROW

function createRoomRow(room) {

    return `
        <tr>
            <td>${room.roomName}</td>
            <td>${room.listsCompleted}</td>
            <td>${room.patientsCompleted}</td>
            <td>${formatDuration(room.averageProcedure.averageSeconds)}</td>
            <td>${formatDuration(room.averageTurnaround.averageSeconds)}</td>
            <td>${formatDuration(room.averageWaiting.averageSeconds)}</td>
            <td>${formatDuration(room.averageBetweenPatients.averageSeconds)}</td>
            <td>${formatPercentage(room.utilisationPercentage)}</td>
        </tr>
    `;
}


// DISPLAY ANALYTICS

function displayAnalytics(data) {

    const summary = data.summary;

    analyticsResults.innerHTML = `

        <section class="results-section">

            <div class="results-heading">
                <div>
                    <p class="eyebrow">UNIT-WIDE PERFORMANCE</p>
                    <h3>Overall Summary</h3>
                </div>
            </div>

            <div class="summary-grid">

                ${createSummaryCard(
                    "COMPLETED LISTS",
                    summary.listsCompleted,
                    "Lists completed in selected period"
                )}

                ${createSummaryCard(
                    "PATIENTS COMPLETED",
                    summary.patientsCompleted,
                    "Completed patient procedures"
                )}

                ${createSummaryCard(
                    "TOTAL SESSION TIME",
                    formatDuration(summary.sessionSeconds),
                    "Combined room session time"
                )}

                ${createSummaryCard(
                    "TOTAL OCCUPIED TIME",
                    formatDuration(summary.occupiedSeconds),
                    "Combined procedure time"
                )}

                ${createSummaryCard(
                    "TOTAL DOWNTIME",
                    formatDuration(summary.downtimeSeconds),
                    "Session time not occupied"
                )}

                ${createSummaryCard(
                    "UNIT UTILISATION",
                    formatPercentage(summary.utilisationPercentage),
                    "Occupied time as percentage of session time"
                )}

            </div>

        </section>


        <section class="results-section">

            <div class="results-heading">
                <div>
                    <p class="eyebrow">INDIVIDUAL TIME INTERVALS</p>
                    <h3>Performance Metrics</h3>
                </div>
            </div>

            <div class="interval-grid">

                ${createIntervalCard(
                    "Average Procedure Time",
                    summary.averageProcedure
                )}

                ${createIntervalCard(
                    "Average Turnaround Time",
                    summary.averageTurnaround
                )}

                ${createIntervalCard(
                    "Average Waiting Time",
                    summary.averageWaiting
                )}

                ${createIntervalCard(
                    "Average Time Between Patients",
                    summary.averageBetweenPatients
                )}

            </div>

        </section>


        <section class="results-section">

            <div class="results-heading">
                <div>
                    <p class="eyebrow">ROOM-BY-ROOM COMPARISON</p>
                    <h3>Room Performance</h3>
                </div>
            </div>

            <div class="table-wrapper">

                <table class="room-table">

                    <thead>
                        <tr>
                            <th>ROOM</th>
                            <th>LISTS</th>
                            <th>PATIENTS</th>
                            <th>AVG PROCEDURE</th>
                            <th>AVG TURNAROUND</th>
                            <th>AVG WAITING</th>
                            <th>AVG BETWEEN PATIENTS</th>
                            <th>UTILISATION</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${data.rooms.map(createRoomRow).join("")}
                    </tbody>

                </table>

            </div>

        </section>

    `;
}


// RUN ANALYSIS

async function runAnalysis() {

    const startDate = startDateInput.value;
    const endDate = endDateInput.value;
    const roomId = roomFilter.value;

    if (!startDate || !endDate) {
        alert("Please select both a start date and an end date.");
        return;
    }

    if (startDate > endDate) {
        alert("The start date cannot be after the end date.");
        return;
    }

    runAnalysisButton.disabled = true;
    runAnalysisButton.textContent = "ANALYSING...";

    analyticsResults.innerHTML = `
        <div class="empty-state">
            <h3>ANALYSIS IN PROGRESS</h3>
            <p>Retrieving operational data...</p>
        </div>
    `;

    try {

        const url =
            `${API_URL}/api/analytics` +
            `?startDate=${encodeURIComponent(startDate)}` +
            `&endDate=${encodeURIComponent(endDate)}` +
            `&roomId=${encodeURIComponent(roomId)}`;

        const response = await fetch(url);

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Unable to retrieve analytics.");
        }

        displayAnalytics(data);

    } catch (error) {

        console.error("Analytics error:", error);

        analyticsResults.innerHTML = `
            <div class="empty-state">
                <h3>ANALYSIS FAILED</h3>
                <p>${error.message}</p>
            </div>
        `;

    } finally {

        runAnalysisButton.disabled = false;
        runAnalysisButton.textContent = "RUN ANALYSIS";

    }
}


// BUTTON EVENT

runAnalysisButton.addEventListener("click", runAnalysis);
