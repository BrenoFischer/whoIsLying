import base64,sys,subprocess,os
root,out=sys.argv[1],sys.argv[2]
q=base64.b64encode(open(root+'/assets/images/adaptive-icon.png','rb').read()).decode()
INK='#262626';OR='#FFAC4B';DK='#393939';CR='#FFF4E0';SW=2.6
eye=lambda x,y,r=5.2:f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{INK}" stroke-width="{SW*.8}"/><circle cx="{x+r*.42}" cy="{y+r*.12}" r="{r*.46}" fill="{INK}"/><path d="M{x-r-1.2} {y-r-2.2} H{x+r+1.2} V{y-r*.12} H{x-r-1.2}Z" fill="FACE"/><path d="M{x-r-.6} {y-r*.12} H{x+r+.6}" stroke="{INK}" stroke-width="{SW*.95}" stroke-linecap="round"/>'
def eyes(face,*p): return ''.join(eye(*i) for i in p).replace('FACE',face)
icons={
'1 Current':(DK,f'<image href="data:image/png;base64,{q}" width="108" height="108"/>'),
'2 Long nose':(OR,f'''<path d="M50 30c-15 0-25 9-25 21.500 0 7 3.200 12.700 8.500 16.500L31 80l13.500-7.800c1.800.300 3.600.400 5.500.400 15 0 25-9 25-21.200S65 30 50 30Z" fill="{CR}" stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round"/>
{eyes(CR,(40,44.5),(54,44.5))}
<path d="M48 54.500 L79 51.500 a3.800 3.800 0 0 1 .8 7.600 L48.800 62.100 a3.800 3.800 0 0 1-.8-7.600Z" fill="#FF6B2B" stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round"/>
<path d="M36.500 62c2.500 4.500 9 6.300 15 4.300" fill="none" stroke="{INK}" stroke-width="{SW}" stroke-linecap="round"/>'''),
'3 One of us':(DK,f'''<g stroke="{INK}" stroke-width="{SW}" fill="#8b8b8b"><path d="M20 78c0-13 5-19 14-19s14 6 14 19V110H20Z"/><circle cx="34" cy="48" r="9"/><path d="M60 78c0-13 5-19 14-19s14 6 14 19V110H60Z"/><circle cx="74" cy="48" r="9"/></g>
<path d="M32 84c0-19 8-26 22-26s22 7 22 26V110H32Z" fill="{OR}" stroke="{INK}" stroke-width="{SW}"/><circle cx="54" cy="45" r="16.500" fill="{OR}" stroke="{INK}" stroke-width="{SW}"/>
{eyes(OR,(47.5,44,4.6),(60.5,44,4.6))}<path d="M48 53.500c4 3 9 2.500 12.500-1.500" fill="none" stroke="{INK}" stroke-width="{SW}" stroke-linecap="round"/>'''),
'4 Devil question':(DK,f'''<g transform="translate(54 55) scale(.84) translate(-54 -52)"><path d="M34 41 C28 36 26 30 28 23 C32 29 38 30 43 32Z M74 41 C80 36 82 30 80 23 C76 29 70 30 65 32Z" fill="#FF6B2B" stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round"/>
<path d="M54 31c-15.500 0-26 9-26 21 0 7 3.400 12.500 9 16.200L34.500 80 48 72.700c2 .300 4 .400 6 .400 15.500 0 26-9 26-21.100S69.500 31 54 31Z" fill="{OR}" stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round"/>
<path d="M46.500 46.500c.500-5 3.700-7.300 7.800-7.300 4.700 0 8 2.700 8 6.900 0 5.700-7.800 5.800-7.800 11.600" fill="none" stroke="{INK}" stroke-width="5.400" stroke-linecap="round"/><circle cx="54.500" cy="65.300" r="3.300" fill="{INK}"/></g>'''),
'5 Masked liar':(OR,f'''<circle cx="54" cy="54" r="27" fill="{CR}" stroke="{INK}" stroke-width="{SW}"/>
<path d="M27.500 47c8-5 17-5 26.500-1 9.500-4 18.500-4 26.500 1 .800 9-3.500 15.500-12 15.500-6.500 0-11-3-14.500-6.500-3.500 3.500-8 6.500-14.500 6.500-8.500 0-12.800-6.500-12-15.500Z" fill="{DK}" stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round"/>
<g><ellipse cx="41.500" cy="53" rx="6" ry="4.300" fill="#fff"/><circle cx="44" cy="53" r="2.900" fill="{INK}"/><ellipse cx="66.500" cy="53" rx="6" ry="4.300" fill="#fff"/><circle cx="69" cy="53" r="2.900" fill="{INK}"/></g>
<path d="M45 69c6 4 14 3 19-3.500" fill="none" stroke="{INK}" stroke-width="{SW}" stroke-linecap="round"/>'''),
}
svg=lambda b,f,s,r:f'<svg width="{s}" height="{s}" viewBox="18 18 72 72" style="border-radius:{r}">'+f'<rect x="18" y="18" width="72" height="72" fill="{b}"/>{f}</svg>'
h='<style>*{margin:0;box-sizing:border-box}body{width:1500px;font:600 24px Segoe UI;background:#fff;color:#222}.r{display:grid;grid-template-columns:repeat(5,1fr);text-align:center;align-items:center;padding:26px 20px}p{margin-top:14px}.w{background:linear-gradient(120deg,#2b4a7a,#6d4b8f)}.d{background:#111}.l{background:#eef1f4}</style>'
h+='<div class=r>'+''.join(f'<div>{svg(b,f,220,"26%")}<p>{n}</p></div>' for n,(b,f) in icons.items())+'</div>'
for c in('w','l','d'): h+=f'<div class="r {c}">'+''.join(f'<div>{svg(b,f,64,"50%")} &nbsp; {svg(b,f,48,"26%")}</div>' for b,f in icons.values())+'</div>'
open(out+'/sheet.html','w',encoding='utf-8').write('<!doctype html><meta charset=utf-8>'+h)
subprocess.run([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless','--disable-gpu','--hide-scrollbars','--user-data-dir='+out+'/profile','--window-size=1500,700','--screenshot='+out+'/sheet.png','file:///'+out+'/sheet.html'],timeout=40,capture_output=True)
