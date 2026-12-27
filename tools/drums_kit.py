"""Drum hits from two CC0 kits -> assets/drums/*.wav (mono, 48 kHz, 16 bit).
usage: python3 -I tools/drums_kit.py HITS   (HITS/<repository name>/Samples/... as in the repository)
Rock kit: github.com/sfzinstruments/karoryfer.big-rusty-drums. Jazz kit: github.com/sfzinstruments/virtuosity_drums."""
import subprocess, sys, wave
import numpy as np

SR = 48000
R, V = 'karoryfer.big-rusty-drums/Samples', 'virtuosity_drums/Samples'
# name -> the microphones mixed together
def rock(part, mics, stem): return [f'{R}/{part}/{m}/{stem}.flac' for m in mics]
def jazz(mics, part, stem): return [f'{V}/{m}/{part}/{m}_{stem}.flac' for m in mics]
HITS = {
    'rock-k0': rock('kick_24/kick', ['kick', 'oh'], 'k_vl10_rr1'), 'rock-k1': rock('kick_24/kick', ['kick', 'oh'], 'k_vl13_rr1'),
    'rock-s0': rock('snare_14/center', ['top', 'oh'], 'sn_center_vl7_rr1'), 'rock-s1': rock('snare_14/center', ['top', 'oh'], 'sn_center_vl9_rr1'),
    'rock-s2': rock('snare_14/center', ['top', 'oh'], 'sn_center_vl9_rr2'),
    'rock-h0': rock('hihat_14/cl', ['cl', 'oh'], 'ht_cl_vl3_rr1'), 'rock-h1': rock('hihat_14/cl', ['cl', 'oh'], 'ht_cl_vl5_rr1'),
    'rock-h2': rock('hihat_14/cl', ['cl', 'oh'], 'ht_cl_vl3_rr2'),
    'jazz-k0': jazz(['kickmic', 'oh'], 'kick', 'kick_snoff_vl3_rr1'), 'jazz-k1': jazz(['kickmic', 'oh'], 'kick', 'kick_snoff_vl4_rr1'),
    'jazz-s0': jazz(['oh', 'mid'], 'snare', 'snare_center_vl20'), 'jazz-s1': jazz(['oh', 'mid'], 'snare', 'snare_center_vl26'),
    'jazz-s2': jazz(['oh', 'mid'], 'snare', 'snare_center_vl30'),
    'jazz-h0': jazz(['oh'], 'hh', 'hh_closed_vl2_rr1'), 'jazz-h1': jazz(['oh'], 'hh', 'hh_closed_vl3_rr1'),
    'jazz-h2': jazz(['oh'], 'hh', 'hh_closed_vl2_rr2'),
}
SECONDS = {'k': 0.6, 's': 0.55, 'h': 0.3}
PEAK = {'k': [0.62, 0.8], 's': [0.42, 0.6, 0.58], 'h': [0.16, 0.26, 0.15]}

def read(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)

for name, files in HITS.items():
    takes = [read(f'{sys.argv[1]}/{f}') for f in files]
    x = np.zeros(max(map(len, takes)), np.float32)
    for t in takes: x[:len(t)] += t
    kit, v = name.split('-')
    # Cut the silence before the stroke, keep 1 ms of its attack, fade the tail out.
    start = max(0, int(np.argmax(np.abs(x) > 0.05 * np.abs(x).max())) - SR // 1000)
    x = x[start:start + int(SECONDS[v[0]] * SR)].copy()
    n = len(x) // 3
    x[-n:] *= np.linspace(1, 0, n) ** 2
    x *= PEAK[v[0]][int(v[1])] / np.abs(x).max()
    with wave.open(f'assets/drums/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(np.round(x * 32767).astype('<i2').tobytes())
    print(name, round(len(x) / SR, 2), 's, silence cut', round(start / SR * 1000), 'ms')
