INK='#262626';CR='#FFF4E0';W=2.8
ST=f'stroke="{INK}" stroke-width="{W}" stroke-linejoin="round" stroke-linecap="round"'
def ln(d,w=W,c=INK): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def eye(i,x,y,r,lid,look=.4,cover=.0,tilt=0,p=.46):
    "big round eye; lid covers it down to y + r*cover"
    t=y+r*cover
    return f'<clipPath id="{i}"><circle cx="{x}" cy="{y}" r="{r}"/></clipPath><circle cx="{x}" cy="{y}" r="{r}" fill="#fff"/><g clip-path="url(#{i})"><circle cx="{x+r*look}" cy="{y+r*.16}" r="{r*p}" fill="{INK}"/><circle cx="{x+r*(look+.14)}" cy="{y-r*.0}" r="{r*.13}" fill="#fff"/>'+(f'<g transform="rotate({tilt} {x} {t})"><rect x="{x-2*r}" y="{y-3*r}" width="{4*r}" height="{t-y+3*r}" fill="{lid}"/>{ln(f"M{x-2*r} {t}H{x+2*r}")}</g>' if lid else '')+f'</g><circle cx="{x}" cy="{y}" r="{r}" fill="none" {ST}/>'
def nose(x,y,l,h,a,c='#FF6B2B',hi='#FF9A66'): return f'<g transform="rotate({a} {x} {y})"><rect x="{x}" y="{y-h/2}" width="{l}" height="{h}" rx="{h/2}" fill="{c}" {ST}/><path d="M{x+h*.6} {y-h*.18}H{x+l-h*.6}" stroke="{hi}" stroke-width="{h*.2}" stroke-linecap="round"/></g>'
icons={
'14 Big liar':('#FFAC4B',f'''<radialGradient id="g14" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#FFC36F"/><stop offset="1" stop-color="#FB9327"/></radialGradient><rect width="108" height="108" fill="url(#g14)"/>
{eye('e1',39.5,42,13,'#F4902C',.42,-.12,7)}{eye('e2',66.5,42,13,'#F4902C',.42,-.12,-7)}{ln("M38 74c5 6.500 15 8 23 3.500",3.400)}{ln("M35.500 75.500c.8-1.700 2.200-2.500 4-2.300",3)}{nose(46,64,41,7.600,-9)}'''),
'15 They know':('#5B3FA0',f'''<radialGradient id="g15" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#7C5AD0"/><stop offset="1" stop-color="#452C86"/></radialGradient><rect width="108" height="108" fill="url(#g15)"/>
<circle cx="33" cy="39" r="18" fill="{CR}" {ST}/>{eye('a1',30,37,5.600,None,.42)}{eye('a2',42,38,5.600,None,.42)}{ln("M31 49.500c2-1.600 5-1.600 7 0")}
<circle cx="75" cy="39" r="18" fill="{CR}" {ST}/>{eye('b1',66,38,5.600,None,-.42)}{eye('b2',78,37,5.600,None,-.42)}{ln("M70 49.500c2-1.600 5-1.600 7 0")}
<circle cx="53" cy="73" r="25" fill="#FFAC4B" {ST}/>{eye('c1',43.5,66,7.600,'#F4902C',.42,-.1,7)}{eye('c2',59.5,66,7.600,'#F4902C',.42,-.1,-7)}{ln("M43 85.500c4 2.500 9 2.500 13 .5")}{nose(47,79,38,5.600,-10)}'''),
'16 Behind the phone':('#16A596',f'''<radialGradient id="g16" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#FFC36F"/><stop offset="1" stop-color="#FB9327"/></radialGradient><rect width="108" height="108" fill="#16A596"/>
<path d="M22 110V52c0-20 14-31 32-31s32 11 32 31V110Z" fill="url(#g16)" {ST}/>{eye('d1',42,40,11.500,'#F4902C',.42,-.12,7)}{eye('d2',66,40,11.500,'#F4902C',.42,-.12,-7)}
<rect x="30" y="64" width="48" height="60" rx="7" fill="#393939" {ST}/><path d="M50 74.500c0-3 1.900-4.500 4.300-4.500 2.600 0 4.300 1.500 4.300 3.800 0 3.200-4 3.200-4 6.400" {ST.replace(INK,'#FFAC4B').replace(str(W),'3.600')} fill="none"/><circle cx="54.600" cy="85" r="2.200" fill="#FFAC4B"/>
{nose(47,58.500,39,6.800,-9)}<g fill="#FB9327" {ST}><rect x="24" y="72" width="13" height="9" rx="4.500"/><rect x="71" y="72" width="13" height="9" rx="4.500"/></g>'''),
}
