import sys,subprocess
root,out=sys.argv[1:3]
ns={}; src=open(out+'/make.py',encoding='utf-8').read(); exec(src[:src.index('svg=lambda')],ns)
sys.path.insert(0,out); import make2
A={**ns['icons'],**make2.icons}; pick=['2 Long nose','8 Two faces','9 Lying phone','10 One is lying']
other=[('#1e88e5','Mail'),('#43a047','Chat'),('#fdd835','Notes'),('#e53935','Video'),('#fff','Photos'),('#8e24aa','Music'),('#ff7043','Food'),('#00acc1','Maps'),('#5e35b1','Bank'),('#26a69a','Fit'),('#ef6c00','Shop')]
h='<style>*{margin:0;box-sizing:border-box}body{width:1400px;background:#fff;font:600 24px Segoe UI;color:#222;display:flex;justify-content:space-around;padding:24px 10px}.p{width:310px;text-align:center}.h{margin-top:14px;border-radius:26px;padding:26px 14px;background:linear-gradient(160deg,#22395c,#7b4f8c 70%,#c98a7a);display:grid;grid-template-columns:repeat(4,1fr);gap:22px 4px;color:#fff;font:400 12px Segoe UI}.o{width:54px;height:54px;border-radius:50%;margin:0 auto 6px}.h svg{display:block;margin:0 auto 6px}</style>'
for n in pick:
    b,f=A[n]; cells=[f'<div><div class=o style="background:{c}"></div>{t}</div>' for c,t in other]; cells.insert(5,f'<div>{make2.svg(b,f,54,"50%")}Who is Lying</div>')
    h+=f'<div class=p>{n}<div class=h>{"".join(cells)}</div></div>'
open(out+'/home.html','w',encoding='utf-8').write('<!doctype html><meta charset=utf-8>'+h)
subprocess.run([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless','--disable-gpu','--hide-scrollbars','--user-data-dir='+out+'/profile','--window-size=1400,420','--screenshot='+out+'/home.png','file:///'+out+'/home.html'],timeout=40,capture_output=True)
