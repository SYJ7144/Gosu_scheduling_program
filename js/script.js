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

// 다중 선택된 요일 배열 (기본값: 월요일=1)
let activeDays = [1];
let currentFontSize = '9px';

const today = new Date();
let currentYear = today.getFullYear();
let currentMonth = today.getMonth();

// 페이지 준비 완료 시 구동
window.onload = function () {
  initYearMonthSelect();
  checkAndInitCurrentMonthData();
  initDragAndDrop();
  renderItemInputs();
  updateCalendar();
};

function initYearMonthSelect() {
  const yearSelect = document.getElementById('yearSelect');
  const monthSelect = document.getElementById('monthSelect');

  for (let i = currentYear - 2; i <= currentYear + 2; i++) {
    let opt = document.createElement('option');
    opt.value = i;
    opt.innerText = i + '년';
    if (i === currentYear) opt.selected = true;
    yearSelect.appendChild(opt);
  }

  for (let i = 0; i < 12; i++) {
    let opt = document.createElement('option');
    opt.value = i;
    opt.innerText = i + 1 + '월';
    if (i === currentMonth) opt.selected = true;
    monthSelect.appendChild(opt);
  }
}

function getCurrentKey() {
  const y = document.getElementById('yearSelect').value;
  const m = document.getElementById('monthSelect').value;
  return `${y}_${m}`;
}

function checkAndInitCurrentMonthData() {
  const key = getCurrentKey();
  if (!monthlyDatabase[key]) {
    monthlyDatabase[key] = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  }
  // 각 요일 배열이 누락되었을 경우를 대비한 안전장치
  for (let i = 0; i < 7; i++) {
    if (!monthlyDatabase[key][i]) {
      monthlyDatabase[key][i] = [];
    }
  }
}

function onYearMonthChange() {
  checkAndInitCurrentMonthData();
  renderItemInputs();
  updateCalendar();
}

// 요일 탭 토글 (다중 선택/해제 로직)
// 요일 탭 토글 (다중 선택/해제 로직 개선)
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

// 전체 글자 크기 변경 제어
function changeGlobalFontSize(size) {
  currentFontSize = size;
  updateCalendar();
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

// 사이드바 목록 그리기
function renderItemInputs() {
  const container = document.getElementById('itemInputs');
  container.innerHTML = '';

  const key = getCurrentKey();
  checkAndInitCurrentMonthData();

  if (activeDays.length === 0) {
    container.innerHTML =
      '<div class="item-row"><span>선택된 요일이 없습니다.</span></div>';
    return;
  }

  const baseDay = activeDays[0];
  let currentItems = monthlyDatabase[key][baseDay] || [];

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

// 드래그앤드롭 이벤트 리스너 바인딩
function initDragAndDrop() {
  const container = document.getElementById('itemInputs');
  Sortable.create(container, {
    handle: '.drag-handle',
    animation: 150,
    onEnd: function () {
      const rows = container.querySelectorAll('.item-row');
      const key = getCurrentKey();
      const baseDay = activeDays[0];
      const oldItems = monthlyDatabase[key][baseDay];
      let newItems = [];

      rows.forEach((row) => {
        const oldIndex = parseInt(row.getAttribute('data-index'));
        newItems.push(oldItems[oldIndex]);
      });

      // 데이터 오염 방지를 위해 참조를 끊고 깊은 복사로 모든 선택 요일에 동기화
      activeDays.forEach((day) => {
        monthlyDatabase[key][day] = JSON.parse(JSON.stringify(newItems));
      });

      renderItemInputs();
      updateCalendar();
    },
  });
}

// 내용 수정 시 선택된 모든 요일에 실시간 전파
function onItemChange(index, value) {
  const key = getCurrentKey();
  activeDays.forEach((day) => {
    if (!monthlyDatabase[key][day]) monthlyDatabase[key][day] = [];
    monthlyDatabase[key][day][index] = value;
  });
  updateCalendar();
}

// 항목 추가
function addItemInput() {
  const key = getCurrentKey();
  checkAndInitCurrentMonthData();

  activeDays.forEach((day) => {
    monthlyDatabase[key][day].push('');
  });
  renderItemInputs();
  updateCalendar();
}

// 항목 삭제
function removeItemInput(index) {
  const key = getCurrentKey();
  checkAndInitCurrentMonthData();

  activeDays.forEach((day) => {
    if (monthlyDatabase[key][day] && monthlyDatabase[key][day].length > 0) {
      monthlyDatabase[key][day].splice(index, 1);
    }
  });
  renderItemInputs();
  updateCalendar();
}

// 달력 엔진
function updateCalendar() {
  const name = document.getElementById('studentName').value;
  const year = parseInt(document.getElementById('yearSelect').value);
  const month = parseInt(document.getElementById('monthSelect').value);

  if (isNaN(year) || isNaN(month)) return;

  document.getElementById('calendarTitle').innerText =
    `${year}년 ${(month + 1).toString().padStart(2, '0')}월 스케쥴러`;

  if (name.trim() === '') {
    document.getElementById('calendarSubtitle').innerText =
      `✨ 월간 시간표를 작성해 주세요`;
  } else {
    document.getElementById('calendarSubtitle').innerText =
      `✨ ${name} 학생의 월간 시간표`;
  }

  const firstDayIndex = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();
  const calendarBody = document.getElementById('calendarBody');
  calendarBody.innerHTML = '';

  let dateCounter = 1;
  const currentKey = getCurrentKey();

  for (let i = 0; i < 6; i++) {
    let row = document.createElement('tr');
    let rowHasData = false;

    for (let j = 0; j < 7; j++) {
      let cell = document.createElement('td');

      if (i === 0 && j < firstDayIndex) {
        cell.className = 'empty';
      } else if (dateCounter > lastDate) {
        cell.className = 'empty';
      } else {
        rowHasData = true;
        if (j === 0) cell.className = 'sun-cell';
        else if (j === 6) cell.className = 'sat-cell';
        else cell.className = 'weekday-cell';

        let dateNumDiv = document.createElement('div');
        dateNumDiv.className = 'date-num';
        dateNumDiv.innerText = dateCounter;
        cell.appendChild(dateNumDiv);

        let dayItems = monthlyDatabase[currentKey]
          ? monthlyDatabase[currentKey][j]
          : [];
        if (dayItems && dayItems.length > 0) {
          let itemContainer = document.createElement('div');
          itemContainer.className = 'calendar-item-container';
          dayItems.forEach((item) => {
            if (item && item.trim() !== '') {
              let itemBox = document.createElement('div');
              itemBox.className = 'item-box';
              itemBox.innerText = item;
              itemBox.style.fontSize = currentFontSize;
              itemContainer.appendChild(itemBox);
            }
          });
          cell.appendChild(itemContainer);
        }
        dateCounter++;
      }
      row.appendChild(cell);
    }
    if (rowHasData) calendarBody.appendChild(row);
  }
}

function clearAllData() {
  if (confirm('정말 모든 일정을 초기화하고 처음부터 새로 작성하시겠습니까?')) {
    document.getElementById('studentName').value = '';
    monthlyDatabase = {};
    checkAndInitCurrentMonthData();
    activeDays = [1];
    syncDayTabsAndLabel();

    renderItemInputs();
    updateCalendar();
  }
}

function exportData() {
  const name = document.getElementById('studentName').value || '이름없음';
  const year = document.getElementById('yearSelect').value;
  const month = document.getElementById('monthSelect').value;

  const packageData = {
    studentName: name,
    year: year,
    month: month,
    monthlyDatabase: monthlyDatabase,
    fontSize: currentFontSize,
  };

  const jsonString = JSON.stringify(packageData, null, 2);
  const blob = new Blob([jsonString], {
    type: 'application/json;charset=utf-8;',
  });
  const downloadAnchor = document.createElement('a');

  downloadAnchor.href = URL.createObjectURL(blob);
  downloadAnchor.setAttribute('download', `${name}_Pk_Gosu_Scheduling.json`);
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

      // 불러온 데이터 검증 안전장치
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

      if (importedData.year)
        document.getElementById('yearSelect').value = importedData.year;
      if (importedData.month)
        document.getElementById('monthSelect').value = importedData.month;
      if (importedData.fontSize) {
        currentFontSize = importedData.fontSize;
        document.getElementById('globalFontSize').value = currentFontSize;
      }

      // 데이터를 새로 바인딩한 후 구조 재확인 및 정비
      checkAndInitCurrentMonthData();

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
  event.target.value = ''; // 동일 파일 재업로드 가능하도록 초기화
}

function openPrintWindow() {
  window.print();
}
