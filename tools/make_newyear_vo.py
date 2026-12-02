"""Builds the "Alex Meets Santa" voice-over with the local Kokoro TTS (no paid service).

    pip install kokoro-onnx soundfile
    python3 tools/make_newyear_vo.py <dir with kokoro-v1.0.onnx + voices-v1.0.bin>

-> assets/audio/newyear_voiceover_full.wav   (all lines placed on one timeline, 24 kHz mono)
   tools/newyear_voiceover_full_tokens.json   (word start times, same format as the ASR token files)
   scenes/newyear/lines.json                  (who speaks when: [[start, end, 'alex'|'santa', text], ...])
Word times are estimated by spreading each line's words over its voiced frames.
"""
import json, sys, re, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

D = sys.argv[1].rstrip('/') + '/'
k = Kokoro(D + 'kokoro-v1.0.onnx', D + 'voices-v1.0.bin')
VOICE = {'alex': ('am_puck', 1.05), 'santa': ('am_santa', 0.92)}
# (speaker, text, pause before the line in seconds)
LINES = [
    ('alex', 'Uh... are you a thief?', 1.5),
    ('santa', "I'm Santa Claus!", 0.35),
    ('alex', 'Prove it.', 0.35),
    ('santa', 'Ho! Ho! Ho!', 0.45),
    ('alex', "Okay... that's legit.", 0.45),
    ('santa', 'Alex. This year, you refused to leave prison.', 1.1),
    ('alex', 'It was cozy!', 0.3),
    ('santa', 'You asked a flight attendant to open the window.', 0.4),
    ('alex', 'It was stuffy!', 0.3),
    ('santa', 'And the job interview...', 0.45),
    ('alex', "We don't talk about the job interview.", 0.25),
    ('alex', 'Wow! Free heating!', 2.3),
    ('santa', 'Oh no. Not again.', 2.0),
]
TAIL = 2.3
SR = 24000
out, tokens, ts, lines = [], [], [], []
t = 0.0
for who, text, pause in LINES:
    v, sp = VOICE[who]
    a, sr = k.create(text, voice=v, speed=sp, lang='en-us'); assert sr == SR
    a = np.asarray(a, np.float32)
    # trim leading/trailing silence
    hop = SR // 100
    env = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2) + 1e-12) for i in range(0, len(a), hop)])
    db = 20 * np.log10(env); on = db > db.max() - 38
    i0, i1 = np.argmax(on), len(on) - np.argmax(on[::-1])
    a = a[max(0, i0 - 2) * hop: (i1 + 3) * hop]; on = on[max(0, i0 - 2): i1 + 3]
    out.append(np.zeros(int(pause * SR), np.float32)); t += pause
    start = t
    # words spread over voiced frames, weighted by letters
    words = text.split()
    wts = [len(re.sub(r'[^A-Za-z]', '', w)) + 1.5 for w in words]
    vf = np.flatnonzero(on); cum = np.cumsum([0] + wts) / sum(wts)
    for w, c in zip(words, cum[:-1]):
        f = vf[min(len(vf) - 1, int(c * len(vf)))]
        tokens.append(' ' + w); ts.append(round(start + f / 100, 3))
    out.append(a); t += len(a) / SR
    lines.append([round(start, 3), round(t, 3), who, text])
out.append(np.zeros(int(TAIL * SR), np.float32)); t += TAIL
full = np.concatenate(out); full *= 0.9 / np.max(np.abs(full))
sf.write('/tmp/newyear_vo_24k.wav', full, SR, subtype='PCM_16')
# 44.1 kHz like the sound effects in assets/sfx
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/newyear_vo_24k.wav', '-ar', '44100', 'assets/audio/newyear_voiceover_full.wav'], check=True)
json.dump({'tokens': tokens, 'ts': ts}, open('tools/newyear_voiceover_full_tokens.json', 'w'))
json.dump(lines, open('scenes/newyear/lines.json', 'w'), indent=1)
print(f'total {t:.2f}s')
for l in lines: print(l)
