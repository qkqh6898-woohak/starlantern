# 별빛 정원 (Starlight Garden)

옛 이름은 "별등 항해단"이에요. 저장소 이름, 파일 이름, 앱 꾸러미 이름(`com.starlantern.voyagers`)은 받기 주소와 덮어 설치가 끊기지 않게 그대로 둬요.

가로 화면으로 하는 수집형 RPG 웹 게임이에요. 설치 없이 브라우저에서 돌아요.

## 받기

- 안드로이드 앱: [starlantern.apk](https://github.com/qkqh6898-woohak/starlantern/releases/latest/download/starlantern.apk)
- PC 브라우저용 묶음: [starlantern.zip](https://github.com/qkqh6898-woohak/starlantern/releases/latest/download/starlantern.zip)

앱은 받은 파일을 눌러 설치해요(처음엔 "출처를 알 수 없는 앱" 허용이 필요해요). 묶음은 압축을 풀고 `index.html`을 브라우저로 열어요.
게임 안에서는 설정 창의 "최신 버전 받기"에서 APK와 ZIP을 받아요.

## 폴더

- `site/` 게임 (HTML, CSS, JS, 그림)
- `android/` 게임을 감싸는 안드로이드 앱 (화면 하나짜리 WebView, 권한 없음)
- `dev/` 미리보기 서버, 화면 찍기, 로직 시험
- `art/` 그림을 만든 글과 가공 도구 (그림은 Gemini로 만들었어요)
- `SPEC.md` 기획

## 개발

```
node dev/serve.mjs 8810
node dev/test-core.mjs
```

## 새 버전 올리기

1. `site/js/ui-lobby.js`의 `SL.VERSION`을 올려요. 앱 버전도 여기서 따라가요.
2. `bash android/build.sh` → `release/starlantern.apk` (Unity에 딸린 Android SDK와 JDK를 써요. Gradle과 네트워크는 안 써요.)
3. `git tag vX.Y.Z` 뒤 `git push origin main vX.Y.Z`
4. `git archive --format=zip --prefix=starlantern-X.Y.Z/ -o release/starlantern.zip vX.Y.Z:site`
5. `gh release create vX.Y.Z release/starlantern.apk release/starlantern.zip --latest`

파일 이름은 늘 `starlantern.apk`, `starlantern.zip`이어야 받기 주소가 최신 릴리즈를 가리켜요.

서명 열쇠는 `keys/`에 있고 저장소에는 올리지 않아요. 이 열쇠가 바뀌면 깔려 있는 앱을 업데이트할 수 없어요(지우고 다시 깔아야 해요).
