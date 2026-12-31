import json,re
from commun import *
def ns(o): return {"nutriscore":{"2023":o}}
S={ck(5):{**prod(ck(5),"Yaourt nature",-2,1)},
 ck(20):{**prod(ck(20),"Pâte sans sel",0),**ns({"nutriscore_computed":0,"category_available":1,"nutrients_available":0,"data":{"is_beverage":0}}),"categories_tags":["en:spreads","en:cocoa-and-hazelnuts-spreads"]},
 ck(21):{**prod(ck(21),"Bière",0),**ns({"nutriscore_computed":0,"not_applicable_category":"en:alcoholic-beverages"})}}
S[ck(20)]["nutriments"].pop("salt_100g")
S["5999076262182"]={"code":"5999076262182","product_name":"CRUSH Protein Bar","brands":"BioTechUSA","nutriscore":{"2023":{"nutriscore_computed":0,"category_available":0,"data":{}}},"nutriments":{"energy-kj_100g":1500,"fat_100g":14,"saturated-fat_100g":6,"carbohydrates_100g":38,"sugars_100g":3,"proteins_100g":31}} # "crush"
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream",f"--use-file-for-fake-video-capture={camera_code_barres()}"])
    cx=b.new_context(viewport={"width":390,"height":844},permissions=["camera"]);pg=cx.new_page();errs=[];imgs=[];st={"r":"ok"}
    pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    H={"access-control-allow-origin":"*"}
    def h(r):
        u=r.request.url
        if "wsrv.nl" in u:
            if st.get("cdn")=="ko":return r.fulfill(status=404)
            imgs.append(u);return r.fulfill(body=photo("P"),content_type="image/png")
        if "images." in u: imgs.append(u);return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:
            if st["r"]=="ko":return r.fulfill(status=500,headers=H)
            if "gtin%3D%22" not in u and st["r"]=="texte":return r.fulfill(status=400,headers=H,json={})
            return r.fulfill(json={"results":[{"date_publication":"2026-12-01T10:00:00+00:00","motif_rappel":"Listeria","lien_vers_la_fiche_rappel":"https://rappel.conso.gouv.fr/fiche-rappel/1/Interne"}] if "3017620422003" in u else []},headers=H)
        if "categories%3A" in u:
            def alt(i):
                x=prod(ck(200+i),"",0,3);x.pop("nutriscore");return {**x,"product_name":f"Neuf {i}","nutriscore_score":3+i,"nutriscore_grade":"c"}
            return r.fulfill(json={"hits":[alt(i) for i in range(4)]},headers=H)
        if "search.open" in u:return r.fulfill(json={"hits":[{"code":ck(5) if i==7 else ck(300+i),"product_name":f"Yaourt {i}","brands":["xx:F"],"image_front_small_url":I+f"{i}.jpg"} for i in range(24)]},headers=H)
        if "3017620422003" in u:return r.fulfill(json={"status":1,"product":prod("3017620422003","Pâte à tartiner",31,4,["en:e322"])},headers=H)
        for c,x in S.items():
            if c in u:return r.fulfill(json={"status":1,"product":x},headers=H)
        return r.fulfill(status=404,json={"status":0},headers=H)
    for d in("wsrv.nl","openfoodfacts.org","economie.gouv.fr"):pg.route(re.compile(d.replace(".","\\.")),h)
    
    pg.goto(B);pg.click("#camera");pg.wait_for_url("**/#produit-3017620422003",timeout=15000)
    pg.evaluate("window.ph=null;new MutationObserver(()=>{const i=document.querySelector('#resultat img.photo');if(i&&window.ph&&i!==window.ph)window.change=true;if(i)window.ph=i}).observe(document.querySelector('#resultat'),{childList:true,subtree:true})")
    pg.wait_for_timeout(900);assert "Listeria" in pg.inner_text(".alerte") and not pg.evaluate("!!window.change");print("RAPPEL",pg.inner_text(".alerte").replace("\n"," | "));print("photo recréée:",pg.evaluate("!!window.change"))
    print(pg.inner_text(".fiche:last-child").replace("\n"," | "))
    pg.goto(B+"#produit-5999076262182");pg.wait_for_timeout(900);assert "≈67" in pg.inner_text("#resultat");print("CRUSH",pg.inner_text("#resultat")[:900].replace("\n"," | "))
    for c in(20,21):
        pg.goto(B+"#produit-"+ck(c));pg.wait_for_timeout(700);print(pg.inner_text("#resultat")[:420].replace("\n"," | "));
    st["r"]="ko";pg.goto(B+"#rechercher");pg.fill("#mots","yaourt");n0=len(imgs);pg.press("#mots","Enter");pg.wait_for_timeout(500);print("liste",pg.locator("#trouves li").count(),"images",len(imgs)-n0);pg.click(".plus");print("puis",pg.locator("#trouves li").count())
    pg.evaluate("scrollTo(0,500)");pg.wait_for_timeout(100);y=pg.evaluate("scrollY");pg.click("#trouves a >> nth=7");pg.wait_for_timeout(600);print("ouvert",pg.inner_text("h2.nom"),"rappel ko:","impossible pour le moment" in pg.inner_text("#resultat"));pg.go_back();pg.wait_for_timeout(200);print("position",y,"->",pg.evaluate("scrollY"),pg.locator("#trouves li").count())
    st["r"]="texte";pg.goto(B+"#historique");pg.wait_for_timeout(200);print("HIST",pg.locator("#liste li").count(),pg.inner_text("#liste").replace("\n"," | ")[:260])
    pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(500);assert pg.locator("#liste li").count()==5;print("après perte mémoire simple:",pg.locator("#liste li").count())
    pg.click("text=Tout effacer");pg.click("text=Confirmer");pg.wait_for_timeout(200);pg.reload();pg.wait_for_timeout(400);assert pg.locator("#liste li").count()==0;print("après effacement voulu:",pg.locator("#liste li").count())
    assert not [e for e in errs if "404" not in e and "500" not in e];print("largeur",pg.evaluate("document.documentElement.scrollWidth"),"ERR",[e for e in errs if "404" not in e and "500" not in e])
    st["cdn"]="ko";st["r"]="ok";pg.goto(B+"?x=1#rechercher");pg.fill("#mots","yaourt 3");pg.press("#mots","Enter");pg.wait_for_timeout(700);print("secours photos:",pg.evaluate("[...document.querySelectorAll('#trouves img')].filter(i=>i.naturalWidth>0&&i.src.includes('openfoodfacts')&&!i.classList.contains('attente')).length"),"| 1er:",pg.inner_text("#trouves li >> nth=0").replace("\n"," "))
    c3=b.new_context(user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)");q=c3.new_page();q.goto(B+"#historique");q.wait_for_timeout(200);print("conseil iPhone:",q.inner_text("#liste")[:90]);b.close()
