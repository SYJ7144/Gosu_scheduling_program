let monthlyDatabase = {};
const dayNames = [
  '일요일',
  '월요일',
  '화요일',
  '수요일',
  '목요일',
  '금요일',
  '토요일',
];

let activeDays = [1]; // 선택된 요일 (0: 일 ~ 6: 토)
let currentFontSize = '9px';
let printScale = 0.9;

const today = new Date();
let currentYear = today.getFullYear();
let currentMonth = today.getMonth();

window.onload = function () {
  initDateRangeInputs();
  initRangeSelectors();
  ensureSelectedRangeData();
  initDragAndDrop();
  renderItemInputs();
  updateCalendar();
  applyPrintScale(printScale);

  const slider = document.getElementById('printScale');
  if (slider) slider.value = printScale;
  const label = document.getElementById('printScaleValue');
  if (label) label.innerText = `${Math.round(printScale * 100)}%`;
  const number = document.getElementById('printScaleNumber');
  if (number) number.value = `${Math.round(printScale * 100)}`;

  initAuthFlow();
};

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateInput(value) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function initDateRangeInputs() {
  const today = new Date();
  const startDateInput = document.getElementById('startDateInput');
  const endDateInput = document.getElementById('endDateInput');

  const defaultStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const defaultEnd = new Date(defaultStart);
  defaultEnd.setDate(defaultStart.getDate() + 30);

  startDateInput.value = formatDateInput(defaultStart);
  endDateInput.value = formatDateInput(defaultEnd);
}

function initRangeSelectors() {
  const startDate = parseDateInput(
    document.getElementById('startDateInput').value,
  );
  const endDate = parseDateInput(document.getElementById('endDateInput').value);
  const startMonthSelect = document.getElementById('startMonthSelect');
  const startDaySelect = document.getElementById('startDaySelect');
  const endMonthSelect = document.getElementById('endMonthSelect');
  const endDaySelect = document.getElementById('endDaySelect');

  const prevStartMonth = startMonthSelect.value;
  const prevStartDay = startDaySelect.value;
  const prevEndMonth = endMonthSelect.value;
  const prevEndDay = endDaySelect.value;

  startMonthSelect.innerHTML = '';
  endMonthSelect.innerHTML = '';
  startDaySelect.innerHTML = '';
  endDaySelect.innerHTML = '';

  for (let i = 1; i <= 12; i++) {
    const optStart = document.createElement('option');
    optStart.value = i;
    optStart.innerText = `${i}월`;
    startMonthSelect.appendChild(optStart);

    const optEnd = document.createElement('option');
    optEnd.value = i;
    optEnd.innerText = `${i}월`;
    endMonthSelect.appendChild(optEnd);
  }

  for (let i = 1; i <= 31; i++) {
    const optStart = document.createElement('option');
    optStart.value = i;
    optStart.innerText = `${i}일`;
    startDaySelect.appendChild(optStart);

    const optEnd = document.createElement('option');
    optEnd.value = i;
    optEnd.innerText = `${i}일`;
    endDaySelect.appendChild(optEnd);
  }

  startMonthSelect.value =
    prevStartMonth || (startDate ? startDate.getMonth() + 1 : 1);
  startDaySelect.value = prevStartDay || (startDate ? startDate.getDate() : 1);
  endMonthSelect.value = prevEndMonth || (endDate ? endDate.getMonth() + 1 : 1);
  endDaySelect.value = prevEndDay || (endDate ? endDate.getDate() : 31);
}

function getSelectedRange() {
  const startDate = parseDateInput(
    document.getElementById('startDateInput').value,
  );
  const endDate = parseDateInput(document.getElementById('endDateInput').value);

  if (!startDate || !endDate || startDate > endDate) {
    return { startDate: null, endDate: null };
  }

  return { startDate, endDate };
}

function getDateKey(dateObj) {
  return `${dateObj.getFullYear()}_${dateObj.getMonth()}`;
}

function ensureSelectedRangeData() {
  const { startDate, endDate } = getSelectedRange();
  if (!startDate || !endDate) return;

  const cursor = new Date(startDate);
  while (cursor <= endDate) {
    const key = getDateKey(cursor);
    if (!monthlyDatabase[key]) monthlyDatabase[key] = {};

    const day = cursor.getDate();
    if (!monthlyDatabase[key][day]) monthlyDatabase[key][day] = [];

    cursor.setDate(cursor.getDate() + 1);
  }
}

function onRangeChange() {
  const startDateInput = document.getElementById('startDateInput');
  const endDateInput = document.getElementById('endDateInput');
  const startDate = parseDateInput(startDateInput.value);

  if (startDate) {
    const syncedEndDate = new Date(startDate);
    syncedEndDate.setDate(syncedEndDate.getDate() + 30);
    endDateInput.value = formatDateInput(syncedEndDate);
  }

  initRangeSelectors();
  ensureSelectedRangeData();
  renderItemInputs();
  updateCalendar();
}

function toggleDay(dayIndex) {
  const index = activeDays.indexOf(dayIndex);
  if (index > -1) {
    activeDays.splice(index, 1);
  } else {
    activeDays.push(dayIndex);
  }
  activeDays.sort((a, b) => a - b);
  syncDayTabsAndLabel();
  renderItemInputs();
}

function changeGlobalFontSize(size) {
  currentFontSize = size;
  updateCalendar();
}

function updatePrintScale(value) {
  let v = parseFloat(value);
  if (isNaN(v)) return;
  if (v > 1) v = v / 100;
  printScale = v;

  const label = document.getElementById('printScaleValue');
  if (label) label.innerText = `${Math.round(printScale * 100)}%`;

  applyPrintScale(printScale);

  const slider = document.getElementById('printScale');
  if (slider) slider.value = printScale;
  const number = document.getElementById('printScaleNumber');
  if (number) number.value = Math.round(printScale * 100);
}

function applyPrintScale(scale) {
  document.documentElement.style.setProperty('--print-scale', scale.toFixed(2));
}

function syncDayTabsAndLabel() {
  const label = document.getElementById('activeDayLabel');
  const tabs = document.querySelectorAll('.day-tab');

  tabs.forEach((tab, idx) => {
    if (activeDays.includes(idx)) tab.classList.add('active');
    else tab.classList.remove('active');
  });

  if (activeDays.length === 0) {
    label.innerText = `📍 선택된 요일이 없습니다. 원하는 요일을 선택해 주세요.`;
    label.style.color = '#e67e22';
    return;
  }

  if (activeDays.length === 1) {
    label.innerText = `📍 ${dayNames[activeDays[0]]} 일정 편집 중`;
  } else {
    const selectedNames = activeDays
      .map((d) => dayNames[d].replace('요일', ''))
      .join(', ');
    label.innerText = `📍 [${selectedNames}] 동시 편집 중`;
  }
  label.style.color = '#4a90e2';
}

function getTargetDates() {
  const { startDate, endDate } = getSelectedRange();
  if (!startDate || !endDate) return [];

  const startMonth = parseInt(
    document.getElementById('startMonthSelect').value,
  );
  const startDay = parseInt(document.getElementById('startDaySelect').value);
  const endMonth = parseInt(document.getElementById('endMonthSelect').value);
  const endDay = parseInt(document.getElementById('endDaySelect').value);

  const rangeStart = new Date(
    startDate.getFullYear(),
    startMonth - 1,
    startDay,
  );
  let rangeEnd = new Date(endDate.getFullYear(), endMonth - 1, endDay);

  // [수정] 적용 범위가 연도를 넘어가는 경우(예: 11월~2월) rangeEnd가
  // rangeStart보다 앞서게 되어 반복 규칙이 전혀 적용되지 않는 문제를 방지.
  // rangeEnd가 rangeStart보다 이전이면 다음 해로 넘어가는 규칙으로 간주하고 1년을 더해준다.
  if (rangeEnd < rangeStart) {
    rangeEnd = new Date(rangeEnd);
    rangeEnd.setFullYear(rangeEnd.getFullYear() + 1);
  }

  const targets = [];
  const cursor = new Date(rangeStart);
  const safeEnd = rangeEnd < endDate ? rangeEnd : endDate;

  while (cursor <= safeEnd) {
    if (cursor >= startDate && activeDays.includes(cursor.getDay())) {
      targets.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return targets;
}

function renderItemInputs() {
  const container = document.getElementById('itemInputs');
  container.innerHTML = '';

  if (activeDays.length === 0) {
    container.innerHTML =
      '<div class="item-row"><span>선택된 요일이 없습니다.</span></div>';
    return;
  }

  const targetDates = getTargetDates();
  if (targetDates.length === 0) {
    container.innerHTML =
      '<div class="item-row"><span>선택한 범위 내에 해당 요일이 없습니다.</span></div>';
    return;
  }

  ensureSelectedRangeData();
  const baseDate = targetDates[0];
  const key = getDateKey(baseDate);
  const baseDay = baseDate.getDate();
  const currentItems = monthlyDatabase[key][baseDay] || [];

  currentItems.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.setAttribute('data-index', index);
    row.innerHTML = `
      <span class="drag-handle">☰</span>
      <input type="text" value="${item}" oninput="onItemChange(${index}, this.value)">
      <button type="button" class="item-remove-btn" onclick="removeItemInput(${index})">❌</button>
    `;
    container.appendChild(row);
  });
}

function initDragAndDrop() {
  const container = document.getElementById('itemInputs');
  Sortable.create(container, {
    handle: '.drag-handle',
    animation: 150,
    onEnd: function () {
      const rows = container.querySelectorAll('.item-row');
      const targetDates = getTargetDates();
      if (targetDates.length === 0) return;

      const baseDate = targetDates[0];
      const key = getDateKey(baseDate);
      const oldItems = monthlyDatabase[key][baseDate.getDate()] || [];
      const newItems = [];

      rows.forEach((row) => {
        const oldIndex = parseInt(row.getAttribute('data-index'));
        newItems.push(oldItems[oldIndex]);
      });

      targetDates.forEach((date) => {
        const dateKey = getDateKey(date);
        if (!monthlyDatabase[dateKey]) monthlyDatabase[dateKey] = {};
        monthlyDatabase[dateKey][date.getDate()] = JSON.parse(
          JSON.stringify(newItems),
        );
      });

      renderItemInputs();
      updateCalendar();
    },
  });
}

function onItemChange(index, value) {
  const targetDates = getTargetDates();

  targetDates.forEach((date) => {
    const key = getDateKey(date);
    if (!monthlyDatabase[key]) monthlyDatabase[key] = {};
    if (!monthlyDatabase[key][date.getDate()])
      monthlyDatabase[key][date.getDate()] = [];
    monthlyDatabase[key][date.getDate()][index] = value;
  });
  updateCalendar();
}

function addItemInput() {
  ensureSelectedRangeData();
  const targetDates = getTargetDates();

  if (targetDates.length === 0) {
    alert('현재 설정된 날짜 범위와 요일에 해당하는 날짜가 없습니다.');
    return;
  }

  targetDates.forEach((date) => {
    const key = getDateKey(date);
    if (!monthlyDatabase[key]) monthlyDatabase[key] = {};
    if (!monthlyDatabase[key][date.getDate()])
      monthlyDatabase[key][date.getDate()] = [];
    monthlyDatabase[key][date.getDate()].push('');
  });
  renderItemInputs();
  updateCalendar();
}

function removeItemInput(index) {
  ensureSelectedRangeData();
  const targetDates = getTargetDates();

  targetDates.forEach((date) => {
    const key = getDateKey(date);
    if (
      monthlyDatabase[key] &&
      monthlyDatabase[key][date.getDate()] &&
      monthlyDatabase[key][date.getDate()].length > 0
    ) {
      monthlyDatabase[key][date.getDate()].splice(index, 1);
    }
  });
  renderItemInputs();
  updateCalendar();
}

function updateCalendar() {
  const name = document.getElementById('studentName').value;
  const { startDate, endDate } = getSelectedRange();

  if (!startDate || !endDate) return;

  document.getElementById('calendarSubtitle').innerText =
    `${startDate.getFullYear()}.${(startDate.getMonth() + 1).toString().padStart(2, '0')}.${startDate.getDate().toString().padStart(2, '0')} ~ ${endDate.getFullYear()}.${(endDate.getMonth() + 1).toString().padStart(2, '0')}.${endDate.getDate().toString().padStart(2, '0')}`;

  if (name.trim() === '') {
    document.getElementById('calendarTitle').innerText =
      `공부 시간표를 작성해 주세요`;
  } else {
    document.getElementById('calendarTitle').innerText = `${name} 공부 시간표`;
  }

  const calendarBody = document.getElementById('calendarBody');
  calendarBody.innerHTML = '';

  const table = document.createElement('table');
  table.className = 'calendar-table';

  const thead = document.createElement('thead');
  thead.innerHTML = `
    <tr>
      <th>일</th>
      <th>월</th>
      <th>화</th>
      <th>수</th>
      <th>목</th>
      <th>금</th>
      <th>토</th>
    </tr>
  `;

  const tbody = document.createElement('tbody');
  const cursor = new Date(startDate);
  let row = document.createElement('tr');

  for (let i = 0; i < startDate.getDay(); i++) {
    const emptyCell = document.createElement('td');
    emptyCell.className = 'empty';
    row.appendChild(emptyCell);
  }

  while (cursor <= endDate) {
    if (row.childElementCount === 7) {
      tbody.appendChild(row);
      row = document.createElement('tr');
    }

    const cell = document.createElement('td');
    const day = cursor.getDay();
    if (day === 0) cell.className = 'sun-cell';
    else if (day === 6) cell.className = 'sat-cell';
    else cell.className = 'weekday-cell';

    const dateHeader = document.createElement('div');
    dateHeader.className = 'date-header';

    const monthTag = document.createElement('div');
    monthTag.className = 'date-month-tag';
    monthTag.innerText = `${(cursor.getMonth() + 1).toString().padStart(2, '0')}월`;

    const dayTag = document.createElement('div');
    dayTag.className = 'date-day-tag';
    dayTag.innerText = `${cursor.getDate()}일`;

    dateHeader.appendChild(monthTag);
    dateHeader.appendChild(dayTag);
    cell.appendChild(dateHeader);

    const key = getDateKey(cursor);
    const dayItems = monthlyDatabase[key]
      ? monthlyDatabase[key][cursor.getDate()]
      : [];

    if (dayItems && dayItems.length > 0) {
      const itemContainer = document.createElement('div');
      itemContainer.className = 'calendar-item-container';
      dayItems.forEach((item) => {
        if (item && item.trim() !== '') {
          const itemBox = document.createElement('div');
          itemBox.className = 'item-box';
          itemBox.innerText = item;
          itemBox.style.fontSize = currentFontSize;
          itemContainer.appendChild(itemBox);
        }
      });
      cell.appendChild(itemContainer);
    }

    row.appendChild(cell);
    cursor.setDate(cursor.getDate() + 1);
  }

  while (row.childElementCount < 7) {
    const emptyCell = document.createElement('td');
    emptyCell.className = 'empty';
    row.appendChild(emptyCell);
  }

  tbody.appendChild(row);
  table.appendChild(thead);
  table.appendChild(tbody);
  calendarBody.appendChild(table);
}

function clearAllData() {
  if (confirm('정말 모든 일정을 초기화하고 처음부터 새로 작성하시겠습니까?')) {
    document.getElementById('studentName').value = '';
    monthlyDatabase = {};
    initDateRangeInputs();
    ensureSelectedRangeData();
    activeDays = [1];
    syncDayTabsAndLabel();
    renderItemInputs();
    updateCalendar();
  }
}

function exportData() {
  const name = document.getElementById('studentName').value || '이름없음';
  const { startDate, endDate } = getSelectedRange();

  const packageData = {
    studentName: name,
    startDate: document.getElementById('startDateInput').value,
    endDate: document.getElementById('endDateInput').value,
    monthlyDatabase: monthlyDatabase,
    fontSize: currentFontSize,
  };

  const jsonString = JSON.stringify(packageData, null, 2);
  const blob = new Blob([jsonString], {
    type: 'application/json;charset=utf-8;',
  });
  const downloadAnchor = document.createElement('a');

  downloadAnchor.href = URL.createObjectURL(blob);
  downloadAnchor.setAttribute('download', `${name}_Gosu_Scheduling.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  document.body.removeChild(downloadAnchor);
}

function triggerFileInput() {
  document.getElementById('fileInput').click();
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const importedData = JSON.parse(e.target.result);

      if (!importedData || typeof importedData !== 'object') {
        throw new Error('Invalid format');
      }

      document.getElementById('studentName').value =
        importedData.studentName || '';

      if (importedData.monthlyDatabase) {
        monthlyDatabase = importedData.monthlyDatabase;
      } else {
        monthlyDatabase = {};
      }

      if (importedData.startDate) {
        document.getElementById('startDateInput').value =
          importedData.startDate;
      }
      if (importedData.endDate) {
        document.getElementById('endDateInput').value = importedData.endDate;
      }
      if (importedData.fontSize) {
        currentFontSize = importedData.fontSize;
        document.getElementById('globalFontSize').value = currentFontSize;
      }

      ensureSelectedRangeData();

      activeDays = [1];
      syncDayTabsAndLabel();

      renderItemInputs();
      updateCalendar();

      alert(
        `${importedData.studentName || '선택'} 학생의 일정을 안전하게 불러왔습니다!`,
      );
    } catch (err) {
      alert(
        '올바른 스케쥴 데이터 파일(.json)이 아니거나 파일이 손상되었습니다.',
      );
    }
  };
  reader.readAsText(file, 'utf-8');
  event.target.value = '';
}

function openPrintWindow() {
  window.print();
}

// ============================================================
// 🔐 Supabase 인증 및 접근 제어
// ============================================================

let supabaseClient = null;
let currentUser = null;

function getSupabaseClient() {
  if (typeof window.supabase === 'undefined') {
    alert(
      'Supabase 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해주세요.',
    );
    return null;
  }

  if (
    typeof SUPABASE_URL === 'undefined' ||
    typeof SUPABASE_ANON_KEY === 'undefined' ||
    !SUPABASE_URL ||
    !SUPABASE_ANON_KEY ||
    SUPABASE_URL.includes('YOUR_') ||
    SUPABASE_ANON_KEY.includes('YOUR_')
  ) {
    alert(
      '온라인 저장소 설정이 필요합니다.\njs/supabase-config.js 파일에 Supabase URL과 anon key를 입력해주세요.',
    );
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
    );
  }
  return supabaseClient;
}

function showAppShell() {
  const authScreen = document.getElementById('authScreen');
  const appShell = document.getElementById('appShell');
  if (authScreen) authScreen.classList.add('hidden');
  if (appShell) appShell.classList.add('is-ready');
}

function showAuthScreen(message = '로그인 정보를 입력해 주세요.') {
  const authScreen = document.getElementById('authScreen');
  const appShell = document.getElementById('appShell');
  if (authScreen) authScreen.classList.remove('hidden');
  if (appShell) appShell.classList.remove('is-ready');

  const authMessage = document.getElementById('authMessage');
  if (authMessage) authMessage.textContent = message;
}

async function initAuthFlow() {
  const client = getSupabaseClient();
  if (!client) {
    showAuthScreen('Supabase 연결이 필요합니다.');
    return;
  }

  const {
    data: { session },
  } = await client.auth.getSession();
  if (session) {
    currentUser = session.user;
    showAppShell();
    return;
  }

  showAuthScreen();

  client.auth.onAuthStateChange((event, session) => {
    if (session) {
      currentUser = session.user;
      showAppShell();
    } else {
      currentUser = null;
      showAuthScreen('로그아웃되었습니다. 다시 로그인해 주세요.');
    }
  });
}

async function handleAuthSubmit(mode) {
  const client = getSupabaseClient();
  if (!client) return;

  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  const messageEl = document.getElementById('authMessage');

  if (!email || !password) {
    if (messageEl) {
      messageEl.textContent = '이메일과 비밀번호를 모두 입력해 주세요.';
      messageEl.style.color = '#e74c3c';
    }
    return;
  }

  if (mode === 'signUp') {
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) {
      if (messageEl) {
        messageEl.textContent = error.message;
        messageEl.style.color = '#e74c3c';
      }
      return;
    }
    if (messageEl) {
      messageEl.textContent =
        '회원가입 요청이 완료되었습니다. 이메일 인증을 확인해 주세요.';
      messageEl.style.color = '#4a90e2';
    }
    return;
  }

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (error) {
    if (messageEl) {
      messageEl.textContent = error.message;
      messageEl.style.color = '#e74c3c';
    }
    return;
  }

  if (data?.session) {
    currentUser = data.session.user;
    showAppShell();
  }
}

async function saveToOnline() {
  const client = getSupabaseClient();
  if (!client) return;
  if (!currentUser) {
    alert('로그인한 사용자만 저장할 수 있습니다.');
    return;
  }

  const name =
    document.getElementById('studentName').value.trim() || '이름없음';
  const startDate = document.getElementById('startDateInput').value;
  const endDate = document.getElementById('endDateInput').value;

  const { error } = await client.from('schedules').insert([
    {
      owner_id: currentUser.id,
      student_name: name,
      start_date: startDate,
      end_date: endDate,
      monthly_database: monthlyDatabase,
      font_size: currentFontSize,
    },
  ]);

  if (error) {
    alert(`온라인 저장에 실패했습니다: ${error.message}`);
    return;
  }

  alert(`${name} 학생의 일정을 온라인에 저장했습니다!`);
}

async function openOnlineList() {
  const client = getSupabaseClient();
  if (!client) return;
  if (!currentUser) {
    alert('로그인한 사용자만 목록을 볼 수 있습니다.');
    return;
  }

  const modal = document.getElementById('onlineListModal');
  const body = document.getElementById('onlineListBody');
  modal.style.display = 'flex';
  body.innerHTML = '<p>불러오는 중...</p>';

  const { data, error } = await client
    .from('schedules')
    .select('id, student_name, start_date, end_date, created_at')
    .eq('owner_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    body.innerHTML = `<p>시간표를 불러오지 못했습니다: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    body.innerHTML = '<p>온라인에 저장된 시간표가 없습니다.</p>';
    return;
  }

  body.innerHTML = '';
  data.forEach((item) => {
    const createdAt = item.created_at
      ? new Date(item.created_at).toLocaleString('ko-KR')
      : '';

    const row = document.createElement('div');
    row.className = 'online-item-row';
    row.innerHTML = `
      <div class="online-item-info">
        <strong>${item.student_name}</strong>
        <span>${item.start_date} ~ ${item.end_date}</span>
        <span>${createdAt}</span>
      </div>
      <div class="online-item-actions">
        <button type="button" class="online-load-btn" data-id="${item.id}">불러오기</button>
        <button type="button" class="online-delete-btn" data-id="${item.id}">삭제</button>
      </div>
    `;
    body.appendChild(row);
  });

  body.querySelectorAll('.online-load-btn').forEach((btn) => {
    btn.addEventListener('click', () =>
      loadFromOnline(btn.getAttribute('data-id')),
    );
  });
  body.querySelectorAll('.online-delete-btn').forEach((btn) => {
    btn.addEventListener('click', () =>
      deleteFromOnline(btn.getAttribute('data-id')),
    );
  });
}

async function loadFromOnline(id) {
  const client = getSupabaseClient();
  if (!client) return;

  const { data, error } = await client
    .from('schedules')
    .select('*')
    .eq('id', id)
    .eq('owner_id', currentUser.id)
    .single();

  if (error || !data) {
    alert(`불러오기에 실패했습니다: ${error ? error.message : '데이터 없음'}`);
    return;
  }

  document.getElementById('studentName').value = data.student_name || '';
  monthlyDatabase = data.monthly_database || {};

  if (data.start_date) {
    document.getElementById('startDateInput').value = data.start_date;
  }
  if (data.end_date) {
    document.getElementById('endDateInput').value = data.end_date;
  }
  if (data.font_size) {
    currentFontSize = data.font_size;
    document.getElementById('globalFontSize').value = currentFontSize;
  }

  initRangeSelectors();
  ensureSelectedRangeData();

  activeDays = [1];
  syncDayTabsAndLabel();

  renderItemInputs();
  updateCalendar();
  closeOnlineList();

  alert(`${data.student_name || '선택'} 학생의 시간표를 불러왔습니다!`);
}

async function deleteFromOnline(id) {
  if (
    !confirm(`${data.student_name || '선택'} 학생의 시간표를 삭제하시겠습니까?`)
  )
    return;
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client
    .from('schedules')
    .delete()
    .eq('id', id)
    .eq('owner_id', currentUser.id);

  if (error) {
    alert(`삭제에 실패했습니다: ${error.message}`);
    return;
  }

  openOnlineList();
}

function closeOnlineList() {
  document.getElementById('onlineListModal').style.display = 'none';
}
