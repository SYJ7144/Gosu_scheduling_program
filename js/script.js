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

let activeDays = [1];
let currentFontSize = '9.5px';
let printScale = 0.9;

// 온라인 저장 목록 원본 보관용
let onlineSchedulesData = [];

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

  if (!startDate || !endDate) return;

  const startMonthSelect = document.getElementById('startMonthSelect');
  const endMonthSelect = document.getElementById('endMonthSelect');

  const availableMonths = [];
  let curr = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
  const endLimit = new Date(endDate.getFullYear(), endDate.getMonth(), 1);

  while (curr <= endLimit) {
    availableMonths.push({
      year: curr.getFullYear(),
      month: curr.getMonth() + 1,
    });
    curr.setMonth(curr.getMonth() + 1);
  }

  startMonthSelect.innerHTML = '';
  endMonthSelect.innerHTML = '';

  availableMonths.forEach((m) => {
    startMonthSelect.appendChild(new Option(`${m.month}월`, m.month));
    endMonthSelect.appendChild(new Option(`${m.month}월`, m.month));
  });

  startMonthSelect.value = startDate.getMonth() + 1;
  endMonthSelect.value = endDate.getMonth() + 1;

  updateDayOptions('start');
  updateDayOptions('end');

  const startDaySelect = document.getElementById('startDaySelect');
  const endDaySelect = document.getElementById('endDaySelect');
  if (startDaySelect) startDaySelect.value = startDate.getDate();
  if (endDaySelect) endDaySelect.value = endDate.getDate();
}

function updateDayOptions(type) {
  const startDate = parseDateInput(
    document.getElementById('startDateInput').value,
  );
  const endDate = parseDateInput(document.getElementById('endDateInput').value);
  if (!startDate || !endDate) return;

  const monthSelect = document.getElementById(
    type === 'start' ? 'startMonthSelect' : 'endMonthSelect',
  );
  const daySelect = document.getElementById(
    type === 'start' ? 'startDaySelect' : 'endDaySelect',
  );

  const selectedMonth = parseInt(monthSelect.value);
  const prevDayVal = parseInt(daySelect.value) || 1;

  let targetYear = startDate.getFullYear();
  if (selectedMonth < startDate.getMonth() + 1) {
    targetYear = endDate.getFullYear();
  }

  const lastDayOfMonth = new Date(targetYear, selectedMonth, 0).getDate();
  let minDay = 1;
  let maxDay = lastDayOfMonth;

  if (selectedMonth === startDate.getMonth() + 1) {
    minDay = startDate.getDate();
  }
  if (selectedMonth === endDate.getMonth() + 1) {
    maxDay = endDate.getDate();
  }

  daySelect.innerHTML = '';
  for (let d = minDay; d <= maxDay; d++) {
    daySelect.appendChild(new Option(`${d}일`, d));
  }

  if (prevDayVal >= minDay && prevDayVal <= maxDay) {
    daySelect.value = prevDayVal;
  } else {
    daySelect.value = minDay;
  }
}

function onStartMonthChange() {
  updateDayOptions('start');
  onCustomRangeSelect();
}

function onEndMonthChange() {
  updateDayOptions('end');
  onCustomRangeSelect();
}

function onCalendarRangeChange() {
  const startDate = parseDateInput(
    document.getElementById('startDateInput').value,
  );
  if (startDate) {
    const endDateInput = document.getElementById('endDateInput');
    const syncedEnd = new Date(startDate);
    syncedEnd.setDate(syncedEnd.getDate() + 30);
    endDateInput.value = formatDateInput(syncedEnd);
  }

  initRangeSelectors();
  ensureSelectedRangeData();
  renderItemInputs();
  updateCalendar();
}

function onCustomRangeSelect() {
  ensureSelectedRangeData();
  renderItemInputs();
  updateCalendar();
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

  let startYear = startDate.getFullYear();
  if (startMonth < startDate.getMonth() + 1) startYear = endDate.getFullYear();

  let endYear = startDate.getFullYear();
  if (endMonth < startDate.getMonth() + 1) endYear = endDate.getFullYear();

  const rangeStart = new Date(startYear, startMonth - 1, startDay);
  const rangeEnd = new Date(endYear, endMonth - 1, endDay);

  const targets = [];
  const cursor = new Date(rangeStart);

  while (cursor <= rangeEnd) {
    if (
      cursor >= startDate &&
      cursor <= endDate &&
      activeDays.includes(cursor.getDay())
    ) {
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
    initRangeSelectors();
    ensureSelectedRangeData();
    activeDays = [1];
    syncDayTabsAndLabel();
    renderItemInputs();
    updateCalendar();
  }
}

function exportData() {
  const name = document.getElementById('studentName').value || '이름없음';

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

      initRangeSelectors();
      ensureSelectedRangeData();

      activeDays = [1];
      syncDayTabsAndLabel();

      renderItemInputs();
      updateCalendar();

      alert(
        `${importedData.studentName || '선택'} 학생의 시간표를 안전하게 불러왔습니다!`,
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
// 🔐 Supabase 인증 및 온라인 기능 (검색 기능 추가)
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
    !SUPABASE_ANON_KEY
  ) {
    alert(
      '시간표 저장소 설정이 필요합니다.\njs/supabase-config.js 파일의 설정을 확인해주세요.',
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

async function handleLogout() {
  const client = getSupabaseClient();
  if (!client) return;

  if (confirm('로그아웃하시겠습니까?')) {
    const { error } = await client.auth.signOut();
    if (error) {
      alert(`로그아웃 오류: ${error.message}`);
    } else {
      currentUser = null;
      showAuthScreen('로그아웃되었습니다.');
    }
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

  // 기본값: 설정된 달력 기간
  let startDate = document.getElementById('startDateInput').value;
  let endDate = document.getElementById('endDateInput').value;

  // 💡 실제로 데이터(일정)가 존재하는 날짜들 추출
  const filledDates = [];

  for (const dateKey in monthlyDatabase) {
    const [year, monthIdx] = dateKey.split('_').map(Number);
    const dayMap = monthlyDatabase[dateKey];

    if (!dayMap) continue;

    for (const day in dayMap) {
      const items = dayMap[day];
      const hasContent =
        Array.isArray(items) &&
        items.some((item) => item && item.trim() !== '');

      if (hasContent) {
        filledDates.push(new Date(year, monthIdx, parseInt(day)));
      }
    }
  }

  // 💡 데이터가 존재하는 첫날과 마지막날로 범위 설정 (저장 목록에 이 기간으로 표기됨)
  if (filledDates.length > 0) {
    filledDates.sort((a, b) => a - b);

    const firstDate = filledDates[0];
    const lastDate = filledDates[filledDates.length - 1];

    startDate = formatDateInput(firstDate);
    endDate = formatDateInput(lastDate);
  }

  // 데이터베이스 저장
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

  alert(`${name} 학생의 시간표를 저장했습니다`);

  if (
    document.getElementById('appShell').classList.contains('show-online-panel')
  ) {
    fetchOnlineSchedules();
  }
}

function toggleOnlineList() {
  const appShell = document.getElementById('appShell');
  if (appShell.classList.contains('show-online-panel')) {
    closeOnlineList();
  } else {
    openOnlineList();
  }
}

async function openOnlineList() {
  const client = getSupabaseClient();
  if (!client) return;
  if (!currentUser) {
    alert('로그인한 사용자만 목록을 볼 수 있습니다.');
    return;
  }

  const appShell = document.getElementById('appShell');
  appShell.classList.add('show-online-panel');

  // 검색창 초기화
  const searchInput = document.getElementById('onlineSearchInput');
  if (searchInput) searchInput.value = '';

  fetchOnlineSchedules();
}

async function fetchOnlineSchedules() {
  const client = getSupabaseClient();
  const body = document.getElementById('onlineListBody');
  body.innerHTML = '<div class="online-loading">☁️ 목록을 불러오는 중...</div>';

  // 💡 eq('owner_id', currentUser.id) 필터를 제거하여 전체 시간표 목록 조회
  const { data, error } = await client
    .from('schedules')
    .select('id, student_name, start_date, end_date, created_at')
    //.eq('owner_id', currentUser.id);
    .order('created_at', { ascending: false });

  if (error) {
    body.innerHTML = `<div class="online-empty">시간표를 불러오지 못했습니다.<br><small>${error.message}</small></div>`;
    return;
  }

  // 데이터 원본 보관
  onlineSchedulesData = data || [];
  filterOnlineSchedules();
}

// 🔍 [검색 기능] 입력값 필터링
// 🔍 [검색 기능] 학생 이름 전용 필터링
function filterOnlineSchedules() {
  const searchInput = document.getElementById('onlineSearchInput');
  const keyword = searchInput ? searchInput.value.trim().toLowerCase() : '';

  // 검색어가 비어 있으면 전체 목록 출력
  if (!keyword) {
    renderOnlineSchedules(onlineSchedulesData);
    return;
  }

  // 오직 학생 이름(student_name)에 검색어가 포함되어 있는지 확인
  const filtered = onlineSchedulesData.filter((item) => {
    const name = (item.student_name || '').toLowerCase();
    return name.includes(keyword);
  });

  renderOnlineSchedules(filtered);
}

// 📜 [목록 렌더링]
function renderOnlineSchedules(list) {
  const body = document.getElementById('onlineListBody');

  if (!list || list.length === 0) {
    body.innerHTML =
      '<div class="online-empty">🔍 검색된 시간표가 없습니다.</div>';
    return;
  }

  body.innerHTML = '';
  list.forEach((item) => {
    const createdAt = item.created_at
      ? new Date(item.created_at).toLocaleDateString('ko-KR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

    const row = document.createElement('div');
    row.className = 'online-card';
    row.innerHTML = `
      <div class="online-card-main">
        <div class="online-card-title">
          <span class="student-badge">학생</span>
          <strong>${item.student_name || '이름 없음'}</strong>
        </div>
        <div class="online-card-meta">
          <span>📅 ${item.start_date} ~ ${item.end_date}</span>
          <span>🕒 ${createdAt}</span>
        </div>
      </div>
      <div class="online-card-actions">
        <button type="button" class="btn-card-load" data-id="${item.id}">불러오기</button>
        <button type="button" class="btn-card-delete" data-id="${item.id}">삭제</button>
      </div>
    `;
    body.appendChild(row);
  });

  body.querySelectorAll('.btn-card-load').forEach((btn) => {
    btn.addEventListener('click', () =>
      loadFromOnline(btn.getAttribute('data-id')),
    );
  });
  body.querySelectorAll('.btn-card-delete').forEach((btn) => {
    btn.addEventListener('click', () =>
      deleteFromOnline(btn.getAttribute('data-id')),
    );
  });
}

async function loadFromOnline(id) {
  const client = getSupabaseClient();
  if (!client) return;

  // 💡 eq('owner_id', currentUser.id) 필터를 제거하여 다른 사용자의 시간표도 ID로 불러오기
  const { data, error } = await client
    .from('schedules')
    .select('*')
    .eq('id', id)
    //.eq('owner_id', currentUser.id)
    .single();

  if (error || !data) {
    alert(`불러오기에 실패했습니다: ${error ? error.message : '데이터 없음'}`);
    return;
  }

  document.getElementById('studentName').value = data.student_name || '';
  monthlyDatabase = data.monthly_database || {};

  // 저장된 start_date를 기준으로 30일 뒤(+30일)를 계산하여 한 달 전체 달력으로 지정
  if (data.start_date) {
    const sDate = parseDateInput(data.start_date);
    if (sDate) {
      const eDate = new Date(sDate);
      eDate.setDate(eDate.getDate() + 30);

      document.getElementById('startDateInput').value = formatDateInput(sDate);
      document.getElementById('endDateInput').value = formatDateInput(eDate);
    }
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

  alert(`${data.student_name || '선택'} 학생의 시간표를 불러왔습니다!`);
}

async function deleteFromOnline(id) {
  if (!confirm('선택한 학생의 시간표를 삭제하시겠습니까?')) return;
  const client = getSupabaseClient();
  if (!client) return;

  // 💡 본인이 아닌 누구나 삭제할 수 있게 하려면 owner_id 조건 제거
  const { error } = await client.from('schedules').delete().eq('id', id); //.eq('owner_id', currentUser.id);

  if (error) {
    alert(`삭제에 실패했습니다: ${error.message}`);
    return;
  }

  fetchOnlineSchedules();
}

function closeOnlineList() {
  document.getElementById('appShell').classList.remove('show-online-panel');
}
