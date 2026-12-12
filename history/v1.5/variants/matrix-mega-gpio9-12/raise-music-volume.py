from pathlib import Path
p=Path(__file__).parent
f=p/'js/app.js'
s=f.read_text(encoding='utf-8-sig')
s=s.replace("const S={", "const OUTPUT_BOOST=1.8,PIANO_BOOST=2.5;\nconst S={",1).replace('bpm:90,volume:65,','bpm:90,volume:80,',1)
s=s.replace('let ctx,master,duck,bus,','let ctx,master,duck,pianoBus,compressor,bus,',1)
s=s.replace('setTargetAtTime(S.volume/100,','setTargetAtTime(OUTPUT_BOOST*S.volume/100,',1)
s=s.replace('master.connect(duck);duck.connect(analyser);', '''pianoBus=ctx.createGain();pianoBus.gain.value=PIANO_BOOST;pianoBus.connect(master);compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-3;compressor.knee.value=3;compressor.ratio.value=20;compressor.attack.value=.003;compressor.release.value=.12;master.connect(compressor);compressor.connect(duck);duck.connect(analyser);''',1)
s=s.replace('SampleBank.play(ctx,master,S.tone,item.pitch,','SampleBank.play(ctx,pianoBus,S.tone,item.pitch,',1)
s=s.replace('o.connect(g);g.connect(master);g.gain.setValueAtTime(0,ctx.currentTime);','o.connect(g);g.connect(pianoBus);g.gain.setValueAtTime(0,ctx.currentTime);',1)
s=s.replace('get master(){return master},','get master(){return master},get pianoBus(){return pianoBus},get compressor(){return compressor},',1)
f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8-sig').replace('js/app.js"','js/app.js?v=volume-2"');f.write_text(s,encoding='utf-8')
