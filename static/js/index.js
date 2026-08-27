function consoleWrite(text) {
    let command = document.querySelectorAll("#command");
    command = command[command.length - 1];
    command.textContent = text;
}

let shown = false;
function runCommand(command) {
    let line = document.getElementById("line");
    let terminal = document.getElementById("terminal");

    terminal.insertBefore(line.cloneNode(true), line)

    shown = true;

}

function sendMessage() {
    let message = document.getElementById("gfMsg");
    let name = document.getElementById("gfName");

    if (message.value.trim() === "" || name.value.trim() === "") {
        console.log("empty");
        return;
    }

    console.log("ok");

    message.value = "";
}