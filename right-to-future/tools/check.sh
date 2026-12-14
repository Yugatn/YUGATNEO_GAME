#!/bin/sh
# Проверка синтаксиса всех JS-файлов проекта.
cd "$(dirname "$0")/.." || exit 1
fail=0
for f in $(find js -name '*.js'); do node --check "$f" || fail=1; done
# все файлы манифеста должны существовать
for f in $(grep -o "'[a-zA-Z0-9_./-]*\.js'" js/loader.js | tr -d "'" | sort -u); do [ -f "$f" ] || { echo "НЕТ ФАЙЛА из манифеста: $f"; fail=1; }; done
for f in $(find minigames locations -name '*.html'); do :; done
[ -f teacher.html ] || { echo "НЕТ teacher.html: запустите node tools/make-teacher-guide.js"; fail=1; }
[ $fail = 0 ] && echo "OK: все скрипты в порядке"
exit $fail
