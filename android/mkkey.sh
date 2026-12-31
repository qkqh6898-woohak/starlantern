#!/usr/bin/env bash
# Makes the app signing key once (keys/, kept out of git). Every later version must be signed with the same key,
# or phones refuse it as an update of the installed app.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p keys
if [ -f keys/starlantern.pk8 ]; then echo "서명 열쇠가 이미 있어요. 바꾸면 깔린 앱을 업데이트할 수 없어요."; exit 1; fi
MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL='*' openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 10950 \
  -subj "/CN=Starlantern Voyagers" -keyout keys/key.pem -out keys/starlantern.x509.pem 2>/dev/null
openssl pkcs8 -topk8 -nocrypt -inform PEM -outform DER -in keys/key.pem -out keys/starlantern.pk8
rm -f keys/key.pem
echo "서명 열쇠를 만들었어요: keys/"
