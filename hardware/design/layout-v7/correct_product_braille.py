"""Authorized deterministic retouch: clear generated dots, apply approved vector cells."""
import base64, json, math
from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).parent
src=Image.open(ROOT/'产品外观_12x4_14键_盲文仅示意.png').convert('RGB')
clean=src.copy()
# Reconstruct only the two erroneous dot strips from adjacent blank material.
def clear_strip(x0,x1,y0,y1,sample0,sample1):
    patch=Image.new('RGB',(x1-x0,y1-y0))
    px=patch.load()
    for y in range(y0,y1):
        values=[src.getpixel((x,y))for x in range(sample0,sample1)]
        color=tuple(round(sum(v[c]for v in values)/len(values))for c in range(3))
        for x in range(x1-x0):px[x,y-y0]=color
    clean.paste(patch,(x0,y0))
clear_strip(94,124,203,965,124,127)
centers=[230+55*i for i in range(14)]
for cy in centers:clear_strip(545,607,cy-21,cy+21,609,616)

# Parse the approved vector artwork: no font substitution and no generative dots.
tree=ET.parse(ROOT/'顶面盲文精确点位校核.svg')
ns={'s':'http://www.w3.org/2000/svg'}
groups=tree.findall('.//s:g',ns)
assert len(groups)==26
placements=[]
for i,g in enumerate(groups):
    raw=[(float(c.attrib['cx']),float(c.attrib['cy']))for c in g.findall('s:circle',ns)]
    lo=min(x for x,y in raw);hi=max(x for x,y in raw)
    # Approved groups use full cell center span, regardless of active dots.
    n=i+1 if i<12 else (i-12)%7+1
    cells=1+len(str(n))
    width=(cells-1)*22+8
    angle=90 if i<12 else -90
    cx,cy=(107,225+i*(710/11))if i<12 else(570,centers[i-12])
    scale=.75
    rad=math.radians(angle)
    dots=[]
    for x,y in raw:
        x=(x-width/2)*scale;y=(y-8)*scale
        dots.append((cx+x*math.cos(rad)-y*math.sin(rad),cy+x*math.sin(rad)+y*math.cos(rad)))
    placements.append({'area':'matrix'if i<12 else'piano','label':n,'key':i+1 if i<12 else i-11,'rotation':angle,'dots':dots})

# Supersampled domes: only approved active points; no visible inactive dots.
S=4
output=clean.resize((src.width*S,src.height*S),Image.Resampling.LANCZOS).convert('RGBA')
shadow=Image.new('RGBA',output.size);sd=ImageDraw.Draw(shadow)
for group in placements:
    for x,y in group['dots']:
        r=2.05*S;xx=x*S;yy=y*S
        sd.ellipse((xx-r+.6*S,yy-r+.9*S,xx+r+.6*S,yy+r+.9*S),fill=(26,36,44,110))
output=Image.alpha_composite(output,shadow.filter(ImageFilter.GaussianBlur(.55*S)))
d=ImageDraw.Draw(output)
for group in placements:
    for x,y in group['dots']:
        xx=x*S;yy=y*S;r=1.9*S
        d.ellipse((xx-r,yy-r,xx+r,yy+r),fill='#354c59',outline='#243b49',width=2)
        d.ellipse((xx-r*.6,yy-r*.7,xx+r*.1,yy-r*.05),fill='#a6b8c0')
final=output.convert('RGB').resize(src.size,Image.Resampling.LANCZOS)
untouched=src.copy()
untouched.paste(final.crop((94,203,124,965)),(94,203))
for cy in centers:untouched.paste(final.crop((545,cy-21,607,cy+21)),(545,cy-21))
final=untouched
final.save(ROOT/'产品图_盲文精确修正版.png')
# Editable SVG keeps original untouched features and exact dot geometry separate.
import io
buf=io.BytesIO();clean.save(buf,format='PNG')
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{src.width}" height="{src.height}" viewBox="0 0 {src.width} {src.height}">',
     '<defs><radialGradient id="dot" cx="32%" cy="25%"><stop stop-color="#a6b8c0"/><stop offset="45%" stop-color="#506775"/><stop offset="100%" stop-color="#243b49"/></radialGradient></defs>',
     '<image width="875" height="1798" href="data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()+'"/>']
for group in placements:
    svg.append(f'<g id="{group["area"]}-{group["key"]}" data-number="{group["label"]}" data-rotation="{group["rotation"]}">')
    for x,y in group['dots']:svg.append(f'<circle cx="{x:.4f}" cy="{y:.4f}" r="1.9" fill="url(#dot)"/>')
    svg.append('</g>')
svg.append('</svg>')
(ROOT/'产品图_盲文精确修正版.svg').write_text(''.join(svg),encoding='utf-8')
(ROOT/'产品图盲文点位记录.json').write_text(json.dumps(placements,ensure_ascii=False,indent=2),encoding='utf-8')
# Validate counts and rotated geometry against every group from approved SVG.
assert all(len(p['dots'])==len(g.findall('s:circle',ns))for p,g in zip(placements,groups))
assert placements[12]['dots']==[(x,y-385)for x,y in placements[19]['dots']]
assert final.crop((0,1160,875,1798)).tobytes()==src.crop((0,1160,875,1798)).tobytes(), 'Front face must remain untouched'
print('PASS: 26 groups copied from approved SVG; counts and 7-key repetition match; front unchanged.')
