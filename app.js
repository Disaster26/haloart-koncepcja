(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var esc=function(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var cw=function(w){return w.replace(/([\d.]+) PLN/g,function(a,x){return zlw(x)})};
var zlw=function(x){return x.replace(/\.00$/,'').replace('.',',')+'\u00a0zł'};
var zl=function(n){return String(n).replace(/\B(?=(\d{3})+$)/g,'\u00a0')+'\u00a0zł'};
var pam={get:function(k){try{return JSON.parse(sessionStorage.getItem(k))||[]}catch(e){return[]}},set:function(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* dane prac dociagane dopiero przy pierwszym uzyciu */
var czeka;
function dane(){
  if(!czeka)czeka=new Promise(function(ok){var s=document.createElement('script');s.src='dane.js';s.onload=function(){ok(window.HALO)};document.head.appendChild(s)});
  return czeka;
}

/* komunikat */
var dymek=$('.dymek'),td;
function powiedz(t){
  var gdzie=$$('dialog[open]').pop()||document.body;
  if(dymek.parentNode!==gdzie)gdzie.appendChild(dymek);
  dymek.textContent=t;clearTimeout(td);
  requestAnimationFrame(function(){dymek.classList.add('jest')});
  td=setTimeout(function(){dymek.classList.remove('jest')},3800);
}

/* okna: X, klik w tlo, Esc */
function otworz(d){if(!d.open){d.showModal();d.scrollTop=0;document.documentElement.style.overflow=d.classList.contains('panel')?'':'hidden'}}
function zamknij(d){if(d.open)d.close()}
$$('dialog').forEach(function(d){
  d.addEventListener('click',function(e){
    if(e.target.closest('.x')){zamknij(d);return}
    if(e.target===d&&!d.classList.contains('lupa')){var r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)zamknij(d)}
  });
  d.addEventListener('close',function(){if(dymek.parentNode===d){document.body.appendChild(dymek);dymek.classList.remove('jest')}if(!$('dialog[open]'))document.documentElement.style.overflow=''});
});

/* menu */
var panel=$('.panel'),start=0;
$('.burg').addEventListener('click',function(){start=scrollY;otworz(panel)});
panel.addEventListener('click',function(e){if(e.target.closest('a'))zamknij(panel)});
addEventListener('scroll',function(){if(panel.open&&Math.abs(scrollY-start)>40)zamknij(panel)},{passive:true});
$$('.menu button').forEach(function(b){
  var r=b.nextElementSibling;
  b.addEventListener('click',function(){var j=!r.classList.contains('jest');zwin();r.classList.toggle('jest',j);b.setAttribute('aria-expanded',j)});
});
function zwin(){$$('.menu .roz.jest').forEach(function(r){r.classList.remove('jest');r.previousElementSibling.setAttribute('aria-expanded',false)})}
document.addEventListener('click',function(e){if(!e.target.closest('.menu'))zwin();if(!e.target.closest('.szuk'))$$('.podp').forEach(function(p){p.hidden=true})});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){zwin();$$('.podp').forEach(function(p){p.hidden=true})}});

/* pierwszy ekran: sciana czterech prac */
var pl=$$('.hero .pl');
if(pl.length&&matchMedia('(min-width:1024px)').matches){
  var tab=$('.hero .tab'),th;
  var pokaz=function(p){if(p.classList.contains('akt'))return;pl.forEach(function(x){x.classList.toggle('akt',x===p)});tab.innerHTML=p.dataset.tab;tab.dataset.praca=p.dataset.nr;tab.href='#praca-'+p.dataset.nr};
  pl.forEach(function(p){
    p.addEventListener('pointerenter',function(){clearTimeout(th);th=setTimeout(function(){pokaz(p)},130)});
    p.addEventListener('click',function(){pokaz(p)});
  });
}

/* pasy: strzalki i przeciaganie mysza */
$$('.pas').forEach(function(p){
  var s=$('.strz[data-dla="'+p.id+'"]');
  if(s)$$('button',s).forEach(function(b,i){b.addEventListener('click',function(){p.scrollBy({left:(i?1:-1)*p.clientWidth*.8,behavior:'smooth'})})});
  var x,l,ruch=false;
  p.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'||e.button)return;x=e.clientX;l=p.scrollLeft;ruch=true});
  addEventListener('pointermove',function(e){if(!ruch)return;if(Math.abs(e.clientX-x)>6)p.classList.add('ciag');p.scrollLeft=l-(e.clientX-x)});
  addEventListener('pointerup',function(){if(!ruch)return;ruch=false;setTimeout(function(){p.classList.remove('ciag')},0)});
  p.addEventListener('dragstart',function(e){e.preventDefault()});
});

/* ulubione i koszyk */
var ul=pam.get('ulubione'),ko=pam.get('koszyk');
function licz(){
  $$('[data-ile]').forEach(function(e){var n=(e.dataset.ile==='ul'?ul:ko).length;e.textContent=n;e.hidden=!n});
  $$('.serce').forEach(function(b){b.setAttribute('aria-pressed',ul.indexOf(b.dataset.ul)>-1)});
}
licz();
function lubie(nr){
  var i=ul.indexOf(nr);if(i>-1)ul.splice(i,1);else ul.push(nr);pam.set('ulubione',ul);licz();
  powiedz(i>-1?'Usunięto z ulubionych':'Dodano do ulubionych');
}
function koszyk(){
  dane().then(function(H){
    var gr={},suma=0,h='<h2>Mój koszyk</h2>';
    ko.forEach(function(nr){var p=H.p[nr];if(p){(gr[p.a]=gr[p.a]||[]).push(p);suma+=p.c}});
    if(!suma)h+='<p class="info">Koszyk jest pusty. Dodaj pracę, żeby zobaczyć, jak dzieli się zamówienie między artystów.</p>';
    else{
      h+='<p class="info">Każdy artysta wysyła swoje prace z własnej pracowni.</p>';
      Object.keys(gr).forEach(function(a){
        h+='<div class="gr"><h3>'+esc(a)+'</h3>'+gr[a].map(function(p){return '<div class="poz"><img src="img/'+p.i[0][0]+'-480.webp" alt="" width="64" height="64"><div>'+esc(p.n)+'<br><button data-usun="'+p.nr+'">usuń</button></div><b>'+zl(p.c)+'</b></div>'}).join('')+'<p class="info">Wysyłka: '+esc(cw(gr[a][0].w[0]))+'</p></div>'});
      h+='<div class="suma"><span>Prace razem</span><span>'+zl(suma)+'</span></div><p class="info">Koszt wysyłki doliczy się według opcji wybranej u każdego artysty.</p><p style="margin-top:.875rem"><button class="btn" data-podglad="To podgląd wyglądu. Zamówienie nie zostało złożone i nic nie zostało wysłane.">Przejdź do zamówienia</button></p>';
    }
    $('.kosz .sr2').innerHTML=h;otworz($('.kosz'));
  });
}

/* karta pracy */
var WYS=function(p){return '<fieldset><legend>Opcje wysyłki</legend>'+p.w.map(function(w,i){var m=w.match(/^(.*) \(([\d.]+) PLN\)$/);return '<label class="w"><input type="radio" name="wys" '+(i?'':'checked')+'><span>'+esc(m?m[1]:w)+'</span>'+(m?'<b>'+zlw(m[2])+'</b>':'')+'</label>'}).join('')+'</fieldset>'};
function karta(p){
  return '<div class="karta"><div><button class="duze" data-lupa="'+p.nr+'" data-nr="0"><img src="img/'+p.i[0][0]+'-'+(p.i[0][3].indexOf(900)>-1?900:480)+'.webp" width="'+p.i[0][1]+'" height="'+p.i[0][2]+'" alt="'+esc(p.n+', '+p.a)+'"><span>Powiększ</span></button>'+
  (p.i.length>1?'<div class="mini">'+p.i.map(function(z,i){return '<button data-mini="'+i+'" aria-current="'+!i+'" aria-label="Zdjęcie '+(i+1)+'"><img src="img/'+z[0]+'-480.webp" alt="" width="68" height="68"></button>'}).join('')+'</div>':'')+
  '</div><div><h2>'+esc(p.n)+'</h2><a class="aut" '+(p.a==='Dariusz Grajek'?'href="artysta.html"':'href="#podglad" data-podglad')+'>'+esc(p.a)+'</a><p class="cena">'+zl(p.c)+(p.o?' <s>'+zl(p.o)+'</s>':'')+'</p>'+
  (p.o?'<p class="omn">Najniższa cena w okresie 30 dni przed wprowadzeniem obniżki: '+zl(p.o)+'</p>':'')+WYS(p)+
  '<div class="akcje"><button class="btn" data-kosz="'+p.nr+'">Do koszyka</button><button class="btn rama" data-pytaj="'+esc(p.a)+'">Zapytaj artystę</button></div>'+
  '<dl><dt>Termin wysyłki</dt><dd>'+esc(p.t)+'</dd><dt>Dostawa z</dt><dd>'+esc(p.z)+'</dd><dt>Dział</dt><dd>'+esc(p.k)+'</dd><dt>Nr produktu</dt><dd>'+p.nr+'</dd></dl><p class="opis">'+esc(p.d)+'</p></div></div>';
}
function pokazPrace(nr){dane().then(function(H){var p=H.p[nr];if(!p)return;var o=$('#karta-okno');$('.sr2',o).innerHTML=karta(p);otworz(o);o.scrollTop=0})}

/* powiekszenie: dopasowane do okna, drugi klik = pelny rozmiar */
var lupa=$('.lupa'),lz=[],ln=0,lp;
function lpokaz(i){
  ln=(i+lz.length)%lz.length;var z=lz[ln],im=$('.pole-l img',lupa);lupa.classList.remove('duza');
  var b=z[3][z[3].length-1];
  im.width=Math.min(z[1],b);im.height=Math.round(im.width*z[2]/z[1]);im.src='img/'+z[0]+'-'+b+'.webp';im.alt=lp.n+', '+lp.a;
  $('.pasek p',lupa).textContent=lp.n+', '+lp.a+(lz.length>1?' ('+(ln+1)+' z '+lz.length+')':'');
  $$('.pasek button',lupa).forEach(function(x){x.style.visibility=lz.length>1?'':'hidden'});
}
function lotworz(nr,i){dane().then(function(H){lp=H.p[nr];lz=lp.i;lpokaz(i||0);otworz(lupa)})}
(function(){
  var pole=$('.pole-l',lupa),x0,y0,sx,sy,mysz=false,ruszyl=false;
  $$('.pasek button',lupa).forEach(function(b,i){b.addEventListener('click',function(){lpokaz(ln+(i?1:-1))})});
  pole.addEventListener('click',function(e){
    if(ruszyl){ruszyl=false;return}
    if(e.target===pole){zamknij(lupa);return}
    var im=e.target,r=im.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;
    if(lupa.classList.toggle('duza')){pole.scrollLeft=im.width*fx-pole.clientWidth/2;pole.scrollTop=im.height*fy-pole.clientHeight/2}
  });
  pole.addEventListener('pointerdown',function(e){x0=e.clientX;y0=e.clientY;sx=pole.scrollLeft;sy=pole.scrollTop;mysz=e.pointerType==='mouse';ruszyl=false});
  pole.addEventListener('pointermove',function(e){if(!mysz||!e.buttons||!lupa.classList.contains('duza'))return;if(Math.abs(e.clientX-x0)+Math.abs(e.clientY-y0)>6)ruszyl=true;pole.scrollLeft=sx-(e.clientX-x0);pole.scrollTop=sy-(e.clientY-y0)});
  pole.addEventListener('dragstart',function(e){e.preventDefault()});
  var t0;pole.addEventListener('touchstart',function(e){t0=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
  pole.addEventListener('touchend',function(e){if(t0==null||lupa.classList.contains('duza')||lz.length<2)return;var d=e.changedTouches[0].clientX-t0;if(Math.abs(d)>50)lpokaz(ln+(d<0?1:-1))});
  lupa.addEventListener('keydown',function(e){if(e.key==='ArrowRight')lpokaz(ln+1);if(e.key==='ArrowLeft')lpokaz(ln-1)});
})();

/* klikniecia */
document.addEventListener('click',function(e){
  var t=e.target,b;
  if(b=t.closest('[data-ul]')){lubie(b.dataset.ul);return}
  if(b=t.closest('[data-lupa]')){e.preventDefault();lotworz(b.dataset.lupa,+b.dataset.nr||0);return}
  if(b=t.closest('[data-praca]')){if(e.ctrlKey||e.metaKey)return;e.preventDefault();$$('.podp').forEach(function(p){p.hidden=true});pokazPrace(b.dataset.praca);return}
  if(b=t.closest('[data-kosz]')){var nr=b.dataset.kosz;if(ko.indexOf(nr)<0)ko.push(nr);pam.set('koszyk',ko);licz();var o=$('#karta-okno');if(o)zamknij(o);koszyk();return}
  if(b=t.closest('[data-usun]')){ko.splice(ko.indexOf(b.dataset.usun),1);pam.set('koszyk',ko);licz();koszyk();return}
  if(b=t.closest('[data-pokaz-kosz]')){e.preventDefault();koszyk();return}
  if(b=t.closest('[data-pokaz-ul]')){e.preventDefault();dane().then(function(H){wyniki('Moje ulubione',ul.map(function(n){return H.p[n]}).filter(Boolean),'Kliknij serce przy pracy, a pojawi się tutaj.')});return}
  if(b=t.closest('[data-pytaj]')){var f=$('#pytanie');$('h2',f).textContent='Wiadomość: '+b.dataset.pytaj;$('.info',f).textContent='To podgląd. Wiadomość nie zostanie wysłana.';$('.info',f).className='info';otworz(f);return}
  if(b=t.closest('[data-mini]')){var k=b.closest('.karta'),d=$('.duze',k),i=+b.dataset.mini;dane().then(function(H){var z=H.p[d.dataset.lupa].i[i],m=$('img',d);m.width=z[1];m.height=z[2];m.src='img/'+z[0]+'-'+(z[3].indexOf(900)>-1?900:z[3][z[3].length-1])+'.webp';d.dataset.nr=i;$$('[data-mini]',k).forEach(function(q){q.setAttribute('aria-current',q===b)})});return}
  if(b=t.closest('[data-podglad]')){e.preventDefault();powiedz(b.dataset.podglad||'To podgląd: gotowa jest strona główna i strona artysty Dariusz Grajek.')}
});
$$('form[data-pokaz]').forEach(function(f){
  f.noValidate=true;
  f.addEventListener('submit',function(e){
    e.preventDefault();var i=$('.info',f),m=$('input[type=email]',f),z=$('input[type=checkbox]',f),ta=$('textarea',f);i.className='info zle';
    if(m&&!/^\S+@\S+\.\S{2,}$/.test(m.value)){i.textContent='Wpisz poprawny adres e-mail.';m.focus();return}
    if(ta&&!ta.value.trim()){i.textContent='Wpisz treść wiadomości.';ta.focus();return}
    if(z&&!z.checked){i.textContent='Zaznacz zgodę, żeby zapisać się na newsletter.';z.focus();return}
    i.className='info ok';i.textContent='Formularz działa. To podgląd, więc nic nie zostało wysłane ani zapisane.';
  });
});

/* wyszukiwarka */
var bez=function(t){return t.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()};
var SYN={obraz:'malarstwo',obrazy:'malarstwo',obrazu:'malarstwo',ceramika:'naczynia',patera:'naczynia',talerz:'patera',misa:'naczynia',figurka:'rzezba',kolczyk:'kolczyki',bransoleta:'bransoletki',szal:'chusta',torebka:'torba',rower:'bicykl',rowery:'bicykl',akwarele:'akwarela',swieta:'swiateczna',bozonarodzeniowe:'swiateczna',plotno:'plotnie',dywanik:'dywan',opaska:'wlosow',kwiat:'kwiaty',recznie:'reczn',prezent:'upominki'};
function lev(a,b){if(Math.abs(a.length-b.length)>1)return 9;var p=[],i,j;for(i=0;i<=b.length;i++)p[i]=i;for(i=1;i<=a.length;i++){var o=p[0];p[0]=i;for(j=1;j<=b.length;j++){var q=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,o+(a[i-1]===b[j-1]?0:1));o=q}}return p[b.length]}
function rdzen(t){return t.length>7?t.slice(0,-3):t.length>5?t.slice(0,-2):t.length>4?t.slice(0,-1):t}
function traf(sl,t){
  if(/^\d+$/.test(t))return sl.some(function(s){return s===t||(t.length>2&&s.indexOf(t)===0)})?4:0;
  var r=rdzen(t),w=0;
  for(var i=0;i<sl.length;i++){var s=sl[i];
    if(s===t)return 4;
    if(s.indexOf(t)===0)w=Math.max(w,3);
    else if(t.length>4&&s.indexOf(r)===0)w=Math.max(w,2);
    else if(t.length>4&&s.length>4&&lev(s.slice(0,t.length+1),t)<=1)w=Math.max(w,1.4);
    else if(t.length>4&&lev(s,t)<=1)w=Math.max(w,1.4)}
  return w;
}
function przygotuj(H){if(H.g)return H;H.l=Object.keys(H.p).map(function(k){var p=H.p[k];p._=[bez(p.n).split(' '),bez(p.a).split(' '),bez(p.k).split(' '),bez(p.d).split(' ').slice(0,90),[p.nr]];return p});H.g=H.t.map(function(a){return{n:a,_:bez(a).split(' ')}});H.dz.forEach(function(d){d._=bez(d.n+' '+(d.s||'')).split(' ')});return H}
function szukaj(H,q){
  przygotuj(H);var t=bez(q).split(' ').filter(function(x){return x.length>1&&['do','na','ze','od','dla','i','w','z','cm','zl'].indexOf(x)<0});
  if(!t.length)return{p:[],a:[],d:[]};
  var wag=[3,3.2,2.2,.8,6];
  var P=H.l.map(function(p){var s=0;for(var i=0;i<t.length;i++){var m=0;for(var j=0;j<5;j++){m=Math.max(m,traf(p._[j],t[i])*wag[j]);if(SYN[t[i]])m=Math.max(m,traf(p._[j],SYN[t[i]])*wag[j]*.8)}if(!m)return null;s+=m}return{p:p,s:s}}).filter(Boolean).sort(function(a,b){return b.s-a.s||b.p.nr-a.p.nr});
  var naj=P.length?P[0].s:0;P=P.filter(function(x){return x.s>=naj*.2}).map(function(x){return x.p});
  var kazdy=function(x){return t.every(function(w){return traf(x._,w)>=1.4||(SYN[w]&&traf(x._,SYN[w])>=2)})};
  return{p:P,a:H.g.filter(kazdy),d:H.dz.filter(kazdy)};
}
window.haloSzukaj=function(q){return dane().then(function(H){return szukaj(H,q)})};
function znacz(n,q){var t=bez(q).split(' ').filter(function(x){return x.length>1});return n.split(/(\s+)/).map(function(s){var b=bez(s);return t.some(function(x){return b.indexOf(x)===0||(x.length>4&&b.indexOf(rdzen(x))===0)})?'<mark>'+esc(s)+'</mark>':esc(s)}).join('')}
function wyniki(tyt,l,pusto){
  var o=$('#wyniki');
  $('.sr2',o).innerHTML='<h2>'+esc(tyt)+'</h2>'+(l.length?'<ul class="sciana">'+l.map(function(p){return '<li class="praca" style="--r:'+(p.i[0][1]/p.i[0][2]).toFixed(3)+'"><a class="zdj" href="#praca-'+p.nr+'" data-praca="'+p.nr+'"><img src="img/'+p.i[0][0]+'-480.webp" alt="'+esc(p.n)+'" width="'+p.i[0][1]+'" height="'+p.i[0][2]+'" loading="lazy"></a><div class="podpis"><a class="t" href="#praca-'+p.nr+'" data-praca="'+p.nr+'">'+esc(p.n)+'</a><span class="a">'+esc(p.a)+'</span><b class="c">'+zl(p.c)+'</b></div></li>'}).join('')+'</ul>':'<p class="info">'+esc(pusto)+'</p>');
  otworz(o);
}
$$('.szuk').forEach(function(s){
  var inp=$('input',s),pod=$('.podp',s),ta=s.dataset.szuk==='artysci',akt=-1;
  var adr=function(a){return a==='Dariusz Grajek'?'href="artysta.html"':'href="#podglad" data-podglad="'+esc(a)+' ma już galerię na haloart.pl. W podglądzie gotowa jest strona artysty Dariusz Grajek."'};
  inp.addEventListener('focus',dane,{once:true});
  function rys(){
    var q=inp.value;akt=-1;if(bez(q).length<2){pod.hidden=true;return}
    dane().then(function(H){
      if(inp.value!==q)return;var w=szukaj(H,q),h='';
      if(!ta){
        h+=w.p.slice(0,3).map(function(p){return '<a href="#praca-'+p.nr+'" data-praca="'+p.nr+'"><img src="img/'+p.i[0][0]+'-480.webp" alt="" width="52" height="52"><span class="tx">'+znacz(p.n,q)+'<small>'+znacz(p.a,q)+'</small></span><b>'+zl(p.c)+'</b></a>'}).join('');
        h+=w.d.slice(0,2).map(function(d){return '<a href="#podglad" data-podglad><span class="tx">'+znacz(d.n,q)+'<small>dział</small></span></a>'}).join('');
      }
      h+=w.a.slice(0,ta?6:2).map(function(a){return '<a '+adr(a.n)+'><span class="tx">'+znacz(a.n,q)+'<small>artysta</small></span></a>'}).join('');
      if(!ta&&w.p.length)h+='<button type="button" class="wsz">Zobacz wszystkie wyniki ('+w.p.length+')</button>';
      if(!h)h='<p>Brak wyników w podglądzie. Szukamy tu wśród '+H.l.length+' wybranych prac i '+H.t.length+' artystów.</p>';
      pod.innerHTML=h;pod.hidden=false;
      var b=$('.wsz',pod);if(b)b.addEventListener('click',function(){pod.hidden=true;wyniki('Wyniki: '+q,w.p,'')});
    });
  }
  inp.addEventListener('input',rys);inp.addEventListener('focus',rys);
  inp.addEventListener('keydown',function(e){
    var l=$$('a,button',pod);if(pod.hidden||!l.length||['ArrowDown','ArrowUp'].indexOf(e.key)<0){if(e.key==='Enter'&&akt>-1&&!pod.hidden){e.preventDefault();l[akt].click()}return}
    e.preventDefault();akt=(akt+(e.key==='ArrowDown'?1:-1)+l.length)%l.length;l.forEach(function(x,i){x.classList.toggle('akt',i===akt)});l[akt].scrollIntoView({block:'nearest'});
  });
  $('form',s).addEventListener('submit',function(e){e.preventDefault();var q=inp.value.trim();if(bez(q).length<2){inp.focus();return}
    if(ta){rys();return}
    dane().then(function(H){pod.hidden=true;inp.blur();wyniki('Wyniki: '+q,szukaj(H,q).p,'Brak wyników w podglądzie. Szukamy tu wśród '+H.l.length+' wybranych prac.')})});
});

/* strona artysty: filtr i kolejnosc */
var fil=$('.filtry');
if(fil){
  var li=$('#prace'),wsz=$$('.praca',li),dz='',cale=false,wp=$('.wiecejp');
  var uloz=function(){
    var k=$('select',fil).value,l=wsz.filter(function(x){return !dz||x.dataset.dz.split('|').indexOf(dz)>-1});
    l.sort(function(a,b){return k==='tan'?a.dataset.c-b.dataset.c:k==='dro'?b.dataset.c-a.dataset.c:b.dataset.nr-a.dataset.nr});
    l.forEach(function(x,i){x.classList.toggle('dalej',!cale&&i>15)});wp.hidden=cale||l.length<17;li.replaceChildren.apply(li,l);$('#ilep').textContent=l.length;
  };
  $$('button',fil).forEach(function(b){b.addEventListener('click',function(){dz=b.dataset.dz;$$('button',fil).forEach(function(x){x.setAttribute('aria-pressed',x===b)});uloz()})});
  $('select',fil).addEventListener('change',uloz);
  wp.addEventListener('click',function(){cale=true;uloz()});
}
var m=location.hash.match(/^#praca-(\d+)$/);if(m)pokazPrace(m[1]);
})();
