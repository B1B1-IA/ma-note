import re
from commun import *
with sync_playwright() as p:
    b=p.chromium.launch();H={"access-control-allow-origin":"*"}
    for mode in("ok","panne","muet","tout mort"):
        pg=b.new_context(viewport={"width":390,"height":844}).new_page();errs=[];S=[];pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:"Content Security" in m.text and errs.append(m.text))
        def h(r):
            u=r.request.url
            if "amazonaws" in u:S.append("miroir");return r.abort() if mode=="tout mort" else r.fulfill(body=photo("M"),content_type="image/png")
            if "//images." in u:
                S.append("off")
                if mode=="muet":return
                return r.fulfill(body=photo("P"),content_type="image/png") if mode=="ok" else r.abort()
            if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
            if "search.open" in u:return r.fulfill(json={"hits":[]},headers=H)
            c=re.search(r"product/(\d+)",u).group(1);q=prod(c,"Pâtes",0,1,[]);d="123/456/789/"+c[-4:]
            q["image_front_url"]=f"https://images.openfoodfacts.org/images/products/{d}/front_fr.5.400.jpg";q["image_front_small_url"]=q["image_front_url"].replace(".400",".200");q["nutriscore"]["2023"]["data"]["components"]={"negative":[{"id":"energy","points":5,"value":1521,"unit":"kJ"}]};q["images"]={"front_fr":{"imgid":2,"rev":5}}
            return r.fulfill(json={"status":1,"product":q},headers=H)
        for d in("openfoodfacts.org","economie.gouv.fr","amazonaws.com"):pg.route(re.compile(d.replace(".","\\.")),h)
        
        def vu():return pg.evaluate("(()=>{const i=document.querySelector('.photo');return i.tagName==='IMG'?[i.src.includes('amazonaws')?'miroir':'off',i.naturalWidth>0,i.className]:i.textContent})()")
        pg.goto(B+"#produit-"+ck(5));pg.wait_for_timeout(3600);a=vu();n=len(S);pg.evaluate(f"location.hash='produit-{ck(6)}'");pg.wait_for_timeout(700);c=vu();suite=S[n:]
        pg.evaluate("location.hash='historique'");pg.wait_for_timeout(600);v=pg.evaluate("[...document.querySelectorAll('#liste img')].map(i=>i.naturalWidth>0)")
        pg.evaluate(f"location.hash='produit-{ck(5)}'");pg.wait_for_timeout(300);pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)");t=pg.inner_text("#resultat")
        print(mode,a,c,suite,v,"kcal" in t," kJ" in t,errs);assert not errs and "kcal" in t and " kJ" not in t
    b.close()
