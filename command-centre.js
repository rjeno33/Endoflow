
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

        updateConnectionStatus(true);

        console.log("Endoflow data updated:", data);

    } catch (error) {

        console.error("Command Centre error:", error);

        updateConnectionStatus(false);

    }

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

        // Remove old status classes

        card.classList.remove(
            "active-room",
            "inactive-room"
        );

        statusPill.className = "status-pill";

        // Determine room appearance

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

        // Apply status appearance

        statusPill.classList.add(statusClass);

        statusPill.innerHTML =
            `<i></i> ${statusText}`;

        if (room.status === "In procedure") {
            card.classList.add("active-room");
        } else if (room.status === "No active list") {
            card.classList.add("inactive-room");
        }

        // Update room description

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
