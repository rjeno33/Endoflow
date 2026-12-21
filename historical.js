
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

const searchPanel = document.querySelector(".search-panel");
const resultsPanel = document.querySelector(".results-panel");
const pageHeading = document.querySelector(".page-heading");


// ======================================
// FORMATTING
// ======================================

function formatDateTime(timestamp) {

    if (!timestamp) return "—";

    return new Date(timestamp).toLocaleString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
}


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


function calculateDuration(start, end) {

    if (!start || !end) return null;

    const difference =
        (new Date(end).getTime() - new Date(start).getTime()) / 1000;

    return Math.max(0, difference);
}


// ======================================
// SAFE HTML ELEMENT CREATION
// ======================================

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined && text !== null) {
        element.textContent = text;
    }

    return element;
}


// ======================================
// EMPTY STATE
// ======================================

function showEmptyState(title, message) {

    resultsContainer.replaceChildren();

    const emptyState = createElement("div", "empty-state");

    emptyState.append(
        createElement("h4", "", title),
        createElement("p", "", message)
    );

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

    const wrapper = createElement("div", "results-table-wrapper");
    const table = createElement("table", "results-table");

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    [
        "DATE",
        "ROOM",
        "PATIENTS",
        "SESSION DURATION",
        "STATUS",
        "ACTION"
    ].forEach(label => {

        headerRow.appendChild(createElement("th", "", label));

    });

    thead.appendChild(headerRow);

    const tbody = document.createElement("tbody");

    lists.forEach(list => {

        const row = document.createElement("tr");

        const duration = list.ended_at
            ? calculateDuration(list.started_at, list.ended_at)
            : (Date.now() - new Date(list.started_at).getTime()) / 1000;

        const status = Number(list.completed) === 1
            ? "Completed"
            : "Active";

        const dateCell = createElement(
            "td",
            "",
            formatDateTime(list.started_at)
        );

        const roomCell = createElement(
            "td",
            "",
            list.room_name || `Room ${list.room_id}`
        );

        const patientsCell = createElement(
            "td",
            "",
            list.patients_completed
        );

        const durationCell = createElement(
            "td",
            "",
            formatDuration(duration)
        );

        const statusCell = createElement("td", 
            status === "Completed" ? "status-completed" : "status-active",
            status
        );

        const actionCell = document.createElement("td");

        const viewLink = createElement(
            "a",
            "view-list-link",
            "VIEW LIST"
        );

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
// SEARCH HISTORICAL DATABASE
// ======================================

async function searchHistoricalLists() {

    const startDate = startDateInput.value;
    const endDate = endDateInput.value;
    const roomId = roomFilter.value;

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
            "The archive could not retrieve the historical lists."
        );

        searchMessage.textContent = error.message;

    } finally {

        searchButton.disabled = false;

    }
}


// ======================================
// HISTORICAL LIST DETAIL VIEW
// ======================================

function displayListDetails(data) {

    const list = data.list;
    const events = data.events || [];
    const comments = data.comments || [];
    const auditEntries = data.auditEntries || [];

    // Hide the search interface while viewing a record

    searchPanel.hidden = true;
    resultsPanel.hidden = true;

    pageHeading.querySelector("h2").textContent =
        "Historical Session Record";

    pageHeading.querySelector("p").textContent =
        "Complete session timeline and audit record.";

    // Create detail container

    const detailContainer = createElement("section", "detail-container");

    detailContainer.id = "detailContainer";

    // Back link

    const backLink = createElement(
        "a",
        "back-link detail-back-link",
        "← BACK TO HISTORICAL ARCHIVE"
    );

    backLink.href = "historical.html";

    detailContainer.appendChild(backLink);


    // ==================================
    // SESSION OVERVIEW
    // ==================================

    const overviewPanel = createElement("section", "detail-panel");

    overviewPanel.appendChild(
        createElement("div", "eyebrow", "SESSION INFORMATION")
    );

    overviewPanel.appendChild(
        createElement("h3", "", list.room_name || `Room ${list.room_id}`)
    );

    const overviewGrid = createElement("div", "detail-overview-grid");

    const sessionDuration = list.ended_at
        ? calculateDuration(list.started_at, list.ended_at)
        : (Date.now() - new Date(list.started_at).getTime()) / 1000;

    const status = Number(list.completed) === 1
        ? "Completed"
        : "Active";

    const overviewItems = [
        ["DATE", formatDateTime(list.started_at)],
        ["STARTED", formatDateTime(list.started_at)],
        ["ENDED", formatDateTime(list.ended_at)],
        ["SESSION DURATION", formatDuration(sessionDuration)],
        ["PATIENTS COMPLETED", events.filter(event =>
            event.description === "Patient leaves" &&
            Number(event.voided) !== 1
        ).length],
        ["STATUS", status]
    ];

    overviewItems.forEach(([label, value]) => {

        const item = createElement("div", "detail-overview-item");

        item.append(
            createElement("span", "detail-label", label),
            createElement("strong", "detail-value", value)
        );

        overviewGrid.appendChild(item);

    });

    overviewPanel.appendChild(overviewGrid);
    detailContainer.appendChild(overviewPanel);


    // ==================================
    // EVENT TIMELINE
    // ==================================

    const timelinePanel = createElement("section", "detail-panel");

    timelinePanel.append(
        createElement("div", "eyebrow", "CHRONOLOGICAL RECORD"),
        createElement("h3", "", "Event Timeline")
    );

    const timeline = createElement("div", "event-timeline");

    const commentsByEvent = {};

    comments.forEach(comment => {

        if (!commentsByEvent[comment.event_id]) {
            commentsByEvent[comment.event_id] = [];
        }

        commentsByEvent[comment.event_id].push(comment);

    });

    const sortedEvents = [...events].sort((a, b) =>
        new Date(a.occurred_at) - new Date(b.occurred_at)
    );

    if (sortedEvents.length === 0) {

        timeline.appendChild(
            createElement("p", "muted-text", "No events recorded.")
        );

    }

    sortedEvents.forEach(event => {

        const isVoided = Number(event.voided) === 1;

        const eventCard = createElement(
            "article",
            isVoided ? "event-card event-voided" : "event-card"
        );

        const eventHeader = createElement("div", "event-header");

        const eventName = createElement(
            "strong",
            "event-name",
            event.description
        );

        const eventTime = createElement(
            "span",
            "event-time",
            formatDateTime(event.occurred_at)
        );

        eventHeader.append(eventName, eventTime);

        eventCard.appendChild(eventHeader);

        if (isVoided) {

            eventCard.appendChild(
                createElement("span", "voided-label", "VOIDED EVENT")
            );

        }

        const eventComments = commentsByEvent[event.id] || [];

        if (eventComments.length > 0) {

            const commentSection = createElement("div", "event-comments");

            commentSection.appendChild(
                createElement("strong", "", "COMMENTS")
            );

            eventComments.forEach(comment => {

                const commentItem = createElement(
                    "div",
                    "comment-item"
                );

                commentItem.append(
                    createElement("p", "", comment.text),
                    createElement(
                        "span",
                        "comment-time",
                        formatDateTime(comment.timestamp)
                    )
                );

                commentSection.appendChild(commentItem);

            });

            eventCard.appendChild(commentSection);

        }

        timeline.appendChild(eventCard);

    });

    timelinePanel.appendChild(timeline);
    detailContainer.appendChild(timelinePanel);


    // ==================================
    // AUDIT / CORRECTION HISTORY
    // ==================================

    const auditPanel = createElement("section", "detail-panel");

    auditPanel.append(
        createElement("div", "eyebrow", "RECORD INTEGRITY"),
        createElement("h3", "", "Correction & Audit History")
    );

    const auditList = createElement("div", "audit-list");

    const sortedAudit = [...auditEntries].sort((a, b) =>
        new Date(a.timestamp) - new Date(b.timestamp)
    );

    if (sortedAudit.length === 0) {

        auditList.appendChild(
            createElement("p", "muted-text", "No corrections or audit entries recorded.")
        );

    }

    sortedAudit.forEach(entry => {

        const auditCard = createElement("article", "audit-card");

        auditCard.append(
            createElement("strong", "audit-action", entry.action),
            createElement(
                "span",
                "audit-time",
                formatDateTime(entry.timestamp)
            ),
            createElement("p", "audit-details", entry.details),
            createElement("p", "audit-reason", `Reason: ${entry.reason}`)
        );

        auditList.appendChild(auditCard);

    });

    auditPanel.appendChild(auditList);
    detailContainer.appendChild(auditPanel);


    // Add detail page to document

    document.querySelector(".archive-main").appendChild(detailContainer);
}


// ======================================
// LOAD INDIVIDUAL HISTORICAL LIST
// ======================================

async function loadHistoricalList(listId) {

    searchPanel.hidden = true;
    resultsPanel.hidden = true;

    pageHeading.querySelector("h2").textContent =
        "Loading historical record...";

    pageHeading.querySelector("p").textContent =
        "Retrieving session information from the database.";

    try {

        const response = await fetch(
            `${API_URL}/api/lists/${encodeURIComponent(listId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success || !data.list) {
            throw new Error(data.error || "Historical list could not be found.");
        }

        displayListDetails(data);

    } catch (error) {

        console.error("Could not load historical list:", error);

        pageHeading.querySelector("h2").textContent =
            "Record unavailable";

        pageHeading.querySelector("p").textContent =
            error.message;

        searchPanel.hidden = false;

    }
}


// ======================================
// INITIALISE PAGE
// ======================================

const pageParams = new URLSearchParams(window.location.search);
const selectedListId = pageParams.get("listId");

if (selectedListId) {

    loadHistoricalList(selectedListId);

} else {

    searchButton.addEventListener("click", searchHistoricalLists);

}
