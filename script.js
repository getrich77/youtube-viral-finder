// ===== 전역 변수 =====
let isSearching = false;
let shouldStop = false;
let currentResults = [];

// ===== DOM 요소 =====
const elements = {
    apiKey: document.getElementById('apiKey'),
    toggleApiKey: document.getElementById('toggleApiKey'),
    saveApiKey: document.getElementById('saveApiKey'),
    searchKeyword: document.getElementById('searchKeyword'),
    searchBtn: document.getElementById('searchBtn'),
    stopBtn: document.getElementById('stopBtn'),
    resetBtn: document.getElementById('resetBtn'),
    savedKeywords: document.getElementById('savedKeywords'),
    addKeywordBtn: document.getElementById('addKeywordBtn'),
    progressSection: document.getElementById('progressSection'),
    progressFill: document.getElementById('progressFill'),
    progressText: document.getElementById('progressText'),
    statsSection: document.getElementById('statsSection'),
    totalVideos: document.getElementById('totalVideos'),
    viralCount: document.getElementById('viralCount'),
    avgRatio: document.getElementById('avgRatio'),
    resultsSection: document.getElementById('resultsSection'),
    resultsList: document.getElementById('resultsList'),
    toast: document.getElementById('toast')
};

// ===== 초기화 =====
document.addEventListener('DOMContentLoaded', () => {
    loadApiKey();
    loadSavedKeywords();
    setupEventListeners();
});

// ===== 이벤트 리스너 설정 =====
function setupEventListeners() {
    // API 키 토글
    elements.toggleApiKey.addEventListener('click', () => {
        const type = elements.apiKey.type === 'password' ? 'text' : 'password';
        elements.apiKey.type = type;
        elements.toggleApiKey.innerHTML = type === 'password' 
            ? '<i class="fas fa-eye"></i>' 
            : '<i class="fas fa-eye-slash"></i>';
    });

    // API 키 저장
    elements.saveApiKey.addEventListener('click', () => {
        const apiKey = elements.apiKey.value.trim();
        if (apiKey) {
            localStorage.setItem('youtubeApiKey', apiKey);
            showToast('API 키가 저장되었습니다!', 'success');
        } else {
            showToast('API 키를 입력해주세요.', 'error');
        }
    });

    // 검색
    elements.searchBtn.addEventListener('click', startSearch);
    elements.searchKeyword.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') startSearch();
    });

    // 정지
    elements.stopBtn.addEventListener('click', () => {
        shouldStop = true;
        elements.stopBtn.disabled = true;
        showToast('검색을 중지합니다...', 'success');
    });

    // 초기화
    elements.resetBtn.addEventListener('click', resetAll);

    // 키워드 저장
    elements.addKeywordBtn.addEventListener('click', saveCurrentKeyword);
}

// ===== API 키 로드 =====
function loadApiKey() {
    const savedKey = localStorage.getItem('youtubeApiKey');
    if (savedKey) {
        elements.apiKey.value = savedKey;
    }
}

// ===== 저장된 키워드 로드 =====
function loadSavedKeywords() {
    const keywords = JSON.parse(localStorage.getItem('savedKeywords') || '[]');
    renderSavedKeywords(keywords);
}

// ===== 저장된 키워드 렌더링 =====
function renderSavedKeywords(keywords) {
    if (keywords.length === 0) {
        elements.savedKeywords.innerHTML = '<p style="color: #666; font-size: 0.9rem;">저장된 키워드가 없습니다.</p>';
        return;
    }

    elements.savedKeywords.innerHTML = keywords.map((keyword, index) => `
        <div class="keyword-tag" data-keyword="${keyword}">
            <span>${keyword}</span>
            <span class="delete-keyword" data-index="${index}">
                <i class="fas fa-times"></i>
            </span>
        </div>
    `).join('');

    // 키워드 클릭 이벤트
    elements.savedKeywords.querySelectorAll('.keyword-tag').forEach(tag => {
        tag.addEventListener('click', (e) => {
            if (!e.target.closest('.delete-keyword')) {
                elements.searchKeyword.value = tag.dataset.keyword;
                startSearch();
            }
        });
    });

    // 삭제 버튼 이벤트
    elements.savedKeywords.querySelectorAll('.delete-keyword').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const index = parseInt(btn.dataset.index);
            deleteKeyword(index);
        });
    });
}

// ===== 현재 키워드 저장 =====
function saveCurrentKeyword() {
    const keyword = elements.searchKeyword.value.trim();
    if (!keyword) {
        showToast('저장할 키워드를 입력해주세요.', 'error');
        return;
    }

    const keywords = JSON.parse(localStorage.getItem('savedKeywords') || '[]');
    if (keywords.includes(keyword)) {
        showToast('이미 저장된 키워드입니다.', 'error');
        return;
    }

    keywords.push(keyword);
    localStorage.setItem('savedKeywords', JSON.stringify(keywords));
    renderSavedKeywords(keywords);
    showToast(`"${keyword}" 키워드가 저장되었습니다!`, 'success');
}

// ===== 키워드 삭제 =====
function deleteKeyword(index) {
    const keywords = JSON.parse(localStorage.getItem('savedKeywords') || '[]');
    const deleted = keywords.splice(index, 1);
    localStorage.setItem('savedKeywords', JSON.stringify(keywords));
    renderSavedKeywords(keywords);
    showToast(`"${deleted[0]}" 키워드가 삭제되었습니다.`, 'success');
}

// ===== 검색 시작 =====
async function startSearch() {
    const apiKey = elements.apiKey.value.trim();
    const keyword = elements.searchKeyword.value.trim();

    if (!apiKey) {
        showToast('YouTube API 키를 입력해주세요.', 'error');
        elements.apiKey.focus();
        return;
    }

    if (!keyword) {
        showToast('검색 키워드를 입력해주세요.', 'error');
        elements.searchKeyword.focus();
        return;
    }

    // 상태 초기화
    isSearching = true;
    shouldStop = false;
    currentResults = [];

    // UI 업데이트
    elements.searchBtn.disabled = true;
    elements.searchBtn.innerHTML = '<span class="loading-spinner"></span> 검색 중...';
    elements.stopBtn.disabled = false;
    elements.progressSection.style.display = 'block';
    elements.statsSection.style.display = 'none';
    elements.resultsSection.style.display = 'none';

    try {
        // 1단계: 영상 검색
        updateProgress(10, '키워드로 영상 검색 중...');
        const videos = await searchVideos(apiKey, keyword);

        if (shouldStop) {
            finishSearch();
            return;
        }

        if (videos.length === 0) {
            showToast('검색 결과가 없습니다.', 'error');
            finishSearch();
            return;
        }

        // 2단계: 영상 상세 정보 가져오기
        updateProgress(30, `${videos.length}개 영상의 상세 정보 수집 중...`);
        const videoDetails = await getVideoDetails(apiKey, videos);

        if (shouldStop) {
            finishSearch();
            return;
        }

        // 3단계: 채널 정보 가져오기 (구독자 수)
        updateProgress(60, '채널 구독자 정보 수집 중...');
        const channelIds = [...new Set(videoDetails.map(v => v.channelId))];
        const channelDetails = await getChannelDetails(apiKey, channelIds);

        if (shouldStop) {
            finishSearch();
            return;
        }

        // 4단계: 데이터 병합 및 비율 계산
        updateProgress(80, '바이럴 점수 계산 중...');
        const results = calculateViralScore(videoDetails, channelDetails);

        // 5단계: 결과 표시
        updateProgress(100, '완료!');
        currentResults = results;
        displayResults(results);

    } catch (error) {
        console.error('Search error:', error);
        showToast(`오류: ${error.message}`, 'error');
    }

    finishSearch();
}

// ===== 영상 검색 =====
async function searchVideos(apiKey, keyword) {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('q', keyword);
    url.searchParams.set('type', 'video');
    url.searchParams.set('order', 'date');
    url.searchParams.set('maxResults', '50');
    url.searchParams.set('key', apiKey);

    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.message);
    }

    return data.items || [];
}

// ===== 영상 상세 정보 =====
async function getVideoDetails(apiKey, videos) {
    const videoIds = videos.map(v => v.id.videoId).join(',');
    
    const url = new URL('https://www.googleapis.com/youtube/v3/videos');
    url.searchParams.set('part', 'snippet,statistics');
    url.searchParams.set('id', videoIds);
    url.searchParams.set('key', apiKey);

    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.message);
    }

    return (data.items || []).map(item => ({
        videoId: item.id,
        title: item.snippet.title,
        channelId: item.snippet.channelId,
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
        thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
        viewCount: parseInt(item.statistics.viewCount || 0),
        likeCount: parseInt(item.statistics.likeCount || 0),
        commentCount: parseInt(item.statistics.commentCount || 0)
    }));
}

// ===== 채널 정보 =====
async function getChannelDetails(apiKey, channelIds) {
    const channelMap = {};
    
    // 50개씩 나눠서 요청 (API 제한)
    for (let i = 0; i < channelIds.length; i += 50) {
        if (shouldStop) break;

        const chunk = channelIds.slice(i, i + 50);
        const url = new URL('https://www.googleapis.com/youtube/v3/channels');
        url.searchParams.set('part', 'statistics');
        url.searchParams.set('id', chunk.join(','));
        url.searchParams.set('key', apiKey);

        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            throw new Error(data.error.message);
        }

        (data.items || []).forEach(item => {
            channelMap[item.id] = {
                subscriberCount: parseInt(item.statistics.subscriberCount || 0),
                hiddenSubscriberCount: item.statistics.hiddenSubscriberCount || false
            };
        });
    }

    return channelMap;
}

// ===== 바이럴 점수 계산 =====
function calculateViralScore(videos, channels) {
    return videos
        .map(video => {
            const channel = channels[video.channelId] || { subscriberCount: 0 };
            const subscriberCount = channel.subscriberCount;
            
            // 구독자 수가 0이거나 숨김 처리된 경우 제외
            if (subscriberCount === 0 || channel.hiddenSubscriberCount) {
                return null;
            }

            // 조회수 / 구독자수 비율 계산
            const viralRatio = (video.viewCount / subscriberCount) * 100;

            return {
                ...video,
                subscriberCount,
                viralRatio: viralRatio.toFixed(2)
            };
        })
        .filter(v => v !== null)
        .sort((a, b) => parseFloat(b.viralRatio) - parseFloat(a.viralRatio));
}

// ===== 결과 표시 =====
function displayResults(results) {
    // 통계 업데이트
    elements.statsSection.style.display = 'grid';
    elements.totalVideos.textContent = results.length;
    
    const viralVideos = results.filter(r => parseFloat(r.viralRatio) >= 100);
    elements.viralCount.textContent = viralVideos.length;
    
    const avgRatio = results.length > 0 
        ? (results.reduce((sum, r) => sum + parseFloat(r.viralRatio), 0) / results.length).toFixed(1)
        : 0;
    elements.avgRatio.textContent = avgRatio + '%';

    // 결과 리스트 렌더링
    elements.resultsSection.style.display = 'block';
    
    if (results.length === 0) {
        elements.resultsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-video-slash"></i>
                <p>분석 가능한 영상이 없습니다.</p>
            </div>
        `;
        return;
    }

    elements.resultsList.innerHTML = results.map((video, index) => `
        <div class="result-item">
            <div class="result-rank">
                <span class="rank-number">${index + 1}</span>
                <span class="rank-label">위</span>
            </div>
            <div class="result-thumbnail">
                ${parseFloat(video.viralRatio) >= 100 ? '<span class="viral-badge">🔥 바이럴</span>' : ''}
                <img src="${video.thumbnail}" alt="${video.title}" loading="lazy">
            </div>
            <div class="result-info">
                <h3 class="result-title">${escapeHtml(video.title)}</h3>
                <div class="result-channel">
                    <i class="fas fa-user-circle"></i>
                    ${escapeHtml(video.channelTitle)}
                </div>
                <div class="result-stats">
                    <div class="stat-item">
                        <i class="fas fa-eye"></i>
                        ${formatNumber(video.viewCount)} 조회
                    </div>
                    <div class="stat-item">
                        <i class="fas fa-users"></i>
                        ${formatNumber(video.subscriberCount)} 구독자
                    </div>
                    <div class="stat-item">
                        <i class="fas fa-thumbs-up"></i>
                        ${formatNumber(video.likeCount)}
                    </div>
                    <div class="stat-item ratio">
                        <i class="fas fa-chart-line"></i>
                        ${video.viralRatio}%
                    </div>
                </div>
            </div>
            <div class="result-actions">
                <button class="btn-copy" data-url="https://www.youtube.com/watch?v=${video.videoId}">
                    <i class="fas fa-copy"></i> 링크 복사
                </button>
                <a href="https://www.youtube.com/watch?v=${video.videoId}" target="_blank" class="btn-watch">
                    <i class="fas fa-play"></i> 영상 보기
                </a>
            </div>
        </div>
    `).join('');

    // 복사 버튼 이벤트
    elements.resultsList.querySelectorAll('.btn-copy').forEach(btn => {
        btn.addEventListener('click', async () => {
            const url = btn.dataset.url;
            try {
                await navigator.clipboard.writeText(url);
                btn.innerHTML = '<i class="fas fa-check"></i> 복사됨!';
                btn.classList.add('copied');
                setTimeout(() => {
                    btn.innerHTML = '<i class="fas fa-copy"></i> 링크 복사';
                    btn.classList.remove('copied');
                }, 2000);
            } catch (err) {
                // Fallback for older browsers
                const textarea = document.createElement('textarea');
                textarea.value = url;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                showToast('링크가 복사되었습니다!', 'success');
            }
        });
    });
}

// ===== 진행 상태 업데이트 =====
function updateProgress(percent, text) {
    elements.progressFill.style.width = percent + '%';
    elements.progressText.textContent = text;
}

// ===== 검색 종료 =====
function finishSearch() {
    isSearching = false;
    elements.searchBtn.disabled = false;
    elements.searchBtn.innerHTML = '<i class="fas fa-rocket"></i> 검색';
    elements.stopBtn.disabled = true;
}

// ===== 초기화 =====
function resetAll() {
    elements.searchKeyword.value = '';
    elements.progressSection.style.display = 'none';
    elements.statsSection.style.display = 'none';
    elements.resultsSection.style.display = 'none';
    elements.progressFill.style.width = '0%';
    currentResults = [];
    showToast('초기화되었습니다.', 'success');
}

// ===== 토스트 알림 =====
function showToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        elements.toast.className = 'toast';
    }, 3000);
}

// ===== 유틸리티 함수 =====
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
