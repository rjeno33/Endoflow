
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

    activityLog.innerHTML = "";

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
// ACTIVITY LOG
// ================================

function addActivity(description) {

    const now = new Date();

    const time = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });

    const listItem = document.createElement("li");

    listItem.textContent = time + " - " + description;

    activityLog.appendChild(listItem);

}

