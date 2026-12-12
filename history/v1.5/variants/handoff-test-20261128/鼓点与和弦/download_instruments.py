from pathlib import Path
import urllib.request,json,concurrent.futures,re
R=Path(__file__).parent
instruments={'acoustic_grand_piano':'采样钢琴','electric_piano_1':'电钢琴','string_ensemble_1':'弦乐合奏','violin':'小提琴','cello':'大提琴','flute':'长笛','trumpet':'小号','harmonica':'口琴','clarinet':'单簧管','alto_sax':'中音萨克斯','acoustic_guitar_nylon':'尼龙吉他','vibraphone':'颤音琴'}
def get(item):
    name,label=item;p=R/'static'/('sample-'+name+'.json')
    if p.exists() and len(json.loads(p.read_text()))>=20:return name,p.stat().st_size
    url='https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/'+name+'-mp3.js'
    raw=urllib.request.urlopen(url,timeout=25).read().decode('utf-8');start=raw.index('{',raw.index('MIDI.Soundfont.'));end=raw.rfind('}')
    data=json.loads(re.sub(r',\s*}', '}',raw[start:end+1]));notes=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];subset={}
    for key,value in data.items():
        match=re.fullmatch(r'([A-G])([#b]?)(-?\d+)',key)
        if not match:continue
        letter,acc,octave=match.groups();midi=(int(octave)+1)*12+{'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[letter]+(1 if acc=='#' else -1 if acc=='b' else 0)
        if 36<=midi<=96 and midi%3==0:subset[str(midi)]=value
    if not subset:raise ValueError('No samples '+name)
    p.write_text(json.dumps(subset,separators=(',',':')),encoding='utf-8');return name,p.stat().st_size
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for result in pool.map(get,instruments.items()):print(result,flush=True)
    (R/'static/sample-catalog.json').write_text(json.dumps(instruments,ensure_ascii=False),encoding='utf-8')
