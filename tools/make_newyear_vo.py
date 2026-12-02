"""Builds the "Alex Meets Santa" voice-over.
Alex: local Kokoro TTS (am_puck). Santa: one ElevenLabs take (Higgsfield TTS, voice "Gideon"),
assets/audio/newyear_santa_elevenlabs.mp3, cut into lines.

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
VOICE = {'alex': ('am_puck', 1.05)}
SANTA_TAKE = 'assets/audio/newyear_santa_elevenlabs.mp3'
SANTA_CUTS = [(0.0, 1.5), (1.74, 3.15), (3.97, 7.56), (8.08, 10.53), (11.12, 12.43), (13.26, 15.12)]   # line spans in the take
_take = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', SANTA_TAKE, '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'],
                                     capture_output=True, check=True).stdout, np.float32)
_santa = iter(SANTA_CUTS)
# (speaker, text, start time of the line in the scene)
LINES = [
    ('alex', 'Uh... are you a thief?', 1.5),
    ('santa', "I'm Santa Claus!", 2.84),
    ('alex', 'Prove it.', 4.65),
    ('santa', 'Ho! Ho! Ho!', 5.7),
    ('alex', "Okay... that's legit.", 7.71),
    ('santa', 'Alex. This year, you refused to leave prison.', 10.02),
    ('alex', 'It was cozy!', 13.68),
    ('santa', 'You asked a flight attendant to open the window.', 14.88),
    ('alex', 'It was stuffy!', 18.16),
    ('santa', 'And the job interview...', 19.39),
    ('alex', "We don't talk about the job interview.", 21.14),
    ('alex', 'Wow! Free heating!', 25.21),
    ('santa', 'Oh no. Not again.', 28.09),
]
TAIL = 2.3
SR = 24000
out, tokens, ts, lines = [], [], [], []
t = 0.0
for who, text, at in LINES:
    if who == 'santa':
        c0, c1 = next(_santa); a = _take[int(c0 * SR):int(c1 * SR)] * 0.8
    else:
        v, sp = VOICE[who]
        a, sr = k.create(text, voice=v, speed=sp, lang='en-us'); assert sr == SR
    a = np.asarray(a, np.float32)
    pause = at - t; assert pause >= 0, (text, t)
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
