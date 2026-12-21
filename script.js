
// ================================
// ENDOFLOW - ROOM 1
// ================================


// ================================
// VARIABLES
// ================================

let sessionActive = false;
let patientInRoom = false;

let sessionStartTime = null;
let patientEntryTime = null;

let patientCount = 0;

// ================================
// ROOM CONFIGURATION
// ================================

const roomId = document.body.dataset.roomId || "1";

const roomStorageKey = "endoflowRoom" + roomId;

document.title = "Endoflow - Room " + roomId;

const roomLabel = document.getElementById("roomLabel");

if (roomLabel) {
    roomLabel.textContent = "ROOM " + roomId;
}


// ================================
// CENTRAL DATABASE CONNECTION
// ================================

const API_URL = "https://endoflow-api.coloncompanion.workers.dev";


// GENERAL API REQUEST

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        }
    );

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(
            data.error || "Endoflow database request failed"
        );
    }

    return data;
}


// SAVE EVENT TO DATABASE

async function saveEventToDatabase(description, timestamp) {

    const currentList = allLists.find(function(list) {
        return list.id === currentListId;
    });

    if (!currentList || !currentList.serverId) {
        throw new Error("No database list is currently active.");
    }

    const response = await apiRequest(
        `/api/lists/${currentList.serverId}/events`,
        {
            method: "POST",
            body: JSON.stringify({
                description: description,
                occurredAt: timestamp.toISOString()
            })
        }
    );

    return response.event.id;
}


 // ================================
 // EVENT, AUDIT AND DAILY STORAGE
 // ================================

let events = [];
let auditEntries = [];

// All lists recorded in this room
let allLists = [];

// ID of the list currently being used
let currentListId = null;


// ================================
// HTML ELEMENTS
// ================================

const startListButton = document.getElementById("startListButton");
const endListButton = document.getElementById("endListButton");

const roomReadyButton = document.getElementById("roomReadyButton");
const patientEntersButton = document.getElementById("patientEntersButton");
const patientLeavesButton = document.getElementById("patientLeavesButton");

const roomStatus = document.getElementById("roomStatus");

const patientCountDisplay = document.getElementById("patientCount");
const sessionDurationDisplay = document.getElementById("sessionDuration");

const activityLog = document.getElementById("activityLog");

const addEventButton = document.getElementById("addEventButton");
const auditLog = document.getElementById("auditLog");


const occupiedTimeDisplay = document.getElementById("occupiedTime");
const averageProcedureDisplay = document.getElementById("averageProcedure");
const averageTurnaroundDisplay = document.getElementById("averageTurnaround");
const averageWaitingDisplay = document.getElementById("averageWaiting");
const downtimeDisplay = document.getElementById("downtime");
const utilisationDisplay = document.getElementById("utilisation");
const dailyDateDisplay = document.getElementById("dailyDate");
const listHistoryDisplay = document.getElementById("listHistory");
const averageTimeBetweenPatientsDisplay = document.getElementById("averageTimeBetweenPatients");
const returnToCurrentListButton = document.getElementById("returnToCurrentListButton");


 // ================================
 // LOCAL STORAGE FUNCTIONS
 // ================================

function saveData() {

    // Update the current list with the latest activity
    const currentList = allLists.find(function(list) {
        return list.id === currentListId;
    });

    if (currentList) {
        currentList.events = events;
        currentList.auditEntries = auditEntries;
    }

    const data = {
        allLists: allLists,
        currentListId: currentListId
    };

    localStorage.setItem(roomStorageKey, JSON.stringify(data));

}


// LOAD SAVED DATA

function loadData() {

    const savedData = localStorage.getItem(roomStorageKey);

    if (!savedData) return;

    try {

        const data = JSON.parse(savedData);

        allLists = data.allLists || [];
        currentListId = data.currentListId || null;

        // Convert saved timestamps back into Date objects
        allLists.forEach(function(list) {
         
             list.startedAt = new Date(list.startedAt);

           if (list.endedAt) {
           list.endedAt = new Date(list.endedAt);
            }
         
            list.events = list.events || [];
            list.auditEntries = list.auditEntries || [];

            list.events.forEach(function(event) {

             event.timestamp = new Date(event.timestamp);

            // Give older events an empty comments array
            if (!event.comments) {
            event.comments = [];
            }

    // Restore comment timestamps
    event.comments.forEach(function(comment) {
        comment.timestamp = new Date(comment.timestamp);
    });

});

            list.auditEntries.forEach(function(entry) {
                entry.timestamp = new Date(entry.timestamp);
            });

        });

        // Restore the current list
        const currentList = allLists.find(function(list) {
            return list.id === currentListId;
        });

        if (currentList) {
            events = currentList.events;
            auditEntries = currentList.auditEntries;
        }

    } catch (error) {

        console.error("Unable to load Endoflow data:", error);

        alert("There was a problem loading saved data.");

    }

}





// ================================
// START NEW LIST
// ================================

startListButton.addEventListener("click", async function () {

    try {

        // Record the actual start time
        const startedAt = new Date();

        // Create the list in the central database
        const databaseResponse = await apiRequest(
            "/api/lists",
            {
                method: "POST",
                body: JSON.stringify({
                    roomId: roomId,
                    startedAt: startedAt.toISOString()
                })
            }
        );

        
async function saveEventToDatabase(description, timestamp) {

    const currentList = allLists.find(function(list) {
        return list.id === currentListId;
    });

    if (!currentList || !currentList.serverId) {
        throw new Error("No database list is currently active.");
    }

    const response = await apiRequest(
        `/api/lists/${currentList.serverId}/events`,
        {
            method: "POST",
            body: JSON.stringify({
                description: description,
                occurredAt: timestamp.toISOString()
            })
        }
    );

    return response.event.id;
}


        // Create the local list using the database ID
        const newList = {
            id: Date.now() + Math.random(),
            serverId: databaseResponse.list.id,
            startedAt: startedAt,
            endedAt: null,
            completed: false,
            events: [],
            auditEntries: []
        };

        // Make this the current list
        allLists.push(newList);
        currentListId = newList.id;
        viewingListId = newList.id;
        returnToCurrentListButton.hidden = true;

        // Reset the activity for this list
        events = newList.events;
        auditEntries = newList.auditEntries;

        patientCount = 0;
        patientInRoom = false;

// Save the first event centrally and locally
const serverEventId = await saveEventToDatabase(
    "List started",
    startedAt
);

addActivity("List started", serverEventId, startedAt);

        // Refresh the display
        renderAuditLog();
        renderDailyLists();

        console.log("New list created in database:", databaseResponse.list);

    } catch (error) {

        console.error("Could not start new list:", error);

        alert("Could not start the list. Please check the database connection and try again.");

    }

});




// ================================
// ROOM READY
// ================================

roomReadyButton.addEventListener("click", async function () {

    if (!sessionActive || patientInRoom) return;

    try {

        const timestamp = new Date();

        // Save event to central database
        const serverEventId = await saveEventToDatabase(
            "Room ready",
            timestamp
        );

        // Update room status
        roomStatus.textContent = "Room ready - Awaiting patient";

        roomReadyButton.disabled = true;
        patientEntersButton.disabled = false;

        // Record event locally
        addActivity("Room ready", serverEventId, timestamp);

    } catch (error) {

        console.error("Could not save Room Ready event:", error);

        alert("Could not save this event. Please try again.");

    }

});




// ================================
// PATIENT ENTERS
// ================================

patientEntersButton.addEventListener("click", async function () {

    if (!sessionActive || patientInRoom) return;

    try {

        const timestamp = new Date();

        // Save event to central database
        const serverEventId = await saveEventToDatabase(
            "Patient enters",
            timestamp
        );

        // Update room state
        patientInRoom = true;
        patientEntryTime = timestamp;

        roomStatus.textContent = "Patient in room";

        patientEntersButton.disabled = true;
        patientLeavesButton.disabled = false;

        // Record event locally
        addActivity("Patient enters", serverEventId, timestamp);

    } catch (error) {

        console.error("Could not save Patient Enters event:", error);

        alert("Could not save this event. Please try again.");

    }

});




// ================================
// PATIENT LEAVES
// ================================

patientLeavesButton.addEventListener("click", async function () {

    if (!sessionActive || !patientInRoom) return;

    try {

        const timestamp = new Date();

        // Save event to central database
        const serverEventId = await saveEventToDatabase(
            "Patient leaves",
            timestamp
        );

        // Update room state
        patientInRoom = false;

        patientCount++;

        patientCountDisplay.textContent = patientCount;

        roomStatus.textContent = "Patient has left - Room turnaround";

        patientLeavesButton.disabled = true;
        roomReadyButton.disabled = false;

        // Record event locally
        addActivity("Patient leaves", serverEventId, timestamp);

    } catch (error) {

        console.error("Could not save Patient Leaves event:", error);

        alert("Could not save this event. Please try again.");

    }

});




// ================================
// END LIST
// ================================

endListButton.addEventListener("click", async function () {

    if (!sessionActive || patientInRoom) return;

    try {

        const currentList = allLists.find(function(list) {
            return list.id === currentListId;
        });

        if (!currentList || !currentList.serverId) {
            throw new Error("No active database list found.");
        }

        // Record the actual end time
        const endedAt = new Date();

        // Step 1: Save List ended event to database
        const serverEventId = await saveEventToDatabase(
            "List ended",
            endedAt
        );

        // Step 2: Mark the database list as completed
        await apiRequest(
            `/api/lists/${currentList.serverId}`,
            {
                method: "PUT",
                body: JSON.stringify({
                    endedAt: endedAt.toISOString()
                })
            }
        );

        // Step 3: Record the event locally
        addActivity("List ended", serverEventId, endedAt);

        // Step 4: Mark local list as completed
        currentList.completed = true;
        currentList.endedAt = endedAt;

        // Save and refresh
        saveData();
        renderDailyLists();

        console.log("List successfully completed in database.");

    } catch (error) {

        console.error("Could not end list:", error);

        alert("Could not complete the list. Please check the database connection before trying again.");

    }

});





// ================================
// ACTIVITY LOG AND OVERRIDES
// ================================


// EVENT TYPES

const eventTypes = [
    "List started",
    "Room ready",
    "Patient enters",
    "Patient leaves",
    "List ended"
];


// RECORD AN EVENT


function addActivity(description, serverId = null, timestamp = new Date()) {

    const event = {
        id: Date.now() + Math.random(),
        serverId: serverId,
        description: description,
        timestamp: timestamp,
        voided: false,
        comments: []
    };

    events.push(event);

    renderActivityLog();

}



// DISPLAY ACTIVITY LOG


function renderActivityLog(listEvents = events, allowEditing = true) {

    activityLog.innerHTML = "";

    listEvents.forEach(function(event) {

        const listItem = document.createElement("li");

        const time = event.timestamp.toLocaleTimeString("en-GB");

        const description = document.createElement("span");

        description.textContent =
            time + " - " + event.description;

        if (event.voided) {
            description.style.textDecoration = "line-through";
            description.style.color = "red";
            description.textContent += " (VOIDED)";
        }

        listItem.appendChild(description);

        // Show editing controls when permitted
        if (allowEditing) {

            // COMMENT BUTTON
            const commentButton = document.createElement("button");

            commentButton.textContent = "Comment";

            commentButton.onclick = function() {
                addComment(event.id);
            };

            listItem.appendChild(commentButton);


            // Edit and Void only apply to non-voided events
            if (!event.voided) {

                const editButton = document.createElement("button");

                editButton.textContent = "Edit";

                editButton.onclick = function() {
                    editEvent(event.id);
                };

                listItem.appendChild(editButton);


                const voidButton = document.createElement("button");

                voidButton.textContent = "Void";

                voidButton.onclick = function() {
                    voidEvent(event.id);
                };

                listItem.appendChild(voidButton);

            }

        }

        activityLog.appendChild(listItem);

    });

    // Only update the live room controls when displaying
    // the actual current list
    if (listEvents === events) {
        updateRoomState();
        saveData();
    }

    updateStatistics(listEvents);

}

// ADD A COMMENT TO AN EVENT


// ADD A COMMENT TO AN EVENT

async function addComment(eventId) {

    const event = events.find(function(item) {
        return item.id === eventId;
    });

    if (!event) return;

    // A database event ID is required
    if (!event.serverId) {
        alert("This event has no database ID. The comment cannot be saved centrally.");
        return;
    }

    const commentText = prompt(
        "Enter a comment for this activity:"
    );

    if (commentText === null) return;

    if (!commentText.trim()) {
        alert("Please enter a comment.");
        return;
    }

    const timestamp = new Date();

    try {

        // Save the comment to Cloudflare first
        const response = await apiRequest(
            `/api/events/${event.serverId}/comments`,
            {
                method: "POST",
                body: JSON.stringify({
                    text: commentText.trim(),
                    timestamp: timestamp.toISOString()
                })
            }
        );

        // Only update the local record after database confirmation
        if (!event.comments) {
            event.comments = [];
        }

        event.comments.push({
            id: response.comment.id,
            timestamp: new Date(response.comment.timestamp),
            text: response.comment.text
        });

        renderActivityLog();
        renderAuditLog();

        console.log("Comment saved centrally:", response.comment);

    } catch (error) {

        console.error("Could not save comment:", error);

        alert("Could not save the comment to the database. Please try again.");

    }

}


// EDIT AN EVENT


 // EDIT AN EVENT

async function editEvent(eventId) {

    const event = events.find(function(item) {
        return item.id === eventId;
    });

    if (!event) return;

    // A database event ID is required
    if (!event.serverId) {
        alert("This event has no database ID. It cannot be edited centrally.");
        return;
    }

    // Select event type

    const currentType = eventTypes.indexOf(event.description);

    const choices = eventTypes.map(function(type, index) {
        return (index + 1) + ". " + type;
    }).join("\n");

    const newType = prompt(
        "Choose the corrected event:\n\n" + choices,
        String(currentType + 1)
    );

    if (newType === null) return;

    const typeIndex = Number(newType) - 1;

    if (!Number.isInteger(typeIndex) ||
        typeIndex < 0 ||
        typeIndex >= eventTypes.length) {

        alert("Invalid event selection.");
        return;
    }

    // Correct timestamp

    const currentTime = event.timestamp.toLocaleTimeString("en-GB");

    const newTime = prompt(
        "Enter corrected time (HH:MM:SS):",
        currentTime
    );

    if (newTime === null) return;

    const timeMatch = newTime.match(
        /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/
    );

    if (!timeMatch) {
        alert("Please enter a valid time in HH:MM:SS format.");
        return;
    }

    // Reason for correction

    const reason = prompt(
        "Why is this event being corrected?"
    );

    if (!reason || !reason.trim()) {
        alert("A correction reason is required.");
        return;
    }

    // Prepare corrected timestamp

    const correctedTimestamp = new Date(event.timestamp);

    correctedTimestamp.setHours(
        Number(timeMatch[1]),
        Number(timeMatch[2]),
        Number(timeMatch[3])
    );

    const correctedDescription = eventTypes[typeIndex];

    try {

        // Send correction to central database
        const response = await apiRequest(
            `/api/events/${event.serverId}`,
            {
                method: "PUT",
                body: JSON.stringify({
                    description: correctedDescription,
                    occurredAt: correctedTimestamp.toISOString(),
                    reason: reason.trim(),
                    timestamp: new Date().toISOString()
                })
            }
        );

        // Only update local record after database confirmation
        event.description = response.event.description;
        event.timestamp = new Date(response.event.occurred_at);

        // Add returned audit entry locally
        const currentList = allLists.find(function(list) {
            return list.id === currentListId;
        });

        if (currentList && response.auditId) {

            const auditResponse = await apiRequest(
                `/api/lists/${currentList.serverId}`
            );

            // Refresh audit history from the database
            auditEntries = auditResponse.auditEntries.map(function(entry) {
                return {
                    timestamp: new Date(entry.timestamp),
                    action: entry.action,
                    details: entry.details,
                    reason: entry.reason
                };
            });

            currentList.auditEntries = auditEntries;
        }

        renderActivityLog();
        renderAuditLog();

        console.log("Event successfully corrected in database.");

    } catch (error) {

        console.error("Could not edit event:", error);

        alert("Could not save the correction to the database. Please try again.");

    }

}


// ADD A MISSING EVENT


 // ADD A MISSING EVENT

addEventButton.addEventListener("click", async function() {

    if (!sessionActive) {
        alert("Start a list before adding an event.");
        return;
    }

    const currentList = allLists.find(function(list) {
        return list.id === currentListId;
    });

    if (!currentList || !currentList.serverId) {
        alert("There is no active database list.");
        return;
    }

    const choices = eventTypes.map(function(type, index) {
        return (index + 1) + ". " + type;
    }).join("\n");

    const selection = prompt(
        "Choose the missing event:\n\n" + choices
    );

    if (selection === null) return;

    const index = Number(selection) - 1;

    if (!Number.isInteger(index) ||
        index < 0 ||
        index >= eventTypes.length) {

        alert("Invalid event selection.");
        return;
    }

    const time = prompt(
        "Enter the actual event time (HH:MM:SS):",
        new Date().toLocaleTimeString("en-GB")
    );

    if (time === null) return;

    const match = time.match(
        /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/
    );

    if (!match) {
        alert("Please enter a valid time.");
        return;
    }

    const reason = prompt(
        "Why is this missing event being added?"
    );

    if (!reason || !reason.trim()) {
        alert("A reason is required.");
        return;
    }

    const timestamp = new Date();

    timestamp.setHours(
        Number(match[1]),
        Number(match[2]),
        Number(match[3])
    );

    const description = eventTypes[index];

    let serverEventId;

    try {

        // STEP 1: Save the missing event to Cloudflare

        serverEventId = await saveEventToDatabase(
            description,
            timestamp
        );

        // Add the event locally after database confirmation

        events.push({
            id: Date.now() + Math.random(),
            serverId: serverEventId,
            description: description,
            timestamp: timestamp,
            voided: false,
            comments: []
        });

        renderActivityLog();

        // STEP 2: Save the reason to the central audit history

        const auditResponse = await apiRequest(
            `/api/lists/${currentList.serverId}/audit`,
            {
                method: "POST",
                body: JSON.stringify({
                    action: "Added missing event",
                    details: description + " at " + time,
                    reason: reason.trim(),
                    timestamp: new Date().toISOString()
                })
            }
        );

        // Update local audit history after database confirmation

        const entry = auditResponse.auditEntry;

        auditEntries.push({
            timestamp: new Date(entry.timestamp),
            action: entry.action,
            details: entry.details,
            reason: entry.reason
        });

        currentList.auditEntries = auditEntries;

        renderAuditLog();

        console.log("Missing event and audit entry saved centrally.");

    } catch (error) {

        console.error("Could not save missing event:", error);

        if (serverEventId) {

            // The event was saved, but its audit entry failed
            renderActivityLog();

            alert(
                "The missing event was saved, but its audit reason could not be saved. Please report this before relying on the correction history."
            );

        } else {

            alert(
                "The missing event could not be saved to the database. Please try again."
            );

        }

    }

});



// VOID AN EVENT


 // VOID AN EVENT

async function voidEvent(eventId) {

    const event = events.find(function(item) {
        return item.id === eventId;
    });

    if (!event) return;

    // A database event ID is required
    if (!event.serverId) {
        alert("This event has no database ID. It cannot be voided centrally.");
        return;
    }

    if (event.voided) return;

    const reason = prompt(
        "Why is this event being voided?"
    );

    if (!reason || !reason.trim()) {
        alert("A reason is required.");
        return;
    }

    try {

        // Send void request to Cloudflare
        const response = await apiRequest(
            `/api/events/${event.serverId}/void`,
            {
                method: "POST",
                body: JSON.stringify({
                    reason: reason.trim(),
                    timestamp: new Date().toISOString()
                })
            }
        );

        // Only update local record after database confirmation
        event.voided = true;

        // Refresh audit history from the database
        const currentList = allLists.find(function(list) {
            return list.id === currentListId;
        });

        if (currentList) {

            const auditResponse = await apiRequest(
                `/api/lists/${currentList.serverId}`
            );

            auditEntries = auditResponse.auditEntries.map(function(entry) {
                return {
                    timestamp: new Date(entry.timestamp),
                    action: entry.action,
                    details: entry.details,
                    reason: entry.reason
                };
            });

            currentList.auditEntries = auditEntries;
        }

        renderActivityLog();
        renderAuditLog();

        console.log("Event successfully voided in database:", response);

    } catch (error) {

        console.error("Could not void event:", error);

        alert("Could not void the event in the database. Please try again.");

    }

}



// RECORD CORRECTION HISTORY

function addAuditEntry(action, details, reason) {

    const entry = {
        timestamp: new Date(),
        action: action,
        details: details,
        reason: reason
    };

    auditEntries.push(entry);

    renderAuditLog();

}


// DISPLAY CORRECTION HISTORY


// DISPLAY CORRECTIONS AND COMMENTS

function renderAuditLog(
    entries = auditEntries,
    shouldSave = true,
    listEvents = events
) {

    auditLog.innerHTML = "";

    // Combine audit entries and comments into one timeline
    const historyItems = [];

    // Add corrections
    entries.forEach(function(entry) {

        historyItems.push({
            timestamp: entry.timestamp,
            type: "audit",
            entry: entry
        });

    });

    // Add comments attached to events
    listEvents.forEach(function(event) {

        if (!event.comments) return;

        event.comments.forEach(function(comment) {

            historyItems.push({
                timestamp: comment.timestamp,
                type: "comment",
                comment: comment,
                event: event
            });

        });

    });

    // Display everything chronologically
    historyItems.sort(function(a, b) {
        return a.timestamp - b.timestamp;
    });


    historyItems.forEach(function(item) {

        const listItem = document.createElement("li");

        const time = item.timestamp.toLocaleTimeString("en-GB");

        if (item.type === "audit") {

            const entry = item.entry;

            listItem.textContent =
                time + " - " +
                entry.action + " - " +
                entry.details + " - " +
                "Reason: " + entry.reason;

        } else {

            const comment = item.comment;
            const event = item.event;

            listItem.textContent =
                time + " - COMMENT: " +
                comment.text +
                " (Regarding: " +
                event.description +
                " at " +
                event.timestamp.toLocaleTimeString("en-GB") +
                ")";

        }

        auditLog.appendChild(listItem);

    });


    if (shouldSave) {
        saveData();
    }

}



// ======================================
// ENDOFLOW TIMING ENGINE
// ======================================


// Format milliseconds into HH:MM:SS

function formatDuration(milliseconds) {

    const totalSeconds = Math.floor(
        Math.max(0, milliseconds) / 1000
    );

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;

    return [
        hours,
        minutes,
        seconds
    ].map(function(value) {

        return String(value).padStart(2, "0");

    }).join(":");

}


// Calculate averages

function calculateAverage(total, count) {

    if (count === 0) return 0;

    return total / count;

}


// Main statistics calculator

function updateStatistics(listEvents = events) {

    const validEvents = listEvents
        .filter(function(event) {
            return !event.voided;
        })
        .sort(function(a, b) {
            return a.timestamp - b.timestamp;
        });


    let startTime = null;
    let endTime = null;

    let patientEntry = null;
    let roomReadyTime = null;
    let lastPatientLeave = null;

    // Separate tracking for time between patients
    let previousPatientLeaveForGap = null;

    let patientTotal = 0;

    let occupiedTotal = 0;

    let procedureTotal = 0;
    let procedureCount = 0;

    let turnaroundTotal = 0;
    let turnaroundCount = 0;

    let waitingTotal = 0;
    let waitingCount = 0;

    let timeBetweenPatientsTotal = 0;
    let timeBetweenPatientsCount = 0;


    // Read events in chronological order

    validEvents.forEach(function(event) {

        const time = event.timestamp.getTime();


        if (event.description === "List started") {

            startTime = time;

            endTime = null;

        }


        else if (event.description === "Room ready") {

            // Calculate turnaround

            if (
                lastPatientLeave !== null &&
                time >= lastPatientLeave
            ) {

                turnaroundTotal +=
                    time - lastPatientLeave;

                turnaroundCount++;

                lastPatientLeave = null;

            }

            roomReadyTime = time;

        }


        else if (event.description === "Patient enters") {

            if (patientEntry !== null) return;

            // Calculate time between patients
            // Previous patient leaves → Next patient enters

            if (
                previousPatientLeaveForGap !== null &&
                time >= previousPatientLeaveForGap
            ) {

                timeBetweenPatientsTotal +=
                    time - previousPatientLeaveForGap;

                timeBetweenPatientsCount++;

                previousPatientLeaveForGap = null;

            }


            // Calculate waiting time

            if (
                roomReadyTime !== null &&
                time >= roomReadyTime
            ) {

                waitingTotal += time - roomReadyTime;

                waitingCount++;

                roomReadyTime = null;

            }

            patientEntry = time;

        }


        else if (event.description === "Patient leaves") {

            if (
                patientEntry !== null &&
                time >= patientEntry
            ) {

                const duration = time - patientEntry;

                procedureTotal += duration;

                occupiedTotal += duration;

                procedureCount++;

                patientTotal++;

                lastPatientLeave = time;

                previousPatientLeaveForGap = time;

                patientEntry = null;

            }

        }


        else if (event.description === "List ended") {

            endTime = time;

        }

    });


    // Calculate session duration

    let sessionDuration = 0;

    if (startTime !== null) {

        const finishTime = endTime !== null
            ? endTime
            : Date.now();

        sessionDuration = Math.max(
            0,
            finishTime - startTime
        );

    }


    // Include an ongoing procedure in occupied time

    if (patientEntry !== null) {

        occupiedTotal += Math.max(
            0,
            Date.now() - patientEntry
        );

    }


    // Calculate downtime

    const downtimeTotal = Math.max(
        0,
        sessionDuration - occupiedTotal
    );


    // Calculate utilisation

    const utilisation = sessionDuration > 0
        ? (occupiedTotal / sessionDuration) * 100
        : 0;


    // Display results

    patientCountDisplay.textContent = patientTotal;

    sessionDurationDisplay.textContent =
        formatDuration(sessionDuration);

    occupiedTimeDisplay.textContent =
        formatDuration(occupiedTotal);

    averageProcedureDisplay.textContent =
        formatDuration(
            calculateAverage(
                procedureTotal,
                procedureCount
            )
        );

    averageTurnaroundDisplay.textContent =
        formatDuration(
            calculateAverage(
                turnaroundTotal,
                turnaroundCount
            )
        );

    averageWaitingDisplay.textContent =
        formatDuration(
            calculateAverage(
                waitingTotal,
                waitingCount
            )
        );

    // Display average time between patients

    averageTimeBetweenPatientsDisplay.textContent =
        timeBetweenPatientsCount > 0
            ? formatDuration(
                calculateAverage(
                    timeBetweenPatientsTotal,
                    timeBetweenPatientsCount
                )
            )
            : "—";

    downtimeDisplay.textContent =
        formatDuration(downtimeTotal);

    utilisationDisplay.textContent =
        utilisation.toFixed(1) + "%";

}


// Refresh statistics every second

setInterval(function() {

    const selectedList = allLists.find(function(list) {
        return list.id === viewingListId;
    });

    if (selectedList) {
        updateStatistics(selectedList.events);
    } else {
        updateStatistics();
    }

}, 1000);



// ======================================
// ROOM STATE MANAGEMENT
// ======================================

function updateRoomState() {

    const validEvents = events
        .filter(function(event) {
            return !event.voided;
        })
        .sort(function(a, b) {
            return a.timestamp - b.timestamp;
        });

    let state = "inactive";
    let error = null;

    validEvents.forEach(function(event) {

        if (error) return;

        switch (event.description) {

            case "List started":

                if (state !== "inactive") {
                    error = "List started in an invalid state.";
                } else {
                    state = "needsReady";
                }

                break;


            case "Room ready":

                if (
                    state !== "needsReady"
                ) {
                    error = "Room Ready recorded when the room was not awaiting preparation.";
                } else {
                    state = "ready";
                }

                break;


            case "Patient enters":

                if (state !== "ready") {
                    error = "Patient entered when the room was not ready.";
                } else {
                    state = "occupied";
                }

                break;


            case "Patient leaves":

                if (state !== "occupied") {
                    error = "Patient left when no patient was recorded in the room.";
                } else {
                    state = "needsReady";
                }

                break;


            case "List ended":

                if (
                    state !== "needsReady" &&
                    state !== "ready"
                ) {
                    error = "List ended in an invalid state.";
                } else {
                    state = "inactive";
                }

                break;

        }

    });


    // Reconstruct the room's current status

    sessionActive = state !== "inactive";
    patientInRoom = state === "occupied";


    // Invalid event sequence

    if (error) {

        roomStatus.textContent =
            "EVENT ERROR - PLEASE CORRECT ACTIVITY LOG";

        startListButton.disabled = true;
        endListButton.disabled = true;

        roomReadyButton.disabled = true;
        patientEntersButton.disabled = true;
        patientLeavesButton.disabled = true;

        return;

    }


    // Update status and buttons

    switch (state) {

        case "inactive":

            roomStatus.textContent = "Awaiting session";

            startListButton.disabled = false;
            endListButton.disabled = true;

            roomReadyButton.disabled = true;
            patientEntersButton.disabled = true;
            patientLeavesButton.disabled = true;

            break;


        case "needsReady":

            roomStatus.textContent =
                "Room not ready - Preparation required";

            startListButton.disabled = true;
            endListButton.disabled = false;

            roomReadyButton.disabled = false;
            patientEntersButton.disabled = true;
            patientLeavesButton.disabled = true;

            break;


        case "ready":

            roomStatus.textContent =
                "Room ready - Awaiting patient";

            startListButton.disabled = true;
            endListButton.disabled = false;

            roomReadyButton.disabled = true;
            patientEntersButton.disabled = false;
            patientLeavesButton.disabled = true;

            break;


        case "occupied":

            roomStatus.textContent = "Patient in room";

            startListButton.disabled = true;
            endListButton.disabled = true;

            roomReadyButton.disabled = true;
            patientEntersButton.disabled = true;
            patientLeavesButton.disabled = false;

            break;

    }

}

function showList(listId) {

    const selectedList = allLists.find(function(list) {
        return list.id === listId;
    });

    if (!selectedList) return;

    viewingListId = selectedList.id;

    const isCurrentList = selectedList.id === currentListId;

    // Display the selected list's activity
    renderActivityLog(
        selectedList.events,
        isCurrentList && !selectedList.completed
    );

    // Display its correction history
    renderAuditLog(
    selectedList.auditEntries,
    false,
    selectedList.events
);

    // Show the return button only when viewing an older list
    returnToCurrentListButton.hidden = isCurrentList;

    if (isCurrentList) {

        updateRoomState();

    } else {

        // Disable operational controls while viewing history
        roomStatus.textContent = "Viewing a saved list";

        startListButton.disabled = true;
        endListButton.disabled = true;

        roomReadyButton.disabled = true;
        patientEntersButton.disabled = true;
        patientLeavesButton.disabled = true;

    }

}


// Return to the current list

returnToCurrentListButton.addEventListener("click", function() {

    if (!currentListId) return;

    showList(currentListId);

});


// ================================
// DAILY LIST HISTORY
// ================================

function renderDailyLists() {

    listHistoryDisplay.innerHTML = "";

    const today = new Date().toDateString();

    dailyDateDisplay.textContent =
        new Date().toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    const todaysLists = allLists.filter(function(list) {
        return new Date(list.startedAt).toDateString() === today;
    });

    if (todaysLists.length === 0) {
        listHistoryDisplay.textContent =
            "No lists recorded today.";
        return;
    }

    todaysLists.forEach(function(list, index) {

        const card = document.createElement("div");

        card.className = "listCard";

        const validEvents = list.events.filter(function(event) {
            return !event.voided;
        });

        const patients = validEvents.filter(function(event) {
            return event.description === "Patient leaves";
        }).length;

        const startTime = new Date(list.startedAt)
            .toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            });

        const endTime = list.endedAt
            ? new Date(list.endedAt).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            })
            : "Ongoing";

        const heading = document.createElement("h4");
        heading.textContent = "List " + (index + 1);

        const status = document.createElement("p");
        status.textContent = list.completed
            ? "Completed"
            : "In progress";

        const times = document.createElement("p");
        times.textContent = startTime + " – " + endTime;

        const patientDisplay = document.createElement("p");
        patientDisplay.textContent = patients + " patients";

        card.appendChild(heading);
        card.appendChild(status);
        card.appendChild(times);
      card.appendChild(patientDisplay);

// View Activity button
const viewButton = document.createElement("button");

viewButton.textContent = "View Activity";

viewButton.onclick = function() {
    showList(list.id);
};

card.appendChild(viewButton);

listHistoryDisplay.appendChild(card);

    });

}

// ================================
// INITIALISE ENDOFLOW
// ================================

loadData();

viewingListId = currentListId;

renderDailyLists();

const initialList = allLists.find(function(list) {
    return list.id === viewingListId;
});

if (initialList) {

    renderActivityLog(
        initialList.events,
        !initialList.completed
    );

    renderAuditLog(
    initialList.auditEntries,
    false,
    initialList.events
);

} else {

    renderActivityLog();
    renderAuditLog();

}

returnToCurrentListButton.hidden = true;
