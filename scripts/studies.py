"""Run from repo root with Pillow and numpy, passing the CMA Open Access data.csv path."""
import csv,sys,random,subprocess,io,json,re,concurrent.futures as cf
from PIL import Image
import numpy as np
from pathlib import Path
out=Path('public/studies')
out.mkdir(parents=True,exist_ok=True)
existing=set(out.glob('*.webp'))
groups=[
('Graphic prints','Print','color woodblock|colour woodblock|color lithograph|chromolithograph|colour lithograph|color woodcut'),
('Printed type','Print|Bound Volume','cover|title page|frontispiece|advertisement|alphabet|lettering'),
('Surface rhythm','Textile|Velvet|Embroidery','geometric|pattern|silk|floral'),
('Object studies','Glass|Ceramic','vase|bottle|flask|ewer'),
('Light studies','Photograph','landscape|city|street|portrait|architecture|bridge|view|paris|building|cloud|tree|river'),
('Ink gestures','Drawing|Painting','brush|ink on paper|ink on silk'),
('Color fields','Painting','oil on canvas|watercolor'),
('Negative space','Print','etching|drypoint'),
('Ornament','Drawing|Print','ornament|design for|decorative|arabesque|pattern|decorat'),
('Silhouettes','Sculpture|Jewelry','bronze|gold|marble')]
pool=[r for r in csv.DictReader(open(sys.argv[1],encoding='utf-8-sig')) if r['share_license_status']=='CC0' and r['image_web'].startswith('https://openaccess-cdn.clevelandart.org/') and not re.search('nude|naked|death|dead|battle|crucifix|warrior|gun|rifle|sword',r['title'],re.I)]
random.Random(93).shuffle(pool)
def study(r):
 try:
  path=out/(r['id']+'.webp')
  if not path.exists():
   b=subprocess.check_output(['curl','-fs','--max-time','18',r['image_web']])
   im=Image.open(io.BytesIO(b)).convert('RGB')
   if min(im.size)<300 or not .47<im.width/im.height<2: return
   im.thumbnail((480,480))
   im.save(path,quality=83)
  im=Image.open(path).convert('RGB')
  g=np.asarray(im.resize((16,16)).convert('L'),dtype=float)
  if g.std()<23: return
  pal=im.resize((80,80)).quantize(5).getpalette()
  edges=abs(np.diff(g,axis=1))
  return dict(id=r['id'],title=r['title'],artist=r['creators'].split(' (')[0][:90] or r['culture'] or 'Unknown',date=r['creation_date'],url=r['url'],medium=r['technique'][:95],colors=['#'+bytes(pal[i:i+3]).hex() for i in range(0,15,3)],tone='dark' if g.mean()<114 else 'light',detail='dense' if edges.mean()>13 else 'quiet',focus='left' if edges[:,:7].sum()>edges[:,8:].sum() else 'right'),np.packbits(g>g.mean()).tobytes()
 except Exception: return
rows=[]
hashes=[]
with cf.ThreadPoolExecutor(12) as executor:
 for group,types,terms in groups:
  batch=[r for r in pool if r['type'] in types.split('|') and re.search(terms,r['title']+' '+r['technique'],re.I)]
  n=0
  for i in range(0,len(batch),24):
   for result in executor.map(study,batch[i:i+24]):
    if not result:continue
    item,h=result
    code=int.from_bytes(h,'big')
    if any((code-x).bit_count()<20 for x in hashes):continue
    rows.append(dict(group=group,**item)); hashes.append(code);n+=1
    if n==100:break
   if n==100:break
  print(group,n,len(batch),flush=True)
  json.dump(rows,open('public/studies.json','w'),ensure_ascii=False)
# Fill short groups with a separate category, retaining perceptual uniqueness.
with cf.ThreadPoolExecutor(10) as executor:
 candidates=[r for r in pool if r['type']=='Print' and re.search('landscape|mountain|sea|river|bridge',r['title'],re.I)]
 for i in range(0,len(candidates),20):
  if len(rows)>=1000:break
  for result in executor.map(study,candidates[i:i+20]):
   if not result:continue
   item,h=result
   code=int.from_bytes(h,'big')
   if any((code-x).bit_count()<20 for x in hashes):continue
   rows.append(dict(group='Horizon lines',**item)); hashes.append(code)
   if len(rows)==1000:break
assert len(rows)==len(set(r['id'] for r in rows))==1000
json.dump(rows,open('public/studies.json','w'),ensure_ascii=False)

# Discard only unused thumbnails created by this import.
selected={r['id'] for r in rows}
for path in set(out.glob('*.webp'))-existing:
 if path.stem not in selected: path.unlink()
