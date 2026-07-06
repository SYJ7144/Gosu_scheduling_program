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
  initYearMonthSelect();
  initDaySelect(); // 날짜 범위 select 초기화
  checkAndInitCurrentMonthData();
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

// 💡 추가: 월별 마지막 날짜를 계산하여 시작일/종료일 Select 박스 동적 생성
function initDaySelect() {
  const year = parseInt(document.getElementById('yearSelect').value);
  const month = parseInt(document.getElementById('monthSelect').value);
  const lastDate = new Date(year, month + 1, 0).getDate();

  const startDaySelect = document.getElementById('startDaySelect');
  const endDaySelect = document.getElementById('endDaySelect');

  const prevStart = startDaySelect.value;
  const prevEnd = endDaySelect.value;

  startDaySelect.innerHTML = '';
  endDaySelect.innerHTML = '';

  for (let i = 1; i <= lastDate; i++) {
    let optStart = document.createElement('option');
    optStart.value = i;
    optStart.innerText = i + '일';
    startDaySelect.appendChild(optStart);

    let optEnd = document.createElement('option');
    optEnd.value = i;
    optEnd.innerText = i + '일';
    endDaySelect.appendChild(optEnd);
  }

  // 이전 선택값 복원 또는 기본값 설정 (1일 ~ 말일)
  startDaySelect.value = prevStart && prevStart <= lastDate ? prevStart : 1;
  endDaySelect.value = prevEnd && prevEnd <= lastDate ? prevEnd : lastDate;
}

function getCurrentKey() {
  const y = document.getElementById('yearSelect').value;
  const m = document.getElementById('monthSelect').value;
  return `${y}_${m}`;
}

// 💡 변경: 데이터 저장 구조를 0~6(요일)이 아닌 1~31(날짜) 기반으로 초기화
function checkAndInitCurrentMonthData() {
  const key = getCurrentKey();
  const year = parseInt(document.getElementById('yearSelect').value);
  const month = parseInt(document.getElementById('monthSelect').value);
  const lastDate = new Date(year, month + 1, 0).getDate();

  if (!monthlyDatabase[key]) {
    monthlyDatabase[key] = {};
  }

  for (let i = 1; i <= lastDate; i++) {
    if (!monthlyDatabase[key][i]) {
      monthlyDatabase[key][i] = [];
    }
  }
}

function onYearMonthChange() {
  initDaySelect();
  checkAndInitCurrentMonthData();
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

// 💡 추가: 현재 선택된 [날짜 범위]와 [요일]에 해당하는 실제 날짜 배열을 구하는 헬퍼 함수
function getTargetDates() {
  const year = parseInt(document.getElementById('yearSelect').value);
  const month = parseInt(document.getElementById('monthSelect').value);
  const startDay = parseInt(document.getElementById('startDaySelect').value);
  const endDay = parseInt(document.getElementById('endDaySelect').value);

  let targets = [];
  if (isNaN(startDay) || isNaN(endDay) || startDay > endDay) return targets;

  for (let d = startDay; d <= endDay; d++) {
    const dateObj = new Date(year, month, d);
    const dayOfWeek = dateObj.getDay(); // 0: 일 ~ 6: 토
    if (activeDays.includes(dayOfWeek)) {
      targets.push(d);
    }
  }
  return targets;
}

// 💡 변경: 범위 내 조건에 맞는 '첫 번째 날짜'의 데이터를 기준으로 사이드바 인풋을 렌더링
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

  const targetDates = getTargetDates();
  if (targetDates.length === 0) {
    container.innerHTML =
      '<div class="item-row"><span>선택한 범위 내에 해당 요일이 없습니다.</span></div>';
    return;
  }

  // 대표로 범위 내 매칭되는 첫 번째 날짜의 일정을 기준으로 표시
  const baseDate = targetDates[0];
  let currentItems = monthlyDatabase[key][baseDate] || [];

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

// 💡 변경: 드래그 앤 드롭 시 범위 내 타겟 날짜 전체에 순서 동기화
function initDragAndDrop() {
  const container = document.getElementById('itemInputs');
  Sortable.create(container, {
    handle: '.drag-handle',
    animation: 150,
    onEnd: function () {
      const rows = container.querySelectorAll('.item-row');
      const key = getCurrentKey();
      const targetDates = getTargetDates();
      if (targetDates.length === 0) return;

      const baseDate = targetDates[0];
      const oldItems = monthlyDatabase[key][baseDate];
      let newItems = [];

      rows.forEach((row) => {
        const oldIndex = parseInt(row.getAttribute('data-index'));
        newItems.push(oldItems[oldIndex]);
      });

      // 범위 내 모든 대상 날짜에 적용
      targetDates.forEach((date) => {
        monthlyDatabase[key][date] = JSON.parse(JSON.stringify(newItems));
      });

      renderItemInputs();
      updateCalendar();
    },
  });
}

// 💡 변경: 내용 수정 시 범위 내 타겟 날짜 전체에 실시간 전파
function onItemChange(index, value) {
  const key = getCurrentKey();
  const targetDates = getTargetDates();

  targetDates.forEach((date) => {
    if (!monthlyDatabase[key][date]) monthlyDatabase[key][date] = [];
    monthlyDatabase[key][date][index] = value;
  });
  updateCalendar();
}

// 💡 변경: 항목 추가 시 범위 내 타겟 날짜 전체에 푸시
function addItemInput() {
  const key = getCurrentKey();
  checkAndInitCurrentMonthData();
  const targetDates = getTargetDates();

  if (targetDates.length === 0) {
    alert('현재 설정된 날짜 범위와 요일에 해당하는 날짜가 없습니다.');
    return;
  }

  targetDates.forEach((date) => {
    monthlyDatabase[key][date].push('');
  });
  renderItemInputs();
  updateCalendar();
}

// 💡 변경: 항목 삭제 시 범위 내 타겟 날짜 전체에서 삭제
function removeItemInput(index) {
  const key = getCurrentKey();
  checkAndInitCurrentMonthData();
  const targetDates = getTargetDates();

  targetDates.forEach((date) => {
    if (monthlyDatabase[key][date] && monthlyDatabase[key][date].length > 0) {
      monthlyDatabase[key][date].splice(index, 1);
    }
  });
  renderItemInputs();
  updateCalendar();
}

// 💡 변경: 달력을 그릴 때 `j`(요일)가 아니라 `dateCounter`(현재 날짜)를 기준으로 매핑
function updateCalendar() {
  const name = document.getElementById('studentName').value;
  const year = parseInt(document.getElementById('yearSelect').value);
  const month = parseInt(document.getElementById('monthSelect').value);

  if (isNaN(year) || isNaN(month)) return;

  document.getElementById('calendarSubtitle').innerText =
    `${year}년 ${(month + 1).toString().padStart(2, '0')}월`;

  if (name.trim() === '') {
    document.getElementById('calendarTitle').innerText =
      `공부 시간표를 작성해 주세요`;
  } else {
    document.getElementById('calendarTitle').innerText = `${name} 공부 시간표`;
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
        dateNumDiv.innerText = dateCounter + '일';
        cell.appendChild(dateNumDiv);

        // 💡 핵심 변경: 데이터베이스에서 요일(j)이 아닌 날짜(dateCounter)로 데이터를 가져옴
        let dayItems = monthlyDatabase[currentKey]
          ? monthlyDatabase[currentKey][dateCounter]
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
    initDaySelect();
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
        monthlyDatabase =
          importedData.importedData || importedData.monthlyDatabase;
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

      initDaySelect();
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
  event.target.value = '';
}

function openPrintWindow() {
  window.print();
}
