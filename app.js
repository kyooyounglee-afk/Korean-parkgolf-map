/* ============================================================
   대한민국 파크골프장 지도 - Application Logic
   ============================================================ */

// ============================================================
// 상태 관리
// ============================================================
const state = {
    map: null,
    markers: {},
    currentFilter: 'all',
    currentSearch: '',
    selectedId: null,
    markersGroup: null,
    activeInfoId: null
};

// DOM 요소 캐싱
const dom = {
    loading: document.getElementById('loading-screen'),
    map: document.getElementById('map'),
    detailPanel: document.getElementById('detail-panel'),
    dpRegion: document.getElementById('dp-region'),
    dpName: document.getElementById('dp-name'),
    dpAddress: document.getElementById('dp-address'),
    dpBasicInfo: document.getElementById('dp-basic-info'),
    dpCourseInfo: document.getElementById('dp-course-info'),
    dpHours: document.getElementById('dp-hours'),
    dpFee: document.getElementById('dp-fee'),
    dpPhone: document.getElementById('dp-phone'),
    dpDescription: document.getElementById('dp-description'),
    dpFacilities: document.getElementById('dp-facilities'),
    dpAmenities: document.getElementById('dp-amenities'),
    dpWebsite: document.getElementById('dp-website'),
    dpDirection: document.getElementById('dp-direction'),
    dpClose: document.getElementById('dp-close'),
    sidebar: document.getElementById('sidebar'),
    sidebarClose: document.getElementById('sidebar-close'),
    menuToggle: document.getElementById('menu-toggle'),
    listContainer: document.getElementById('list-container'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    resultCount: document.getElementById('result-count'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    myLocationBtn: document.getElementById('my-location-btn'),
    modal: document.getElementById('detail-modal'),
    modalClose: document.querySelector('.modal-close'),
    modalBackdrop: document.querySelector('.modal-backdrop'),
    detailContent: document.getElementById('detail-content'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message')
};

// ============================================================
// 유틸리티 함수
// ============================================================
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function highlightText(text, query) {
    if (!query.trim()) return escapeHtml(text);
    const q = query.trim().toLowerCase();
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return escapeHtml(text);
    
    const before = escapeHtml(text.substring(0, idx));
    const matched = escapeHtml(text.substring(idx, idx + q.length));
    const after = escapeHtml(text.substring(idx + q.length));
    
    return `${before}<span class="matched">${matched}</span>${after}`;
}

// ============================================================
// 지역 매핑 (데이터의 region 값을 필터 값에 매핑)
// ============================================================
function getRegionGroup(region) {
    const map = {
        '서울': '서울',
        '부산': '경상',
        '대구': '경상',
        '인천': '경기',
        '광주': '전라',
        '대전': '충청',
        '울산': '경상',
        '경기': '경기',
        '강원': '강원',
        '충북': '충청',
        '충남': '충청',
        '전북': '전라',
        '전남': '전라',
        '경북': '경상',
        '경남': '경상',
        '제주': '제주'
    };
    return map[region] || region;
}

function getRegionIcon(region) {
    const icons = {
        '서울': 'fa-city',
        '경기': 'fa-mountain',
        '강원': 'fa-snowflake',
        '충청': 'fa-tree',
        '전라': 'fa-leaf',
        '경상': 'fa-mountain-sun',
        '제주': 'fa-umbrella-beach'
    };
    return icons[region] || 'fa-map-pin';
}

function getRegionColor(region) {
    const colors = {
        '서울': '#E53935',
        '경기': '#43A047',
        '강원': '#1E88E5',
        '충청': '#8E24AA',
        '전라': '#FB8C00',
        '경상': '#00897B',
        '제주': '#5C6BC0'
    };
    return colors[region] || 'var(--primary)';
}

// ============================================================
// 초기화
// ============================================================
function init() {
    initMap();
    initMarkers();
    initEventListeners();
    initSidebar();
    
    // 로딩 화면 제거
    setTimeout(() => {
        dom.loading.classList.add('hidden');
    }, 800);
    
    updateResultCount();
}

// ============================================================
// 지도 초기화
// ============================================================
function initMap() {
    const center = [36.3, 127.5];
    
    state.map = L.map('map', {
        center: center,
        zoom: 7.2,
        zoomControl: false,
        attributionControl: false
    });
    
    L.control.zoom({ position: 'bottomright' }).addTo(state.map);
    L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(state.map);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
        minZoom: 6
    }).addTo(state.map);
    
    state.markersGroup = L.layerGroup().addTo(state.map);
}

// ============================================================
// 마커 및 팝업 생성
// ============================================================
function createRegionLabel(region) {
    const regionGroup = getRegionGroup(region);
    return {
        icon: getRegionIcon(regionGroup),
        cls: `marker-${regionGroup}`,
        markerCls: regionGroup
    };
}

function createMarkerIcon(course) {
    const regionGroup = getRegionGroup(course.region);
    const label = createRegionLabel(course.region);
    return L.divIcon({
        className: `custom-marker ${label.cls}`,
        html: `<i class="fas ${label.icon}"></i>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -40]
    });
}

function createPopupContent(course) {
    const regionGroup = getRegionGroup(course.region);
    const hours = course.hours.weekday || '';
    
    return `
        <div class="popup-content">
            <h3>${escapeHtml(course.name)}</h3>
            <span class="popup-category" style="background: ${getRegionColor(regionGroup)}22; color: ${getRegionColor(regionGroup)}">
                ${escapeHtml(course.region)} | ${course.holes}홀
            </span>
            <div class="popup-address">
                <i class="fas fa-map-pin" style="font-size:0.75rem;color:var(--text-light)"></i> 
                ${escapeHtml(course.address)}
            </div>
            <div class="popup-hours">
                <i class="far fa-clock" style="font-size:0.75rem"></i> 
                ${hours}
                ${course.hours.holiday ? `<br><span style="color:var(--accent)">${escapeHtml(course.hours.holiday)}</span>` : ''}
            </div>
            <button class="popup-btn" onclick="showDetailPanel(${course.id})">
                <i class="fas fa-info-circle"></i> 상세정보
            </button>
        </div>
    `;
}

function initMarkers() {
    parkgolfCourses.forEach(course => {
        const marker = L.marker([course.lat, course.lng], {
            icon: createMarkerIcon(course)
        });
        
        marker.bindPopup(createPopupContent(course), {
            className: 'custom-popup',
            closeButton: true,
            maxWidth: 320,
            minWidth: 280
        });
        
        marker.on('click', function() {
            showDetailPanel(course.id);
            highlightSidebarItem(course.id);
            state.selectedId = course.id;
        });
        
        course._marker = marker;
        state.markers[course.id] = marker;
        state.markersGroup.addLayer(marker);
    });
}

// ============================================================
// 우측 상세 정보 패널
// ============================================================
function showDetailPanel(id) {
    const course = parkgolfCourses.find(m => m.id === id);
    if (!course) return;
    
    state.activeInfoId = id;
    
    // 지역 배지
    dom.dpRegion.textContent = course.region;
    dom.dpRegion.className = `region-badge`;
    dom.dpRegion.style.background = getRegionColor(getRegionGroup(course.region));
    
    // 이름
    dom.dpName.textContent = course.name;
    
    // 주소
    dom.dpAddress.querySelector('span').textContent = course.address;
    
    // 기본 정보
    dom.dpBasicInfo.innerHTML = `
        <div class="info-grid">
            <div class="info-item">
                <span class="info-label">지역</span>
                <span class="info-value">${escapeHtml(course.region)}</span>
            </div>
        </div>
    `;
    
    // 코스 정보
    dom.dpCourseInfo.innerHTML = `
        <div class="info-grid">
            <div class="info-item">
                <span class="info-label">홀 수</span>
                <span class="info-value">${course.holes}홀</span>
            </div>
            <div class="info-item">
                <span class="info-label">파</span>
                <span class="info-value">${course.par}타</span>
            </div>
            <div class="info-item">
                <span class="info-label">코스 길이</span>
                <span class="info-value">${escapeHtml(course.length)}</span>
            </div>
        </div>
    `;
    
    // 운영시간
    dom.dpHours.innerHTML = `
        <div class="hours-item"><span class="hours-label">평일</span><span>${course.hours.weekday}</span></div>
        <div class="hours-item"><span class="hours-label">주말</span><span>${course.hours.weekend}</span></div>
        <div class="hours-item"><span class="hours-label">휴무일</span><span style="color:var(--accent)">${course.hours.holiday}</span></div>
    `;
    
    // 이용요금
    dom.dpFee.textContent = course.fee;
    
    // 전화
    dom.dpPhone.textContent = course.phone;
    
    // 설명
    dom.dpDescription.textContent = course.description;
    
    // 편의시설
    if (course.facilities && course.facilities.length > 0) {
        dom.dpFacilities.innerHTML = course.facilities.map(f => 
            `<span class="facility-tag">${escapeHtml(f)}</span>`
        ).join('');
    } else {
        dom.dpFacilities.innerHTML = '<span style="color:var(--text-light);font-size:0.8rem">정보 없음</span>';
    }
    
    // 주변 관광
    if (course.amenities && course.amenities.length > 0) {
        dom.dpAmenities.innerHTML = course.amenities.map(a => 
            `<span class="amenity-tag">${escapeHtml(a)}</span>`
        ).join('');
    } else {
        dom.dpAmenities.innerHTML = '<span style="color:var(--text-light);font-size:0.8rem">정보 없음</span>';
    }
    
    // 웹사이트
    dom.dpWebsite.href = course.website || '#';
    if (!course.website) {
        dom.dpWebsite.style.opacity = '0.5';
        dom.dpWebsite.style.pointerEvents = 'none';
    } else {
        dom.dpWebsite.style.opacity = '1';
        dom.dpWebsite.style.pointerEvents = 'auto';
    }
    
    // 길찾기 버튼
    dom.dpDirection.onclick = () => showDirection(course.id);
    
    // 패널 표시
    dom.detailPanel.classList.remove('hidden');
}

function hideDetailPanel() {
    dom.detailPanel.classList.add('hidden');
    state.activeInfoId = null;
}

// ============================================================
// 사이드바 (목록)
// ============================================================
function getFilteredCourses() {
    let result = [...parkgolfCourses];
    
    if (state.currentFilter !== 'all') {
        result = result.filter(c => {
            const group = getRegionGroup(c.region);
            return group === state.currentFilter;
        });
    }
    
    if (state.currentSearch.trim()) {
        const q = state.currentSearch.trim().toLowerCase();
        result = result.filter(c => 
            c.name.toLowerCase().includes(q) || 
            c.address.toLowerCase().includes(q) ||
            (c.nameEn && c.nameEn.toLowerCase().includes(q)) ||
            (c.region && c.region.toLowerCase().includes(q))
        );
    }
    
    return result;
}

function initSidebar() {
    renderSidebarList(getFilteredCourses());
}

function renderSidebarList(items) {
    const container = dom.listContainer;
    
    if (items.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding:40px 20px;text-align:center">
                <i class="fas fa-search" style="font-size:2rem;color:var(--text-light);margin-bottom:12px;display:block"></i>
                <p style="color:var(--text-secondary);font-size:0.9rem">검색 결과가 없습니다.</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    items.forEach(course => {
        const regionGroup = getRegionGroup(course.region);
        const label = createRegionLabel(course.region);
        const isActive = state.selectedId === course.id ? 'active' : '';
        const nameDisplay = state.currentSearch ? highlightText(course.name, state.currentSearch) : escapeHtml(course.name);
        const color = getRegionColor(regionGroup);
        
        html += `
            <div class="list-item ${isActive}" data-id="${course.id}" onclick="onListItemClick(${course.id})">
                <div class="list-item-icon" style="background:${color}">
                    <i class="fas ${label.icon}"></i>
                </div>
                <div class="list-item-info">
                    <div class="list-item-name">${nameDisplay}</div>
                    <div class="list-item-address">${escapeHtml(course.address)}</div>
                </div>
                <span class="list-item-category" style="background:${color}22;color:${color}">${escapeHtml(course.region)}</span>
            </div>
        `;
    });
    
    container.innerHTML = html;
    updateResultCount();
}

function onListItemClick(id) {
    const course = parkgolfCourses.find(m => m.id === id);
    if (!course) return;
    
    state.map.setView([course.lat, course.lng], 12, { animate: true });
    course._marker.openPopup();
    
    showDetailPanel(course.id);
    state.selectedId = id;
    highlightSidebarItem(id);
    
    if (window.innerWidth <= 768) {
        dom.sidebar.classList.add('collapsed');
    }
}

function highlightSidebarItem(id) {
    document.querySelectorAll('.list-item').forEach(el => {
        el.classList.toggle('active', parseInt(el.dataset.id) === id);
    });
}

function updateResultCount() {
    const filtered = getFilteredCourses();
    dom.resultCount.textContent = `총 ${filtered.length}곳`;
}

// ============================================================
// 상세 정보 모달 (전체 화면)
// ============================================================
function openDetail(id) {
    const course = parkgolfCourses.find(m => m.id === id);
    if (!course) return;
    
    const regionGroup = getRegionGroup(course.region);
    
    const hoursHtml = `
        <div class="info-item">
            <span class="info-label">평일</span>
            <span class="info-value">${course.hours.weekday}</span>
        </div>
        <div class="info-item">
            <span class="info-label">주말</span>
            <span class="info-value">${course.hours.weekend}</span>
        </div>
        <div class="info-item">
            <span class="info-label">휴무일</span>
            <span class="info-value" style="color:var(--accent)">${course.hours.holiday}</span>
        </div>
    `;
    
    const facilitiesHtml = course.facilities && course.facilities.length > 0
        ? course.facilities.map(f => `<span class="highlight-tag">${escapeHtml(f)}</span>`).join('')
        : '<p style="color:var(--text-light);font-size:0.85rem">정보 없음</p>';
    
    const amenitiesHtml = course.amenities && course.amenities.length > 0
        ? course.amenities.map(a => `<span class="highlight-tag">${escapeHtml(a)}</span>`).join('')
        : '';
    
    const content = `
        <div class="detail-banner" style="background: linear-gradient(135deg, ${getRegionColor(regionGroup)}, ${getRegionColor(regionGroup)}cc)">
            <div class="detail-banner-overlay"></div>
            <div class="detail-banner-content">
                <span class="detail-category">${escapeHtml(course.region)} | ${course.holes}홀</span>
                <h2>${escapeHtml(course.name)}</h2>
                <div class="detail-en">${course.nameEn || ''}</div>
            </div>
        </div>
        <div class="detail-body">
            <div class="detail-section">
                <p class="detail-description">${escapeHtml(course.description)}</p>
            </div>
            
            <div class="detail-section">
                <h3><i class="fas fa-info-circle"></i> 기본 정보</h3>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label">지역</span>
                        <span class="info-value">${escapeHtml(course.region)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">홀 수</span>
                        <span class="info-value">${course.holes}홀</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">파</span>
                        <span class="info-value">${course.par}타</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">코스 길이</span>
                        <span class="info-value">${escapeHtml(course.length)}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <h3><i class="fas fa-clock"></i> 운영 정보</h3>
                <div class="info-grid">
                    ${hoursHtml}
                </div>
            </div>
            
            <div class="detail-section">
                <h3><i class="fas fa-ticket-alt"></i> 이용요금</h3>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label">요금</span>
                        <span class="info-value">${escapeHtml(course.fee)}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <h3><i class="fas fa-map-pin"></i> 위치</h3>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label">주소</span>
                        <span class="info-value">${escapeHtml(course.address)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">전화</span>
                        <span class="info-value">${course.phone}</span>
                    </div>
                    ${course.website ? `
                    <div class="info-item">
                        <span class="info-label">웹사이트</span>
                        <span class="info-value"><a href="${course.website}" target="_blank" rel="noopener">홈페이지 방문 <i class="fas fa-external-link-alt" style="font-size:0.75rem"></i></a></span>
                    </div>
                    ` : ''}
                </div>
            </div>
            
            <div class="detail-section">
                <h3><i class="fas fa-wrench"></i> 편의시설</h3>
                <div>${facilitiesHtml}</div>
            </div>
            
            ${amenitiesHtml ? `
            <div class="detail-section">
                <h3><i class="fas fa-map-marked-alt"></i> 주변 관광</h3>
                <div>${amenitiesHtml}</div>
            </div>
            ` : ''}
            
            <div class="detail-actions">
                ${course.website ? `
                <a href="${course.website}" target="_blank" rel="noopener" class="btn-primary">
                    <i class="fas fa-globe"></i> 홈페이지
                </a>
                ` : ''}
                <button class="btn-secondary" onclick="showDirection(${course.id})">
                    <i class="fas fa-directions"></i> 길찾기
                </button>
            </div>
        </div>
    `;
    
    dom.detailContent.innerHTML = content;
    dom.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function showDirection(id) {
    const course = parkgolfCourses.find(m => m.id === id);
    if (!course) return;
    
    const destLat = course.lat;
    const destLng = course.lng;
    
    // GPS로 현재 위치를 가져와서 출발지로 설정 후 Google Maps 길찾기 실행
    // 도착지는 선택한 파크골프장의 좌표로 자동 입력
    // travelmode=driving으로 자동차 길찾기가 기본 선택됨 (대중교통/도보/자전거로 변경 가능)
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                // 현재 위치(GPS)를 출발지로 설정
                const originLat = position.coords.latitude;
                const originLng = position.coords.longitude;
                const url = `https://www.google.com/maps/dir/${originLat},${originLng}/${destLat},${destLng}?travelmode=driving`;
                window.open(url, '_blank');
                showToast('내 위치 → ' + course.name + ' 자동차 길찾기를 시작합니다.');
            },
            () => {
                // GPS 실패 시 출발지 미지정 (Google Maps가 자동으로 내 위치 감지)
                const url = `https://www.google.com/maps/dir//${destLat},${destLng}?travelmode=driving`;
                window.open(url, '_blank');
                showToast('Google Maps가 열렸습니다. 출발지를 확인해주세요.');
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 120000 }
        );
    } else {
        // GPS 미지원 브라우저
        const url = `https://www.google.com/maps/dir//${destLat},${destLng}?travelmode=driving`;
        window.open(url, '_blank');
        showToast('Google Maps가 열렸습니다. 출발지를 직접 입력해주세요.');
    }
}

function closeModal() {
    dom.modal.classList.add('hidden');
    document.body.style.overflow = '';
}

// ============================================================
// 필터링 기능
// ============================================================
function applyFilter(regionGroup) {
    state.currentFilter = regionGroup;
    state.selectedId = null;
    hideDetailPanel();
    
    dom.filterBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === regionGroup);
    });
    
    state.markersGroup.clearLayers();
    const filtered = getFilteredCourses();
    
    filtered.forEach(course => {
        state.markersGroup.addLayer(state.markers[course.id]);
    });
    
    renderSidebarList(filtered);
    
    const total = filtered.length;
    if (total === 0) {
        showToast('해당 지역에 검색 결과가 없습니다.');
    } else {
        showToast(`총 ${total}곳을 찾았습니다.`);
    }
}

// ============================================================
// 검색 기능
// ============================================================
function handleSearch() {
    state.currentSearch = dom.searchInput.value;
    state.selectedId = null;
    hideDetailPanel();
    
    if (state.currentSearch.trim()) {
        dom.searchClear.classList.remove('hidden');
    } else {
        dom.searchClear.classList.add('hidden');
    }
    
    state.markersGroup.clearLayers();
    const filtered = getFilteredCourses();
    
    filtered.forEach(course => {
        state.markersGroup.addLayer(state.markers[course.id]);
    });
    
    renderSidebarList(filtered);
}

function clearSearch() {
    dom.searchInput.value = '';
    dom.searchClear.classList.add('hidden');
    handleSearch();
}

// ============================================================
// 내 위치 찾기
// ============================================================
function goToMyLocation() {
    if (!navigator.geolocation) {
        showToast('이 브라우저는 위치 정보를 지원하지 않습니다.');
        return;
    }
    
    showToast('위치를 확인하는 중...');
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            state.map.setView([latitude, longitude], 13, { animate: true });
            
            state.map.eachLayer(layer => {
                if (layer._isMyLocation) {
                    state.map.removeLayer(layer);
                }
            });
            
            const myIcon = L.divIcon({
                className: 'my-location-marker',
                html: '<div style="width:16px;height:16px;background:#4285f4;border:3px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>',
                iconSize: [16, 16],
                iconAnchor: [8, 8]
            });
            
            const myMarker = L.marker([latitude, longitude], { icon: myIcon }).addTo(state.map);
            myMarker._isMyLocation = true;
            
            showToast('현재 위치를 찾았습니다.');
        },
        (error) => {
            let msg = '위치를 찾을 수 없습니다.';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    msg = '위치 권한이 거부되었습니다. 브라우저 설정을 확인해주세요.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    msg = '위치 정보를 사용할 수 없습니다.';
                    break;
                case error.TIMEOUT:
                    msg = '위치 확인 시간이 초과되었습니다.';
                    break;
            }
            showToast(msg);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
}

// ============================================================
// 토스트 메시지
// ============================================================
let toastTimer = null;

function showToast(message) {
    dom.toastMessage.textContent = message;
    dom.toast.classList.remove('hidden');
    
    if (toastTimer) clearTimeout(toastTimer);
    
    toastTimer = setTimeout(() => {
        dom.toast.classList.add('hidden');
    }, 3000);
}

// ============================================================
// 이벤트 리스너
// ============================================================
function initEventListeners() {
    // 사이드바 토글
    dom.menuToggle.addEventListener('click', () => {
        dom.sidebar.classList.toggle('collapsed');
    });
    
    dom.sidebarClose.addEventListener('click', () => {
        dom.sidebar.classList.add('collapsed');
    });
    
    // 필터 버튼
    dom.filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            applyFilter(btn.dataset.filter);
        });
    });
    
    // 검색
    dom.searchInput.addEventListener('input', handleSearch);
    dom.searchClear.addEventListener('click', clearSearch);
    
    // 내 위치
    dom.myLocationBtn.addEventListener('click', goToMyLocation);
    
    // 상세 패널 닫기
    dom.dpClose.addEventListener('click', () => {
        hideDetailPanel();
        state.selectedId = null;
        highlightSidebarItem(-1);
    });
    
    // 모달 닫기
    dom.modalClose.addEventListener('click', closeModal);
    dom.modalBackdrop.addEventListener('click', closeModal);
    
    // ESC 키로 모달 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
        }
    });
    
    // 지도 클릭 시 패널 닫기
    state.map.on('click', () => {
        hideDetailPanel();
        state.selectedId = null;
        highlightSidebarItem(-1);
    });
    
    // 반응형 처리
    if (window.innerWidth <= 768) {
        dom.sidebar.classList.add('collapsed');
    }
    
    window.addEventListener('resize', () => {
        if (window.innerWidth <= 768) {
            dom.sidebar.classList.add('collapsed');
        }
    });
}

// ============================================================
// 전역 함수
// ============================================================
window.openDetail = openDetail;
window.showDirection = showDirection;
window.onListItemClick = onListItemClick;
window.showDetailPanel = showDetailPanel;

// ============================================================
// 앱 시작
// ============================================================
document.addEventListener('DOMContentLoaded', init);