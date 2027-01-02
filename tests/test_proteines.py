import re,os
from commun import *
RICHE,SUCRE,PARTIE,NON,VIDE,RIEN,BUE,POUDRE=C=[ck(i) for i in range(71,79)]
def pr(c,nom,g,kcal,sucres=3,**o):
    x=prod(c,nom,0,o.pop("nova",4),o.pop("add",[]));gras=10 if kcal>430 else 0;x["nutriments"]={"energy-kj_100g":kcal*4.184,"energy-kcal_100g":kcal,"fat_100g":gras,"saturated-fat_100g":0,"carbohydrates_100g":(kcal-9*gras)/4-g,"sugars_100g":sucres,"proteins_100g":g,"salt_100g":.1};x.update(o);return x
S={RICHE:pr(RICHE,"Skyr nature",9.5,57,nova=1),SUCRE:pr(SUCRE,"Barre protéinée",25,440,31,add=["en:e322","en:e471"]),PARTIE:pr(PARTIE,"Céréales protéines",13.4,384,19.9),NON:pr(NON,"Biscuit protéiné",6,400),
   VIDE:pr(VIDE,"Barre protéinée",25,440),RIEN:pr(RIEN,"Biscuit",6,400),BUE:pr(BUE,"Boisson lactée",10,65,5,labels_tags=["en:high-proteins"]),POUDRE:pr(POUDRE,"Whey protéine",80,390)}
del S[VIDE]["nutriments"]["proteins_100g"]
S[PARTIE]["nutriments"].update({"proteins_serving":4.02});S[BUE]["nutriscore"]["2023"]["data"]["is_beverage"]=1
S[POUDRE]["nutriscore"]={"2023":{"not_applicable_category":"en:dietary-supplements"}}
H={"access-control-allow-origin":"*"}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":390,"height":844}).new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
    def h(r):
        u=r.request.url
        if "//images." in u:return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
        if "search.open" in u:return r.fulfill(json={"hits":[]},headers=H)
        return r.fulfill(json={"status":1,"product":S[re.search(r"product/(\d+)",u).group(1)]},headers=H)
    for d in("openfoodfacts.org","economie.gouv.fr","amazonaws.com"):pg.route(re.compile(d.replace(".","\\.")),h)
    def carte(c):
        pg.goto(B+"#produit-"+c);pg.wait_for_selector(f"#resultat >> text={c}");pg.wait_for_timeout(300)
        if os.environ.get("VUES") and pg.locator(".prot").count():pg.locator(".prot").screenshot(path=os.environ["VUES"]+f"/p-{c}.png")
        return pg.inner_text(".prot").replace("\u00a0"," ").replace("\u202f"," ") if pg.locator(".prot").count() else None
    def a(t,oui,non=()):
        for x in oui:assert x in t,(x,t)
        for x in non:assert x not in t,(x,t)
    # Badge au-dessus du compteur, à droite, seulement à partir de 20 % des calories
    badge=pg.locator("#resultat .badge")
    for c,n in((RICHE,1),(SUCRE,1),(PARTIE,0),(NON,0),(VIDE,0),(RIEN,0),(POUDRE,1),(BUE,1)):carte(c);assert badge.count()==n,c
    x,y,t=badge.bounding_box(),pg.locator(".cadran").bounding_box(),pg.locator(".tete").bounding_box();assert x["y"]+x["height"]<=y["y"]+1 and x["x"]+x["width"]/2>t["x"]+t["width"]/2,(x,y)
    assert badge.inner_text().split("\n")[-1]=="10 g pour 100 ml",badge.inner_text()
    # Sans promesse : une information, sans commentaire
    a(carte(RICHE),["Riche en protéines","9,5 g pour 100 g","67 % des calories"],["Vraiment","Ce qui va avec","portion"])
    assert pg.evaluate("document.querySelector('.prot').compareDocumentPosition([...document.querySelectorAll('h2')].find(x=>x.textContent==='Où partent les points'))")==4
    a(carte(SUCRE),["Vraiment protéiné ?","Oui, mais très sucré","Beaucoup de sucres : 31 g","Produit ultra-transformé","2 additifs"])
    a(carte(PARTIE),["En partie","4 g par portion de 30 g","14 % des calories","il en faut 20 %","Sucres : 19,9 g"],["Beaucoup"])
    a(carte(NON),["Non, pas assez","au moins 12 %"])
    a(carte(VIDE),["Impossible à vérifier","ne donne pas la quantité"],["%  des","null","NaN"]);assert not pg.locator(".prot .part").count()
    assert carte(RIEN) is None
    a(carte(BUE),["Vraiment protéiné ?","Oui, promesse tenue","10 g pour 100 ml"])
    # Une poudre n'a pas de note, mais sa promesse se vérifie
    a(carte(POUDRE),["Oui, promesse tenue","80 g pour 100 g"]);assert "Pas de note" in pg.inner_text("#resultat")
    # Le détail reste ouvert quand la fiche se redessine ; lisible sur petit écran et avec un texte à 200 %
    carte(SUCRE);pg.click(".prot summary");pg.wait_for_timeout(100);pg.evaluate("afficher()");a(pg.inner_text(".prot"),["ne change pas la note"])
    for w,t in((390,"100%"),(320,"100%"),(390,"200%"),(320,"200%")):
        pg.set_viewport_size({"width":w,"height":700});pg.evaluate(f"document.documentElement.style.fontSize='{t}'");pg.wait_for_timeout(100)
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),(w,t)
        assert pg.evaluate("document.querySelector('.prot').scrollWidth<=document.querySelector('.prot').clientWidth"),(w,t)
        x,y=[pg.locator(".reperes span").nth(i).bounding_box() for i in(0,1)];assert x["x"]+x["width"]<=y["x"]
        if os.environ.get("VUES"):pg.locator(".prot").screenshot(path=os.environ["VUES"]+f"/p-{w}-{t[:3]}.png")
    assert not errs,errs;print("protéines ok");b.close()
