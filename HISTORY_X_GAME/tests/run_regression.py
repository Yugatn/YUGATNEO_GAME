#!/usr/bin/env python3
"""Последовательно запускает gameplay regression-наборы (нужен Playwright)."""
from pathlib import Path
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
TESTS = [
    'test_campaign.py',
    'test_story_opening.py',
    'test_expansion.py',
    'test_infiltration.py',
    'test_infiltration_deep.py',
    'test_finales.py',
    'test_aim_alignment.py',
    'test_trotsky_train.py',
    'test_heroes_moscow.py',
]
failed = []
for name in TESTS:
    started = time.time()
    print('\n===', name, '===', flush=True)
    try:
        run = subprocess.run(
            [sys.executable, str(HERE / 'legacy' / name)],
            cwd=HERE.parent, text=True, stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, timeout=240,
        )
        lines = run.stdout.strip().splitlines()
        print('\n'.join(lines[-5:]))
        if run.returncode:
            print('\n'.join(lines[-60:]))
            failed.append(name)
        else:
            print('PASS · %.1fs' % (time.time() - started))
    except subprocess.TimeoutExpired as error:
        print('TIMEOUT', name)
        if error.stdout:
            print(str(error.stdout)[-4000:])
        failed.append(name)

print('\nREGRESSION:', len(TESTS) - len(failed), '/', len(TESTS))
if failed:
    print('FAILED:', ', '.join(failed))
    sys.exit(1)
