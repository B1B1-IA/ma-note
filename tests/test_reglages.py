import re
from commun import *
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":390,"height":844}).new_page()
    H={"access-control-allow-origin":"*"}
    def h(r):
        u=r.request.url
        if "wsrv.nl" in u or "//images." in u:return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
        if "search.open" in u:return r.fulfill(json={"hits":[]},headers=H)
        return r.fulfill(json={"status":1,"product":prod(re.search(r"product/(\d+)",u).group(1),"Produit",9,4,["en:e322"])},headers=H)
    for d in("wsrv.nl","openfoodfacts.org","economie.gouv.fr"):pg.route(re.compile(d.replace(".","\\.")),h)
    F=B+"#produit-"+ck(9)
    def etat(t):
        pg.wait_for_timeout(500);print(t,"|",pg.inner_text(".lecture").replace("\n"," "),"|",pg.inner_text(".seconde"),"| onglet",pg.inner_text(".onglets [aria-pressed=true]"),pg.inner_text(".total"))
        for i in(1,0):pg.click(f".onglets button >> nth={i}");print("   ",pg.inner_text(".onglets [aria-pressed=true]").replace("\n"," "),"cadran",pg.inner_text(".lecture").replace("\n"," "),pg.inner_text(".total").replace("\n"," "),pg.locator(".critere").count(),"critères")
    pg.goto(F);pg.wait_for_timeout(500);assert "52" in pg.inner_text(".lecture") and not pg.locator(".onglets").count()
    pg.click("nav >> text=Réglages");pg.check('[name=r-transformation][value="0"]');pg.goto(F);etat("sans transfo");assert "59" in pg.inner_text(".lecture")
    pg.reload();etat("rechargé")
    pg.click("nav >> text=Historique");pg.wait_for_timeout(200);print("histo",pg.inner_text(".mini"));pg.click("#liste a");etat("depuis historique")
    pg.wait_for_timeout(1000);pg.click(".onglets button >> nth=1");pg.wait_for_timeout(1100);pg.set_viewport_size({"width":320,"height":640});print("320 ->",pg.evaluate("document.documentElement.scrollWidth"));b.close()
