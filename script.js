let workArea = document.getElementById('work-area');
let animBlock = document.getElementById('anim');
let circle = document.getElementById('circle');
let messageBox = document.getElementById('messages');
let logsContainer = document.getElementById('logs-container');
let logsTableBody = document.querySelector('#logs-table tbody');
let defaultNav = document.getElementById('default-nav');
let contentBlock5 = document.getElementById('block-5-content');

let intervalId = null;
let eventCounter = 0;
let stepSize = 1;
let x = 0;
let y = 0;
let direction = 0; 
let localLogs = [];

const CIRCLE_RADIUS = 15;
const ANIM_SPEED = 20;

document.getElementById('btn-play').addEventListener('click', openWorkArea);
document.getElementById('btn-close').addEventListener('click', closeWorkArea);
document.getElementById('btn-start').addEventListener('click', startAnimation);
document.getElementById('btn-stop').addEventListener('click', stopAnimation);
document.getElementById('btn-reload').addEventListener('click', reloadAnimation);

function openWorkArea() {
    contentBlock5.style.display = 'none';
    workArea.style.display = 'flex';
    
    fetch('server.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ action: 'clear_logs' })
    });
    localStorage.removeItem('anim_logs');
    localLogs = [];
    eventCounter = 0;
    logsContainer.style.display = 'none';
    defaultNav.style.display = 'block';

    resetCircle();
    updateButtons('start');
    logEvent("Button PLAY clicked - Session started");
}

function closeWorkArea() {
    stopAnimation();
    workArea.style.display = 'none';
    contentBlock5.style.display = 'block';
    logEvent("Button CLOSE clicked");
    showReport();
}

function updateButtons(state) {
    document.getElementById('btn-start').style.display = 'none';
    document.getElementById('btn-stop').style.display = 'none';
    document.getElementById('btn-reload').style.display = 'none';

    if (state === 'start') document.getElementById('btn-start').style.display = 'inline-block';
    if (state === 'stop') document.getElementById('btn-stop').style.display = 'inline-block';
    if (state === 'reload') document.getElementById('btn-reload').style.display = 'inline-block';
}

function resetCircle() {
    let animRect = animBlock.getBoundingClientRect();
    x = (animRect.width / 2) - CIRCLE_RADIUS;
    y = (animRect.height / 2) - CIRCLE_RADIUS;
    
    circle.style.left = x + 'px';
    circle.style.top = y + 'px';
    circle.style.display = 'block';

    stepSize = 1;
    direction = 0;
}

function logEvent(msg) {
    eventCounter++;
    let now = new Date();
    let timeString = now.toISOString();

    messageBox.innerText = `Event #${eventCounter}: ${msg}`;

    fetch('server.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            action: 'save_immediate',
            id: eventCounter,
            event: msg,
            client_time: timeString
        })
    }).catch(err => console.error("Server Log Error:", err));

    let localRecord = {
        id: eventCounter,
        event: msg,
        local_save_time: timeString
    };
    localLogs.push(localRecord);
    localStorage.setItem('anim_logs', JSON.stringify(localLogs));
}

function startAnimation() {
    logEvent("Button START clicked");
    updateButtons('stop');
    intervalId = setInterval(moveCircle, ANIM_SPEED);
}

function stopAnimation() {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        logEvent("Button STOP clicked");
        updateButtons('start');
    }
}

function reloadAnimation() {
    logEvent("Button RELOAD clicked");
    resetCircle();
    updateButtons('start');
}

function moveCircle() {
    let animW = animBlock.clientWidth;
    let animH = animBlock.clientHeight;

    let dx = 0;
    let dy = 0;

    if (direction === 0) dx = -stepSize;
    else if (direction === 1) dy = stepSize;
    else if (direction === 2) dx = stepSize;
    else if (direction === 3) dy = -stepSize;

    x += dx;
    y += dy;
    
    stepSize += 1;
    direction++;
    if (direction > 3) direction = 0;

    circle.style.left = x + 'px';
    circle.style.top = y + 'px';

    logEvent(`Move stepSize=${stepSize} Dir=${direction}`);

    let circleD = CIRCLE_RADIUS * 2;
    let touched = false;
    
    if (x <= 0 || x + circleD >= animW || y <= 0 || y + circleD >= animH) {
        touched = true;
    }

    if (x + circleD < 0 || x > animW || y + circleD < 0 || y > animH) {
        clearInterval(intervalId);
        intervalId = null;
        logEvent("OUT OF BOUNDS - Animation Stopped");
        updateButtons('reload');
        return;
    }

    if (touched && document.getElementById('btn-stop').style.display !== 'none') {
        logEvent("Wall Touched");
        updateButtons('reload');
    }
}

async function showReport() {
    defaultNav.style.display = 'none';
    logsContainer.style.display = 'block';
    logsTableBody.innerHTML = '<tr><td colspan="4">Loading server logs...</td></tr>';

    let serverData = [];
    try {
        let resp = await fetch('server.php');
        if (resp.ok) {
             serverData = await resp.json();
        } else {
             logsTableBody.innerHTML = '<tr><td colspan="4" style="color:red;">Error loading server logs. Check PHP.</td></tr>';
             return;
        }
    } catch (e) { 
        logsTableBody.innerHTML = '<tr><td colspan="4" style="color:red;">Connection Error to server.php.</td></tr>';
        return;
    }

    let localData = JSON.parse(localStorage.getItem('anim_logs')) || [];

    let html = '';
    let maxLen = Math.max(serverData.length, localData.length);

    for (let i = 0; i < maxLen; i++) {
        let sItem = serverData[i] || {};
        let lItem = localData[i] || {};
        
        html += `<tr>
            <td>${sItem.id || lItem.id || '—'}</td>
            <td>${sItem.event || lItem.event || '—'}</td>
            <td>${sItem.server_time || '—'}</td>
            <td>${lItem.local_save_time || '—'}</td>
        </tr>`;
    }
    logsTableBody.innerHTML = html;
}