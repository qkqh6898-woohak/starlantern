# 별등 항해단 (Starlantern Voyagers)

가로 화면으로 하는 수집형 RPG 웹 게임이에요. 설치 없이 브라우저에서 돌아요.

## 받기

[최신 버전 받기 (starlantern.zip)](https://github.com/qkqh6898-woohak/starlantern/releases/latest/download/starlantern.zip)

압축을 풀고 `index.html`을 브라우저로 열어요. 휴대폰은 가로로 돌려요.
게임 안에서는 설정 창의 "최신 버전 받기"가 같은 주소를 열어요.

## 폴더

- `site/` 게임 (HTML, CSS, JS, 그림)
- `dev/` 미리보기 서버, 화면 찍기, 로직 시험
- `art/` 그림을 만든 글과 가공 도구 (그림은 Gemini로 만들었어요)
- `SPEC.md` 기획

## 개발

```
node dev/serve.mjs 8810
node dev/test-core.mjs
```

## 새 버전 올리기

1. `site/js/ui-lobby.js`의 `SL.VERSION`을 올려요.
2. `git tag vX.Y.Z` 뒤 `git push origin main vX.Y.Z`
3. `git archive --format=zip --prefix=starlantern-X.Y.Z/ -o release/starlantern.zip vX.Y.Z:site`
4. `gh release create vX.Y.Z release/starlantern.zip --latest`

파일 이름은 늘 `starlantern.zip`이어야 받기 주소가 최신 릴리즈를 가리켜요.
