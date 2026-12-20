"""Render Fino's optional German voice from the same captions used on screen."""
import json
from pathlib import Path
import re
import subprocess
import sys
from piper_tts import PiperVoice, SynthesisConfig

root = Path(__file__).resolve().parents[1]
voice = PiperVoice.load(sys.argv[1])
cfg = SynthesisConfig(length_scale=1.0, noise_scale=.45, noise_w_scale=.32)
hz = voice.config.sample_rate
out = root / 'public' / 'fino'
out.mkdir(exist_ok=True)
for name, lines in json.loads((root / 'src/greetings.json').read_text()).items():
    sound = bytearray()
    for line in lines:
        # Piper reads the brand with the English vowel in "banking". Keep end punctuation inside the IPA block.
        spoken = re.sub(r'\bBankly\b([.!?]?)', r'[[bˈæŋkli\1]]', line)
        for chunk in voice.synthesize(spoken, syn_config=cfg):
            sound.extend(chunk.audio_int16_bytes)
        sound.extend(bytes(2 * round(.1 * hz)))
    subprocess.run([
        'ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(hz), '-ac', '1',
        '-i', 'pipe:0', '-af', f'asetrate={round(hz*1.12)},aresample=44100,atempo=0.93,loudnorm=I=-18:TP=-2:LRA=7',
        '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', str(out / (name + '.mp3'))
    ], input=sound, check=True)
