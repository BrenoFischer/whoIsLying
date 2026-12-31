import sys,subprocess
out=sys.argv[1]
INK='#262626';OR='#FFAC4B';DK='#393939';CR='#FFF4E0';RO='#FF6B2B';SW=2.6
ST=f'stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round"'
def sly(face,*p):
    o=''
    for x,y,r in p:
        t=y-r*.12; q=r*.5; k=x+r*.38
        o+=f'<path d="M{x-r} {t}A{r} {r} 0 0 0 {x+r} {t}Z" fill="#fff" stroke="{INK}" stroke-width="{SW*.8}"/><path d="M{k-q} {t}A{q} {q*1.15} 0 0 0 {k+q} {t}Z" fill="{INK}"/><path d="M{x-r-.6} {t}H{x+r+.6}" stroke="{INK}" stroke-width="{SW*.95}" stroke-linecap="round"/>'
    return o
def nose(x,y,l,h=7,a=-5,c=RO): return f'<rect x="{x}" y="{y}" width="{l}" height="{h}" rx="{h/2}" transform="rotate({a} {x} {y+h/2})" fill="{c}" {ST}/>'
def line(d,w=SW,c=INK): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def limb(d,w,c): return line(d,w+2*SW)+line(d,w,c)
Q='M38 45C38 32 45 26 54.500 26C65 26 71 32.500 71 41.500C71 53 55.500 53.500 55.500 65'
icons={
'6 Sly question':(DK,f'''<g transform="translate(54 54) scale(0.84) translate(-54 -54)">{line(Q,14,OR)}<circle cx="55.500" cy="80" r="6.600" fill="{OR}"/>{sly(OR,(48,30.5,5.2),(61.5,30.5,5.2))}</g>'''),
'7 Caught':(DK,f'''<g transform="translate(55.5 55.5) scale(.9) translate(-54 -54)">{limb("M67 67L78 78",7,CR)}<circle cx="49" cy="48.500" r="25" fill="{CR}" {ST}/><circle cx="49" cy="48.500" r="19" fill="{OR}" {ST}/>{sly(OR,(42,46,5),(56,46,5))}{line("M42 56.500c4 4 10 3.500 14-1")}</g>'''),
'8 Two faces':(DK,f'''<path d="M63 35C69 34 73 30 74 25C79 31 79 38 74 44Z" fill="{RO}" {ST}/><circle cx="54" cy="56" r="26" fill="{CR}"/><path d="M54 30a26 26 0 0 1 0 52Z" fill="{OR}"/><circle cx="54" cy="56" r="26" fill="none" {ST}/>{line("M54 30V82")}
<circle cx="42.500" cy="52" r="3.700" fill="{INK}"/>{sly(OR,(66,52,5.4))}{line("M38 64c4 6.500 10 8 16 7.500")}{line("M54 71.500c6 .500 12-2 15.500-8.500")}'''),
'9 Lying phone':(OR,f'''<g transform="rotate(-7 54 54)"><rect x="33" y="24" width="38" height="60" rx="8" fill="{INK}" {ST}/><rect x="37" y="30" width="30" height="46" rx="3" fill="{CR}"/><rect x="47" y="78.500" width="10" height="2.200" rx="1.100" fill="{CR}"/>{sly(CR,(44.5,43,5),(58.5,43,5))}{line("M43 65c4 4 10 4.500 15 1.500")}{nose(51,53,33)}</g>'''),
'10 One is lying':(DK,''.join(f'<circle cx="{x}" cy="{y}" r="13" fill="{CR}" {ST}/><circle cx="{x-4.5}" cy="{y-2}" r="2" fill="{INK}"/><circle cx="{x+4.5}" cy="{y-2}" r="2" fill="{INK}"/>{line(f"M{x-5} {y+4}c3 3.500 7 3.500 10 0",2.2)}' for x,y in((39.5,39.5),(68.5,39.5),(39.5,68.5)))+f'<circle cx="68.500" cy="68.500" r="13" fill="{RO}" {ST}/>{sly(RO,(63.5,67,4),(73.5,67,4))}{line("M64 75c3 2.500 7 2 9.500-1",2.2)}'),
'11 Shh':(OR,f'''<circle cx="54" cy="50" r="27" fill="{CR}" {ST}/>{sly(CR,(43.5,46,5.6),(64.5,46,5.6))}{line("M43 63.500c6 2.500 16 2.500 22 0")}<path d="M49.500 58a4.500 4.500 0 0 1 9 0V73h5.500a6 6 0 0 1 6 6V110H40V80a7 7 0 0 1 7-7h2.500Z" fill="{CR}" {ST}/>{line("M70 81h-9M70 88h-9")}'''),
'12 Crossed fingers':(OR,f'''{limb("M59 58L46.500 30",9,CR)}{limb("M48.500 62L62.500 29",9,CR)}<path d="M37 62a7 7 0 0 1 7-7H66a7 7 0 0 1 7 7V74c0 6-4 9-7 11V110H43V85c-4-3-6-6-6-11Z" fill="{CR}" {ST}/>{line("M48.500 68L62.500 29",9,CR)}<rect x="58" y="55" width="8" height="15" rx="4" fill="{CR}" {ST}/><rect x="65.500" y="57" width="7.500" height="13" rx="3.700" fill="{CR}" {ST}/>{limb("M42 70L57 74",6.5,CR)}<path d="M38 86H71V110H38Z" fill="{DK}" {ST}/>'''),
'13 The liar':('#1F7A6D',f'''<g transform="translate(52 58) scale(.88) translate(-54 -54)"><path d="M22 130V92c0-12 10-17 20-18H64c10 1 20 6 20 18V130Z" fill="{DK}" {ST}/><path d="M45 66H60V77c-4 5-11 5-15 0Z" fill="#E98A3D" {ST}/><path d="M34 44c0-14 8-20 19-20s19 6 19 20c0 16-8 28-19 28S34 60 34 44Z" fill="#F59A4C" {ST}/><path d="M32 46C28 30 38 18 52 19c4-4 24-2 23 16 0 5-1 8-2 11-3-3-4-7-4-11-10 2-22 1-29-3-2 5-4 10-8 14Z" fill="#5A3320" {ST}/>{sly("#F59A4C",(44.5,45,5),(60,45,5))}{line("M44 63c4 3.500 10 3.500 14 .500")}{nose(52,53,33,6.4,-4,"#F59A4C")}</g>'''),
}
svg=lambda b,f,s,r:f'<svg width="{s}" height="{s}" viewBox="18 18 72 72" style="border-radius:{r}"><rect x="18" y="18" width="72" height="72" fill="{b}"/>{f}</svg>'
if __name__=='__main__':
    h='<style>*{margin:0;box-sizing:border-box}body{width:1400px;font:600 24px Segoe UI;background:#fff;color:#222;display:grid;grid-template-columns:repeat(4,1fr)}.c{text-align:center;padding:26px 14px 20px}p{margin:12px 0 14px}.s{display:flex;justify-content:center}.s div{padding:10px 9px;display:flex;gap:8px;align-items:center}.w{background:linear-gradient(120deg,#2b4a7a,#6d4b8f)}.l{background:#eef1f4}.d{background:#111}</style>'
    for n,(b,f) in icons.items(): h+=f'<div class=c>{svg(b,f,230,"26%")}<p>{n}</p><div class=s><div class=w>{svg(b,f,56,"50%")}</div><div class=l>{svg(b,f,56,"26%")}</div><div class=d>{svg(b,f,40,"50%")}</div></div></div>'
    open(out+'/sheet2.html','w',encoding='utf-8').write('<!doctype html><meta charset=utf-8>'+h)
    subprocess.run([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless','--disable-gpu','--hide-scrollbars','--user-data-dir='+out+'/profile','--window-size=1400,840','--screenshot='+out+'/sheet2.png','file:///'+out+'/sheet2.html'],timeout=40,capture_output=True)
