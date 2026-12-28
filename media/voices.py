"""Generate voice, captions and cue times with Piper's de_DE-thorsten-medium model."""
import json, re, sys, wave
import numpy as np
from textwrap import fill
from pathlib import Path
from piper_tts import PiperVoice, SynthesisConfig

scripts = {
    'zins': [
        ('Bringen 4.800 Euro in 90 Tagen wirklich 144 Euro Zinsen?', 'Bringen viertausendachthundert Euro in neunzig Tagen wirklich hundertvierundvierzig Euro Zinsen?'),
        ('Die Bank zahlt 3 Prozent pro Jahr. Wir rechnen hier mit 360 Zinstagen.', 'Die Bank zahlt drei Prozent pro Jahr. Wir rechnen hier mit dreihundertsechzig Zinstagen.'),
        ('Für das ganze Jahr stimmt der Betrag. 4.800 mal 0,03 ergibt 144 Euro.', 'Für das ganze Jahr stimmt der Betrag. Viertausendachthundert mal null Komma null drei ergibt hundertvierundvierzig Euro.'),
        ('Das Geld liegt aber nur 90 Tage auf dem Konto. Welcher Teil des Jahres ist das?', 'Das Geld liegt aber nur neunzig Tage auf dem Konto. Welcher Teil des Jahres ist das?'),
        ('Teile die 90 Tage durch 360. Das ist genau ein Viertel.', 'Teile die neunzig Tage durch dreihundertsechzig. Das ist genau ein Viertel.'),
        ('Deshalb bekommst du ein Viertel der Jahreszinsen. Das sind 36 Euro vor Steuern.', 'Deshalb bekommst du ein Viertel der Jahreszinsen. Das sind sechsunddreißig Euro vor Steuern.'),
        ('Jetzt du. Was ändert sich, wenn das Geld doppelt so lange liegen bleibt?', 'Jetzt du. Was ändert sich, wenn das Geld doppelt so lange liegen bleibt?'),
    ],
    'rate': [
        ('Eine Kreditrate von 600 Euro. Um wie viel sinkt die Restschuld?', 'Eine Kreditrate von sechshundert Euro. Um wie viel sinkt die Restschuld?'),
        ('Am Anfang sind 60.000 Euro offen. Der Sollzins beträgt 4 Prozent pro Jahr.', 'Am Anfang sind sechzigtausend Euro offen. Der Sollzins beträgt vier Prozent pro Jahr.'),
        ('Im ersten Monat fallen also 60.000 mal 4 Prozent geteilt durch 12 an.', 'Im ersten Monat fallen also sechzigtausend mal vier Prozent geteilt durch zwölf an.'),
        ('Das sind 200 Euro Zinsen. Dieser Teil der Rate bezahlt den Preis für den Kredit.', 'Das sind zweihundert Euro Zinsen. Dieser Teil der Rate bezahlt den Preis für den Kredit.'),
        ('Die übrigen 400 Euro sind die Tilgung. Nur sie verringert die Schuld.', 'Die übrigen vierhundert Euro sind die Tilgung. Nur sie verringert die Schuld.'),
        ('Für den zweiten Monat rechnest du deshalb mit 59.600 Euro.', 'Für den zweiten Monat rechnest du deshalb mit neunundfünfzigtausendsechshundert Euro.'),
        ('Die Rate bleibt gleich. Was passiert jetzt mit dem Zinsanteil?', 'Die Rate bleibt gleich. Was passiert jetzt mit dem Zinsanteil?'),
    ],
}
chapters = json.loads(Path(__file__).with_name('chapters.json').read_text())
for name, chapter in chapters.items():
    # Optional sixth field spells out a technical term or a currency for speech only.
    scripts[name] = [(scene[4], scene[-1]) for scene in chapter['scenes']]

def timestamp(t):
    m,s = divmod(round(t*1000),60000)
    return f'00:{m:02}:{s//1000:02}.{s%1000:03}'

def caption_blocks(text, start, end, samples, hz):
    """Split long cues near a spoken pause. Keep two lines clear of the diagram."""
    if len(fill(text, width=41).splitlines()) <= 2:
        return [(start, end, fill(text, width=41))]
    # Prefer complete sentences, then clauses, and avoid orphaning currency units.
    breaks = [i for i,c in enumerate(text) if c == ' ' and not text[i-1].isdigit()]
    def cost(i):
        weight = 0 if text[i-1] in '.!?' else 12 if text[i-1] == ',' else 22
        return abs(i - len(text)/2) + weight
    cut = min(breaks, key=cost)
    target = start + (end-start)*cut/len(text)
    # Search for a nearby quiet 80 ms, without stretching the ends of the cue.
    half = int(hz*.04)
    def score(i):
        block = samples[i-half:i+half]
        return float(np.mean(np.abs(block))) + 35*abs(i/hz-target)
    lo = int(max(start+1.15,target-.65)*hz)
    hi = int(min(end-1.15,target+.65)*hz)
    split = min(range(lo,hi,max(1,hz//100)),key=score)/hz if hi>lo else target
    return (caption_blocks(text[:cut],start,split,samples,hz) +
            caption_blocks(text[cut+1:],split,end,samples,hz))

def subtitles(name, cues, audio, hz, sentences):
    captions = ['WEBVTT','']
    line = chapters.get(name, {}).get('captionLine')
    position = f' line:{line}%' if line is not None else ''
    samples=np.frombuffer(audio,dtype='<i2').astype('float32')
    pairs=scripts[name]
    for i,(text,_) in enumerate(pairs):
        start = cues[i]+.15
        end = cues[i+1]-(1.15 if i in (0,len(pairs)-1) else .28)
        if chapters.get(name, {}).get('sentenceCues'):
            # Piper returns a separate audio chunk per sentence. Spoken numbers can
            # take much longer than their caption suggests, so use the real cuts.
            phrases = re.split(r'(?<=[.!?]) ', text)
            if len(phrases) != len(sentences[i]):
                raise ValueError(f'Check sentence boundaries for {name}, scene {i + 1}')
            times = [start, *sentences[i][1:], end]
            blocks = []
            for phrase, a, b in zip(phrases, times, times[1:]):
                blocks.extend(caption_blocks(phrase, a, b, samples, hz))
        else:
            blocks = caption_blocks(text,start,end,samples,hz) if name in chapters else [(start,end,fill(text,width=45))]
        for a,b,lines in blocks:
            captions.extend([f'{timestamp(a)} --> {timestamp(b)} size:94%{position}',lines,''])
    Path('public/filme',name+'.vtt').write_text('\n'.join(captions))

if __name__ == '__main__':
    voice=PiperVoice.load(sys.argv[1])
    cfg=SynthesisConfig(length_scale=1.02,noise_scale=.4,noise_w_scale=.29)
    root=Path(sys.argv[2])
    root.mkdir(exist_ok=True,parents=True)
    hz=voice.config.sample_rate
    for name in sys.argv[3:] or scripts:
        pairs = scripts[name]
        cues=[]
        sentences=[]
        sound=bytearray()
        for i,(text,speech) in enumerate(pairs):
            t=len(sound)/(2*hz)
            cues.append(round(t,3))
            sound.extend(bytes(2*round(.3*hz)))
            sentences.append([])
            for chunk in voice.synthesize(speech,syn_config=cfg):
                sentences[-1].append(len(sound)/(2*hz))
                sound.extend(chunk.audio_int16_bytes)
            end=len(sound)/(2*hz)
            sound.extend(bytes(2*round((1.45 if i in (0,len(pairs)-1) else .58)*hz)))
        cues.append(round(len(sound)/(2*hz),3))
        print(name,cues,flush=True)
        with wave.open(str(root/(name+'.wav')),'wb') as out:
            out.setparams((1,2,hz,0,'NONE','not compressed'))
            out.writeframes(sound)
        (root/(name+'.json')).write_text(json.dumps(cues))
        subtitles(name, cues, sound, hz, sentences)
