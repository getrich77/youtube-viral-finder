# 🎬 유튜브 바이럴 영상 탐색기

구독자 수 대비 조회수가 높은 "숨은 보석" 영상을 찾아주는 도구입니다.

![YouTube Viral Finder](https://img.shields.io/badge/YouTube-Viral%20Finder-red?style=for-the-badge&logo=youtube)

## ✨ 주요 기능

- 🔍 **키워드 검색**: 원하는 키워드로 최근 영상 50개 검색
- 📊 **바이럴 점수 계산**: 구독자 대비 조회수 비율 자동 계산
- 🏆 **순위 정렬**: 바이럴 점수 높은 순으로 자동 정렬
- 📋 **링크 복사**: 원클릭으로 영상 URL 복사
- 💾 **키워드 저장**: 자주 검색하는 키워드 저장 기능
- ⏹️ **정지/초기화**: 검색 중단 및 결과 초기화

## 🚀 사용 방법

### 1. YouTube Data API 키 발급

1. [Google Cloud Console](https://console.developers.google.com/)에 접속
2. 새 프로젝트 생성
3. "API 및 서비스" > "라이브러리"에서 **YouTube Data API v3** 활성화
4. "API 및 서비스" > "사용자 인증 정보"에서 API 키 생성
5. 생성된 API 키를 복사

### 2. 사용하기

1. API 키 입력란에 발급받은 키 입력 후 저장
2. 검색할 키워드 입력 (예: 먹방, 브이로그, 게임)
3. 검색 버튼 클릭
4. 결과 확인 및 링크 복사

## 📈 바이럴 점수란?

- **100% 이상**: 🔥 바이럴 영상 (구독자보다 조회수가 많음)
- **50~100%**: 좋은 성과의 영상
- **50% 미만**: 일반적인 영상

## ⚠️ API 할당량 안내

- YouTube Data API는 일일 10,000 유닛 무료 제공
- 검색 1회당 약 100~150 유닛 소모
- 하루 약 60~100회 검색 가능

## 🛠️ 기술 스택

- HTML5 / CSS3 / JavaScript (Vanilla)
- YouTube Data API v3
- GitHub Pages (호스팅)

## 📄 라이선스

MIT License

## 👨‍💻 개발자

Made with ❤️ for Content Creators
