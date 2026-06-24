let processCount = 0;
let currentAlgorithm = null;

// Initialize with default processes
function initializeDefaultProcesses() {
    let tbody = document.getElementById("tableBody");
    tbody.innerHTML = '';
    
    let defaultProcesses = [
        { pid: "P1", arrival: 0, burst: 10, priority: 2 },
        { pid: "P2", arrival: 1, burst: 5, priority: 1 },
        { pid: "P3", arrival: 2, burst: 8, priority: 3 }
    ];
    
    processCount = defaultProcesses.length;
    
    for (let i = 0; i < defaultProcesses.length; i++) {
        let p = defaultProcesses[i];
        let row = tbody.insertRow();
        row.innerHTML = `
            <td><span id="pid${i}">${p.pid}</span></td>
            <td><input type="number" id="arr${i}" value="${p.arrival}" style="width:70px"></td>
            <td><input type="number" id="bur${i}" value="${p.burst}" style="width:70px"></td>
            <td><input type="number" id="pri${i}" value="${p.priority}" style="width:70px"></td>
            <td><button onclick="removeRow(${i})" style="background:#ff4757; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">Delete</button></td>
        `;
    }
}

function getProcesses() {
    let processes = [];
    for (let i = 0; i < processCount; i++) {
        let pid = document.getElementById(`pid${i}`)?.innerText || `P${i+1}`;
        let arrival = parseInt(document.getElementById(`arr${i}`)?.value) || 0;
        let burst = parseInt(document.getElementById(`bur${i}`)?.value) || 1;
        let priority = parseInt(document.getElementById(`pri${i}`)?.value) || 1;
        processes.push({ pid, arrival, burst, priority });
    }
    return processes;
}

function addRow() {
    let newId = processCount + 1;
    let tbody = document.getElementById("tableBody");
    let row = tbody.insertRow();
    row.innerHTML = `
        <td><span id="pid${processCount}">P${newId}</span></td>
        <td><input type="number" id="arr${processCount}" value="0" style="width:70px"></td>
        <td><input type="number" id="bur${processCount}" value="5" style="width:70px"></td>
        <td><input type="number" id="pri${processCount}" value="1" style="width:70px"></td>
        <td><button onclick="removeRow(${processCount})" style="background:#ff4757; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">Delete</button></td>
    `;
    processCount++;
}

function removeRow(index) {
    if (processCount > 1) {
        let row = document.getElementById(`arr${index}`)?.parentElement?.parentElement;
        if (row) row.remove();
        processCount--;
        // Re-index remaining rows
        for (let i = 0; i < processCount; i++) {
            let pidSpan = document.getElementById(`pid${i}`);
            if (pidSpan && pidSpan.innerText !== `P${i+1}`) {
                pidSpan.innerText = `P${i+1}`;
            }
        }
    } else {
        alert("At least one process required!");
    }
}

// Reset to default example processes
function resetToExample() {
    initializeDefaultProcesses();
    document.getElementById('gantt').style.display = 'none';
    document.getElementById('results').style.display = 'none';
    document.getElementById('status').style.display = 'none';
    document.getElementById('gantt').innerHTML = '';
    document.getElementById('results').innerHTML = '';
}

// Save processes to file for C++ backend
async function saveProcessesToFile() {
    let processes = getProcesses();
    let content = "";
    for (let p of processes) {
        content += `${p.pid},${p.pid},${p.arrival},${p.burst},${p.priority}\n`;
    }
    
    // Create file using Blob and download
    const blob = new Blob([content], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'processes.txt';
    link.click();
    
    return true;
}

// Send command to C++ backend
async function sendCommand(command) {
    const blob = new Blob([command], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'command.txt';
    link.click();
    
    return true;
}

// Check if C++ backend completed
async function waitForCompletion() {
    return new Promise((resolve) => {
        // Simulate completion (since file system access is limited in browser)
        setTimeout(() => {
            resolve(true);
        }, 500);
    });
}

// Colors for Gantt Chart
const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];

// ============================================
// CPU UTILIZATION CALCULATION
// ============================================
function calculateCPUUtilization(timeline) {
    let totalTime = 0;
    let busyTime = 0;
    
    for (let seg of timeline) {
        totalTime += (seg.end - seg.start);
        if (seg.pid !== "IDLE") {
            busyTime += (seg.end - seg.start);
        }
    }
    
    if (totalTime === 0) return 0;
    return (busyTime / totalTime) * 100;
}

// ============================================
// DRAW GANTT CHART
// ============================================
function drawGantt(timeline) {
    document.getElementById('gantt').style.display = 'block';
    const container = document.getElementById('gantt');
    
    let html = '<h3 style="margin-bottom:15px;">📊 Gantt Chart - CPU Execution Timeline</h3>';
    html += '<div style="display:flex; flex-wrap:wrap; align-items:center;">';
    
    for (let i = 0; i < timeline.length; i++) {
        const seg = timeline[i];
        let color, displayText;
        
        if (seg.pid === "IDLE") {
            color = "#A0A0A0";
            displayText = "💤 IDLE";
        } else {
            color = colors[parseInt(seg.pid.substring(1)) % colors.length];
            displayText = seg.pid;
        }
        
        const width = Math.max(60, (seg.end - seg.start) * 25);
        html += `
            <div style="display:inline-flex; flex-direction:column; align-items:center; justify-content:center;
                        height:65px; width:${width}px; background:${color}; margin:2px; border-radius:8px;
                        color:white; font-weight:bold; box-shadow:0 2px 5px rgba(0,0,0,0.2);">
                <div style="font-size:12px;">${displayText}</div>
                <div style="font-size:10px;">${seg.end - seg.start}ms</div>
                <div style="font-size:8px; margin-top:3px;">${seg.start}→${seg.end}</div>
            </div>
        `;
    }
    html += '</div><div style="margin-top:15px; font-family:monospace; font-size:12px;">';
    
    let currentTime = 0;
    for (let i = 0; i < timeline.length; i++) {
        const width = Math.max(60, (timeline[i].end - timeline[i].start) * 25);
        html += `<span style="display:inline-block; width:${width}px; text-align:center;">${currentTime}</span>`;
        currentTime = timeline[i].end;
    }
    html += `<span style="display:inline-block; width:60px; text-align:center; font-weight:bold;">${currentTime}</span>`;
    html += '</div>';
    
    container.innerHTML = html;
}

// ============================================
// DISPLAY RESULTS
// ============================================
function displayResults(procs, avgWait, avgTAT, cpuUtil, algoName) {
    document.getElementById('results').style.display = 'block';
    const container = document.getElementById('results');
    
    let html = `<h3 style="margin-bottom:15px;">📈 Results - ${algoName}</h3>`;
    html += `<table border="1" style="width:100%; border-collapse:collapse;">
                <thead>
                    <tr style="background:#667eea; color:white;">
                        <th style="padding:12px;">PID</th>
                        <th>Arrival Time</th>
                        <th>Burst Time</th>
                        <th>Priority</th>
                        <th>Waiting Time</th>
                        <th>Turnaround Time</th>
                    </tr>
                </thead>
                <tbody>`;
    
    for (let p of procs) {
        html += `<tr style="text-align:center; border-bottom:1px solid #ddd;">
                    <td style="padding:10px;"><b>${p.pid}</b></td>
                    <td style="padding:10px;">${p.arrival}</td>
                    <td style="padding:10px;">${p.burst}</td>
                    <td style="padding:10px;">${p.priority}</td>
                    <td style="padding:10px; color:#11998e; font-weight:bold;">${p.waiting}</td>
                    <td style="padding:10px; color:#667eea; font-weight:bold;">${p.turnaround}</td>
                 </td>`;
    }
    
    html += `</tbody></table>
            <div style="display:flex; gap:20px; margin-top:25px; flex-wrap:wrap;">
                <div style="background:linear-gradient(135deg,#11998e,#38ef7d); padding:18px; border-radius:12px; flex:1; text-align:center; color:white;">
                    <h4 style="margin-bottom:8px;">⏱️ Average Waiting Time</h4>
                    <div style="font-size:1.8rem; font-weight:bold;">${avgWait.toFixed(2)} ms</div>
                </div>
                <div style="background:linear-gradient(135deg,#667eea,#764ba2); padding:18px; border-radius:12px; flex:1; text-align:center; color:white;">
                    <h4 style="margin-bottom:8px;">🔄 Average Turnaround Time</h4>
                    <div style="font-size:1.8rem; font-weight:bold;">${avgTAT.toFixed(2)} ms</div>
                </div>
                <div style="background:linear-gradient(135deg,#f093fb,#f5576c); padding:18px; border-radius:12px; flex:1; text-align:center; color:white;">
                    <h4 style="margin-bottom:8px;">💾 CPU Utilization</h4>
                    <div style="font-size:1.8rem; font-weight:bold;">${cpuUtil.toFixed(2)}%</div>
                </div>
            </div>`;
    
    container.innerHTML = html;
}

// ============================================
// FCFS ALGORITHM (JavaScript Implementation)
// ============================================
function runFCFS() {
    let processes = getProcesses();
    if (processes.length === 0) { alert("Please add at least one process first!"); return; }
    
    let procs = JSON.parse(JSON.stringify(processes));
    procs.sort((a, b) => a.arrival - b.arrival);
    
    let currentTime = 0;
    let timeline = [];
    
    for (let p of procs) {
        if (currentTime < p.arrival) {
            timeline.push({ pid: "IDLE", start: currentTime, end: p.arrival });
            currentTime = p.arrival;
        }
        p.start = currentTime;
        p.waiting = currentTime - p.arrival;
        currentTime += p.burst;
        p.finish = currentTime;
        p.turnaround = p.finish - p.arrival;
        timeline.push({ pid: p.pid, start: p.start, end: p.finish });
    }
    
    const avgWait = procs.reduce((sum, p) => sum + p.waiting, 0) / procs.length;
    const avgTAT = procs.reduce((sum, p) => sum + p.turnaround, 0) / procs.length;
    const cpuUtil = calculateCPUUtilization(timeline);
    
    drawGantt(timeline);
    displayResults(procs, avgWait, avgTAT, cpuUtil, "FCFS (First Come First Serve)");
}

// ============================================
// SJF ALGORITHM (JavaScript Implementation)
// ============================================
function runSJF() {
    let processes = getProcesses();
    if (processes.length === 0) { alert("Please add at least one process first!"); return; }
    
    let procs = JSON.parse(JSON.stringify(processes));
    let completed = new Array(procs.length).fill(false);
    let currentTime = 0;
    let completedCount = 0;
    let timeline = [];
    
    while (completedCount < procs.length) {
        let shortest = -1;
        let minBurst = Infinity;
        
        for (let i = 0; i < procs.length; i++) {
            if (!completed[i] && procs[i].arrival <= currentTime && procs[i].burst < minBurst) {
                minBurst = procs[i].burst;
                shortest = i;
            }
        }
        
        if (shortest === -1) {
            let nextArrival = Infinity;
            for (let i = 0; i < procs.length; i++) {
                if (!completed[i] && procs[i].arrival < nextArrival) {
                    nextArrival = procs[i].arrival;
                }
            }
            if (nextArrival !== Infinity && currentTime < nextArrival) {
                timeline.push({ pid: "IDLE", start: currentTime, end: nextArrival });
                currentTime = nextArrival;
            }
            continue;
        }
        
        procs[shortest].start = currentTime;
        procs[shortest].waiting = currentTime - procs[shortest].arrival;
        currentTime += procs[shortest].burst;
        procs[shortest].finish = currentTime;
        procs[shortest].turnaround = procs[shortest].finish - procs[shortest].arrival;
        timeline.push({ pid: procs[shortest].pid, start: procs[shortest].start, end: procs[shortest].finish });
        completed[shortest] = true;
        completedCount++;
    }
    
    const avgWait = procs.reduce((sum, p) => sum + p.waiting, 0) / procs.length;
    const avgTAT = procs.reduce((sum, p) => sum + p.turnaround, 0) / procs.length;
    const cpuUtil = calculateCPUUtilization(timeline);
    
    drawGantt(timeline);
    displayResults(procs, avgWait, avgTAT, cpuUtil, "SJF (Shortest Job First)");
}

// ============================================
// PRIORITY ALGORITHM (JavaScript Implementation)
// ============================================
function runPriority() {
    let processes = getProcesses();
    if (processes.length === 0) { alert("Please add at least one process first!"); return; }
    
    let procs = JSON.parse(JSON.stringify(processes));
    let completed = new Array(procs.length).fill(false);
    let currentTime = 0;
    let completedCount = 0;
    let timeline = [];
    
    while (completedCount < procs.length) {
        let highest = -1;
        let minPriority = Infinity;
        
        for (let i = 0; i < procs.length; i++) {
            if (!completed[i] && procs[i].arrival <= currentTime && procs[i].priority < minPriority) {
                minPriority = procs[i].priority;
                highest = i;
            }
        }
        
        if (highest === -1) {
            let nextArrival = Infinity;
            for (let i = 0; i < procs.length; i++) {
                if (!completed[i] && procs[i].arrival < nextArrival) {
                    nextArrival = procs[i].arrival;
                }
            }
            if (nextArrival !== Infinity && currentTime < nextArrival) {
                timeline.push({ pid: "IDLE", start: currentTime, end: nextArrival });
                currentTime = nextArrival;
            }
            continue;
        }
        
        procs[highest].start = currentTime;
        procs[highest].waiting = currentTime - procs[highest].arrival;
        currentTime += procs[highest].burst;
        procs[highest].finish = currentTime;
        procs[highest].turnaround = procs[highest].finish - procs[highest].arrival;
        timeline.push({ pid: procs[highest].pid, start: procs[highest].start, end: procs[highest].finish });
        completed[highest] = true;
        completedCount++;
    }
    
    const avgWait = procs.reduce((sum, p) => sum + p.waiting, 0) / procs.length;
    const avgTAT = procs.reduce((sum, p) => sum + p.turnaround, 0) / procs.length;
    const cpuUtil = calculateCPUUtilization(timeline);
    
    drawGantt(timeline);
    displayResults(procs, avgWait, avgTAT, cpuUtil, "Priority Scheduling (Lower Number = Higher Priority)");
}

// ============================================
// ROUND ROBIN ALGORITHM (JavaScript Implementation)
// ============================================
function runRoundRobin() {
    let processes = getProcesses();
    if (processes.length === 0) { alert("Please add at least one process first!"); return; }
    
    let quantum = parseInt(document.getElementById('quantum').value);
    if (isNaN(quantum) || quantum <= 0) { alert("Please enter a valid quantum (>0)"); return; }
    
    let procs = JSON.parse(JSON.stringify(processes));
    let remaining = procs.map(p => p.burst);
    let waitingTime = new Array(procs.length).fill(0);
    let timeline = [];
    let currentTime = 0;
    let queue = [];
    let visited = new Array(procs.length).fill(false);
    
    for (let i = 0; i < procs.length; i++) {
        if (procs[i].arrival <= currentTime && !visited[i]) {
            queue.push(i);
            visited[i] = true;
        }
    }
    
    while (queue.length > 0 || remaining.some(r => r > 0)) {
        if (queue.length === 0) {
            let nextArrival = Infinity;
            for (let i = 0; i < procs.length; i++) {
                if (remaining[i] > 0 && procs[i].arrival < nextArrival) {
                    nextArrival = procs[i].arrival;
                }
            }
            if (nextArrival !== Infinity && currentTime < nextArrival) {
                timeline.push({ pid: "IDLE", start: currentTime, end: nextArrival });
                currentTime = nextArrival;
            }
            for (let i = 0; i < procs.length; i++) {
                if (procs[i].arrival <= currentTime && !visited[i] && remaining[i] > 0) {
                    queue.push(i);
                    visited[i] = true;
                }
            }
            continue;
        }
        
        let i = queue.shift();
        let executeTime = Math.min(quantum, remaining[i]);
        
        timeline.push({ pid: procs[i].pid, start: currentTime, end: currentTime + executeTime });
        
        for (let j = 0; j < procs.length; j++) {
            if (j !== i && remaining[j] > 0 && procs[j].arrival <= currentTime) {
                waitingTime[j] += executeTime;
            }
        }
        
        currentTime += executeTime;
        remaining[i] -= executeTime;
        
        for (let j = 0; j < procs.length; j++) {
            if (procs[j].arrival <= currentTime && !visited[j] && remaining[j] > 0 && j !== i) {
                queue.push(j);
                visited[j] = true;
            }
        }
        
        if (remaining[i] > 0) {
            queue.push(i);
        }
    }
    
    for (let i = 0; i < procs.length; i++) {
        procs[i].waiting = waitingTime[i];
        procs[i].turnaround = procs[i].waiting + procs[i].burst;
    }
    
    const avgWait = waitingTime.reduce((sum, w) => sum + w, 0) / procs.length;
    const avgTAT = procs.reduce((sum, p) => sum + p.turnaround, 0) / procs.length;
    const cpuUtil = calculateCPUUtilization(timeline);
    
    drawGantt(timeline);
    displayResults(procs, avgWait, avgTAT, cpuUtil, `Round Robin (Quantum = ${quantum} ms)`);
}

// ============================================
// RUN ALL ALGORITHMS (JavaScript Implementation)
// ============================================
function runAll() {
    let processes = getProcesses();
    if (processes.length === 0) { alert("Please add at least one process first!"); return; }
    
    runFCFS();
    setTimeout(() => { runSJF(); }, 4000);
    setTimeout(() => { runPriority(); }, 8000);
    setTimeout(() => { runRoundRobin(); }, 12000);
}

// Initialize page
initializeDefaultProcesses();