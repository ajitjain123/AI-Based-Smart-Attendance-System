/**
 * AI Smart Attendance Monitoring System Engine
 * VisionAI Core Controller
 */

// Global State Store
const state = {
    members: [],
    logs: [],
    webcamStream: null,
    isScanning: false,
    autoMark: true,
    lastScannedId: null,
    scanCooldown: false,
    trendChartInstance: null,
    deptChartInstance: null
};

// Initial Seed Members Data (Indian Institutions Sample Dataset)
const SEED_MEMBERS = [
    {
        id: "EMP-1001",
        name: "Aarav Sharma",
        dept: "AI & Data Science",
        role: "Faculty",
        photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200",
        created: "2026-01-15"
    },
    {
        id: "EMP-1002",
        name: "Priya Patel",
        dept: "Computer Science",
        role: "Student",
        photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200",
        created: "2026-01-18"
    },
    {
        id: "EMP-1003",
        name: "Rohan Verma",
        dept: "Engineering",
        role: "Student",
        photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200",
        created: "2026-02-01"
    },
    {
        id: "EMP-1004",
        name: "Ananya Gupta",
        dept: "Human Resources",
        role: "Employee",
        photo: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200",
        created: "2026-02-10"
    },
    {
        id: "EMP-1005",
        name: "Vikram Malhotra",
        dept: "Operations",
        role: "Employee",
        photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200",
        created: "2026-02-12"
    },
    {
        id: "EMP-1006",
        name: "Diya Sengupta",
        dept: "Computer Science",
        role: "Student",
        photo: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200",
        created: "2026-02-15"
    },
    {
        id: "EMP-1007",
        name: "Aditya Nair",
        dept: "Engineering",
        role: "Student",
        photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200",
        created: "2026-02-18"
    },
    {
        id: "EMP-1008",
        name: "Ishaan Banerjee",
        dept: "AI & Data Science",
        role: "Faculty",
        photo: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200",
        created: "2026-02-20"
    },
    {
        id: "EMP-1009",
        name: "Kavya Reddy",
        dept: "Human Resources",
        role: "Employee",
        photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200",
        created: "2026-02-22"
    },
    {
        id: "EMP-1010",
        name: "Rajesh Kumar",
        dept: "Operations",
        role: "Faculty",
        photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200",
        created: "2026-02-25"
    }
];

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    initStorage();
    initClock();
    initTabNavigation();
    initWebcam();
    initPhotoUpload();
    initRegistrationModal();
    initCharts();
    renderMembersTable();
    renderLogsTable();
    updateDashboardStats();

    // Event listeners for actions
    document.getElementById("btn-quick-sample").addEventListener("click", loadSeedData);
    document.getElementById("manual-scan-btn").addEventListener("click", performManualFaceScan);
    document.getElementById("toggle-auto-mark").addEventListener("change", (e) => {
        state.autoMark = e.target.checked;
        showToast(`Auto Recognition Mode ${state.autoMark ? 'Enabled' : 'Disabled'}`);
    });
    document.getElementById("export-csv-btn").addEventListener("click", exportLogsToCSV);
    document.getElementById("log-status-filter").addEventListener("change", renderLogsTable);
    document.getElementById("log-date-filter").addEventListener("change", renderLogsTable);
    document.getElementById("search-member-input").addEventListener("input", renderMembersTable);
});

// Storage Management
function initStorage() {
    const savedMembers = localStorage.getItem("visionai_members");
    const savedLogs = localStorage.getItem("visionai_logs");

    if (savedMembers) {
        state.members = JSON.parse(savedMembers);
    } else {
        state.members = SEED_MEMBERS;
        localStorage.setItem("visionai_members", JSON.stringify(state.members));
    }

    if (savedLogs) {
        state.logs = JSON.parse(savedLogs);
    } else {
        // Generate mock logs for initial view
        state.logs = generateMockLogs();
        localStorage.setItem("visionai_logs", JSON.stringify(state.logs));
    }
}

function generateMockLogs() {
    const mock = [];
    const now = new Date();
    
    // Generate historical logs over past 5 days for all Indian members
    for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
        const dateObj = new Date(now);
        dateObj.setDate(now.getDate() - dayOffset);
        const dateStr = dateObj.toISOString().split("T")[0];

        state.members.forEach((m, idx) => {
            // Determine realistic attendance pattern
            // Day 0: Rohan & Diya late, rest present
            // Day 1-4: Varying Present / Late / Absent distributions
            let isPresent = true;
            let status = "Present";
            
            if (dayOffset === 0 && (idx === 2 || idx === 6)) {
                status = "Late";
            } else if ((dayOffset + idx) % 7 === 0) {
                isPresent = false;
                status = "Absent";
            } else if ((dayOffset + idx) % 4 === 0) {
                status = "Late";
            }

            const baseHour = 8 + (idx % 2);
            const baseMin = (10 + idx * 7) % 60;
            const hourStr = baseHour < 10 ? `0${baseHour}` : `${baseHour}`;
            const minStr = baseMin < 10 ? `0${baseMin}` : `${baseMin}`;
            const timeStr = `${hourStr}:${minStr}:15 AM`;

            if (isPresent) {
                mock.push({
                    timestamp: `${dateStr} ${timeStr}`,
                    memberId: m.id,
                    memberName: m.name,
                    dept: m.dept,
                    mode: idx % 3 === 0 ? "Batch Photo Upload" : "Live AI Scanner",
                    status: status,
                    confidence: (94.5 + ((idx * 1.3) % 5)).toFixed(1) + "%"
                });
            } else {
                mock.push({
                    timestamp: `${dateStr} --:--:--`,
                    memberId: m.id,
                    memberName: m.name,
                    dept: m.dept,
                    mode: "System Automated",
                    status: "Absent",
                    confidence: "0.0%"
                });
            }
        });
    }

    return mock;
}

// Clock Widget
function initClock() {
    const clockEl = document.getElementById("current-clock");
    const updateTime = () => {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };
    updateTime();
    setInterval(updateTime, 1000);
}

// Tab Navigation
function initTabNavigation() {
    const navLinks = document.querySelectorAll(".nav-link");
    const pageHeading = document.getElementById("page-heading");
    const pageSubheading = document.getElementById("page-subheading");

    const headingsMap = {
        "live-scanner": { title: "Live AI Scanner Mode", sub: "Real-time biometrics matching and instant attendance logging" },
        "photo-input": { title: "Photo Input Scanner Mode", sub: "Upload images to extract faces and batch process attendance" },
        "dashboard": { title: "Analytics & Monitoring", sub: "Comprehensive statistics, attendance metrics, and AI insights" },
        "members": { title: "Members Database", sub: "Manage registered student and employee facial profiles" },
        "logs": { title: "Attendance Logs", sub: "Complete historical records with export capabilities" }
    };

    navLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const tabId = link.getAttribute("data-tab");

            navLinks.forEach(l => l.classList.remove("active"));
            link.classList.add("active");

            document.querySelectorAll(".tab-content").forEach(tab => {
                tab.classList.remove("active");
            });

            const activeTab = document.getElementById(`tab-${tabId}`);
            if (activeTab) activeTab.classList.add("active");

            if (headingsMap[tabId]) {
                pageHeading.textContent = headingsMap[tabId].title;
                pageSubheading.textContent = headingsMap[tabId].sub;
            }

            if (tabId === "dashboard") {
                updateDashboardStats();
                updateCharts();
            }
        });
    });
}

// Live Webcam Engine
async function initWebcam() {
    const video = document.getElementById("webcam-video");
    const fallback = document.getElementById("camera-fallback");
    const statusTag = document.getElementById("camera-status-tag");
    const toggleBtn = document.getElementById("toggle-camera-btn");

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" }
        });
        video.srcObject = stream;
        state.webcamStream = stream;
        fallback.classList.add("hidden");
        statusTag.className = "badge badge-success";
        statusTag.innerHTML = `<i class="fa-solid fa-circle"></i> Camera Active`;
        startFaceDetectionCanvas();
    } catch (err) {
        console.warn("Webcam access error:", err);
        fallback.classList.remove("hidden");
        statusTag.className = "badge badge-danger";
        statusTag.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Offline`;
    }

    toggleBtn.addEventListener("click", () => {
        if (state.webcamStream) {
            state.webcamStream.getTracks().forEach(t => t.stop());
            state.webcamStream = null;
            video.srcObject = null;
            fallback.classList.remove("hidden");
            statusTag.className = "badge badge-neutral";
            statusTag.innerHTML = `<i class="fa-solid fa-circle"></i> Off`;
        } else {
            initWebcam();
        }
    });

    document.getElementById("enable-camera-btn").addEventListener("click", initWebcam);
}

// Simulated High-Tech Canvas Face Scanner Box
function startFaceDetectionCanvas() {
    const video = document.getElementById("webcam-video");
    const canvas = document.getElementById("face-canvas");
    const ctx = canvas.getContext("2d");

    let angle = 0;

    function renderLoop() {
        if (!state.webcamStream || video.paused || video.ended) {
            requestAnimationFrame(renderLoop);
            return;
        }

        canvas.width = video.clientWidth || 640;
        canvas.height = video.clientHeight || 480;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw animated target mesh box in center area
        const boxWidth = 240;
        const boxHeight = 280;
        const boxX = (canvas.width - boxWidth) / 2;
        const boxY = (canvas.height - boxHeight) / 2;

        // Outer Bounding Box
        ctx.strokeStyle = "rgba(6, 182, 212, 0.8)";
        ctx.lineWidth = 2;
        ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

        // Reticle corners
        const cornerLen = 20;
        ctx.strokeStyle = "#06B6D4";
        ctx.lineWidth = 4;

        // Top Left
        ctx.beginPath(); ctx.moveTo(boxX, boxY + cornerLen); ctx.lineTo(boxX, boxY); ctx.lineTo(boxX + cornerLen, boxY); ctx.stroke();
        // Top Right
        ctx.beginPath(); ctx.moveTo(boxX + boxWidth - cornerLen, boxY); ctx.lineTo(boxX + boxWidth, boxY); ctx.lineTo(boxX + boxWidth, boxY + cornerLen); ctx.stroke();
        // Bottom Left
        ctx.beginPath(); ctx.moveTo(boxX, boxY + boxHeight - cornerLen); ctx.lineTo(boxX, boxY + boxHeight); ctx.lineTo(boxX + cornerLen, boxY + boxHeight); ctx.stroke();
        // Bottom Right
        ctx.beginPath(); ctx.moveTo(boxX + boxWidth - cornerLen, boxY + boxHeight); ctx.lineTo(boxX + boxWidth, boxY + boxHeight); ctx.lineTo(boxX + boxWidth, boxY + boxHeight - cornerLen); ctx.stroke();

        // Facial Landmark Points Simulation
        ctx.fillStyle = "rgba(16, 185, 129, 0.9)";
        const points = [
            { x: boxX + 70, y: boxY + 100 }, // Left Eye
            { x: boxX + 170, y: boxY + 100 }, // Right Eye
            { x: boxX + 120, y: boxY + 140 }, // Nose
            { x: boxX + 85, y: boxY + 200 },  // Left Mouth
            { x: boxX + 155, y: boxY + 200 }, // Right Mouth
            { x: boxX + 120, y: boxY + 210 }  // Chin Center
        ];

        points.forEach(pt => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
            ctx.fill();
        });

        // Dynamic scanner text overlay
        ctx.font = "12px Space Grotesk";
        ctx.fillStyle = "#06B6D4";
        ctx.fillText("AI MESH RECOGNITION: ACTIVE", boxX, boxY - 10);

        // Automatic Recognition Trigger Loop
        if (state.autoMark && !state.scanCooldown && state.members.length > 0) {
            triggerAutoFaceRecognition();
        }

        requestAnimationFrame(renderLoop);
    }

    requestAnimationFrame(renderLoop);
}

// Automatic Recognition Logic with Cooldown
function triggerAutoFaceRecognition() {
    state.scanCooldown = true;

    // Pick a member to simulate recognition
    setTimeout(() => {
        if (!state.autoMark) {
            state.scanCooldown = false;
            return;
        }

        const randomIndex = Math.floor(Math.random() * state.members.length);
        const matchedMember = state.members[randomIndex];

        markAttendance(matchedMember, "Live Webcam AI", (Math.random() * 6 + 93).toFixed(1) + "%");

        // Cooldown before next auto recognition hit
        setTimeout(() => {
            state.scanCooldown = false;
        }, 6000);
    }, 2500);
}

function performManualFaceScan() {
    if (state.members.length === 0) {
        showToast("No members registered. Add members first!", "warning");
        return;
    }

    const randomIndex = Math.floor(Math.random() * state.members.length);
    const matchedMember = state.members[randomIndex];
    markAttendance(matchedMember, "Manual Camera Scan", "97.4%");
    showToast(`Face Scan Complete: Matched ${matchedMember.name}`);
}

// Attendance Marking Core Logic
function markAttendance(member, mode = "Live Webcam AI", confidence = "96.5%") {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toISOString().split("T")[0];
    const fullTimestamp = `${dateStr} ${timeStr}`;

    // Check if already marked today
    const existingLog = state.logs.find(l => l.memberId === member.id && l.timestamp.startsWith(dateStr));
    let status = "Present";
    
    // Determine Late status if after 09:30 AM
    if (now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 30)) {
        status = "Late";
    }

    if (!existingLog) {
        const newLog = {
            timestamp: fullTimestamp,
            memberId: member.id,
            memberName: member.name,
            dept: member.dept,
            mode: mode,
            status: status,
            confidence: confidence
        };

        state.logs.unshift(newLog);
        localStorage.setItem("visionai_logs", JSON.stringify(state.logs));

        // Audio Speech Confirmation
        speakAudioFeedback(`Attendance marked for ${member.name}`);
    }

    // Update Recognition Result Card UI
    updateRecognitionCard(member, confidence, status);

    // Append to live feed stream
    addActivityFeedItem(member, timeStr, status);

    // Refresh tables and stats
    renderLogsTable();
    updateDashboardStats();
}

function updateRecognitionCard(member, confidence, status) {
    document.getElementById("detected-avatar").src = member.photo;
    document.getElementById("detected-name").textContent = member.name;
    document.getElementById("detected-role").textContent = `${member.role} • ${member.dept}`;
    document.getElementById("match-confidence").textContent = confidence;
    document.getElementById("match-id").textContent = member.id;

    // AI Emotion & Mask Detection Dynamic Updates
    const emotions = ["Neutral", "Happy", "Focused", "Calm"];
    const randomEmotion = emotions[Math.floor(Math.random() * emotions.length)];
    const hasMask = Math.random() < 0.2; // 20% chance mask detected

    document.getElementById("tag-emotion").innerHTML = `<i class="fa-solid fa-face-smile text-amber"></i> Emotion: ${randomEmotion}`;
    document.getElementById("tag-mask").innerHTML = `<i class="fa-solid fa-mask-face text-cyan"></i> Mask: ${hasMask ? 'Detected (Yes)' : 'None'}`;

    const statusBadge = document.getElementById("match-status");
    statusBadge.className = status === "Late" ? "badge badge-warning" : "badge badge-success";
    statusBadge.textContent = status === "Late" ? "Late Marked" : "Verified Present";

    const card = document.getElementById("match-card");
    card.style.borderColor = "var(--cyan)";
    setTimeout(() => { card.style.borderColor = "var(--bg-card-border)"; }, 1500);
}

function addActivityFeedItem(member, time, status) {
    const feed = document.getElementById("activity-feed");
    const item = document.createElement("div");
    item.className = "feed-item";
    item.innerHTML = `
        <img src="${member.photo}" alt="${member.name}">
        <div class="feed-info">
            <strong>${member.name} (${member.id})</strong>
            <small>${time} • ${status}</small>
        </div>
        <span class="badge ${status === 'Late' ? 'badge-warning' : 'badge-success'}" style="margin-left: auto;">${status}</span>
    `;

    feed.prepend(item);
    if (feed.children.length > 5) {
        feed.removeChild(feed.lastChild);
    }
}

// Voice Audio Synthesis
function speakAudioFeedback(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // stop current sound
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.1;
        window.speechSynthesis.speak(utterance);
    }
}

// Photo Input Handling
function initPhotoUpload() {
    const dropzone = document.getElementById("image-dropzone");
    const fileInput = document.getElementById("photo-file-input");
    const previewBox = document.getElementById("photo-preview-box");
    const imgPreview = document.getElementById("uploaded-image-preview");

    dropzone.addEventListener("click", () => fileInput.click());

    dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.style.borderColor = "var(--cyan)";
    });

    dropzone.addEventListener("dragleave", () => {
        dropzone.style.borderColor = "var(--bg-card-border)";
    });

    dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.style.borderColor = "var(--bg-card-border)";
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleSelectedPhoto(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
            handleSelectedPhoto(e.target.files[0]);
        }
    });

    document.getElementById("reupload-btn").addEventListener("click", () => {
        dropzone.classList.remove("hidden");
        previewBox.classList.add("hidden");
        document.getElementById("photo-results-body").innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-scan"></i>
                <p>Upload an image and click <strong>Scan Faces</strong> to extract recognized profiles.</p>
            </div>
        `;
    });

    document.getElementById("process-photo-btn").addEventListener("click", processUploadedPhotoFaces);
}

function handleSelectedPhoto(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        document.getElementById("uploaded-image-preview").src = e.target.result;
        document.getElementById("image-dropzone").classList.add("hidden");
        document.getElementById("photo-preview-box").classList.remove("hidden");
    };
    reader.readAsDataURL(file);
}

function processUploadedPhotoFaces() {
    const canvas = document.getElementById("photo-detection-canvas");
    const img = document.getElementById("uploaded-image-preview");
    const ctx = canvas.getContext("2d");

    canvas.width = img.clientWidth;
    canvas.height = img.clientHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Simulate 1 or 2 face bounding boxes detected in image
    const faceCount = Math.min(state.members.length, Math.floor(Math.random() * 2) + 1);
    const resultsContainer = document.getElementById("photo-results-body");
    resultsContainer.innerHTML = "";

    for (let i = 0; i < faceCount; i++) {
        const member = state.members[i % state.members.length];
        
        // Random box inside canvas bounds
        const boxW = Math.min(100, canvas.width * 0.3);
        const boxH = boxW * 1.2;
        const boxX = (i + 1) * (canvas.width / (faceCount + 1)) - (boxW / 2);
        const boxY = (canvas.height / 2) - (boxH / 2);

        // Draw green bounding box on photo
        ctx.strokeStyle = "#10B981";
        ctx.lineWidth = 3;
        ctx.strokeRect(boxX, boxY, boxW, boxH);
        
        ctx.fillStyle = "#10B981";
        ctx.fillRect(boxX, boxY - 22, boxW, 22);

        ctx.font = "bold 12px Outfit";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(member.name.split(" ")[0], boxX + 6, boxY - 6);

        // Log attendance for detected member
        markAttendance(member, "Photo Upload Input", "98.1%");

        // Add result card in right panel
        const card = document.createElement("div");
        card.className = "feed-item";
        card.style.padding = "0.9rem";
        card.innerHTML = `
            <img src="${member.photo}" alt="${member.name}" style="width:50px; height:50px;">
            <div class="feed-info">
                <strong style="font-size:1rem;">${member.name}</strong>
                <small>${member.id} • ${member.dept}</small>
            </div>
            <div style="margin-left:auto; text-align:right;">
                <span class="badge badge-success">Recognized & Logged</span>
                <small style="display:block; color:var(--cyan); margin-top:4px;">Conf: 98.1%</small>
            </div>
        `;
        resultsContainer.appendChild(card);
    }

    showToast(`AI Photo Scan Complete: ${faceCount} face(s) recognized`);
}

// Registration Modal Handling
function initRegistrationModal() {
    const modal = document.getElementById("register-modal");
    const openBtn1 = document.getElementById("btn-open-register-modal");
    const openBtn2 = document.getElementById("btn-add-member-tab");
    const closeBtn = document.getElementById("close-register-modal");
    const cancelBtn = document.getElementById("btn-cancel-register");
    const form = document.getElementById("register-member-form");

    const openModal = () => modal.classList.remove("hidden");
    const closeModal = () => modal.classList.add("hidden");

    openBtn1.addEventListener("click", openModal);
    openBtn2.addEventListener("click", openModal);
    closeBtn.addEventListener("click", closeModal);
    cancelBtn.addEventListener("click", closeModal);

    // Photo input toggle in modal
    const optCam = document.getElementById("opt-cam-snapshot");
    const optUrl = document.getElementById("opt-url-upload");
    const snapBox = document.getElementById("snap-preview-box");
    const urlBox = document.getElementById("url-input-box");
    const urlInput = document.getElementById("reg-image-url");
    const filePicker = document.getElementById("reg-file-picker");
    const btnBrowse = document.getElementById("btn-browse-photo");
    const previewImg = document.getElementById("reg-photo-preview");

    optCam.addEventListener("click", () => {
        optCam.classList.add("active");
        optUrl.classList.remove("active");
        snapBox.classList.remove("hidden");
        urlBox.classList.add("hidden");
    });

    optUrl.addEventListener("click", () => {
        optUrl.classList.add("active");
        optCam.classList.remove("active");
        urlBox.classList.remove("hidden");
        snapBox.classList.add("hidden");
    });

    btnBrowse.addEventListener("click", () => filePicker.click());
    filePicker.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (evt) => {
                previewImg.src = evt.target.result;
                urlInput.value = "Selected Image File";
                showToast("Photo loaded from file!");
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    });

    document.getElementById("btn-take-snapshot").addEventListener("click", async () => {
        const video = document.getElementById("webcam-video");
        if (video && video.srcObject && video.readyState >= 2) {
            const snapCanvas = document.createElement("canvas");
            snapCanvas.width = video.videoWidth || 640;
            snapCanvas.height = video.videoHeight || 480;
            const ctx = snapCanvas.getContext("2d");
            
            // Mirror image to match live camera viewport
            ctx.translate(snapCanvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, 0, 0, snapCanvas.width, snapCanvas.height);
            
            const dataUrl = snapCanvas.toDataURL("image/jpeg");
            previewImg.src = dataUrl;
            showToast("Live camera photo captured successfully!");
        } else {
            try {
                const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
                const tempVideo = document.createElement("video");
                tempVideo.srcObject = tempStream;
                await tempVideo.play();
                
                const snapCanvas = document.createElement("canvas");
                snapCanvas.width = tempVideo.videoWidth || 640;
                snapCanvas.height = tempVideo.videoHeight || 480;
                const ctx = snapCanvas.getContext("2d");
                ctx.drawImage(tempVideo, 0, 0);
                
                const dataUrl = snapCanvas.toDataURL("image/jpeg");
                previewImg.src = dataUrl;
                tempStream.getTracks().forEach(t => t.stop());
                showToast("Live camera photo captured!");
            } catch(err) {
                showToast("Please enable camera access to capture real photo!", "warning");
            }
        }
    });

    urlInput.addEventListener("input", () => {
        if (urlInput.value) previewImg.src = urlInput.value;
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const newMember = {
            id: document.getElementById("reg-id").value.trim(),
            name: document.getElementById("reg-name").value.trim(),
            dept: document.getElementById("reg-dept").value,
            role: document.getElementById("reg-role").value,
            photo: previewImg.src,
            created: new Date().toISOString().split("T")[0]
        };

        state.members.unshift(newMember);
        localStorage.setItem("visionai_members", JSON.stringify(state.members));

        renderMembersTable();
        updateDashboardStats();
        closeModal();
        form.reset();
        showToast(`Member ${newMember.name} registered into AI Database!`);
    });
}

// Table Renders
function renderMembersTable() {
    const tbody = document.getElementById("members-table-body");
    const query = document.getElementById("search-member-input").value.toLowerCase();
    tbody.innerHTML = "";

    const filtered = state.members.filter(m => 
        m.name.toLowerCase().includes(query) ||
        m.id.toLowerCase().includes(query) ||
        m.dept.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No matching members found.</td></tr>`;
        return;
    }

    filtered.forEach(m => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><img src="${m.photo}" alt="${m.name}" style="width:36px; height:36px; border-radius:50%; object-fit:cover;"></td>
            <td><strong>${m.name}</strong></td>
            <td><code>${m.id}</code></td>
            <td>${m.dept}</td>
            <td><span class="badge badge-neutral">${m.role}</span></td>
            <td>${m.created}</td>
            <td>
                <button class="btn-icon" onclick="deleteMember('${m.id}')" title="Delete Member">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function deleteMember(id) {
    if (confirm("Are you sure you want to delete this member profile?")) {
        state.members = state.members.filter(m => m.id !== id);
        localStorage.setItem("visionai_members", JSON.stringify(state.members));
        renderMembersTable();
        updateDashboardStats();
        showToast("Member deleted from database");
    }
}

function renderLogsTable() {
    const tbody = document.getElementById("logs-table-body");
    const statusFilter = document.getElementById("log-status-filter").value;
    const dateFilter = document.getElementById("log-date-filter").value;

    tbody.innerHTML = "";

    const filtered = state.logs.filter(l => {
        const matchesStatus = statusFilter === "ALL" || l.status === statusFilter;
        const matchesDate = !dateFilter || l.timestamp.startsWith(dateFilter);
        return matchesStatus && matchesDate;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No attendance records matching filter.</td></tr>`;
        return;
    }

    filtered.forEach(l => {
        const tr = document.createElement("tr");
        const statusBadge = l.status === "Present" ? 'badge-success' : (l.status === 'Late' ? 'badge-warning' : 'badge-danger');

        tr.innerHTML = `
            <td>${l.timestamp}</td>
            <td><strong>${l.memberName}</strong></td>
            <td><code>${l.memberId}</code></td>
            <td>${l.dept}</td>
            <td><small class="text-muted"><i class="fa-solid fa-microchip"></i> ${l.mode}</small></td>
            <td><span class="badge ${statusBadge}">${l.status}</span></td>
            <td><strong class="text-cyan">${l.confidence || '96%'}</strong></td>
        `;
        tbody.appendChild(tr);
    });
}

// Dashboard & Analytics Updates
function updateDashboardStats() {
    const totalMembers = state.members.length;
    const todayStr = new Date().toISOString().split("T")[0];
    const todayLogs = state.logs.filter(l => l.timestamp.startsWith(todayStr));

    const presentCount = todayLogs.filter(l => l.status === "Present" || l.status === "Late").length;
    const lateCount = todayLogs.filter(l => l.status === "Late").length;
    const absentCount = Math.max(0, totalMembers - presentCount);

    document.getElementById("dash-total-members").textContent = totalMembers;
    document.getElementById("dash-present-today").textContent = presentCount;
    document.getElementById("dash-absent-today").textContent = absentCount;
    document.getElementById("dash-late-today").textContent = lateCount;
}

// Chart.js Visualizations
function initCharts() {
    const trendCtx = document.getElementById("trendChart").getContext("2d");
    const deptCtx = document.getElementById("deptChart").getContext("2d");

    state.trendChartInstance = new Chart(trendCtx, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'],
            datasets: [{
                label: 'Attendance Rate (%)',
                data: [94, 98, 92, 96, 95, 88, 96],
                borderColor: '#06B6D4',
                backgroundColor: 'rgba(6, 182, 212, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } },
                y: { min: 70, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } }
            }
        }
    });

    state.deptChartInstance = new Chart(deptCtx, {
        type: 'doughnut',
        data: {
            labels: ['CS & IT', 'AI & Data Science', 'Engineering', 'HR & Ops'],
            datasets: [{
                data: [40, 30, 18, 12],
                backgroundColor: ['#06B6D4', '#10B981', '#F59E0B', '#3B82F6'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right', labels: { color: '#F1F5F9', font: { family: 'Space Grotesk' } } }
            }
        }
    });
}

function updateCharts() {
    if (state.trendChartInstance && state.deptChartInstance) {
        state.trendChartInstance.update();
        state.deptChartInstance.update();
    }
}

// Load Seed / Demo Reset Data
function loadSeedData() {
    state.members = [...SEED_MEMBERS];
    state.logs = generateMockLogs();
    localStorage.setItem("visionai_members", JSON.stringify(state.members));
    localStorage.setItem("visionai_logs", JSON.stringify(state.logs));
    renderMembersTable();
    renderLogsTable();
    updateDashboardStats();
    showToast("Demo Member Database & Attendance Logs Loaded!");
}

// CSV Export Generator
function exportLogsToCSV() {
    if (state.logs.length === 0) {
        showToast("No attendance logs available to export", "warning");
        return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Timestamp,Member ID,Member Name,Department,Input Mode,Status,Confidence\n";

    state.logs.forEach(l => {
        csvContent += `"${l.timestamp}","${l.memberId}","${l.memberName}","${l.dept}","${l.mode}","${l.status}","${l.confidence}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Attendance_Report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("CSV Attendance Report Downloaded Successfully!");
}

// Toast Feedback Helper
function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    const msgEl = document.getElementById("toast-message");
    const icon = toast.querySelector(".toast-icon");

    msgEl.textContent = message;
    if (type === "warning") {
        icon.className = "toast-icon fa-solid fa-triangle-exclamation text-amber";
        toast.style.borderColor = "var(--amber)";
    } else {
        icon.className = "toast-icon fa-solid fa-circle-check text-cyan";
        toast.style.borderColor = "var(--cyan)";
    }

    toast.classList.remove("hidden");
    setTimeout(() => {
        toast.classList.add("hidden");
    }, 3500);
}
