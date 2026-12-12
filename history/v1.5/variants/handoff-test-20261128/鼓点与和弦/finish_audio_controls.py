from pathlib import Path
R=Path(__file__).parent
p=R/'js/app.js';s=p.read_text(encoding='utf-8');s=s.replace("run.part='ensemble';run.audiblePart='ensemble'", "run.part='ensemble';run.audiblePart='ensemble';run.cycle=cycle(S,'ensemble')")
s=s.replace("change(key,choices[(i+delta+choices.length)%choices.length].id);", "const next=choices[(i+delta+choices.length)%choices.length].id;if(key==='tone'){await audio();await SampleBank.prepare(ctx,next)}change(key,next);")
p.write_text(s,encoding='utf-8')
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');s=s.replace("tone:'original',bpm:","tone:'acoustic_grand_piano',bpm:");p.write_text(s,encoding='utf-8')
