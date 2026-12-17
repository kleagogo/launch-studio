"""Rebuild discovery metadata from downloaded public XML sitemaps and registry.directory/items.json."""
import json,re,sys,pathlib,random
root=pathlib.Path(sys.argv[1])
def links(name):
 return list(dict.fromkeys(re.findall(r'<loc>(https://[^<]+)',(root/'maps'/name).read_text())))
stash=sum([links('stash'+str(i)) for i in range(5,1,-1)],[])
identity=links('the-brandidentity.com')
used=set()
out={}
for category,count,pool,regex in [
 ('advertising',150,stash,'commercial|campaign|spot-|advert|nike|adidas'),
 ('material',150,stash+identity,'3d|c[g]i|photograph|render|sculpt|texture|material|stop-motion'),
 ('motion',150,stash,'motion|animation|titles|animated|sequence'),
 ('graphics',200,identity,'/project/.*(graphic|design|packaging|poster|print|editorial|book-)'),
 ('identity',150,identity,'/project/.*(identity|brand)'),
 ('type',150,links('www.typewolf.com'),'/blog/best-typography|typewolf.com/[a-z0-9-]+$'),
 ('film',150,links('videos'),'/video/post/'),
 ('software',250,links('posts'),'/post/.*(app|cloud|data|ai-|[-]ai|studio|tech|flow|stack|code|pay|software|dev|design|labs|base|kit|web|team|work)'),
 ('experimental',100,identity+stash,'experiment|digital|surreal|immersive|interactive|abstract|kinetic')]:
 candidates=list(dict.fromkeys(x for x in pool if x not in used and re.search(regex,x)))
 print(category,len(candidates))
 out[category]=random.Random(42).sample(candidates,min(count,len(candidates)))
 used.update(out[category])
a=json.loads((root/'items.json').read_text())
d={}
for key in ['chart-area','number-ticker','screenshot','perspective','text-reveal','mockup','comparison','stacked-cards','focus','marquee']:
 d[key]=list(dict.fromkeys(i['demo'] for i in a['items'] if key in i['name'] and i.get('demo','').startswith('https://') and i['registry']!=9))[:10]
for name,data in [('corpus/discovery',out),('src/projects/patterns',d)]:
 pathlib.Path(name+'.json').write_text(json.dumps(data,indent=2)+'\n')
