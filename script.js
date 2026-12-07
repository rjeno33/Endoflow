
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
// EVENT AND AUDIT STORAGE
// ================================

let events = [];
let auditEntries = [];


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


// ================================
// START NEW LIST
// ================================

startListButton.addEventListener("click", function () {

    sessionActive = true;

    sessionStartTime = new Date();

    patientCount = 0;

    patientCountDisplay.textContent = patientCount;

    roomStatus.textContent = "List started - Room not ready";

    startListButton.disabled = true;
    endListButton.disabled = false;

    roomReadyButton.disabled = false;

    patientEntersButton.disabled = true;
    patientLeavesButton.disabled = true;

    events = [];
auditEntries = [];

activityLog.innerHTML = "";
auditLog.innerHTML = "";
    
    addActivity("List started");

});


// ================================
// ROOM READY
// ================================

roomReadyButton.addEventListener("click", function () {

    if (!sessionActive || patientInRoom) return;

    roomStatus.textContent = "Room ready - Awaiting patient";

    roomReadyButton.disabled = true;
    patientEntersButton.disabled = false;

    addActivity("Room ready");

});


// ================================
// PATIENT ENTERS
// ================================

patientEntersButton.addEventListener("click", function () {

    if (!sessionActive || patientInRoom) return;

    patientInRoom = true;

    patientEntryTime = new Date();

    roomStatus.textContent = "Patient in room";

    patientEntersButton.disabled = true;
    patientLeavesButton.disabled = false;

    addActivity("Patient enters");

});


// ================================
// PATIENT LEAVES
// ================================

patientLeavesButton.addEventListener("click", function () {

    if (!sessionActive || !patientInRoom) return;

    patientInRoom = false;

    patientCount++;

    patientCountDisplay.textContent = patientCount;

    roomStatus.textContent = "Patient has left - Room turnaround";

    patientLeavesButton.disabled = true;
    roomReadyButton.disabled = false;

    addActivity("Patient leaves");

});


// ================================
// END LIST
// ================================

endListButton.addEventListener("click", function () {

    if (!sessionActive || patientInRoom) return;

    sessionActive = false;

    roomStatus.textContent = "List completed";

    startListButton.disabled = false;
    endListButton.disabled = true;

    roomReadyButton.disabled = true;
    patientEntersButton.disabled = true;
    patientLeavesButton.disabled = true;

    addActivity("List ended");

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

function addActivity(description) {

    const event = {
        id: Date.now() + Math.random(),
        description: description,
        timestamp: new Date(),
        voided: false
    };

    events.push(event);

    renderActivityLog();

}


// DISPLAY ACTIVITY LOG

function renderActivityLog() {

    activityLog.innerHTML = "";

    events.forEach(function(event) {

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

        activityLog.appendChild(listItem);

    });

}


// EDIT AN EVENT

function editEvent(eventId) {

    const event = events.find(function(item) {
        return item.id === eventId;
    });

    if (!event) return;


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


    // Preserve original information

    const originalDescription = event.description;
    const originalTimestamp = new Date(event.timestamp);


    // Apply correction

    event.description = eventTypes[typeIndex];

    event.timestamp.setHours(
        Number(timeMatch[1]),
        Number(timeMatch[2]),
        Number(timeMatch[3])
    );


    // Record audit entry

    addAuditEntry(
        "Edited event: " + originalDescription,
        "Changed to: " + event.description +
        " at " + newTime,
        reason
    );

    renderActivityLog();

}


// ADD A MISSING EVENT

addEventButton.addEventListener("click", function() {

    if (!sessionActive) {
        alert("Start a list before adding an event.");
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

    events.push({
        id: Date.now() + Math.random(),
        description: eventTypes[index],
        timestamp: timestamp,
        voided: false
    });

    addAuditEntry(
        "Added missing event",
        eventTypes[index] + " at " + time,
        reason
    );

    renderActivityLog();

});


// VOID AN EVENT

function voidEvent(eventId) {

    const event = events.find(function(item) {
        return item.id === eventId;
    });

    if (!event) return;

    const reason = prompt(
        "Why is this event being voided?"
    );

    if (!reason || !reason.trim()) {
        alert("A reason is required.");
        return;
    }

    event.voided = true;

    addAuditEntry(
        "Voided event",
        event.description,
        reason
    );

    renderActivityLog();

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

function renderAuditLog() {

    auditLog.innerHTML = "";

    auditEntries.forEach(function(entry) {

        const listItem = document.createElement("li");

        const time = entry.timestamp.toLocaleTimeString("en-GB");

        listItem.textContent =
            time + " - " +
            entry.action + " - " +
            entry.details + " - " +
            "Reason: " + entry.reason;

        auditLog.appendChild(listItem);

    });

}


