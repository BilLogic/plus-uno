#!/usr/bin/env python3
"""Trace one approved raster illustration into a flat-color SVG.

All caught up, Couldn't load and the two No students yet scenes are no longer
traced: tracing left blotches and banding, so they ship as transparent webp.

How the scene SVGs in design-system/src/assets/images/illustrations/scenes/
were made, so a changed drawing can be traced again instead of hand-edited.

    python3 scripts/illustrations/trace-scene.py <source.png> <out.svg> [K THR MODE INK]

Used for every scene: K=18 THR=20 MODE=15 INK=2. The five empty and error
scenes are traced from the uncropped versions (whole figures with white margin
all round, drawn so nothing is cut by the frame) in the illustration-directions
project's generated/final/uncropped/ folder; the four covers from the finals.
The output file name (without .svg) is written into the provenance comment.
Paper patches enclosed by the drawing and larger than HOLE (default 0.002 of
the image) are made transparent too; set HOLE higher if a white object inside
the drawing (a page, a screen) is ever lost.

Steps: a median filter folds the paper grain; the image is quantized to at most
K colors (near-whites kept apart so paper, blob and cream stay distinct); a
mode filter cleans what grain is left, keeping the INK darkest colors exact;
dark shapes are taken from a lightly filtered second pass (FINE, DARK) so
eyes, key caps and line ends keep their shape; specks under TURD pixels are
dropped; each color becomes one potrace layer, stacked light to dark with no
seams.

FRINGE (off by default) clears a thin pink line left outside the outline by
the source drawing. All scenes but all-caught-up, couldnt-load-object and
generating-trust, which have no such line, are traced with FRINGE=16.

On white-paper scenes the paper outside the drawing (flood-filled from the
corners named in SEEDS) is left transparent, and the soft blob behind the
drawing takes --ds-surface-sunken, so a scene sits on any surface and follows
dark mode. Every other color is the drawing's own (skin, clothes, objects)
and stays fixed. Full-bleed covers keep all their colors.

Needs Pillow and potrace on the machine running it; neither is a repo
dependency, since this runs once per drawing, not in CI.
"""
import sys, subprocess, re, os
from PIL import Image, ImageFilter
src, out, K = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv)>3 else 10
THR=int(sys.argv[4]) if len(sys.argv)>4 else 28
MODE=int(sys.argv[5]) if len(sys.argv)>5 else 11
INK=int(sys.argv[6]) if len(sys.argv)>6 else 1
im = Image.open(src).convert('RGB')
W,H = im.size
sm = im.filter(ImageFilter.MedianFilter(7))  # kill paper grain before quantizing
q0 = sm.quantize(colors=48, method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE)
pal0 = q0.getpalette()[:48*3]; c0=[tuple(pal0[i*3:i*3+3]) for i in range(48)]
idx0=list(q0.get_flattened_data()); n0=[0]*48
for v in idx0: n0[v]+=1
# greedy merge: keep heavy colors, fold close ones in
keep=[]
d2=lambda a,b: sum((x-y)**2 for x,y in zip(a,b))
for i in sorted(range(48), key=lambda i:-n0[i]):
    if n0[i]==0: continue
    if all(d2(c0[i],c0[j])>(6 if min(c0[i])>228 and min(c0[j])>228 else THR)**2 for j in keep) and len(keep)<K: keep.append(i)
remap={i:min(range(len(keep)),key=lambda k:d2(c0[i],c0[keep[k]])) for i in range(48)}
cols=[c0[i] for i in keep]; K=len(cols)
idx=[remap[v] for v in idx0]
# pin the lightest color to paper white so backgrounds stay white
li=max(range(K),key=lambda k:sum(cols[k])); 
if min(cols[li])>235: cols[li]=(255,255,255)
# fold paper grain: mode-filter the index map, keep the ink (darkest) exact
pim=Image.new('L',(W,H)); pim.putdata(idx)
for _ in range(2): pim=pim.filter(ImageFilter.ModeFilter(MODE))
ink=set(sorted(range(K),key=lambda k:sum(cols[k]))[:INK])
# Two passes, so detail and grain stop trading off: the shape of every dark
# area (outlines, eyes, key caps) comes from a lightly filtered pass, which
# keeps small features; its color, and every light color, comes from the
# heavily smoothed pass, so paper grain cannot blotch flat areas. FINE=0
# goes back to the single smoothed pass.
FINE=int(os.environ.get('FINE','3'))
if FINE:
    DARK=int(os.environ.get('DARK','130'))  # luminance below this counts as dark
    dark=set(k for k in range(K) if 0.2126*cols[k][0]+0.7152*cols[k][1]+0.0722*cols[k][2]<DARK)|ink
    pal=Image.new('P',(1,1)); flat=[]
    for c in cols: flat+=list(c)
    pal.putpalette(flat+list(cols[0])*(256-K))
    fine=[v if v<K else 0 for v in im.filter(ImageFilter.MedianFilter(FINE)).quantize(palette=pal,dither=Image.Dither.NONE).get_flattened_data()]
    idx=[(f if f in dark else o) if o in dark else (f if f not in dark else o) for o,f in zip(fine,pim.get_flattened_data())]
else:
    idx=[o if o in ink else f for o,f in zip(idx,pim.get_flattened_data())]
# Some source drawings carry a thin pink line outside the outline, left over
# from generation. FRINGE=n gives every pink patch at most n pixels deep back
# to the light color it borders, so the outline meets the background with no
# gap. Pink that belongs in the drawing (a plug, a cable) is deeper and stays.
FRINGE=int(os.environ.get('FRINGE','0'))
if FRINGE:
    from collections import deque
    around=lambda p: [q for q in ((p-1) if p%W else -1,(p+1) if p%W<W-1 else -1,p-W,p+W) if 0<=q<W*H]
    pink=set(k for k in range(K) if cols[k][0]-cols[k][1]>60 and cols[k][2]-cols[k][1]>=15)
    light=set(k for k in range(K) if k not in pink and 0.2126*cols[k][0]+0.7152*cols[k][1]+0.0722*cols[k][2]>=130)
    # solid: light pixels in a flat area, not in a sliver of blended edge color
    solid=bytearray(W*H)
    for k in light:
        m=Image.new('L',(W,H)); m.putdata([255 if v==k else 0 for v in idx])
        m=m.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
        for p,v in enumerate(m.get_flattened_data()):
            if v: solid[p]=1
    seen=bytearray(W*H)
    for s0 in range(W*H):
        if seen[s0] or idx[s0] not in pink: continue
        comp=[s0]; seen[s0]=1
        for p in comp:
            for q in around(p):
                if not seen[q] and idx[q] in pink: seen[q]=1; comp.append(q)
        left=set(comp); ring=[p for p in comp if any(q not in left for q in around(p))]; depth=0
        while ring:
            depth+=1; left.difference_update(ring)
            ring=list(set(q for p in ring for q in around(p) if q in left))
        if depth>FRINGE: continue
        # take in the blended slivers within a few pixels of the patch, then
        # grow the bordering flat colors inward until it is filled
        left=set(comp); ring=comp
        for _ in range(6):
            ring=list(set(q for p in ring for q in around(p) if q not in left and idx[q] in light and not solid[q]))
            left.update(ring)
        dq=deque(q for p in left for q in around(p) if q not in left and solid[q])
        while dq:
            p=dq.popleft()
            for q in around(p):
                if q in left: left.discard(q); idx[q]=idx[p]; dq.append(q)
        # where that leaves two different fills touching across a break in the
        # outline, draw the outline's own color along the line where they meet
        fill=lambda p: 'paper' if min(cols[idx[p]])>226 else idx[p]
        patch=set(comp)
        edge=[idx[q] for p in comp for q in around(p) if idx[q] not in pink and idx[q] not in light]
        seam=set(p for p in comp if any(idx[q] in light and fill(q)!=fill(p) for q in around(p)))
        for _ in range(5): seam|=set(q for p in seam for q in around(p) if q in patch)
        if edge:
            ink_c=max(set(edge),key=edge.count)
            for p in seam: idx[p]=ink_c
B=6
paper=li if cols[li]==(255,255,255) else None
BLOB=int(os.environ.get('BLOB','226'))  # lightest channel above this: a paper tint, not a drawn color
blobs=set(k for k in range(K) if k!=paper and min(cols[k])>BLOB) if paper is not None else set()
ext=bytearray(W*H)
if paper is not None:
    from collections import deque
    ok=set([paper])|blobs
    dq=deque()
    B=6
    C={'tl':(B+2,B+2),'tr':(W-B-3,B+2),'bl':(B+2,H-B-3),'br':(W-B-3,H-B-3)}
    for k in os.environ.get('SEEDS','tl,tr,bl,br').split(','): x,y=C[k]; dq.append(y*W+x)
    while dq:
        p=dq.pop()
        if ext[p] or idx[p] not in ok: continue
        x=p%W; y=p//W
        if x<B or x>=W-B or y<B or y>=H-B: continue
        ext[p]=1
        if x>0: dq.append(p-1)
        if x<W-1: dq.append(p+1)
        if p>=W: dq.append(p-W)
        if p<W*(H-1): dq.append(p+W)
# Paper trapped inside the drawing (between legs and a chair, around shoulders)
# is background too: a paper-white patch larger than HOLE of the image goes
# transparent like the outside, so dark mode shows no white cut-outs. Eye
# whites and highlights are far smaller and stay white.
if paper is not None:
    from collections import deque
    HOLE=float(os.environ.get('HOLE','0.002'))*W*H
    bg={paper}  # paper white only: a cream screen or a glow is part of the drawing
    seen=bytearray(W*H)
    for s0 in range(W*H):
        if seen[s0] or ext[s0] or idx[s0] not in bg: continue
        comp=[]; dq=deque([s0]); seen[s0]=1
        while dq:
            p=dq.pop(); comp.append(p); x=p%W
            for q in ((p-1) if x>0 else -1,(p+1) if x<W-1 else -1,p-W,p+W):
                if 0<=q<W*H and not seen[q] and not ext[q] and idx[q] in bg:
                    seen[q]=1; dq.append(q)
        if len(comp)>=HOLE:
            for p in comp: ext[p]=1
counts = [0]*K
for v in idx: counts[v]+=1
lum = lambda c: 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
cnt2=[0]*K
for v in idx: cnt2[v]+=1
counts_ok=lambda i: cnt2[i]>0
order = sorted([i for i in range(K) if counts_ok(i)], key=lambda i: -lum(cols[i]))
tmp = out+'.tmp'
def trace(maskfn):
    m = Image.new('1',(W,H)); m.putdata([0 if maskfn(p) else 1 for p in range(W*H)])
    m.save(tmp+'.pbm')
    subprocess.run(['potrace','-b','svg','-t',os.environ.get('TURD','12'),'-a','1.0','-O','0.4','-o',tmp+'.svg',tmp+'.pbm'],check=True)
    sv=open(tmp+'.svg').read()
    g=re.search(r'<g transform="([^"]+)"[^>]*>(.*?)</g>',sv,re.S)
    return g.group(1),' '.join(re.findall(r'd="([^"]+)"',g.group(2)))
if paper is not None:
    for y in range(H):
        for x in range(W):
            if x<B or x>=W-B or y<B or y>=H-B:
                cx=min(max(x,B),W-B-1); cy=min(max(y,B),H-B-1)
                if ext[cy*W+cx]: ext[y*W+x]=1
layers=[]
hexc=lambda c:'#%02x%02x%02x'%c
if paper is None:
    bgfill=f' fill="{hexc(cols[order[0]])}"'; start=1; base=None
else:
    bgfill=None; start=0
for n,ci in enumerate(order[start:],start):
    later=set(order[n:])
    if paper is not None:
        if ci in blobs:
            fn=lambda p,ci=ci: idx[p]==ci and ext[p]
            attr=f' class="blob"'; fb=hexc(cols[ci])
        else:
            fn=lambda p,later=later: (not ext[p]) and idx[p] in later
            attr=None
    else:
        fn=lambda p,later=later: idx[p] in later; attr=None
    if not any(fn(p) for p in range(0,W*H,97)): continue
    t,d=trace(fn)
    layers.append((attr if attr else f' fill="{hexc(cols[ci])}"',t,d, ci in blobs))
with open(out,'w') as f:
    name=os.path.splitext(os.path.basename(out))[0]
    f.write(f'<!-- Traced from the approved Direction 2 drawing for "{name}" by scripts/illustrations/trace-scene.py. Change the drawing at its source and trace it again; do not edit the paths by hand. -->\n')
    f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">\n')
    if blobs: f.write('<style>.blob{fill:var(--ds-surface-sunken,%s)}</style>\n'%hexc(cols[sorted(blobs)[0]]))
    if bgfill: f.write(f'<rect width="{W}" height="{H}"{bgfill}/>\n')
    # blobs first (they sit behind the drawing), then the drawing
    for a2,t,d,isb in sorted(layers,key=lambda L: not L[3]):
        f.write(f'<path transform="{t}"{a2} d="{d}"/>\n')
    f.write('</svg>\n')
print(out, os.path.getsize(out)//1024,'KB', 'paper' if paper is not None else 'full-bleed', 'blobs',[hexc(cols[b]) for b in blobs])
for e in ('.pbm','.svg'):
    try: os.remove(tmp+e)
    except: pass

