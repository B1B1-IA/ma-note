import re
from commun import *
FAUX='window.BarcodeDetectionAPI={prepareZXingModule(){},BarcodeDetector:class{async detect(){return window.CODE?[{rawValue:window.CODE}]:[]}}}'
INIT='''window.N=0;const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{N++;return window.F=await o(c)};'''
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]);H={"access-control-allow-origin":"*"}
    for iphone in(True,False):
        pg=b.new_context(viewport={"width":390,"height":844},permissions=["camera"]).new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.add_init_script(INIT+("Object.defineProperty(navigator,'standalone',{value:true});" if iphone else ""))
        def h(r):
            u=r.request.url
            if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
            if "search.open" in u:return r.fulfill(json={"hits":[]},headers=H)
            m=re.search(r"product/(\d+)",u)
            return r.fulfill(json={"status":1,"product":prod(m.group(1),"Pâtes "+m.group(1)[-3:],0,1,[])},headers=H) if m else r.abort()
        for d in("openfoodfacts.org","economie.gouv.fr","amazonaws.com"):pg.route(re.compile(d.replace(".","\\.")),h)
        pg.route("**/lecteur.js",lambda r:r.fulfill(body=FAUX,content_type="text/javascript"))
        ev=pg.evaluate;pg.goto(B);url=pg.url
        def scan(c):
            ev("window.CODE=''");pg.click("nav a[href='#scanner']");pg.click("#camera");pg.wait_for_timeout(700);assert pg.is_visible("#video") and ev("document.querySelector('#video').readyState")>=2
            ev(f"window.CODE='{c}'");pg.wait_for_selector("#v-produit:not([hidden]) #resultat h2");pg.wait_for_timeout(400);assert c in pg.inner_text("#resultat")
        for i in(5,6,7):scan(ck(i))
        n=ev("N")
        if not iphone:
            assert n==3 and "#produit-" in pg.url and ev("F.getTracks()[0].readyState")=="ended" and not pg.is_visible("#retour");print("navigateur ok",n,errs);assert not errs;continue
        assert n==1 and pg.url==url and ev("F.getTracks()[0].enabled")==False,(n,pg.url)
        # nav, historique, retour
        pg.click("nav a[href='#historique']");pg.locator("#liste a").last.click();pg.wait_for_timeout(300);assert ck(5) in pg.inner_text("#resultat");pg.click("#retour");assert pg.is_visible("#v-historique")
        # fermer puis rouvrir ; piste morte ; caméra sans image
        pg.click("nav a[href='#scanner']");ev("window.CODE=''");pg.click("#camera");pg.wait_for_timeout(500);pg.click("#camera");pg.wait_for_timeout(200);assert not pg.is_visible("#video");pg.click("#camera");pg.wait_for_timeout(500);assert ev("N")==1 and pg.is_visible("#video")
        pg.click("#camera");ev("F.getTracks()[0].stop()");scan(ck(8));assert ev("N")==2
        ev("window.CODE=''");pg.click("nav a[href='#scanner']");ev("(()=>{const v=document.querySelector('#video'),p=v.play.bind(v);let k=0;v.play=()=>k++?p():new Promise(()=>{})})()");pg.click("#camera");pg.wait_for_timeout(3500);assert ev("N")==3 and ev("document.querySelector('#video').readyState")>=2
        print("iPhone ok",ev("N"),errs);assert not errs
    b.close()
