import sys,subprocess
root,o,png=sys.argv[1:4]; sys.path.insert(0,o); import make2,make4
h='<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box}body{margin:0;width:1200px;font:600 23px Segoe UI;display:grid;grid-template-columns:repeat(3,1fr);text-align:center;padding:20px 10px}svg{margin:0 5px;vertical-align:middle}p{margin:12px 0}.s{display:inline-flex;gap:4px;padding:9px 12px;border-radius:14px;background:linear-gradient(120deg,#22395c,#7b4f8c)}div.c{margin-bottom:22px}</style>'
for n,(b,f) in make4.load(root).items(): h+=f'<div class=c>{make2.svg(b,f,270,"26%")}<p>{n}</p><div class=s>{make2.svg(b,f,60,"50%")}{make2.svg(b,f,48,"26%")}{make2.svg(b,f,40,"50%")}</div></div>'
open(o+'/s4.html','w',encoding='utf-8').write(h)
subprocess.run([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless','--disable-gpu','--hide-scrollbars','--user-data-dir='+o+'/profile','--window-size=1200,910','--screenshot='+png,'file:///'+o+'/s4.html'],timeout=40,capture_output=True)
