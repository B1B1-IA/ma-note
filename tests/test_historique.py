import re
from commun import *
def vide(c,ing=False):
    n={"energy-kj_100g":1450,"fat_100g":.2,"saturated-fat_100g":.1,"carbohydrates_100g":80,"sugars_100g":60,"proteins_100g":2,"salt_100g":.1}
    return {"code":c,"product_name":"Haribo Tagada","brands":"Haribo","categories_tags":["en:candies"],"nutriments":n if ing else {"sugars_100g":60}}
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2);pg=cx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    H={"access-control-allow-origin":"*"};reseau=[];coupe=[0]
    hit={**prod(ck(700),"Tagada originale",18,4,["en:e120"]),"brands":["xx:haribo"],"nutriscore_grade":"e","nutriscore_score":18,"lang":"fr","additives":["en:e120"]}
    hit.pop("nutriscore",None)
    def h(r):
        u=r.request.url;reseau.append(u)
        if "//images." in u:return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
        if "search.open" in u:return r.fulfill(json={"hits":[hit] if "tagada" in u else []},headers=H)
        c=re.search(r"product/(\d+)",u).group(1)
        if c==ck(1):q=vide(c)
        elif c==ck(2):q=vide(c,True)
        else:q=prod(c,"Dessert",0,4,["en:e471"]);q["nutriments"].update({"sugars_100g":5,"saturated-fat_100g":5})
        return r.fulfill(json={"status":1,"product":q},headers=H)
    for d in("openfoodfacts.org","economie.gouv.fr"):pg.route(re.compile(d.replace(".","\\.")),h)
    
    for i in(1,2):
        pg.goto(B+"#produit-"+ck(i));pg.wait_for_timeout(1500);pg.evaluate("document.querySelectorAll('.tete details').forEach(d=>d.open=true)");t=pg.inner_text("#resultat")
        assert "Valeurs connues" in t and "sucres 60 g" in t,t
        assert "Le même, mieux renseigné ?" in t and "Tagada originale" in t,t
        assert ("Pas de note" in t)==(i==1)
    pg.goto(B+"#produit-"+ck(9));pg.wait_for_timeout(1500);assert "mieux renseigné" not in pg.inner_text("#resultat")
    note=lambda:pg.evaluate("histo.find(h=>h.nom==='Dessert').note")
    av=note();pg.goto(B+"#reglages");pg.locator("[name=r-transformation][value='0']").check(force=True);n=len(reseau)
    pg.goto(B+"#historique");pg.wait_for_timeout(300);ap=note()
    assert ap>av and str(ap) in pg.inner_text("#liste"),(av,ap)
    assert not [u for u in reseau[n:] if "product/" in u or "search" in u]
    pg.reload();pg.wait_for_timeout(500);assert str(ap) in pg.inner_text("#liste")
    pg.evaluate("histo.push({code:'3017620422003',nom:'Ancien',note:30,date:Date.now()});afficherHisto()");assert "Ancien" in pg.inner_text("#liste")
    print("poids par fiche",pg.evaluate("JSON.stringify(histo[0]).length"),"notes",av,ap,"ERR",errs);assert not errs;b.close()
