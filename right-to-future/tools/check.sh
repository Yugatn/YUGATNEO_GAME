#!/bin/sh
# Проверка синтаксиса всех JS-файлов проекта.
cd "$(dirname "$0")/.." || exit 1
fail=0
for f in $(find js -name '*.js'); do node --check "$f" || fail=1; done
[ $fail = 0 ] && echo "OK: все скрипты в порядке"
exit $fail
