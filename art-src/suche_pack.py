# Aus den gerenderten Einzelbildern: saubere Ausschnitte, Trefferflächen, Überschneidungen.
# python suche_pack.py ziel rohbilder [szene …]   (ziel und rohbilder = die beiden Ordner von suche.py: Ziel und ART_TMP)
import sys,json,glob,os,re,numpy as np
from PIL import Image
from scipy import ndimage as nd
G,RAW=sys.argv[1:3]; ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/suche'; os.makedirs(OUT,exist_ok=True)
NAMES='wohnzimmer kueche kinderzimmer stadt haus garage bauernhof bergsee strand schreibtisch'.split()
SKIP=[('schreibtisch','buecher2')] # Übergang zum Grundbild wäre sichtbar
W,H=720,1200; rows=[]
for name in (sys.argv[3:] or NAMES):
    src=glob.glob(f'{RAW}/**/{name}.png',recursive=True)
    if not src or not os.path.exists(f'{G}/{name}.json'): print('fehlt',name); continue
    d=os.path.dirname(src[0]); base=Image.open(src[0]).convert('RGB'); A=np.asarray(base).astype(int); base.save(f'{OUT}/{name}.webp',quality=84,method=6)
    for f in glob.glob(f'{OUT}/{name}-*.webp'): os.remove(f)
    info=json.load(open(f'{G}/{name}.json')); spots=[]; soft={}
    for s in info:
        if (name,s['what']) in SKIP: continue
        im=np.asarray(Image.open(f"{d}/{name}-{s['k']}.png").convert('RGB')).astype(int); x,y,w,h=s['box']; x+=1;y+=1;w-=2;h-=2
        diff=np.zeros((H,W)); diff[y:y+h,x:x+w]=np.abs(im[y:y+h,x:x+w]-A[y:y+h,x:x+w]).sum(2)
        strong=nd.binary_opening(diff>60,iterations=1) if (diff>60).sum()>160 else diff>60
        if strong.sum()<60: print('klein',name,s['what'],int(strong.sum())); continue
        ys,xs=np.where(strong); hx0,hx1,hy0,hy1=[float(v) for v in (*np.percentile(xs,[.5,99.5]),*np.percentile(ys,[.5,99.5]))]
        near=nd.binary_dilation(strong,iterations=40); weak=nd.gaussian_filter(diff,1.2)>11; m=(nd.binary_opening(weak)&near)|strong
        m=nd.binary_dilation(m,iterations=7); al=np.clip(nd.gaussian_filter(m.astype(float),3)*1.0,0,1); al[~nd.binary_dilation(m,iterations=8)]=0
        inside=np.zeros((H,W)); inside[y:y+h,x:x+w]=1; al*=inside # hart nur am Bildrand
        ys,xs=np.where(al>.01); bx0,bx1,by0,by1=int(xs.min()),int(xs.max())+1,int(ys.min()),int(ys.max())+1
        n=len(spots)+1; Image.fromarray(np.dstack([im[by0:by1,bx0:bx1].astype('uint8'),(al[by0:by1,bx0:bx1]*255).astype('uint8')]),'RGBA').save(f'{OUT}/{name}-{n}.webp',quality=84,method=6)
        area=(hx1-hx0)*(hy1-hy0); cnt=int(strong.sum()); power=cnt*diff[strong].mean()/300
        tier=1 if power>2600 else 2 if power>620 else 3
        spots.append(dict(n=n,tier=tier,power=float(power),what=s['what'],box=[bx0,by0,bx1-bx0,by1-by0],hit=[round(hx0),round(hy0),round(hx1-hx0)+1,round(hy1-hy0)+1])); soft[n]=al>.02
        rows.append((name,n,s['what'],s['tier'],tier,cnt,round(power)))
    rank=sorted(spots,key=lambda s:-s['power'])
    for i,s in enumerate(rank): s['tier']=1 if i<len(rank)*.3 else 2 if i<len(rank)*.64 else 3
    clash=[]
    for a in spots:
        for b in spots:
            if a['n']<b['n']:
                ax,ay,aw,ah=a['hit'];bx,by,bw,bh=b['hit']; g=14
                if (soft[a['n']]&soft[b['n']]).sum()>25 or (ax-g<bx+bw and bx-g<ax+aw and ay-g<by+bh and by-g<ay+ah): clash.append([a['n'],b['n']])
    json.dump(dict(id=name,spots=spots,clash=clash),open(f'{G}/{name}.fertig.json','w')); t=[sum(s['tier']==k for s in spots) for k in (1,2,3)]; print(name,len(spots),'Stufen',t,'Konflikte',len(clash))
done=[json.load(open(f'{G}/{n}.fertig.json')) for n in NAMES if os.path.exists(f'{G}/{n}.fertig.json')]
js=lambda v: json.dumps(v,ensure_ascii=False)
open(ROOT+'/js/data/spots.js','w').write('// Suchbilder (Ordner suche/), erzeugt mit art-src/suche.py und art-src/suche_pack.py.\n// Unterschied: [Stufe 1 groß … 3 klein, Ausschnitt x y b h, Trefferfläche x y b h]. clash: diese beiden nie zusammen, sie überdecken sich.\nexport const SIZE = [720, 1200];\nconst S = (id, spots, clash) => ({ id, clash, spots: spots.map(([tier, box, hit], i) => ({ n: i + 1, tier, box, hit })) });\nexport const SCENES = [\n'+''.join(f"  S({js(d['id'])}, [{', '.join(js([s['tier'],s['box'],s['hit']]) for s in d['spots'])}], {js(d['clash'])}),\n" for d in done)+'];\n')
if '-v' in os.environ.get('V',''): [print(r) for r in rows]
