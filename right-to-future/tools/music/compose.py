"""Оригинальные MIDI-темы для демо 16-bit. Запуск: python3 compose.py  ->  ../../demo16/assets/music/*.mid
ВАЖНО: это НЕ мелодии из фильмов. Настроение, темп, лад и фактура вдохновлены жанрами (русское кино 2000-х, индустриальный
киберпанк, минималистичный фортепианный оркестр, тёплый «домашний» минимализм), но ноты написаны с нуля.
Каналы: 0 пиано, 1 струны, 2 бас, 3 лид, 4 пэд, 5 гитара (щипок), 9 ударные (GM: 36 бочка, 38 малый, 42 хэт, 46 открытый хэт, 49 крэш)."""
import os, random, struct, sys
PPQ = 480
OUT = sys.argv[1] if len(sys.argv) > 1 else '../../demo16/assets/music'
NN = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def n(s):
    p = NN[s[0]]; i = 1
    while s[i] in '#b': p += 1 if s[i] == '#' else -1; i += 1
    return p + 12 * (int(s[i:]) + 1)
def chord(root, kind='M'):
    r = n(root); iv = {'M': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'sus': (0, 5, 7), 'dim': (0, 3, 6), 'maj7': (0, 4, 7, 11)}[kind]
    return [r + i for i in iv]

class Song:
    def __init__(self, name, bpm, beats_per_bar=4, bars=16):
        self.name, self.bpm, self.bpb, self.bars = name, bpm, beats_per_bar, bars; self.ev = []; self.prog = {}
    def inst(self, ch, program): self.prog[ch] = program
    def note(self, ch, beat, dur, pitch, vel=80):
        if 0 <= pitch <= 127 and dur > 0: self.ev.append((round(beat * PPQ), 1, ch, int(pitch), int(vel))); self.ev.append((round((beat + dur) * PPQ) - 1, 0, ch, int(pitch), 0))
    def bar(self, b): return b * self.bpb          # номер такта (с 0) -> доля
    def write(self, path):
        def vlq(v):
            out = [v & 0x7f]; v >>= 7
            while v: out.append((v & 0x7f) | 0x80); v >>= 7
            return bytes(reversed(out))
        def trk(data): return b'MTrk' + struct.pack('>I', len(data)) + data
        mpqn = int(60000000 / self.bpm)
        nm = self.name.encode('utf-8'); t0 = b'\x00\xff\x03' + bytes([len(nm)]) + nm + b'\x00\xff\x51\x03' + mpqn.to_bytes(3, 'big') + b'\x00\xff\x58\x04' + bytes([self.bpb, 2, 24, 8]) + vlq(self.bars * self.bpb * PPQ) + b'\xff\x2f\x00'
        tracks = [trk(t0)]
        for ch in sorted(set(e[2] for e in self.ev)):
            ev = sorted([e for e in self.ev if e[2] == ch], key=lambda e: (e[0], e[1]))   # note-off раньше note-on на тот же тик
            data = b''
            if ch in self.prog: data += b'\x00' + bytes([0xC0 | ch, self.prog[ch]])
            last = 0
            for (t, on, c, p, v) in ev:
                data += vlq(t - last) + bytes([(0x90 if on else 0x80) | c, p, v]); last = t
            end = self.bars * self.bpb * PPQ; data += vlq(max(0, end - last)) + b'\xff\x2f\x00'; tracks.append(trk(data))
        open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 1, len(tracks), PPQ) + b''.join(tracks))

def arp(s, ch, bar, ch_notes, pattern, base_oct_shift=0, vel=70, step=.5, accent=None, length=None):
    """арпеджио: pattern — список (индекс звука аккорда, сдвиг октав)"""
    for i, (k, o) in enumerate(pattern):
        p = ch_notes[k % len(ch_notes)] + 12 * (o + base_oct_shift) + 12 * (k // len(ch_notes))
        v = vel + (accent[i % len(accent)] if accent else 0)
        s.note(ch, s.bar(bar) + i * step, length or step * 1.6, p, v)

def drums(s, bar0, bar1, kick=(0, 2), snare=(1, 3), hat=.5, open_end=False, vel=(95, 85, 55), fill_last=False, swing=0):
    for b in range(bar0, bar1):
        base = s.bar(b)
        for k in kick: s.note(9, base + k, .2, 36, vel[0])
        for k in snare: s.note(9, base + k, .2, 38, vel[1])
        if hat:
            t = 0
            while t < s.bpb - 1e-6: s.note(9, base + t + (swing if (t / hat) % 2 else 0), .1, 42, vel[2] - (12 if (t / hat) % 2 else 0)); t += hat
        if open_end: s.note(9, base + s.bpb - .5, .25, 46, 60)
        if fill_last and b == bar1 - 1:
            for i in range(4): s.note(9, base + s.bpb - 1 + i * .25, .2, 38, 60 + i * 12)

def title():
    s = Song('Право на будущее — заставка (оригинал)', 88, 4, 16)
    for ch, pr in ((0, 0), (1, 48), (2, 33), (3, 73), (4, 89)): s.inst(ch, pr)
    P = [('D', 'M'), ('A', 'M'), ('B', 'm'), ('G', 'M')] * 2 + [('G', 'M'), ('D', 'M'), ('E', 'm'), ('A', 'M'), ('G', 'M'), ('A', 'M'), ('B', 'm'), ('A', 'M')]
    pat = [(0, 0), (2, 0), (0, 1), (1, 1), (2, 1), (1, 1), (0, 1), (2, 0)]
    for b, (r, k) in enumerate(P):
        c = chord(r + '3', k)
        arp(s, 0, b, c, pat, 0, 62 + (6 if b >= 4 else 0), .5)
        if b >= 4: [s.note(1, s.bar(b), 4, p + 12, 52) for p in chord(r + '3', k)]
        if b >= 8: s.note(2, s.bar(b), 2, chord(r + '1', k)[0] + 12, 78); s.note(2, s.bar(b) + 2, 2, chord(r + '1', k)[0] + 12, 70)
        if b >= 12: [s.note(4, s.bar(b), 4, p + 12, 36) for p in chord(r + '4', k)]
    M = [[(0, 1, 'B4'), (1, 1, 'D5'), (2, 2, 'G5')], [(0, 1, 'F#5'), (1, 1, 'E5'), (2, 2, 'D5')], [(0, 1, 'E5'), (1, 1, 'G5'), (2, 2, 'B5')], [(0, 1, 'E5'), (1, 1, 'C#5'), (2, 2, 'A4')],
         [(0, 1, 'B4'), (1, 1, 'D5'), (2, 1, 'G5'), (3, 1, 'F#5')], [(0, 3, 'E5'), (3, 1, 'D5')], [(0, 1, 'D5'), (1, 1, 'F#5'), (2, 1, 'B5'), (3, 1, 'A5')], [(0, 2, 'E5'), (2, 2, 'C#5')]]
    for i, bar in enumerate(M):
        for (t, d, p) in bar: s.note(3, s.bar(8 + i) + t, d * .95, n(p), 80)
    drums(s, 8, 16, kick=(0,), snare=(), hat=1, vel=(70, 60, 40)); return s

def street():   # исследование: «качающийся» фортепианный остинато (3+3+2) и растущая линия струнных
    s = Song('Двор у дома — вечер (оригинал)', 96, 4, 16)
    for ch, pr in ((0, 0), (1, 48), (2, 33), (3, 73), (4, 89)): s.inst(ch, pr)
    P = [('A', 'm'), ('A', 'm'), ('F', 'M'), ('F', 'M'), ('C', 'M'), ('C', 'M'), ('G', 'M'), ('G', 'sus')] * 2
    pat = [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (1, 1), (2, 0)]
    for b, (r, k) in enumerate(P):
        c = chord(r + '3', k); arp(s, 0, b, c, pat, 0, 58 + (8 if b >= 8 else 0), .5, accent=[12, 0, 0, 10, 0, 0, 8, 0])
        if b >= 2: s.note(2, s.bar(b), 4, c[0] - 12, 70)
        if b >= 12: s.note(4, s.bar(b), 4, c[2] + 12, 34)
    for i, p in enumerate(['C5', 'E5', 'D5', 'E5', 'G5', 'E5']):
        s.note(1, s.bar(4 + i * 2), 8, n(p) - 12, 62); s.note(1, s.bar(4 + i * 2), 8, n(p), 56)
    for b in range(8, 16):    # мелодия во второй половине
        mel = [('E5', 0, 1.5), ('D5', 1.5, .5), ('C5', 2, 2)] if b % 2 == 0 else [('B4', 0, 1), ('C5', 1, 1), ('E5', 2, 2)]
        for (p, t, d) in mel: s.note(3, s.bar(b) + t, d * .95, n(p), 72)
    drums(s, 8, 16, kick=(0, 2.5), snare=(), hat=.5, vel=(70, 60, 38)); return s

def tension():   # давление: пульсирующий бас, фригийская «б2», стаккато струнных, нарастание в конце
    s = Song('Конфликт (оригинал)', 120, 4, 16)
    for ch, pr in ((1, 48), (2, 38), (3, 81), (4, 89), (0, 0)): s.inst(ch, pr)
    roots = ['E', 'E', 'E', 'F', 'E', 'E', 'C', 'B']
    for b in range(16):
        r = roots[b // 2] if b < 16 else 'E'; low = n(r + '1') + (0 if r != 'B' else 0)
        for i in range(16):
            acc = 100 if i % 4 == 0 else 72 if i in (6, 10, 14) else 56
            s.note(2, s.bar(b) + i * .25, .2, low + 12 + (12 if i == 11 else 0), acc)
        if b >= 2:
            c = chord(r + '3', 'm' if r in 'EB' else 'M')
            for t in (0, 1.5, 2.5, 3.5): [s.note(1, s.bar(b) + t, .25, p, 70) for p in c]
        if b % 4 == 3: s.note(3, s.bar(b) + 2, 2, n('F3'), 74); s.note(3, s.bar(b), 2, n('B2'), 74)
        if b >= 8: s.note(4, s.bar(b), 4, n(r + '3') + 12, 40)
    drums(s, 0, 16, kick=(0, 2), snare=(1, 3), hat=.25, vel=(100, 92, 48), fill_last=True)
    for i in range(16): s.note(9, s.bar(14) + i * .25 * 2, .2, 38, 40 + i * 4)      # рифф: роллы малого
    s.note(9, 0, 2, 49, 90); return s

def road():   # дорога/ночной город: щипковая гитара, минорный ход «Am–G–F–E», лёгкий ритм
    s = Song('Ночная дорога (оригинал)', 92, 4, 16)
    for ch, pr in ((5, 25), (2, 33), (3, 73), (1, 48), (0, 0)): s.inst(ch, pr)
    P = [('A', 'm'), ('G', 'M'), ('F', 'M'), ('E', 'M')] * 4
    for b, (r, k) in enumerate(P):
        c = chord(r + '3', k)
        order = [0, 1, 2, 1, 0, 1, 2, 1]
        if r == 'E': c = [n('E3'), n('G#3'), n('B3')]
        for i, ix in enumerate(order): s.note(5, s.bar(b) + i * .5, .9, c[ix] + (12 if ix == 2 else 0), 70 if i % 4 == 0 else 56)
        if b >= 2: s.note(2, s.bar(b), 2, c[0] - 12, 76); s.note(2, s.bar(b) + 2, 1.5, c[0] - 12, 66); s.note(2, s.bar(b) + 3.5, .5, c[0] - 5, 58)
        if b >= 8: [s.note(1, s.bar(b), 4, p, 44) for p in c]
    M = {4: [('E5', 0, 1.5), ('D5', 1.5, .5), ('C5', 2, 2)], 5: [('B4', 0, 2), ('D5', 2, 2)], 6: [('A4', 0, 1), ('C5', 1, 1), ('F5', 2, 2)], 7: [('G#4', 0, 2), ('B4', 2, 1), ('E5', 3, 1)],
         12: [('A4', 0, 1), ('C5', 1, 1), ('E5', 2, 2)], 13: [('D5', 0, 2), ('B4', 2, 2)], 14: [('C5', 0, 2), ('A4', 2, 2)], 15: [('G#4', 0, 3), ('B4', 3, 1)]}
    for b, notes in M.items():
        for (p, t, d) in notes: s.note(3, s.bar(b) + t, d * .95, n(p), 78)
    drums(s, 4, 16, kick=(0, 2.5), snare=(2,), hat=.5, vel=(80, 62, 40)); return s

def school():   # утро, школьный двор: светлый C-dur, пружинящий бас, щипок и пианино, лёгкие ударные
    s = Song('Школьный двор — утро (оригинал)', 108, 4, 16)
    for ch, pr in ((0, 0), (5, 25), (2, 33), (3, 73), (1, 48)): s.inst(ch, pr)
    P = [('C', 'M'), ('G', 'M'), ('A', 'm'), ('F', 'M')] * 4
    for b, (r, k) in enumerate(P):
        c = chord(r + '3', k)
        for i, ix in enumerate([0, 2, 1, 2, 0, 2, 1, 2]): s.note(5, s.bar(b) + i * .5, .45, c[ix] + (12 if ix else 0), 66 if i % 2 == 0 else 52)
        for beat in (1, 3): [s.note(0, s.bar(b) + beat, .4, p + 12, 58) for p in c]
        s.note(2, s.bar(b), .9, c[0] - 12, 82); s.note(2, s.bar(b) + 1.5, .4, c[0] - 12, 66); s.note(2, s.bar(b) + 2, .9, c[2] - 12, 78); s.note(2, s.bar(b) + 3.5, .4, c[0], 66)
        if b >= 8: [s.note(1, s.bar(b), 4, p + 12, 42) for p in c]
    M = {4: [('E5', 0, 1), ('G5', 1, 1), ('E5', 2, 2)], 5: [('D5', 0, 1), ('B4', 1, 1), ('D5', 2, 2)], 6: [('C5', 0, 1), ('E5', 1, 1), ('A5', 2, 2)], 7: [('G5', 0, 1.5), ('F5', 1.5, .5), ('E5', 2, 2)],
         12: [('E5', 0, 1), ('G5', 1, 1), ('C6', 2, 2)], 13: [('B5', 0, 1), ('G5', 1, 1), ('D5', 2, 2)], 14: [('E5', 0, 1), ('C5', 1, 1), ('A4', 2, 2)], 15: [('F5', 0, 2), ('G5', 2, 1), ('E5', 3, 1)]}
    for b, notes in M.items():
        for (p, t, d) in notes: s.note(3, s.bar(b) + t, d * .95, n(p), 76)
    drums(s, 0, 16, kick=(0, 2), snare=(1, 3), hat=.5, vel=(66, 46, 34)); return s

def waltz():   # размышление/диалог: вальс в ре миноре, фортепиано + струнные
    s = Song('Вальс размышления (оригинал)', 120, 3, 16)
    for ch, pr in ((0, 0), (1, 48), (2, 42), (3, 73)): s.inst(ch, pr)
    P = [('D', 'm'), ('G', 'm'), ('A', '7'), ('D', 'm'), ('A#', 'M'), ('G', 'm'), ('A', 'M'), ('D', 'm')] * 2
    for b, (r, k) in enumerate(P):
        r = r.replace('A#', 'Bb'); c = chord(r + '2', k) if True else None
        s.note(0, s.bar(b), .95, c[0], 74)
        ch3 = [x + 24 if x + 24 < 70 else x + 12 for x in c[:3]]
        for beat in (1, 2): [s.note(0, s.bar(b) + beat, .9, p, 54) for p in ch3]
        if b >= 8: [s.note(1, s.bar(b), 3, p + 12, 48) for p in chord(r + '3', k)[:3]]
        if b >= 8: s.note(2, s.bar(b), 3, c[0] + 12, 58)
    M = [[('F5', 0, 2), ('E5', 2, 1)], [('D5', 0, 1), ('Bb4', 1, 2)], [('C#5', 0, 2), ('E5', 2, 1)], [('A5', 0, 3)],
         [('F5', 0, 1), ('D5', 1, 1), ('Bb4', 2, 1)], [('D5', 0, 2), ('G5', 2, 1)], [('E5', 0, 2), ('C#5', 2, 1)], [('D5', 0, 3)],
         [('A5', 0, 2), ('G5', 2, 1)], [('F5', 0, 1), ('G5', 1, 2)], [('E5', 0, 1), ('F5', 1, 1), ('E5', 2, 1)], [('D5', 0, 2), ('A4', 2, 1)],
         [('Bb5', 0, 2), ('A5', 2, 1)], [('G5', 0, 2), ('Bb5', 2, 1)], [('A5', 0, 2), ('C#6', 2, 1)], [('D5', 0, 3)]]
    for i, bar in enumerate(M):
        for (p, t, d) in bar: s.note(3 if i >= 8 else 0, s.bar(i) + t, d * .95, n(p), 80)
    return s

def jingle(name, bpm, notes, prog=(0, 48, 33)):
    s = Song(name, bpm, 4, 2)
    s.inst(0, prog[0]); s.inst(1, prog[1]); s.inst(2, prog[2])
    for (t, d, chord_names) in notes:
        for p in chord_names: s.note(0, t, d, n(p), 90); s.note(1, t, d, n(p) - 12, 60)
        s.note(2, t, d, n(chord_names[0]) - 24, 80)
    return s

def win(): return jingle('Победа (оригинал)', 120, [(0, .5, ['C4', 'E4']), (.5, .5, ['E4', 'G4']), (1, .5, ['G4', 'C5']), (1.5, 1, ['C5', 'E5', 'G5']), (3, 2, ['C5', 'E5', 'G5', 'C6'])])
def lose(): return jingle('Поражение (оригинал)', 70, [(0, 1, ['E4', 'G4']), (1, 1, ['D4', 'F4']), (2, 1, ['C4', 'Eb4']), (3, 3, ['A3', 'C4', 'E4'])], prog=(0, 48, 33))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in (('title', title), ('street', street), ('tension', tension), ('road', road), ('school', school), ('waltz', waltz), ('win', win), ('lose', lose)):
        s = fn(); p = os.path.join(OUT, name + '.mid'); s.write(p); print(name, os.path.getsize(p), 'байт', s.bars, 'тактов', len([e for e in s.ev if e[1]]), 'нот', round(s.bars * s.bpb * 60 / s.bpm, 1), 'с')
