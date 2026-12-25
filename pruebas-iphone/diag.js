(function(){var id=new URLSearchParams(location.search).get('id'),buf=[],R=requestAnimationFrame.bind(window);window.__rawsecTest=true;
function send(){if(!buf.length||!id)return;var b=buf;buf=[];fetch('/'+id,{method:'POST',body:JSON.stringify(b)})}
document.addEventListener('securitypolicyviolation',function(e){buf.push({viol:e.effectiveDirective+' '+e.blockedURI+' '+(e.sample||'')})});
setTimeout(function(){var x=document.createElement('script');x.textContent='window.__malo=1';document.head.appendChild(x);setTimeout(function(){buf.push({malo:window.__malo||'no corrio'})},300)},9000);
addEventListener('error',function(e){buf.push({err:String(e.message)})});
addEventListener('webglcontextlost',function(){buf.push({lost:Date.now()})},true);
var ACT={};['touchstart','touchend'].forEach(function(n){addEventListener(n,function(){buf.push({ev:n,t:Date.now(),y:scrollY})},{passive:true})});
['touchstart','touchmove','touchend','touchcancel'].forEach(function(n){addEventListener(n,function(e){e.stopImmediatePropagation()},{capture:true,passive:true})});
var cap=document.documentElement;
function f(){var y=scrollY,q=function(s){var e=document.querySelector(s);return e?Math.round((e.getBoundingClientRect().top+y)*10)/10:null};
var c=document.querySelector('.site-stage canvas');
buf.push({t:Date.now(),y:Math.round(y*10)/10,ih:innerHeight,vv:Math.round(visualViewport.height),vt:Math.round(visualViewport.offsetTop),h:document.documentElement.scrollHeight,h1:q('h1'),cr:q('.hero-crystal'),h2:q('#garantias h2'),bar:(function(){var e=document.querySelector('.contact-bar');return e?Math.round(e.getBoundingClientRect().bottom):0})(),cw:c?c.width+'x'+c.height:'',st:cap.dataset.stage||'',ld:'carga' in cap.dataset?1:0});
if(buf.length>120)send();R(f)}R(f);setInterval(send,1000)})()
