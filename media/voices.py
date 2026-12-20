"""Generate voice, captions and cue times with Piper's de_DE-thorsten-medium model."""
import json, sys, wave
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
def timestamp(t):
    m,s = divmod(round(t*1000),60000)
    return f'00:{m:02}:{s//1000:02}.{s%1000:03}'

if __name__ == '__main__':
    voice=PiperVoice.load(sys.argv[1])
    cfg=SynthesisConfig(length_scale=1.02,noise_scale=.4,noise_w_scale=.29)
    root=Path(sys.argv[2])
    root.mkdir(exist_ok=True,parents=True)
    hz=voice.config.sample_rate
    for name,pairs in scripts.items():
        cues=[]
        captions=['WEBVTT','']
        sound=bytearray()
        for i,(text,speech) in enumerate(pairs):
            t=len(sound)/(2*hz)
            cues.append(round(t,3))
            sound.extend(bytes(2*round(.3*hz)))
            for chunk in voice.synthesize(speech,syn_config=cfg):
                sound.extend(chunk.audio_int16_bytes)
            end=len(sound)/(2*hz)
            captions.extend([f'{timestamp(t+.15)} --> {timestamp(end+.3)} line:83% size:94%',fill(text, width=45),''])
            sound.extend(bytes(2*round((1.45 if i in (0,len(pairs)-1) else .58)*hz)))
        cues.append(round(len(sound)/(2*hz),3))
        print(name,cues,flush=True)
        with wave.open(str(root/(name+'.wav')),'wb') as out:
            out.setparams((1,2,hz,0,'NONE','not compressed'))
            out.writeframes(sound)
        (root/(name+'.json')).write_text(json.dumps(cues))
        Path('public/filme',name+'.vtt').write_text('\n'.join(captions))
