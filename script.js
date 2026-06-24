// =============================================
// UM Chemistry Workshop Program — script.js
// =============================================

// ---- TAB SWITCHING ----
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    switchTab(tab);
  });
});

function switchTab(tabName) {
  // Update buttons
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  // Update panels
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  const activePanel = document.getElementById(`tab-${tabName}`);
  if (activePanel) activePanel.classList.add('active');

  // Fix Leaflet tile rendering when map tab becomes visible
  if (tabName === 'schedule' && window._campusMap) {
    setTimeout(() => window._campusMap.invalidateSize(), 50);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---- WEEKLY CALENDAR ----
// Edit this array each semester to reflect the current schedule.
// Format: { course, day, time, location, leader }
// day: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri
// time: "HH:MM" in 24-hour format

const WORKSHOP_SCHEDULE = [
  // Add entries here when the fall schedule is ready. Examples:
  // { course: "CHM 121", day: 1, time: "10:00", location: "Cox Science 123", leader: "Leader Name" },
  // { course: "CHM 221", day: 3, time: "14:00", location: "Ungar 210",       leader: "Leader Name" },
];

// Set to true during summer / between semesters
const SUMMER_BREAK = true;
const SUMMER_MESSAGE = "☀️ Summer Break — Workshops resume in Fall 2026";

const CAL_START_HOUR = 8;   // 8 AM
const CAL_END_HOUR   = 20;  // 8 PM

function renderCalendar() {
  const calEl = document.getElementById('weekly-calendar');
  if (!calEl) return;

  const days    = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const dayNums = [1, 2, 3, 4, 5];
  const today   = new Date().getDay(); // 0=Sun … 6=Sat

  const hours = [];
  for (let h = CAL_START_HOUR; h <= CAL_END_HOUR; h++) hours.push(h);

  function fmtHour(h) {
    if (h === 12) return '12 PM';
    return h < 12 ? `${h} AM` : `${h - 12} PM`;
  }

  let html = '<div class="cal-wrap">';

  if (SUMMER_BREAK) {
    html += `<div class="summer-banner">${SUMMER_MESSAGE}</div>`;
  }

  const gridOpacity = SUMMER_BREAK ? '0.35' : '1';
  html += `<div class="cal-grid" style="opacity:${gridOpacity}">`;

  // Header row
  html += '<div class="cal-header"><div class="cal-time-col"></div>';
  days.forEach((day, i) => {
    const isToday = !SUMMER_BREAK && dayNums[i] === today;
    html += `<div class="cal-day-head${isToday ? ' today' : ''}">${day}</div>`;
  });
  html += '</div>';

  // Hour rows
  hours.forEach(hour => {
    html += '<div class="cal-row">';
    html += `<div class="cal-time-label">${fmtHour(hour)}</div>`;
    dayNums.forEach(dayNum => {
      const isToday = !SUMMER_BREAK && dayNum === today;
      const events = WORKSHOP_SCHEDULE.filter(ws => {
        const [h] = ws.time.split(':').map(Number);
        return ws.day === dayNum && h === hour;
      });
      html += `<div class="cal-cell${isToday ? ' today-col' : ''}">`;
      events.forEach(ws => {
        const cls = ws.course.replace(/\s+/g, '').toLowerCase();
        const [h, m] = ws.time.split(':');
        const timeLabel = new Date(0,0,0,+h,+m).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
        html += `<div class="cal-event ${cls}">${ws.course}<br><small>${timeLabel}</small></div>`;
      });
      html += '</div>';
    });
    html += '</div>';
  });

  html += '</div></div>';
  calEl.innerHTML = html;
}

// Run on load and refresh every minute (keeps today highlight current)
renderCalendar();
setInterval(renderCalendar, 60 * 1000);

// ---- CAMPUS MAP ----
function initMap() {
  const mapEl = document.getElementById('campus-map');
  if (!mapEl || typeof L === 'undefined') return;

  // Center on UM campus
  const map = window._campusMap = L.map('campus-map', {
    center: [25.7215, -80.2793],
    zoom: 16,
    scrollWheelZoom: false
  });

  // OpenStreetMap tile layer
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(map);

  // Custom pin icon factory
  function makeIcon(pending = false) {
    return L.divIcon({
      className: '',
      html: `<div class="map-pin${pending ? ' map-pin-pending' : ''}"></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -34]
    });
  }

  // Workshop locations
  const locations = [
    {
      lat: 25.7210,
      lng: -80.2797,
      name: 'Cox Science Building',
      detail: 'Chemistry Resources Center (CRC)',
      pending: false
    },
    {
      lat: 25.7195,
      lng: -80.2758,
      name: 'Camner Tutoring Center',
      detail: 'Academic Resource Center',
      pending: false
    },
    {
      lat: 25.7248,
      lng: -80.2812,
      name: 'Lakeside Village',
      detail: 'Building A Lobby',
      pending: false
    },
    {
      lat: 25.7237,
      lng: -80.2830,
      name: 'Centennial & Ibis',
      detail: 'Dormitory Study Rooms',
      pending: true
    },
  ];

  locations.forEach(loc => {
    const pendingNote = loc.pending
      ? '<p class="popup-pending">Location pending final confirmation</p>'
      : '';
    const popup = `
      <div class="map-popup">
        <h4>${loc.name}</h4>
        <p>${loc.detail}</p>
        ${pendingNote}
      </div>`;
    L.marker([loc.lat, loc.lng], { icon: makeIcon(loc.pending) })
      .addTo(map)
      .bindPopup(popup, { maxWidth: 220 });
  });
}

// Init map when DOM is ready (Leaflet must be loaded first)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMap);
} else {
  initMap();
}

// ---- WORKSHOP LEADERS ----
// Fill in each leader's info when your roster is set.
// photo: filename inside images/ folder (e.g. "images/jane.jpg"), or leave as "" for placeholder.

const LEADERS = {
  chm121: [
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
  ],
  chm221: [
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
  ],
  chm222: [
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
    { name: "", hometown: "", major: "", hobbies: "", photo: "" },
  ],
};

function renderLeaders() {
  ['chm121', 'chm221', 'chm222'].forEach(course => {
    const grid = document.getElementById(`leaders-${course}`);
    if (!grid) return;
    grid.innerHTML = LEADERS[course].map(leader => {
      const hasData = leader.name.trim() !== '';
      const photoHTML = leader.photo
        ? `<img class="leader-photo" src="${leader.photo}" alt="${leader.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"/><div class="leader-photo-placeholder" style="display:none;"></div>`
        : `<div class="leader-photo-placeholder"></div>`;
      return `
        <div class="leader-card">
          ${photoHTML}
          <div class="leader-info">
            <strong>${hasData ? leader.name : '[Name]'}</strong>
            <p>${hasData ? leader.hometown : '[Hometown]'}</p>
            <p>${hasData ? leader.major : '[Major]'}</p>
            <p class="hobbies">${hasData ? leader.hobbies : '[Hobbies]'}</p>
          </div>
        </div>`;
    }).join('');
  });
}

renderLeaders();

// ---- APPLICATIONS: toggle open/closed ----
// To open applications, call: setApplicationsOpen(true, 'https://your-form-link')
// To close: setApplicationsOpen(false)

function setApplicationsOpen(isOpen, formUrl = '#') {
  const statusEl = document.querySelector('.app-status');
  const btnEl = document.getElementById('apply-btn');
  const noteEl = document.querySelector('.apply-note');

  if (!statusEl || !btnEl) return;

  if (isOpen) {
    statusEl.className = 'app-status open';
    statusEl.innerHTML = `<span class="status-dot"></span><span class="status-text">Applications are currently <strong>OPEN</strong></span>`;
    btnEl.href = formUrl;
    btnEl.classList.remove('disabled');
    if (noteEl) noteEl.style.display = 'none';
  } else {
    statusEl.className = 'app-status closed';
    statusEl.innerHTML = `<span class="status-dot"></span><span class="status-text">Applications are currently <strong>CLOSED</strong></span>`;
    btnEl.href = '#';
    btnEl.classList.add('disabled');
    if (noteEl) noteEl.style.display = 'block';
  }
}
