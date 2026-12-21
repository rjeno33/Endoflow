
// ======================================
// ENDOFLOW HISTORICAL ARCHIVE
// ======================================

const API_URL = "https://endoflow-api.coloncompanion.workers.dev";


// ======================================
// PAGE ELEMENTS
// ======================================

const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");
const roomFilter = document.getElementById("roomFilter");

const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");

const resultsContainer = document.getElementById("resultsContainer");
const resultCount = document.getElementById("resultCount");


// ======================================
// FORMAT DATE AND TIME
// ======================================

function formatDateTime(timestamp) {

    if (!timestamp) return "—";

    return new Date(timestamp).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


// ======================================
// FORMAT DURATION
// ======================================

function formatDuration(seconds) {

    if (!Number.isFinite(seconds) || seconds < 0) {
        return "—";
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(remainingSeconds).padStart(2, "0")
    ].join(":");
}


// ======================================
// SHOW EMPTY STATE
// ======================================

function showEmptyState(title, message) {

    resultsContainer.replaceChildren();

    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";

    const heading = document.createElement("h4");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    emptyState.append(heading, paragraph);
    resultsContainer.appendChild(emptyState);

    resultCount.textContent = "0 LISTS FOUND";
}


// ======================================
// DISPLAY SEARCH RESULTS
// ======================================

function displayResults(lists) {

    resultsContainer.replaceChildren();

    if (!lists || lists.length === 0) {

        showEmptyState(
            "No historical lists found",
            "Try a different date range or room selection."
        );

        return;
    }

    resultCount.textContent =
        `${lists.length} LIST${lists.length === 1 ? "" : "S"} FOUND`;

    const wrapper = document.createElement("div");
    wrapper.className = "results-table-wrapper";

    const table = document.createElement("table");
    table.className = "results-table";

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    const headings = [
        "DATE",
        "ROOM",
        "PATIENTS",
        "SESSION DURATION",
        "STATUS",
        "ACTION"
    ];

    headings.forEach(label => {

        const th = document.createElement("th");
        th.textContent = label;
        headerRow.appendChild(th);

    });

    thead.appendChild(headerRow);

    const tbody = document.createElement("tbody");

    lists.forEach(list => {

        const row = document.createElement("tr");

        // Date

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDateTime(list.started_at);

        // Room

        const roomCell = document.createElement("td");
        roomCell.textContent = list.room_name;

        // Patients

        const patientsCell = document.createElement("td");
        patientsCell.textContent = list.patients_completed;

        // Duration

        const durationCell = document.createElement("td");

        const started = new Date(list.started_at).getTime();

        const ended = list.ended_at
            ? new Date(list.ended_at).getTime()
            : Date.now();

        durationCell.textContent = formatDuration(
            Math.max(0, (ended - started) / 1000)
        );

        // Status

        const statusCell = document.createElement("td");
        const status = Number(list.completed) === 1
            ? "Completed"
            : "Active";

        statusCell.textContent = status;
        statusCell.className = status === "Completed"
            ? "status-completed"
            : "status-active";

        // View action

        const actionCell = document.createElement("td");

        const viewLink = document.createElement("a");
        viewLink.className = "view-list-link";
        viewLink.textContent = "VIEW LIST";

        viewLink.href =
            `historical.html?listId=${encodeURIComponent(list.id)}`;

        actionCell.appendChild(viewLink);

        row.append(
            dateCell,
            roomCell,
            patientsCell,
            durationCell,
            statusCell,
            actionCell
        );

        tbody.appendChild(row);

    });

    table.append(thead, tbody);
    wrapper.appendChild(table);
    resultsContainer.appendChild(wrapper);
}


// ======================================
// SEARCH DATABASE
// ======================================

async function searchHistoricalLists() {

    const startDate = startDateInput.value;
    const endDate = endDateInput.value;
    const roomId = roomFilter.value;

    // Check dates

    if (!startDate || !endDate) {

        searchMessage.textContent =
            "Please select both a start date and an end date.";

        return;
    }

    if (startDate > endDate) {

        searchMessage.textContent =
            "The start date cannot be after the end date.";

        return;
    }

    // Prepare search

    searchButton.disabled = true;
    searchMessage.textContent = "Searching historical database...";

    resultsContainer.replaceChildren();

    try {

        const params = new URLSearchParams({
            startDate,
            endDate,
            roomId
        });

        const response = await fetch(
            `${API_URL}/api/lists?${params.toString()}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Unable to retrieve historical lists.");
        }

        displayResults(data.lists);

        searchMessage.textContent =
            `Search completed. ${data.lists.length} historical lists retrieved.`;

    } catch (error) {

        console.error("Historical search failed:", error);

        showEmptyState(
            "Database connection error",
            "The archive could not retrieve the historical lists. Please try again."
        );

        searchMessage.textContent = error.message;

    } finally {

        searchButton.disabled = false;

    }
}


// ======================================
// SEARCH BUTTON
// ======================================

searchButton.addEventListener("click", searchHistoricalLists);
