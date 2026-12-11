import sys, json
def h2r(h): h=h.lstrip('#'); return [int(h[i:i+2],16)/255 for i in (0,2,4)]
def lin(c): return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def delin(c): return 12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055
def lum(rgb): r,g,b=[lin(c) for c in rgb]; return 0.2126*r+0.7152*g+0.0722*b
def cr(a,b):
  la,lb=lum(a),lum(b); return (max(la,lb)+0.05)/(min(la,lb)+0.05)
def to_oklab(rgb):
  r,g,b=[lin(c) for c in rgb]
  l=0.4122214708*r+0.5363325363*g+0.0514459929*b; m=0.2119034982*r+0.6806995451*g+0.1073969566*b; s=0.0883024619*r+0.2817188376*g+0.6299787005*b
  l,m,s=[x**(1/3) if x>0 else 0 for x in (l,m,s)]
  return [0.2104542553*l+0.7936177850*m-0.0040720468*s, 1.9779984951*l-2.4285922050*m+0.4505937099*s, 0.0259040371*l+0.7827717662*m-0.8086757660*s]
def from_oklab(L):
  l=L[0]+0.3963377774*L[1]+0.2158037573*L[2]; m=L[0]-0.1055613458*L[1]-0.0638541728*L[2]; s=L[0]-0.0894841775*L[1]-1.2914855480*L[2]
  l,m,s=l**3,m**3,s**3
  r=4.0767416621*l-3.3077115913*m+0.2309699292*s; g=-1.2684380046*l+2.6097574011*m-0.3413193965*s; b=-0.0041960863*l-0.7034186147*m+1.7076147010*s
  return [min(1,max(0,delin(c))) for c in (r,g,b)]
def mix(a,b,p): A,B=to_oklab(a),to_oklab(b); return from_oklab([A[i]*p+B[i]*(1-p) for i in range(3)])
def hx(rgb): return '#%02x%02x%02x'%tuple(round(c*255) for c in rgb)
spec=json.load(open(sys.argv[1]))
for theme,t in spec.items():
  bg,fg,surf=h2r(t['background']),h2r(t['foreground']),h2r(t.get('surface',t['background']))
  print(f'== {theme}')
  for k in ['foreground','text-secondary','text-muted']:
    print(f'  {k:16} {t[k]} on bg {cr(h2r(t[k]),bg):.2f}  on surface-muted {cr(h2r(t[k]),h2r(t["surface-muted"])):.2f}')
  print(f"  accent-fg on accent {cr(h2r(t['accent-foreground']),h2r(t['accent'])):.2f}  accent on bg {cr(h2r(t['accent']),bg):.2f}")
  ink=0.94 if theme=='dark' else 0.84; tint=0.12 if theme=='dark' else 0.10
  for k in ['success','warning','info','danger']:
    tone=h2r(t[k]); i=0.76 if (k=='warning' and theme!='dark') else ink
    txt=mix(tone,fg,i); b=mix(tone,surf,tint)
    print(f'  badge {k:8} tone {t[k]} text {hx(txt)} on {hx(b)} = {cr(txt,b):.2f}   tone-as-text on bg {cr(tone,bg):.2f}')
