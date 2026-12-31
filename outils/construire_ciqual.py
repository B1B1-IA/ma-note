"""Construit ciqual.json : valeurs moyennes Anses (Ciqual 2025) et correspondance avec les rayons Open Food Facts."""
import csv,json,re,unicodedata,sys
S='/tmp/cq/'
def nb(x):
    x=x.strip().replace(',','.')
    if x in('','-'):return None
    if x.startswith('trace'):return 0
    if x.startswith('<'):return round(float(x[1:])/2,2)
    return round(float(x),2)
rows=list(csv.reader(open(S+'CIQUAL2025_FR_2025_11_03.csv',encoding='utf-8-sig'),delimiter='\t'))
h=[re.sub(r'\s+',' ',c) for c in rows[0]]
def col(deb):
    i=[k for k,c in enumerate(h) if c.startswith(deb)];assert len(i)==1,(deb,i);return i[0]
C=[col(x) for x in('Energie, Règlement UE N° 1169 2011 (kJ','Lipides','AG saturés','Glucides','Sucres','Fibres alimentaires','Protéines, N x 6.25','Sel chlorure')]
al={}
for r in rows[1:]:
    if len(r)<=max(C) or r[6]=='':continue
    v=[nb(r[i]) for i in C]
    if all(v[i] is not None for i in(0,2,4,6,7)):al[r[6].strip()]=[r[7].strip()]+v
norm=lambda s:re.sub(r'[^a-z0-9]+','-',''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c))).strip('-')
ray={};sans=set();syn={};blocs=[]
for b in re.split(r'\n\s*\n',open(S+'categories.txt',encoding='utf8').read()):
    tag=code=None;parents=[]
    for l in b.split('\n'):
        m=re.match(r'< *([a-z]{2}): *(.+)',l)
        if m:parents.append((m[1],norm(m[2])));continue
        m=re.match(r'([a-z]{2}): *(.+)',l)
        if m:
            noms=[norm(x) for x in re.split(r'(?<!\\\\),',m[2])]
            if not tag:tag=m[1]+':'+noms[0]
            for n in noms:syn.setdefault((m[1],n),tag)
        m=re.match(r'ciqual_(?:proxy_)?food_code:en: *(\d+)',l)
        if m:code=m[1]
    if tag:blocs.append((tag,code,parents))
larges={syn.get(p) for _,_,ps in blocs for p in ps}
ecartes=0
for tag,code,_ in blocs:
    if not code:continue
    if code not in al:sans.add(code);continue
    # Un rayon large pointe souvent vers un aliment particulier (sodas -> soda sans sucre) : on l'écarte, sauf moyenne officielle.
    if tag in larges and 'aliment moyen' not in al[code][0]:ecartes+=1;continue
    ray[tag]=int(code)
print(ecartes,'rayons trop larges écartés')
util={str(c) for c in ray.values()}
json.dump({"aliments":{k:v for k,v in al.items() if k in util},"rayons":ray},open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(al),'aliments complets,',len(ray),'rayons,',len(util),'aliments utilisés,',len(sans),'codes sans valeurs complètes')
for t in('en:hazelnut-spreads','en:plain-yogurts','en:sodas','en:cheeses','en:hams','en:cocoa-and-hazelnuts-spreads','en:colas','en:camemberts','en:dry-pasta','en:sliced-breads','en:white-hams'):print(t,ray.get(t),al.get(str(ray.get(t))))
