"""Палитра Sega Mega Drive: 9 бит (по 3 бита на канал, 8 уровней яркости на канал, 512 цветов).
Все цвета в ассетах «прищёлкиваются» к этой сетке — как в железе."""
LEVELS = [0, 52, 87, 116, 144, 172, 206, 255]   # реальные уровни ЦАП VDP (приблизительно)

def snap(c):
    """(r,g,b) 0..255 -> ближайший цвет сетки Genesis"""
    return tuple(min(LEVELS, key=lambda l: abs(l - v)) for v in c[:3])

def hexc(h):
    h = h.lstrip('#'); return snap((int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)))

def mix(a, b, t):
    return snap(tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))

def ramp(base, dark=(22, 12, 48), light=(255, 238, 190)):
    """5 оттенков: 0 глубокая тень/линия, 1 тень, 2 база, 3 свет, 4 блик. Тени уходят в холодный фиолетовый, света — в тёплый."""
    b = hexc(base) if isinstance(base, str) else base
    return [mix(b, dark, .72), mix(b, dark, .38), b, mix(b, light, .28), mix(b, light, .55)]

# Универсальные цвета
OUTLINE = hexc('#14102a')
SKIN = ramp('#e0a37a')
SKIN2 = ramp('#c58a64')
