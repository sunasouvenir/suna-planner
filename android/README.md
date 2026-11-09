# 수나 수브니르 안드로이드 앱

`projects.html`(사업 진행표 + 마감 달력)을 그대로 담은 안드로이드 앱이에요.
웹 파일과 폰트가 앱 안에 들어 있어서 인터넷 없이도 열려요.

- 설치 파일: `release/suna-souvenir-1.3.apk`
- 사업 진행표만 들어 있어요 (기존 플래너 index.html은 앱에 넣지 않아요)
- 데이터: 폰 안의 앱 저장공간에 저장돼요. 앱을 삭제하면 데이터도 지워지니 홈 화면 맨 아래 **Backup**으로 파일을 저장해두세요.
- 앱 ID: `com.sunasouvenir.tracker` (1.3부터. 1.0~1.2는 `com.sunasouvenir.planner`였고 서명 키를 잃어버려 새 ID로 바꿨어요)

## 다시 빌드하기

```bash
sudo apt-get install android-sdk-build-tools apksigner   # aapt2, dx, zipalign, apksigner
KEYSTORE=/path/to/suna-tracker-release.jks KS_PASS=비밀번호 ./android/build.sh
# 결과: android/build/suna-souvenir.apk
```

업데이트 APK는 **같은 서명 키(suna-tracker-release.jks)** 로 만들어야
기존 앱 위에 덮어서 설치돼요(데이터 유지). 키 파일은 저장소에 올리지 마세요.
새 버전을 낼 때는 `AndroidManifest.xml`의 `versionCode`를 1씩 올려주세요.
