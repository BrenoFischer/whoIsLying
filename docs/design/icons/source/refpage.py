# Builds references.html. The icons belong to their owners, so the page only links to
# the images on Apple's server and keeps no copies in this repository.
import sys,json,html,subprocess
root,src,found,shot=sys.argv[1:5]
ns={}; t=open(src+'/make.py',encoding='utf-8').read(); exec(t[:t.index('svg=lambda')],ns)
sys.path.insert(0,src); import make2,make3
apps={a[0]:a for _,r in json.load(open(found,encoding='utf-8')) for a in r}
def get(prefix):
    m=[a for n,a in apps.items() if n.startswith(prefix)]; assert m,prefix; return max(m,key=lambda a:a[2])
groups=[('Games like yours',['Imposter Game - Party','Among Us!','Undercover™','Wolvesville: W','Spy: Imposter','Imposter Game: Who','Goose Goose']),
('Party games',['Heads Up!','Psych!','Charades - Family','Picolo','UNO!™','Party Up','Kahoot! Play']),
('Famous for a face',['Duolingo: Learn L','Akinator','Angry Birds 2','Clash Royale','Trivia Crack: B','Stumble Guys','Brawl Stars'])]
ours=[(n,v) for n,v in {**ns['icons'],**make2.icons}.items() if n.split()[0] in('2','7','8','9','10','12','13')]
num=lambda v:f'{v/1e6:.1f}M' if v>=1e6 else f'{v//1000}k' if v>=1000 else str(v)
h='''<!doctype html><html lang="en"><meta charset="utf-8"><title>Icon references</title><style>*{margin:0;box-sizing:border-box}body{max-width:1320px;margin:auto;padding:24px;font:15px Segoe UI,sans-serif;color:#222;background:#fff}h1{font-size:26px}h2{font-size:19px;margin:26px 0 12px}.g{display:grid;grid-template-columns:repeat(7,1fr);gap:12px}.g a,.g div{text-align:center;color:inherit;text-decoration:none}.g img,.g svg{width:118px;height:118px;border-radius:26px!important;display:block;margin:0 auto 8px}.g .s{width:44px;height:44px;border-radius:10px!important;margin:8px auto 0}small{color:#666;display:block}</style><h1>Icon references</h1><p>Large, then at phone size. Icons belong to their owners and load from the App Store; click one to open its page. Ratings: US App Store, 2026-12-31.</p>'''
for g,l in groups:
    h+=f'<h2>{g}</h2><div class="g">'
    for p in l:
        n,_,c,im,u=get(p); e=html.escape; short=n.split(':')[0].split(' - ')[0] if not n.startswith('Imposter') and not n.startswith('Spy') else n
        h+=f'<a href="{e(u)}"><img src="{e(im)}" alt="">{e(short)}<small>{num(c)} ratings</small><img class="s" src="{e(im)}" alt=""></a>'
    h+='</div>'
h+='<h2>Our new versions, using what works above</h2><div class="g">'+''.join(f'<div>{make2.svg(b,f,118,"26px")}{n}{make2.svg(b,f,44,"10px").replace("<svg","<svg class=s",1)}</div>' for n,(b,f) in make3.icons.items())+'</div>'
h+='<h2>Our earlier options</h2><div class="g">'+''.join(f'<div>{make2.svg(b,f,118,"26px")}{n}{make2.svg(b,f,44,"10px").replace("<svg","<svg class=s",1)}</div>' for n,(b,f) in ours)+'</div></html>'
open(root+'/docs/design/icons/references.html','w',encoding='utf-8').write(h)
subprocess.run([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless','--disable-gpu','--hide-scrollbars','--user-data-dir='+src+'/profile','--window-size=1320,1560','--virtual-time-budget=9000','--screenshot='+shot,'file:///'+root+'/docs/design/icons/references.html'],timeout=60,capture_output=True)
