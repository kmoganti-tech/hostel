// State Base
let students = JSON.parse(localStorage.getItem('hms_v2_students')) || [];
let currentUser = JSON.parse(localStorage.getItem('hms_v2_user')) || null;
let editingStudentId = null;

const ROOMS_START = 101;
const ROOMS_COUNT = 10;
const ROOM_CAPACITY = 2;

// DOM
const views = document.querySelectorAll('.view');
const modules = document.querySelectorAll('.module');
const navItems = document.querySelectorAll('.nav-item');

function init() {
    seedDummyData();
    checkSession();
    populateRoomDropdown();
    setupEvents();
    generateCaptcha();
}

function setupEvents() {
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('add-student-form').addEventListener('submit', addStudent);
    
    const searchEl = document.getElementById('search-student');
    if(searchEl) {
        searchEl.addEventListener('input', (e) => renderStudentsTable(e.target.value));
    }

    const searchOutingEl = document.getElementById('search-outing');
    if(searchOutingEl) {
        searchOutingEl.addEventListener('input', (e) => renderOutingTable(e.target.value));
    }

    navItems.forEach(item => {
        if(item.classList.contains('logout-btn')) return;
        item.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            const sidebar = btn.closest('nav');
            sidebar.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            switchModule(targetId);

            if (window.innerWidth <= 1024) {
                document.querySelectorAll('.sidebar').forEach(s => s.classList.remove('open'));
                document.querySelectorAll('.sidebar-overlay').forEach(o => o.classList.remove('active'));
            }

            // Update Page title based on span text
            const titleSpan = btn.querySelector('span');
            const headerTitleId = currentUser.role === 'admin' ? 'admin-page-title' : 'student-page-title';
            if(titleSpan) {
                document.getElementById(headerTitleId).innerText = titleSpan.innerText;
            }

            // Trigger re-renders for dynamic views
            if(currentUser.role === 'admin') {
                if(targetId === 'admin-home') renderHomeStats();
                if(targetId === 'admin-rooms') renderRooms();
                if(targetId === 'admin-outing') renderOutingTable();
                if(targetId === 'admin-parents') renderParentsCards();
                if(targetId === 'admin-complaints') showAdminComplaints();
                if(targetId === 'admin-fees') showAdminFees();
                if(targetId === 'admin-circulars') renderAdminCirculars();
            } else if (currentUser.role === 'student') {
                if(targetId === 'student-fees') renderFeesView();
                if(targetId === 'student-mess-card') renderMessCard();
                if(targetId === 'student-complaints') showStudentComplaints();
                if(targetId === 'student-circulars') renderStudentCirculars();
            }

            // Close sidebar on mobile
            const sbContainer = document.querySelector('.sidebar');
            if(window.innerWidth <= 900) {
                sbContainer.classList.remove('open');
            }
        });
    });
}

function checkSession() {
    if (!currentUser) {
        switchView('login-view');
        return;
    }

    if (currentUser.role === 'admin') {
        switchView('admin-view');
        switchModule('admin-home'); // Default view
        document.querySelector('#admin-nav .nav-item[data-target="admin-home"]').classList.add('active');
        renderHomeStats();
        renderStudentsTable();
        // The others will render when clicked
    } else {
        switchView('student-view');
        switchModule('student-profile'); // Default
        renderStudentProfile();
    }
}

function handleLogin(e) {
    e.preventDefault();
    
    // CAPTCHA check
    let captchaBox = document.getElementById("captcha");
    if(captchaBox) {
        let captchaText = captchaBox.innerText;
        let userInputObj = document.getElementById("captchaInput");
        if(userInputObj && captchaText !== userInputObj.value) {
            showToast("Wrong CAPTCHA", "error");
            generateCaptcha();
            return;
        }
    }

    const u = document.getElementById('username').value;
    const p = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    if (role === 'admin' && u === 'admin' && p === 'admin123') {
        currentUser = { username: u, role: 'admin' };
        localStorage.setItem('hms_v2_user', JSON.stringify(currentUser));
        showToast('Welcome back, Admin', 'success');
        checkSession();
        e.target.reset();
        generateCaptcha();
    } else if (role === 'student' && u === 'student' && p === 'student123') {
        // Link to first student for demo
        const targetStudent = students.length > 0 ? students[0] : null;
        if (!targetStudent) {
            showToast('No students registered!', 'error');
            return;
        }
        currentUser = { username: u, role: 'student', id: targetStudent.id };
        localStorage.setItem('hms_v2_user', JSON.stringify(currentUser));
        showToast('Welcome to Student Portal', 'success');
        checkSession();
        e.target.reset();
        generateCaptcha();
    } else {
        showToast('Invalid credentials!', 'error');
        generateCaptcha();
    }
}

function setRole(role, element) {
    document.getElementById('role').value = role;
    document.querySelectorAll('.role-card').forEach(c => c.classList.remove('active-role'));
    element.classList.add('active-role');
}
window.setRole = setRole;

function generateCaptcha() {
    let captcha = Math.floor(10000 + Math.random() * 90000);
    const box = document.getElementById("captcha");
    if(box) box.innerText = captcha;
}
window.generateCaptcha = generateCaptcha;

function logout() {
    currentUser = null;
    localStorage.removeItem('hms_v2_user');
    checkSession();
    showToast('Logged out securely', 'success');
}
window.logout = logout;

// UI Toggles
function switchView(viewId) {
    views.forEach(v => {
        v.classList.remove('active');
        v.classList.add('hidden');
    });
    const target = document.getElementById(viewId);
    if(target) {
        target.classList.remove('hidden');
        target.classList.add('active');
        if (target.classList.contains('dashboard-layout')) target.style.display = 'flex';
    }
}

function switchModule(moduleId) {
    modules.forEach(m => {
        m.classList.remove('active');
        m.classList.add('hidden');
        // Reset animations
        m.classList.remove('slide-in-bottom');
        void m.offsetWidth; // Trigger reflow
    });
    const target = document.getElementById(moduleId);
    if(target) {
        target.classList.remove('hidden');
        target.classList.add('active');
        target.classList.add('slide-in-bottom');
    }
}

function toggleSidebar() {
    document.querySelectorAll('.sidebar').forEach(s => s.classList.toggle('open'));
    document.querySelectorAll('.sidebar-overlay').forEach(o => o.classList.toggle('active'));
}
window.toggleSidebar = toggleSidebar;

function showAddStudentModal(editId = null) {
    editingStudentId = editId;
    const title = document.querySelector('#add-student-form-container h3');
    if(title) title.innerText = editId ? "Edit Student Details" : "Add New Student";
    
    const table = document.querySelector('#admin-students .table-responsive');
    const form = document.getElementById('add-student-form-container');
    table.classList.add('hidden');
    form.classList.remove('hidden');
}
window.showAddStudentModal = showAddStudentModal;

function hideAddStudentModal() {
    editingStudentId = null;
    const table = document.querySelector('#admin-students .table-responsive');
    const form = document.getElementById('add-student-form-container');
    table.classList.remove('hidden');
    form.classList.add('hidden');
    document.getElementById('add-student-form').reset();
    document.getElementById('add-id').readOnly = false;
}
window.hideAddStudentModal = hideAddStudentModal;

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    toast.className = `toast show ${type} glass-toast`;
    setTimeout(() => { toast.classList.remove('show'); }, 3000);
}

// -- Admin Dashboard logic --
function renderHomeStats() {
    document.getElementById('stat-total-students').innerText = students.length;
    
    // Calculate occupied rooms
    const activeRooms = new Set(students.map(s => s.room));
    document.getElementById('stat-rooms-occupied').innerText = activeRooms.size + " / " + ROOMS_COUNT;

    // Students Out
    const outCount = students.filter(s => s.outingStatus === 'Out').length;
    document.getElementById('stat-students-out').innerText = outCount;
}

function populateRoomDropdown() {
    const select = document.getElementById('add-room');
    if(!select) return;
    select.innerHTML = '';
    for(let i=0; i<ROOMS_COUNT; i++) {
        select.innerHTML += `<option value="${ROOMS_START + i}">Room ${ROOMS_START + i}</option>`;
    }
}

function addStudent(e) {
    e.preventDefault();
    const id = document.getElementById('add-id').value;
    
    if(!editingStudentId && students.find(s => s.id === id)) {
        showToast('Student ID exists!', 'error'); return;
    }

    const room = document.getElementById('add-room').value;
    const currentOccupants = students.filter(s => s.room === room);
    
    // Check capacity (ignoring the student being edited if they are already in this room)
    const isEditingThisRoom = editingStudentId && students.find(s => s.id === editingStudentId)?.room === room;
    if(!isEditingThisRoom && currentOccupants.length >= ROOM_CAPACITY) {
        showToast(`Room ${room} is full!`, 'error'); return;
    }

    const newStudentData = {
        id,
        name: document.getElementById('add-name').value,
        room,
        branch: document.getElementById('add-branch').value,
        phone: document.getElementById('add-phone').value,
        parentName: document.getElementById('add-parent-name').value,
        parentPhone: document.getElementById('add-parent-phone').value,
        messType: document.getElementById('add-mess').value
    };

    if (editingStudentId) {
        // Update
        const index = students.findIndex(s => s.id === editingStudentId);
        if(index > -1) {
            newStudentData.outingStatus = students[index].outingStatus;
            newStudentData.outTime = students[index].outTime;
            newStudentData.inTime = students[index].inTime;
            students[index] = newStudentData;
        }
        showToast('Student updated successfully!', 'success');
    } else {
        // Add
        newStudentData.outingStatus = 'In';
        newStudentData.outTime = '-';
        newStudentData.inTime = '-';
        students.push(newStudentData);
        showToast('Student added successfully!', 'success');
    }

    saveData();
    hideAddStudentModal();
    renderStudentsTable();
    renderHomeStats();
}

function renderStudentsTable(filterQuery = '') {
    const tbody = document.querySelector('#students-table tbody');
    if(!tbody) return;
    tbody.innerHTML = '';

    const lowerQuery = filterQuery.toLowerCase();
    const filtered = students.filter(s => 
        s.name.toLowerCase().includes(lowerQuery) || 
        s.id.toLowerCase().includes(lowerQuery)
    );

    if(filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center">No students found.</td></tr>`;
        return;
    }

    filtered.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${s.id}</strong></td>
            <td>
                <div style="font-weight:600">${s.name}</div>
                <div style="font-size:0.8rem;color:var(--text-muted)">${s.branch}</div>
            </td>
            <td>Room ${s.room}</td>
            <td>${s.messType}</td>
            <td>
                <button class="btn success-btn" onclick="setupEditStudent('${s.id}')" style="margin-right:0.5rem; padding: 0.5rem 1rem;">Edit</button>
                <button class="btn danger-btn" onclick="deleteStudent('${s.id}')">Remove</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function setupEditStudent(id) {
    const s = students.find(x => x.id === id);
    if(!s) return;
    
    document.getElementById('add-id').value = s.id;
    document.getElementById('add-id').readOnly = true; // prevent changing ID
    document.getElementById('add-name').value = s.name;
    document.getElementById('add-room').value = s.room;
    document.getElementById('add-branch').value = s.branch;
    document.getElementById('add-phone').value = s.phone;
    document.getElementById('add-parent-name').value = s.parentName;
    document.getElementById('add-parent-phone').value = s.parentPhone;
    document.getElementById('add-mess').value = s.messType;
    
    showAddStudentModal(id);
}
window.setupEditStudent = setupEditStudent;

function deleteStudent(id) {
    if(confirm('Are you sure you want to remove this record?')) {
        students = students.filter(s => s.id !== id);
        saveData();
        showToast('Student removed!', 'success');
        renderStudentsTable();
        renderHomeStats();
    }
}
window.deleteStudent = deleteStudent;

function renderRooms() {
    const container = document.getElementById('rooms-container');
    if(!container) return;
    container.innerHTML = '';

    for(let i=0; i<ROOMS_COUNT; i++) {
        const roomNo = String(ROOMS_START + i);
        const occupants = students.filter(s => s.room === roomNo);
        const count = occupants.length;
        const isFull = count >= ROOM_CAPACITY;

        const occupantsHtml = occupants.map(o => `
            <div style="display:flex; justify-content:space-between; margin-bottom: 4px; font-size:0.85rem">
                <span>${o.name}</span>
                <span class="badge ${o.outingStatus==='In' ? 'badge-in' : 'badge-out'}">${o.outingStatus}</span>
            </div>
        `).join('') || '<span style="color:var(--text-muted); font-size:0.85rem;">Empty</span>';

        container.innerHTML += `
            <div class="glass-card room-card pulse-on-hover ${isFull ? 'full' : ''}">
                <h3>${roomNo}</h3>
                <div class="room-status">${count}/${ROOM_CAPACITY} Occupied</div>
                <div style="text-align:left; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 0.5rem">
                    ${occupantsHtml}
                </div>
            </div>
        `;
    }
}

function renderOutingTable(filterQuery = '') {
    showOutingRequests();
    
    const tbody = document.querySelector('#outing-table tbody');
    if(!tbody) return;
    tbody.innerHTML = '';

    const lowerQuery = filterQuery.toLowerCase();
    const filtered = students.filter(s => 
        s.name.toLowerCase().includes(lowerQuery) || 
        s.id.toLowerCase().includes(lowerQuery)
    );

    if(filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center">No students found.</td></tr>`;
        return;
    }

    filtered.forEach(s => {
        const badgeClass = s.outingStatus === 'In' ? 'badge-in' : 'badge-out';
        const buttonText = s.outingStatus === 'In' ? 'Log Outing' : 'Log Return';
        const timeText = s.outingStatus === 'Out' ? `Out: ${s.outTime}` : (s.inTime !== '-' ? `Last In: ${s.inTime}` : '-');

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${s.id}</strong></td>
            <td>${s.name}</td>
            <td><span class="badge ${badgeClass}">${s.outingStatus}</span></td>
            <td style="font-size:0.85rem; color:var(--text-muted)">${timeText}</td>
            <td>
                <button class="btn action-btn pulse-on-hover" onclick="toggleOuting('${s.id}')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:4px"><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    ${buttonText}
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function toggleOuting(id) {
    const student = students.find(s => s.id === id);
    if(student) {
        const now = new Date().toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true, month:'short', day:'numeric' });
        if(student.outingStatus === 'In') {
            student.outingStatus = 'Out';
            student.outTime = now;
        } else {
            student.outingStatus = 'In';
            student.inTime = now;
        }
        saveData();
        renderOutingTable();
        renderHomeStats(); // Update stats
        showToast(`Status updated for ${student.name}`, 'success');
    }
}

// -- Outing Requests Logic (Student -> Admin) --
function applyOuting(event) {
    event.preventDefault();
    
    const currentUser = JSON.parse(localStorage.getItem('hms_v2_user'));
    
    // Find name if exist
    let studentName = currentUser ? currentUser.id : "Student";
    if (currentUser && currentUser.id) {
        const studentObj = students.find(s => s.id === currentUser.id);
        if (studentObj) studentName = studentObj.name + ` (${studentObj.id})`;
    }

    const outing = {
        date: document.getElementById("outDate").value,
        outTime: document.getElementById("outTime").value,
        inTime: document.getElementById("inTime").value,
        reason: document.getElementById("reason").value,
        student: studentName
    };

    let requests = JSON.parse(localStorage.getItem("hms_outingRequests")) || [];
    requests.push(outing);
    localStorage.setItem("hms_outingRequests", JSON.stringify(requests));

    showToast("Outing Request Submitted Successfully!", "success");
    document.getElementById("outing-form").reset();
}
window.applyOuting = applyOuting;

function showOutingRequests() {
    let requests = JSON.parse(localStorage.getItem("hms_outingRequests")) || [];
    const container = document.getElementById("outing-requests-container");
    
    if (!container) return;

    if (requests.length === 0) {
        container.innerHTML = "<p style='color: #ccc'>No pending requests</p>";
        return;
    }

    container.innerHTML = "";
    container.innerHTML = "";
    requests.forEach((req, index) => {
        container.innerHTML += `
            <div class="glass-card" style="padding: 15px; border-radius: 12px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column;">
                <div style="flex: 1;">
                    <h4 style="color: #22c55e; margin-bottom: 10px;">${req.student}</h4>
                    <div style="font-size: 0.9rem; color: #ccc;">
                        <p style="margin-bottom: 4px;"><strong>Date:</strong> ${req.date}</p>
                        <p style="margin-bottom: 4px;"><strong>Out Time:</strong> ${req.outTime}</p>
                        <p style="margin-bottom: 4px;"><strong>Return:</strong> ${req.inTime}</p>
                        <p><strong>Reason:</strong> ${req.reason}</p>
                    </div>
                </div>
                <div style="margin-top: 15px; display: flex; gap: 10px;">
                    <button class="btn success-btn" onclick="approveOutingRequest(${index})" style="flex: 1; padding: 8px;">Approve</button>
                    <button class="btn danger-btn" onclick="rejectOutingRequest(${index})" style="flex: 1; padding: 8px;">Reject</button>
                </div>
            </div>
        `;
    });
}
window.showOutingRequests = showOutingRequests;

function approveOutingRequest(index) {
    let requests = JSON.parse(localStorage.getItem("hms_outingRequests")) || [];
    if(index >= 0 && index < requests.length) {
        // Here you could update the student's actual status if preferred (e.g. toggleOuting mapping)
        requests.splice(index, 1);
        localStorage.setItem("hms_outingRequests", JSON.stringify(requests));
        showToast("Outing request approved!", "success");
        showOutingRequests(); // Refresh the grid
    }
}
window.approveOutingRequest = approveOutingRequest;

function rejectOutingRequest(index) {
    let requests = JSON.parse(localStorage.getItem("hms_outingRequests")) || [];
    if(index >= 0 && index < requests.length) {
        requests.splice(index, 1);
        localStorage.setItem("hms_outingRequests", JSON.stringify(requests));
        showToast("Outing request rejected.", "error");
        showOutingRequests();
    }
}
window.rejectOutingRequest = rejectOutingRequest;

window.toggleOuting = toggleOuting;

function renderParentsCards() {
    const container = document.getElementById('parents-container');
    if(!container) return;
    container.innerHTML = '';

    students.forEach(s => {
        container.innerHTML += `
            <div class="glass-card detail-card pulse-on-hover">
                <div class="detail-header">
                    <div class="avatar-circle">${s.name.charAt(0)}</div>
                    <div>
                        <h4 style="font-size: 1.1rem; margin-bottom:2px">${s.name}</h4>
                        <span class="badge badge-primary">${s.id}</span>
                    </div>
                </div>
                <div class="detail-item mt-2">
                    <span class="detail-label">Student Phone</span>
                    <strong class="detail-value">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                        ${s.phone}
                    </strong>
                </div>
                <hr style="border:0; border-top: 1px dashed rgba(255,255,255,0.1); margin: 0.5rem 0;">
                <div class="detail-item">
                    <span class="detail-label">Parent / Guardian</span>
                    <strong class="detail-value">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                        ${s.parentName}
                    </strong>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Parent Phone</span>
                    <strong class="detail-value">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                        ${s.parentPhone}
                    </strong>
                </div>
            </div>
        `;
    });
}

// -- Student Dashboard Logic --
function renderStudentProfile() {
    const studentId = currentUser.id;
    const student = students.find(s => s.id === studentId);
    
    const container = document.getElementById('profile-container');
    if(!student || !container) return;

    document.getElementById('stu-name-display').innerText = student.name;
    document.getElementById('stu-id-display').innerText = student.id;
    document.getElementById('student-avatar-initial').innerText = student.name.charAt(0);

    const isOut = student.outingStatus === 'Out';
    const statusText = isOut ? `Out Since: ${student.outTime}` : `In Since: ${student.inTime}`;
    const statusBadge = `<span class="badge ${isOut ? 'badge-out' : 'badge-in'}">${student.outingStatus}</span>`;

    container.innerHTML = `
        <div class="detail-item glass-card pop-in" style="animation-delay: 0.1s">
            <span class="detail-label">Allocated Room</span>
            <strong class="detail-value" style="font-size:1.5rem">Room ${student.room}</strong>
        </div>
        <div class="detail-item glass-card pop-in" style="animation-delay: 0.2s">
            <span class="detail-label">Outing Status</span>
            <div style="display:flex; align-items:center; gap: 10px; margin-top:5px">
                ${statusBadge} <span style="color:var(--text-muted); font-size:0.85rem">${statusText}</span>
            </div>
        </div>
        <div class="detail-item glass-card pop-in" style="animation-delay: 0.3s">
            <span class="detail-label">Academic Branch</span>
            <strong class="detail-value">${student.branch}</strong>
        </div>
        <div class="detail-item glass-card pop-in" style="animation-delay: 0.4s">
            <span class="detail-label">Mess Preference</span>
            <strong class="detail-value">${student.messType}</strong>
        </div>
        <div class="detail-item glass-card pop-in" style="animation-delay: 0.5s">
            <span class="detail-label">Contact Number</span>
            <strong class="detail-value">${student.phone}</strong>
        </div>
        <div class="detail-item glass-card pop-in" style="animation-delay: 0.6s">
            <span class="detail-label">Parent Details</span>
            <strong class="detail-value">${student.parentName} (${student.parentPhone})</strong>
        </div>
    `;

    // Clone Mess Table to student view to avoid duplicate HTML maintenance
    const adminMessTable = document.querySelector('#admin-mess .table-responsive');
    const stuMessContainer = document.getElementById('student-mess-container');
    if(adminMessTable && stuMessContainer) {
        stuMessContainer.innerHTML = adminMessTable.innerHTML;
    }
}

// -- Data Helpers --
function saveData() {
    localStorage.setItem('hms_v2_students', JSON.stringify(students));
}

function seedDummyData() {
    if (!localStorage.getItem('hms_v2_students')) {
        const dummy = [
            {
                id: "STU-1001", name: "Vijay", room: "101", branch: "Computer Science", phone: "9876543210", 
                parentName: "Srinivas", parentPhone: "9876543211", messType: "Non-Veg", 
                outingStatus: "In", outTime: "-", inTime: "Nov 5, 8:00 AM", feeDues: 1500
            },
            {
                id: "STU-1002", name: "Abhinay", room: "101", branch: "Electrical Engg", phone: "8765432109", 
                parentName: "Ramesh", parentPhone: "8765432100", messType: "Veg", 
                outingStatus: "Out", outTime: "Nov 5, 6:00 PM", inTime: "-", feeDues: 1500
            }
        ];
        localStorage.setItem('hms_v2_students', JSON.stringify(dummy));
        students = dummy;
    }
}

init();

// Login extra feature
function togglePassword() {
  const pass = document.getElementById("password");
  pass.type = pass.type === "password" ? "text" : "password";
}

// -- New Features Logic (Student Dashboard) --
function renderFeesView() {
    const student = students.find(s => s.id === currentUser.id);
    if(student) {
        document.getElementById('pending-dues-display').innerText = `₹${student.feeDues.toFixed(2)}`;
    }
    
    // Render History
    let payments = JSON.parse(localStorage.getItem("hms_v2_payments")) || [];
    let myPayments = payments.filter(p => p.studentId === currentUser.id);
    const container = document.getElementById("payment-history-container");
    if(container) {
        if(myPayments.length === 0) {
            container.innerHTML = "<p style='color: #ccc; font-size: 0.9rem;'>No past payments found.</p>";
        } else {
            container.innerHTML = myPayments.map(p => `
                <div class="glass-card" style="padding: 12px; display: flex; justify-content: space-between; align-items: center; border-radius: 10px;">
                    <div style="color: #fff;">
                        <div style="font-weight: bold; margin-bottom: 4px;">₹${p.amount.toFixed(2)}</div>
                        <div style="font-size: 0.8rem; color: #ccc;">${p.method} • ${p.date}</div>
                    </div>
                    <span class="badge badge-in">Success</span>
                </div>
            `).join('');
        }
    }
}

function payFees(event) {
    event.preventDefault();
    const student = students.find(s => s.id === currentUser.id);
    if (!student || student.feeDues <= 0) {
        showToast("No pending dues found.", "error");
        return;
    }
    
    const amountPaid = student.feeDues;
    const methodSelect = document.getElementById("payment-method");
    const methodStr = methodSelect.options[methodSelect.selectedIndex].text;

    showToast("Processing payment...", "success");
    setTimeout(() => {
        student.feeDues = 0;
        saveData();
        
        let payments = JSON.parse(localStorage.getItem("hms_v2_payments")) || [];
        payments.push({
            studentId: currentUser.id,
            amount: amountPaid,
            method: methodStr,
            date: new Date().toLocaleDateString()
        });
        localStorage.setItem("hms_v2_payments", JSON.stringify(payments));

        renderFeesView();
        showToast("Payment Successful! Fees cleared.", "success");
        event.target.reset();
    }, 1500);
}
window.payFees = payFees;

function renderMessCard() {
    const student = students.find(s => s.id === currentUser.id);
    const img = document.getElementById("mess-qr-img");
    if(student && img) {
        const data = encodeURIComponent(`${student.id}-${student.name}`);
        img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${data}`;
    }
}

function submitComplaint(event) {
    event.preventDefault();
    const type = document.getElementById("complaint-type").value;
    const room = document.getElementById("complaint-room").value;
    const desc = document.getElementById("complaint-desc").value;
    
    let complaints = JSON.parse(localStorage.getItem("hms_v2_complaints")) || [];
    complaints.push({
        id: "C-" + Math.floor(Math.random() * 10000),
        type, room, desc, 
        studentId: currentUser.id,
        date: new Date().toLocaleDateString(),
        status: "Pending"
    });
    localStorage.setItem("hms_v2_complaints", JSON.stringify(complaints));

    showToast(`${type} Complaint Registered!`, "success");
    event.target.reset();
    showStudentComplaints();
}
window.submitComplaint = submitComplaint;

function showStudentComplaints() {
    let complaints = JSON.parse(localStorage.getItem("hms_v2_complaints")) || [];
    const container = document.getElementById("student-complaints-list");
    if (!container) return;

    let myComplaints = complaints.filter(c => c.studentId === currentUser.id);

    if (myComplaints.length === 0) {
        container.innerHTML = "<p style='color: #ccc; font-size: 0.9rem;'>No complaints registered.</p>";
        return;
    }

    container.innerHTML = myComplaints.map(c => {
        const badgeClass = c.status === "Resolved" ? "badge-in" : "badge-out";
        return `
            <div class="glass-card" style="padding: 12px; display: flex; justify-content: space-between; align-items: start; border-radius: 10px;">
                <div style="color: #fff;">
                    <div style="font-weight: bold; margin-bottom: 4px;">${c.type} - ${c.room}</div>
                    <div style="font-size: 0.8rem; color: #ccc;">${c.date}</div>
                </div>
                <span class="badge ${badgeClass}">${c.status}</span>
            </div>
        `;
    }).join('');
}
window.showStudentComplaints = showStudentComplaints;

// -- Admin Complaints Logic --
function showAdminComplaints() {
    let complaints = JSON.parse(localStorage.getItem("hms_v2_complaints")) || [];
    const container = document.getElementById("admin-complaints-container");
    if (!container) return;

    const pending = complaints.filter(c => c.status === "Pending");

    if (pending.length === 0) {
        container.innerHTML = "<p style='color: #ccc'>No pending complaints</p>";
        return;
    }

    container.innerHTML = "";
    pending.forEach((c) => {
        container.innerHTML += `
            <div class="glass-card" style="padding: 15px; border-radius: 12px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column;">
                <div style="flex: 1;">
                    <h4 style="color: #22c55e; margin-bottom: 10px;">${c.type} Issue - ${c.room}</h4>
                    <div style="font-size: 0.9rem; color: #ccc;">
                        <p style="margin-bottom: 4px;"><strong>Student:</strong> ${c.studentId}</p>
                        <p style="margin-bottom: 4px;"><strong>Date:</strong> ${c.date}</p>
                        <p><strong>Desc:</strong> ${c.desc}</p>
                    </div>
                </div>
                <div style="margin-top: 15px;">
                    <button class="btn success-btn" onclick="resolveComplaint('${c.id}')" style="width: 100%; padding: 8px;">Mark as Resolved</button>
                </div>
            </div>
        `;
    });
}
window.showAdminComplaints = showAdminComplaints;

function resolveComplaint(id) {
    let complaints = JSON.parse(localStorage.getItem("hms_v2_complaints")) || [];
    const index = complaints.findIndex(c => c.id === id);
    if(index > -1) {
        complaints[index].status = "Resolved";
        localStorage.setItem("hms_v2_complaints", JSON.stringify(complaints));
        showToast("Complaint marked as resolved!", "success");
        showAdminComplaints();
    }
}
window.resolveComplaint = resolveComplaint;

function showAdminFees() {
    const tbody = document.querySelector('#admin-fees-table tbody');
    if(!tbody) return;
    tbody.innerHTML = '';
    
    let payments = JSON.parse(localStorage.getItem("hms_v2_payments")) || [];

    if(students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center">No students found.</td></tr>`;
        return;
    }

    students.forEach(s => {
        let studentPayments = payments.filter(p => p.studentId === s.id);
        let totalPaid = studentPayments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
        let dues = s.feeDues || 0;
        
        let statusBadge = dues <= 0 ? '<span class="badge badge-in">Cleared</span>' : '<span class="badge badge-out">Pending</span>';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${s.id}</strong></td>
            <td>${s.name}</td>
            <td style="color:#34d399; font-weight:bold;">₹${totalPaid.toFixed(2)}</td>
            <td style="color:${dues > 0 ? '#f87171' : '#ccc'}; font-weight:bold;">₹${dues.toFixed(2)}</td>
            <td>${statusBadge}</td>
        `;
        tbody.appendChild(tr);
    });
}
window.showAdminFees = showAdminFees;

// -- Circulars Logic --
function postCircular(event) {
    event.preventDefault();
    const title = document.getElementById("circ-title").value;
    const type = document.getElementById("circ-type").value;
    const desc = document.getElementById("circ-desc").value;

    let circulars = JSON.parse(localStorage.getItem("hms_v2_circulars")) || [];
    circulars.unshift({
        id: "CIR-" + Math.floor(Math.random() * 10000),
        title, type, desc,
        date: new Date().toLocaleDateString()
    });
    localStorage.setItem("hms_v2_circulars", JSON.stringify(circulars));

    showToast("Circular Broadcasted!", "success");
    event.target.reset();
    renderAdminCirculars();
}
window.postCircular = postCircular;

function renderAdminCirculars() {
    let circulars = JSON.parse(localStorage.getItem("hms_v2_circulars")) || [];
    const container = document.getElementById("admin-circulars-list");
    if (!container) return;

    if (circulars.length === 0) {
        container.innerHTML = "<p style='color: #ccc; padding: 10px;'>No circulars posted yet.</p>";
        return;
    }

    container.innerHTML = circulars.map(c => `
        <div class="glass-card" style="padding: 15px; border-radius: 12px; display: flex; justify-content: space-between; align-items: start;">
            <div>
                <h4 style="color: #0ea5e9; margin-bottom: 5px;">${c.title} <span class="badge badge-primary" style="margin-left: 10px; font-size: 0.7rem;">${c.type}</span></h4>
                <p style="color: #ccc; font-size: 0.9rem; margin-bottom: 5px;">${c.desc}</p>
                <small style="color: var(--text-muted);">${c.date}</small>
            </div>
            <button class="btn danger-btn" onclick="deleteCircular('${c.id}')" style="padding: 6px 12px; font-size: 0.8rem;">Remove</button>
        </div>
    `).join('');
}
window.renderAdminCirculars = renderAdminCirculars;

function deleteCircular(id) {
    let circulars = JSON.parse(localStorage.getItem("hms_v2_circulars")) || [];
    circulars = circulars.filter(c => c.id !== id);
    localStorage.setItem("hms_v2_circulars", JSON.stringify(circulars));
    showToast("Circular removed", "success");
    renderAdminCirculars();
}
window.deleteCircular = deleteCircular;

function renderStudentCirculars() {
    let circulars = JSON.parse(localStorage.getItem("hms_v2_circulars")) || [];
    const container = document.getElementById("student-circulars-list");
    if (!container) return;

    if (circulars.length === 0) {
        container.innerHTML = "<p style='color: #ccc; text-align: center'>No notices available at the moment.</p>";
        return;
    }

    container.innerHTML = circulars.map(c => {
        let borderColor = c.type === 'Holiday' ? '#10b981' : (c.type === 'Maintenance' ? '#f59e0b' : '#38bdf8');
        return `
        <div style="background: rgba(255,255,255,0.05); border-left: 4px solid ${borderColor}; padding: 15px; border-radius: 0 10px 10px 0;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <h4 style="color: #fff; margin: 0;">${c.title}</h4>
                <span class="badge" style="background: rgba(255,255,255,0.1); color: #fff;">${c.type}</span>
            </div>
            <p style="color: #ccc; font-size: 0.95rem; margin-bottom: 8px; line-height: 1.5;">${c.desc}</p>
            <div style="font-size: 0.8rem; color: var(--text-muted);">Posted on: ${c.date}</div>
        </div>
        `
    }).join('');
}
window.renderStudentCirculars = renderStudentCirculars;
