
// ======================================
// ENDOFLOW COMMAND CENTRE
// LIVE DATABASE CONNECTION
// ======================================

const API_URL = "https://endoflow-api.coloncompanion.workers.dev";


// ======================================
// CLOCK AND DATE
// ======================================

function updateClock() {
    const now = new Date();

    document.getElementById("clock").textContent =
        now.toLocaleTimeString("en-GB", { hour12: false });

    document.getElementById("todayLabel").textContent =
        now.toLocaleDateString("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric"
        }).toUpperCase();
}

updateClock();
setInterval(updateClock, 1000);


// ======================================
// FETCH LIVE ROOM DATA
// ======================================

async function loadCommandCentre() {

    try {

        const response = await fetch(
            `${API_URL}/api/command-centre`
        );

        if (!response.ok) {
            throw new Error("Could not connect to Endoflow API");
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error("API returned an unsuccessful response");
        }

updateRoomCards(data.rooms);
updateDailyTotals(data.dailyTotals);
updatePerformance(data.performance);
updateActivityFeed(data.activityFeed);
updateConnectionStatus(true);

        console.log("Endoflow data updated:", data);

    } catch (error) {

        console.error("Command Centre error:", error);

        updateConnectionStatus(false);

    }

}


function formatElapsedTime(startTime) {

    if (!startTime) return "--:--";

    const start = new Date(startTime);

    if (isNaN(start.getTime())) return "--:--";

    const elapsedSeconds = Math.max(
        0,
        Math.floor((Date.now() - start.getTime()) / 1000)
    );

    const hours = Math.floor(elapsedSeconds / 3600);

    const minutes = Math.floor(
        (elapsedSeconds % 3600) / 60
    );

    const seconds = elapsedSeconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(seconds).padStart(2, "0")
    ].join(":");
}

function formatDuration(seconds) {

    if (seconds === null || seconds === undefined) {
        return "--:--:--";
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(remainingSeconds).padStart(2, "0")
    ].join(":");
}

// ======================================
// UPDATE TOP-LEVEL DAILY METRICS
// ======================================

function updateDailyTotals(dailyTotals) {

    if (!dailyTotals) return;

    // Rooms operational

    document.getElementById("operationalCount").innerHTML =
        `${dailyTotals.roomsOperationalCount}<span>/4</span>`;

    document.getElementById("operationalText").textContent =
        `${dailyTotals.roomsOperationalCount} rooms active`;


    // Patients processed

    document.getElementById("patientTotal").textContent =
        dailyTotals.totalPatientsCompleted;


    // Unit utilisation

    const utilisation = Number(
        dailyTotals.unitUtilisationPercentage
    ) || 0;

    document.getElementById("unitUtilisation").innerHTML =
        `${utilisation.toFixed(1)}<span>%</span>`;

    const utilisationBar = document.querySelector(
        "#unitUtilisation"
    )?.closest(".metric-card")?.querySelector(".mini-track i");

    if (utilisationBar) {
        utilisationBar.style.width =
            `${Math.min(100, Math.max(0, utilisation))}%`;
    }


    // Total downtime

    document.getElementById("totalDowntime").textContent =
        formatDuration(dailyTotals.totalDowntimeSeconds);
}

// ======================================
// UPDATE UNIT-WIDE PERFORMANCE
// ======================================

function updatePerformance(performance) {

    if (!performance) return;

    const metrics = [
        {
            value: performance.averageProcedureSeconds,
            displayId: "averageProcedureTime",
            barId: "procedureBar"
        },
        {
            value: performance.averageTurnaroundSeconds,
            displayId: "averageTurnaroundTime",
            barId: "turnaroundBar"
        },
        {
            value: performance.averageWaitingSeconds,
            displayId: "averageWaitingTime",
            barId: "waitingBar"
        },
        {
            value: performance.averageBetweenPatientsSeconds,
            displayId: "averageBetweenPatientsTime",
            barId: "betweenPatientsBar"
        }
    ];

    const validValues = metrics
        .map(metric => metric.value)
        .filter(value => value !== null && value !== undefined);

    const longestDuration = Math.max(1, ...validValues);

    metrics.forEach(metric => {

        const display = document.getElementById(metric.displayId);
        const bar = document.getElementById(metric.barId);

        if (display) {
            display.textContent = formatDuration(metric.value);
        }

        if (bar) {

            const percentage =
                metric.value === null || metric.value === undefined
                    ? 0
                    : (metric.value / longestDuration) * 100;

            bar.style.width = `${percentage}%`;
        }
    });

    const performanceStatus =
        document.getElementById("performanceStatus");

    if (performanceStatus) {
        performanceStatus.textContent =
            `${performance.procedureCount} PROCEDURES TODAY`;
    }
}


// ======================================
// UPDATE LIVE OPERATIONS FEED
// ======================================

function updateActivityFeed(activityFeed) {

    const feedList = document.getElementById("feedList");

    if (!feedList) return;

    // Clear the previous feed

    feedList.innerHTML = "";

    // Handle an empty feed

    if (!activityFeed || activityFeed.length === 0) {

        const emptyMessage = document.createElement("div");

        emptyMessage.className = "feed-item";

        emptyMessage.textContent =
            "No activity recorded today.";

        feedList.appendChild(emptyMessage);

        return;
    }

    // Display newest events first

    activityFeed.forEach(event => {

        const feedItem = document.createElement("div");
        feedItem.className = "feed-item";

        const dot = document.createElement("span");
        dot.className = "feed-dot amber";

        const time = document.createElement("time");

        time.textContent = new Date(
            event.occurredAt
        ).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });

        const details = document.createElement("div");

        const eventTitle = document.createElement("b");
        eventTitle.textContent = event.description;

        const roomDescription = document.createElement("small");
        roomDescription.textContent = event.roomName;

        details.appendChild(eventTitle);
        details.appendChild(roomDescription);

        feedItem.appendChild(dot);
        feedItem.appendChild(time);
        feedItem.appendChild(details);

        feedList.appendChild(feedItem);

    });

}


// ======================================
// UPDATE ROOM CARDS
// ======================================

function updateRoomCards(rooms) {

    rooms.forEach(room => {

        const card = document.querySelector(
            `.room-card[data-room="${room.roomId}"]`
        );

        if (!card) return;

        const statusPill = card.querySelector(".status-pill");
        const patientNumber = card.querySelector(".patient-number");
        const currentState = card.querySelector(".current-state");
        const roomNote = card.querySelector(".room-note");

        // Patient count

        patientNumber.textContent =
            String(room.patientsCompleted).padStart(2, "0");


        // ======================================
        // SESSION DURATION - LIVE OR COMPLETED
        // ======================================

        const sessionTime = card.querySelector(
            ".room-stats div:nth-child(1) b"
        );

        if (room.status === "Completed") {

            sessionTime.textContent = formatDuration(
                room.sessionDurationSeconds
            );

        } else {

            sessionTime.textContent = room.sessionStartedAt
                ? formatElapsedTime(room.sessionStartedAt)
                : "--:--";

        }


        // ======================================
        // OCCUPIED TIME - CORRECTED LIVE CLOCK
        // ======================================

        const occupiedTime = card.querySelector(
            ".room-stats div:nth-child(2) b"
        );

        // Start with completed procedure time from database

        let displayedOccupiedSeconds =
            Number(room.completedOccupiedTimeSeconds ?? room.occupiedTimeSeconds) || 0;

        // If a patient is currently in the room,
        // calculate their elapsed time using this browser's clock.

        if (room.status === "In procedure" && room.patientEnteredAt) {

            const patientEntryTimestamp = new Date(
                room.patientEnteredAt
            ).getTime();

            if (Number.isFinite(patientEntryTimestamp)) {

                const currentPatientElapsedSeconds = Math.max(
                    0,
                    Math.floor(
                        (Date.now() - patientEntryTimestamp) / 1000
                    )
                );

                displayedOccupiedSeconds =
                    (Number(room.completedOccupiedTimeSeconds) || 0) +
                    currentPatientElapsedSeconds;

            }

        }

        occupiedTime.textContent = formatDuration(
            displayedOccupiedSeconds
        );


        // ======================================
        // ROOM UTILISATION
        // ======================================

        const utilisation = card.querySelector(
            ".room-stats div:nth-child(3) b"
        );

        const sessionDuration = room.status === "Completed"
            ? (room.sessionDurationSeconds || 0)
            : room.sessionStartedAt
                ? Math.max(
                    0,
                    Math.floor(
                        (Date.now() - new Date(room.sessionStartedAt).getTime()) / 1000
                    )
                )
                : 0;

        const utilisationPercentage = sessionDuration > 0
            ? (displayedOccupiedSeconds / sessionDuration) * 100
            : 0;

        utilisation.textContent =
            `${utilisationPercentage.toFixed(1)}%`;


        // ======================================
        // REMOVE OLD STATUS CLASSES
        // ======================================

        card.classList.remove(
            "active-room",
            "inactive-room"
        );

        statusPill.className = "status-pill";


        // ======================================
        // DETERMINE ROOM APPEARANCE
        // ======================================

        let statusClass = "inactive";
        let statusText = "NOT STARTED";
        let stateText = "No active list";
        let lightClass = "muted";
        let noteText = "No active list";

        switch (room.status) {

            case "Preparing":

                statusClass = "ready";
                statusText = "PREPARING";
                stateText = "List being prepared";
                lightClass = "amber";
                noteText = "List running";

                break;

            case "Ready for patient":

                statusClass = "ready";
                statusText = "ROOM READY";
                stateText = "Awaiting next patient";
                lightClass = "amber";
                noteText = "List running";

                break;

            case "In procedure":

                statusClass = "active";
                statusText = "PATIENT IN ROOM";
                stateText = "Procedure in progress";
                lightClass = "green";
                noteText = "List running";

                break;

            case "Turnaround":

                statusClass = "ready";
                statusText = "TURNAROUND";
                stateText = "Preparing for next patient";
                lightClass = "amber";
                noteText = "List running";

                break;

            case "Completed":

                statusClass = "inactive";
                statusText = "COMPLETED";
                stateText = "List completed";
                lightClass = "muted";
                noteText = "List completed";

                break;

            default:

                statusClass = "inactive";
                statusText = "NOT STARTED";
                stateText = "Awaiting list start";
                lightClass = "muted";
                noteText = "Offline / not started";

        }


        // ======================================
        // APPLY STATUS APPEARANCE
        // ======================================

        statusPill.classList.add(statusClass);

        statusPill.innerHTML =
            `<i></i> ${statusText}`;

        if (room.status === "In procedure") {

            card.classList.add("active-room");

        } else if (room.status === "No active list") {

            card.classList.add("inactive-room");

        }


        // ======================================
        // UPDATE ROOM DESCRIPTION
        // ======================================

        const stateLight = currentState.querySelector(".state-light");
        const stateTitle = currentState.querySelector("b");
        const stateDetails = currentState.querySelector("small");

        stateLight.className = `state-light ${lightClass}`;

        stateTitle.textContent = stateText;

        if (room.lastActivityAt) {

            const time = new Date(
                room.lastActivityAt
            ).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            });

            stateDetails.textContent = `Last activity ${time}`;

        } else {

            stateDetails.textContent = "Awaiting list start";

        }

        roomNote.textContent = noteText;

    });

}


// ======================================
// CONNECTION STATUS
// ======================================

function updateConnectionStatus(connected) {

    const systemCard = document.querySelector(".system-card");
    const systemTitle = systemCard.querySelector("b");
    const systemDescription = systemCard.querySelector("small");

    const liveChip = document.querySelector(".live-chip");

    if (connected) {

        systemTitle.textContent = "DATABASE CONNECTED";
        systemDescription.textContent = "Live room data available";

        liveChip.innerHTML = "<i></i> LIVE";

    } else {

        systemTitle.textContent = "CONNECTION ERROR";
        systemDescription.textContent = "Unable to retrieve room data";

        liveChip.innerHTML = "<i></i> OFFLINE";

    }

}


// ======================================
// AUTOMATIC UPDATES
// ======================================

// Load immediately when the page opens

loadCommandCentre();

// Refresh every 5 seconds

setInterval(loadCommandCentre, 5000);
