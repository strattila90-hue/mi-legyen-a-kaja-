/* Mi legyen a kaja? – v1.33: Bevásárlás-tervező a Bolt nézetben.
   Megadod, mennyi pénz van nálad, hány napra vásárolsz, hányan esztek és egy ember átlagosan mennyit eszik (kcal/nap).
   A heti menü (ebéd + vacsora) receptjeit erre az adagra számolja, összevonja a hozzávalókat, levonja, ami a hűtőben,
   spájzban és fagyasztóban már megvan, hozzáteszi a reggeli/uzsonna alapokat, és összeveti a pénzeddel.
   Ha nem fér bele: „Pénzhez igazítás” – a legdrágább ételeket olcsóbbra cseréli, a nélkülözhetőket kiveszi.
   Az app.js-t nem módosítja: a FX.draw horgot és a drawShop-ot láncolja. */
(function(){
var KT="kaja.terv.v1";
/* reggeli, uzsonna alapok egy felnőtt adagra, egy hétre: [termék, mennyiség (a termék egységében), fontosság 1=alap … 3=elhagyható] */
var STAPLE=[["Kenyér",1.5,1],["Tej",1.5,1],["Tojás",4,1],["Vaj",60,2],["Alma",4,2],["Paradicsom",2,2],["Sajt",150,3],["Sonka",150,3],["Joghurt",300,3],["Banán",3,3]];
var EAT=[[1600,"Keveset"],[2000,"Átlagosan"],[2500,"Sokat"],[3000,"Nagyon sokat"]];
var LUNCH={hus:1,hal:1,leves:1,foz:1,teszta:1,zoldseg:1,egyeb:1},DINNER={hus:1,hal:1,foz:1,teszta:1,zoldseg:1,egyeb:1,salata:1,szendvics:1,hidegtal:1,hideg:1,reggeli:1};
var st=Object.assign({money:"",days:7,kcal:2000,off:{}},ld(KT,{}));
var svT=null;function save(now){clearTimeout(svT);if(now)sv(KT,st);else svT=setTimeout(function(){sv(KT,st)},600)}
function heads(){var s=window.set||{};return (s.ad||0)+(s.te||0)+(s.ch||0)+(s.to||0)}
function eatF(){var k=+st.kcal;return k>=800&&k<=5000?k/2000:1}
function P(){return portions()*eatF()}
function nDays(){var d=Math.round(+st.days);return d>=1&&d<=31?d:7}
function money(){var m=+String(st.money).replace(/[^0-9]/g,"");return m>0?m:0}
function pickKey(h,bt){var best=h.k[0],bv=-1;h.k.forEach(function(k){if(!find(k))return;var v=have(k,bt);if(v>bv){bv=v;best=k}});return best}
function roundQ(q,u){if(u==="db")return Math.max(1,Math.ceil(q-0.05));if(u==="kg"||u==="l")return Math.max(0.1,Math.ceil(q*10)/10);if(u==="dl")return Math.max(1,Math.ceil(q));return Math.max(10,Math.ceil(q/10)*10)}
function ensureMenu(){if(!(window.menu&&menu.days&&menu.days.some(function(d){return d.date>=plus(0)}))&&window.FX&&FX.planWeek)FX.planWeek();
  return (window.menu&&menu.days||[]).filter(function(d){return d.date>=plus(0)}).slice(0,7)}
/* a tervezett napok: a heti menü első N napja; 7 nap fölött (akár egy hónapig) a menü ismétlődik */
function slots(){var md=ensureMenu(),n=nDays(),o=[];if(!md.length)return o;for(var i=0;i<n;i++){var d=md[i%md.length];o.push({i:i%md.length,l:d.l,v:d.v})}return o}
function addNeed(need,r,f,tag){r.hozzavalok.forEach(function(h){if(h.o||h.f||!h.k.length||!h.menny)return;var k0=h.k[0];if(isBasic(k0))return;
  var tb=toBase(h.menny*f*((h.kf&&h.kf[k0])||1),h.egyseg,k0),key=pickKey(h,tb[0]);if(!find(key))return;var id=key+"|"+tb[0];
  need[id]=need[id]||{key:key,bt:tb[0],q:0,r:{},pr:1};need[id].q+=tb[1];need[id].r[tag]=1})}
function plan(){var p=P(),n=nDays(),need={},recs={},SL="reggeli, uzsonna";
  slots().forEach(function(s){[s.l,s.v].forEach(function(id){var r=id&&recById(id);if(!r)return;recs[r.nev]=(recs[r.nev]||0)+1;addNeed(need,r,p/r.adag,r.nev)})});
  STAPLE.forEach(function(x){var c=find(x[0]);if(!c)return;var b=BASE[c.u]||["db",1],id=c.n+"|"+b[0];need[id]=need[id]||{key:c.n,bt:b[0],q:0,r:{},pr:x[2]};
    need[id].q+=x[1]*p*n/7*b[1];need[id].r[SL]=1;if(Object.keys(need[id].r).length>1)need[id].pr=1});
  var items=[];
  Object.keys(need).forEach(function(id){var x=need[id],c=find(x.key),hv=have(x.key,x.bt);if(!isFinite(hv))return;var def=x.q-hv;if(def<=0.0001)return;
    var b=BASE[c.u]||["db",1],q=def;if(b[0]!==x.bt){q=cvt(def,x.bt,b[0],c.n);if(q==null)return}q=roundQ(q/b[1],c.u);
    var pa=costOf(c.n,b[0],q*b[1])||[0,0,0],pos=pa.filter(function(v){return v>0}),rs=Object.keys(x.r);
    items.push({n:c.n,q:q,u:c.u,pa:pa,p:pos.length?Math.min.apply(null,pos):0,why:rs.filter(function(t){return t!==SL}).slice(0,2).concat(x.r[SL]?[SL]:[]).join(", "),
      cat:c.c,st:rs.length===1&&!!x.r[SL],pr:x.pr,sl:c.d||0})});
  var m={};items=items.filter(function(x){var k=x.n+"|"+x.u;if(m[k]){m[k].q=roundQ(m[k].q+x.q,x.u);m[k].p+=x.p;for(var i=0;i<3;i++)m[k].pa[i]+=x.pa[i];return false}m[k]=x;return true});
  items.sort(function(a,b){return a.st-b.st||(a.cat<b.cat?-1:a.cat>b.cat?1:0)});
  items.forEach(function(x){x.now=x.q;if(n>7&&x.sl&&x.sl<n){x.fr=1;x.now=roundQ(x.q*7/n,x.u)}});
  return{p:p,n:n,recs:recs,items:items}}
function isOn(x){return !st.off[x.n]}
function totals(L){var t=[0,0,0],best=0,unk=0;L.forEach(function(x){if(!isOn(x))return;best+=x.p;if(!x.p)unk++;for(var i=0;i<3;i++)t[i]+=x.pa[i]>0?x.pa[i]:x.p});return{best:best,shops:t,unk:unk}}
/* egy recept becsült ára adott adagra, levonva a meglévő készletet */
function recCost(r,p){var s=0;r.hozzavalok.forEach(function(h){if(h.o||h.f||!h.k.length||!h.menny)return;var k0=h.k[0];if(isBasic(k0))return;
  var tb=toBase(h.menny*p/r.adag*((h.kf&&h.kf[k0])||1),h.egyseg,k0),key=pickKey(h,tb[0]),c=find(key);if(!c)return;var def=tb[1]-have(key,tb[0]);if(!(def>0))return;
  var pa=costOf(c.n,tb[0],def);if(pa){var pos=pa.filter(function(v){return v>0});if(pos.length)s+=Math.min.apply(null,pos)}});return s}
function cands(){var kd=window.kedv||{};return allRec().map(check).filter(function(c){return !c.bl&&!c.r.mini&&!c.r.party&&kd[c.r.id]!==-1}).map(function(c){return c.r})}
/* Pénzhez igazítás: a legdrágább menüétkeket olcsóbbra cseréli, majd a nélkülözhető tételeket kiveszi */
function fit(){var mon=money();if(!mon){toast("Előbb írd be, mennyi pénz van nálad.");return}
  var p=P(),md=ensureMenu();if(!md.length)return;var used=0,swaps=0,dropped=[],cs=cands(),cost={};
  function rc(id){if(cost[id]==null){var r=recById(id);cost[id]=r?recCost(r,p):0}return cost[id]}
  cs.forEach(function(r){rc(r.id)});
  for(var guard=0;guard<14&&totals(plan().items).best>mon;guard++){
    var inUse={};md.forEach(function(d){if(d.l)inUse[d.l]=1;if(d.v)inUse[d.v]=1});
    var sl=[];md.forEach(function(d,i){if(i<nDays())["l","v"].forEach(function(k){if(d[k])sl.push([rc(d[k]),i,k])})});sl.sort(function(a,b){return b[0]-a[0]});
    var done=false;for(var j=0;j<sl.length&&!done;j++){var s=sl[j],okc=s[2]==="l"?LUNCH:DINNER,bestR=null;
      cs.forEach(function(r){if(inUse[r.id]||!okc[r.cat])return;if(rc(r.id)<s[0]*0.8&&(!bestR||rc(r.id)<rc(bestR.id)))bestR=r});
      if(bestR){md[s[1]][s[2]]=bestR.id;swaps++;done=true}}
    if(!done)break}
  if(window.KX)sv(KX.menu,menu);
  var L=plan().items,t=totals(L).best;
  if(t>mon){var opt=L.filter(function(x){return isOn(x)&&x.st&&x.pr>=2}).sort(function(a,b){return b.pr-a.pr||b.p-a.p});
    for(var k=0;k<opt.length&&t>mon;k++){st.off[opt[k].n]=1;t-=opt[k].p;dropped.push(opt[k].n)}}
  save(1);out();if(window.drawShop)drawShop();
  toast((swaps?swaps+" ételt olcsóbbra cseréltem. ":"")+(dropped.length?"Kivettem: "+dropped.join(", ")+". ":"")+(t>mon?"Még "+ft(t-mon)+" hiányzik – vegyél ki tételt, vagy tervezz kevesebb napra.":"Belefér a pénzedbe!"))}
function verdict(perDay){if(perDay<900)return["neg","Nagyon szűkös: főzzetek olcsó alapanyagokból (krumpli, tészta, rizs, bab, lencse, tojás), húst ritkán."];
  if(perDay<1600)return["warn","Szűkös, de megoldható: főzelékek, egytálételek, a Pénzhez igazítás segít."];
  if(perDay<2800)return["ok","Átlagos keret: kényelmesen kijön a heti menü."];return["ok","Bőséges keret: belefér egy-két különlegesebb étel is."]}
function row(x,k){return '<label class="ux-ci"><input type="checkbox" data-wk="'+k+'"'+(isOn(x)?" checked":"")+'><span><b>'+esc(x.n)+'</b><br><small class="q">'+esc(x.why)+(x.p?" · "+ft(x.p):"")+(x.fr?'<br><small class="tvfr">Friss: most '+nf(x.now)+" "+x.u+", a többit hetente vedd</small>":"")+'</small></span><b class="pf">'+nf(x.q)+" "+x.u+"</b></label>"}
function num(id,v,ph){return '<input id="'+id+'" type="text" inputmode="numeric" pattern="[0-9 ]*" autocomplete="off" enterkeyhint="done" value="'+esc(v)+'" placeholder="'+ph+'">'}
var last=null;
function meter(){var el=$("tvmeter");if(!el||!last)return;var t=totals(last.items),mon=money(),o="";
  if(mon){var left=mon-t.best,pc=Math.min(100,t.best/mon*100);
    o+='<div class="tvm'+(left<0?" over":"")+'"><div class="tvmh"><span>Kosár: <b>'+ft(t.best)+"</b></span><span>Nálad: <b>"+ft(mon)+"</b></span></div>"+
      '<div class="bar"><b style="width:'+pc+'%"></b></div>'+
      '<div class="tvmf">'+(left>=0?"Marad: <b>"+ft(left)+"</b>":'<b class="neg wblink">Hiányzik: '+ft(-left)+"</b>")+"</div></div>";
    if(left<0)o+='<button type="button" class="btn r full" id="tvfit">Pénzhez igazítás</button>'}
  else o+='<div class="q small">Kijelölt tételek becsült ára: <b>'+ft(t.best)+"</b>. Írd be fent, mennyi pénz van nálad, és megmondom, belefér-e.</div>";
  if(t.best>0){var b=minI(t.shops.map(function(v){return v>0?v:Infinity}));o+='<div class="q small" style="margin-top:6px">Legolcsóbban: <b>'+SHOPS[b][1]+"</b> ("+ft(t.shops[b])+")"+(t.unk?" · "+t.unk+" tételnek nincs ára":"")+"</div>"}
  el.innerHTML=o;if($("tvfit"))$("tvfit").onclick=fit}
var DCH=[[1,"1 nap"],[3,"3 nap"],[7,"1 hét"],[14,"2 hét"],[30,"1 hó"]];
function draw(){var el=$("wkshop");if(!el)return;var n=nDays(),kc=+st.kcal||2000,s=window.set||{};
  if($("tvmon")&&el.contains($("tvmon"))){["ad","te","ch","to"].forEach(function(k){var b=$("tvn_"+k);if(b)b.textContent=s[k]||0});
    if(document.activeElement!==$("tvdays"))$("tvdays").value=n;chips();out();return}
  var open=true;try{open=localStorage.getItem("kaja.terv.open")!=="0"}catch(e){}
  var o='<details class="fold" id="wkfold"'+(open?" open":"")+'><summary><h2><span class="ic">'+ic("coin")+'</span>Bevásárlás-tervező</h2></summary>';
  o+='<div class="tvin"><div class="row"><div style="flex:1.3"><label for="tvmon">Pénz nálad (Ft)</label>'+num("tvmon",st.money,"pl. 20000")+'</div>'+
    '<div><label for="tvdays">Hány napra?</label>'+num("tvdays",n,"7")+"</div></div>"+
    '<div class="chips wrapc tvch">'+DCH.map(function(c){return '<button type="button" class="chip" data-tvd="'+c[0]+'" aria-pressed="'+(n===c[0])+'">'+c[1]+"</button>"}).join("")+"</div>"+
    '<label>Hányan esztek?</label><div class="tvppl">'+[["ad","Felnőtt"],["te","Kamasz"],["ch","Gyerek"],["to","Kisgyerek"]].map(function(x){return '<div class="tvp"><small>'+x[1]+'</small><div class="tvst"><button type="button" data-tvp="'+x[0]+'" data-dir="-1" aria-label="'+x[1]+' kevesebb">−</button><b id="tvn_'+x[0]+'">'+(s[x[0]]||0)+'</b><button type="button" data-tvp="'+x[0]+'" data-dir="1" aria-label="'+x[1]+' több">+</button></div></div>'}).join("")+"</div>"+
    '<label for="tveat">Egy felnőtt átlagosan mennyit eszik?</label><div class="row"><div style="flex:2"><select id="tveat">'+EAT.map(function(e){return '<option value="'+e[0]+'"'+(kc===e[0]?" selected":"")+">"+e[1]+" (~"+e[0].toLocaleString("hu-HU")+" kcal/nap)</option>"}).join("")+'<option value="x"'+(EAT.some(function(e){return e[0]===kc})?"":" selected")+'>Egyéni…</option></select></div>'+
    '<div id="tvkw"'+(EAT.some(function(e){return e[0]===kc})?" hidden":"")+'>'+num("tvkcal",kc,"kcal")+"</div></div>"+
    '<div class="q small">Átlagos felnőtt: ~2000 kcal, kb. 1,3–1,6 kg étel és ital nélkül naponta. A kamaszt felnőttnek, a gyereket fél, a kisgyereket negyed adagnak számolom.</div></div>';
  o+='<div id="tvstat"></div><div id="tvout"></div></details>';el.innerHTML=o;out();
  $("wkfold").ontoggle=function(){try{localStorage.setItem("kaja.terv.open",this.open?"1":"0")}catch(e){}};
  var tm=null;function later(){clearTimeout(tm);tm=setTimeout(out,500)}
  var lt=null;
  $("tvmon").oninput=function(){st.money=this.value.replace(/[^0-9]/g,"");save();stats();meter();clearTimeout(lt);lt=setTimeout(function(){try{listLine()}catch(e){}},400)};
  $("tvmon").onblur=function(){save(1)};
  $("tvdays").oninput=function(){var d=Math.round(+this.value.replace(/[^0-9]/g,""));if(d>=1&&d<=31){st.days=d;save();chips();later()}};
  $("tvdays").onblur=function(){this.value=nDays();save(1)};
  $("tveat").onchange=function(){if(this.value==="x"){$("tvkw").hidden=false;$("tvkcal").focus();return}$("tvkw").hidden=true;st.kcal=+this.value;save(1);out()};
  $("tvkcal").oninput=function(){var k=+this.value.replace(/[^0-9]/g,"");if(k>=800&&k<=5000){st.kcal=k;save();later()}};
  el.querySelectorAll("[data-tvd]").forEach(function(b){b.onclick=function(){st.days=+b.dataset.tvd;$("tvdays").value=st.days;save(1);chips();out()}});
  el.querySelectorAll("[data-tvp]").forEach(function(b){b.onclick=function(){var k=b.dataset.tvp;set[k]=Math.max(0,Math.min(20,(set[k]||0)+ +b.dataset.dir));
    if(!heads()){set[k]=1}saveSet();$("tvn_"+k).textContent=set[k];var hb=$("hht");if(hb)hb.textContent=nf(portions())+" adag";later()}})}
function chips(){var n=nDays();document.querySelectorAll("[data-tvd]").forEach(function(b){b.setAttribute("aria-pressed",String(+b.dataset.tvd===n))})}
function stats(){var el=$("tvstat");if(!el||!last)return;var n=last.n,h=heads(),mon=money(),kg=2000*last.p*n/1500;
  var o='<div class="tvsum"><div><small>Étkezésenként</small><b>'+nf(last.p)+" adag</b></div><div><small>"+n+" napra összesen</small><b>~"+nf(kg)+" kg étel</b></div>"+
    (mon&&h?'<div><small>Fejenként naponta</small><b>'+ft(mon/h/n)+"</b></div>":"")+"</div>";
  if(mon&&h){var v=verdict(mon/Math.max(0.25,portions())/n);o+='<div class="ux-tip tv-'+v[0]+'">'+v[1]+"</div>"}
  el.innerHTML=o}
function out(){var el=$("tvout");if(!el)return;var pl=plan();last=pl;var n=pl.n;stats();
  var rn=Object.keys(pl.recs),o="";
  o+='<div class="q small">'+n+" nap ebéd és vacsora a heti menüből ("+rn.length+" étel"+(n>7?", a 8. naptól ismétlődik":"")+"), levonva, ami a hűtőben, spájzban és fagyasztóban már megvan."+
    (pl.items.some(function(x){return x.fr})?" A romlandó termékekből (tej, kenyér, zöldség…) most csak az első hétre valót teszem a listára, a többit hetente vedd – az árát viszont a keretben már számolom.":"")+"</div>";
  var mi=pl.items.filter(function(x){return !x.st}),sti=pl.items.filter(function(x){return x.st});
  if(!pl.items.length)o+='<div class="empty">Erre az időszakra minden megvan itthon. 🎉</div>';
  else{if(mi.length)o+='<div class="sec">Az ebédekhez, vacsorákhoz</div><div class="ux-calc">'+mi.map(function(x){return row(x,pl.items.indexOf(x))}).join("")+"</div>";
    if(sti.length)o+='<div class="sec">Reggeli, uzsonna alapok</div><div class="ux-calc">'+sti.map(function(x){return row(x,pl.items.indexOf(x))}).join("")+"</div>"}
  o+='<div id="tvmeter"></div>';
  o+='<div class="btns">'+(pl.items.length?'<button type="button" class="btn g" id="wkadd">Kijelöltek a listára</button>':"")+'<button type="button" class="btn p" id="wkmenu">Menü megnézése</button><button type="button" class="btn p sm" id="wknew">Új menü</button></div>';
  el.innerHTML=o;meter();
  el.querySelectorAll("[data-wk]").forEach(function(cb){cb.onchange=function(){var x=pl.items[+cb.dataset.wk];if(!x)return;if(cb.checked)delete st.off[x.n];else st.off[x.n]=1;save();meter()}});
  if($("wkadd"))$("wkadd").onclick=function(){var k=0;pl.items.forEach(function(x){if(isOn(x)){addShop(x.n,x.now||x.q,x.u);k++}});toast(k+" tétel a bevásárlólistán.");if(window.drawShop)drawShop();out()};
  $("wkmenu").onclick=function(){FX.showMenu()};
  $("wknew").onclick=function(){FX.planWeek();out();toast("Új heti menü készült.")}}
/* a bevásárlólista összegét is összeveti a nálad lévő pénzzel */
function listLine(){var el=$("stot");if(!el)return;var old=$("tvlist");if(old)old.remove();var mon=money();if(!mon)return;
  var t=[0,0,0];shop.forEach(function(s){if(s.done)return;var p=lineCost(s);if(p)for(var i=0;i<3;i++)t[i]+=p[i]});var best=Math.min.apply(null,t.map(function(v){return v>0?v:Infinity}));if(!isFinite(best))return;
  var left=mon-best;el.insertAdjacentHTML("beforeend",'<div id="tvlist" class="ux-tip'+(left<0?" tv-neg":"")+'">Nálad: <b>'+ft(mon)+"</b> · a lista legolcsóbban <b>"+ft(best)+"</b> · "+(left>=0?"marad <b>"+ft(left)+"</b>":'<b class="neg">'+ft(-left)+" hiányzik</b>")+"</div>")}
var ds=window.drawShop;if(ds)window.drawShop=function(){ds.apply(this,arguments);try{listLine()}catch(e){}};
var prev=FX.draw;FX.draw=function(v){prev(v);if(v==="shop")try{draw();listLine()}catch(e){}};
window.HETI={draw:draw,out:out,plan:plan,fit:fit,state:function(){return st}};
})();
