'use strict'; const $=id=>document.getElementById(id); $('year').textContent=String(new Date().getFullYear()); const fmt=new Intl.DateTimeFormat('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit',hour12:false}); const clock=()=>{$('time').textContent=fmt.format(new Date());};clock();setInterval(clock,10000); const audio=$('audio'),radio=$('radio'),label=$('radio-label'),status=$('radio-status'); const station='https://play.streamafrica.net/chillwave'; let active=false, radioTimer, generation=0; function clearRadio(message='',error=false){ ++generation;active=false;clearTimeout(radioTimer); audio.pause();audio.removeAttribute('src');audio.load(); label.textContent='Escuchar Chillwave';radio.setAttribute('aria-pressed','false'); status.className=error?'radio-credit':'sr';status.textContent=message; } function radioError(){ if(active)clearRadio('No se pudo conectar. Puedes reintentar o abrir Box Radio desde el enlace.',true); } audio.addEventListener('playing',()=>{ if(!active)return; clearTimeout(radioTimer);label.textContent='Pausar Chillwave'; status.className='sr';status.textContent='Chillwave en vivo.'; }); audio.addEventListener('error',radioError); radio.addEventListener('click',async()=>{ if(active){clearRadio('Radio en pausa.');return;} const current=++generation;active=true; label.textContent='Cancelar conexión';radio.setAttribute('aria-pressed','true'); status.className='radio-credit';status.textContent='Conectando con Box Radio…'; audio.volume=.5; audio.src=station; radioTimer=setTimeout(radioError,20000); try{await audio.play();}catch{if(current===generation)radioError();} }); {const y=$("temp");const _=async()=>{try{const e=await fetch("https://api.open-meteo.com/v1/forecast?latitude=-34.6037&longitude=-58.3816&current=temperature_2m",{signal:AbortSignal.timeout(8e3)});if(!e.ok)throw new Error(e.status);const{current:t}=await e.json();if(!Number.isFinite(t?.temperature_2m))throw new Error("Temperatura no disponible");const o=Math.round(t.temperature_2m);y.textContent=o+"\xB0C";y.setAttribute("aria-label","Ciudad de Buenos Aires, "+o+" grados Celsius \xB7 Open-Meteo")}catch{y.textContent="\u2014\xB0C";y.setAttribute("aria-label","Temperatura no disponible en la Ciudad de Buenos Aires \xB7 Open-Meteo")}};_();setInterval(_,15*60*1e3);} const list=$('journal'), empty=$('journal-status'), pager=$('pagination'), pageSize=6; let posts=[],page=0; function element(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n;} function postRow(item){ const li=element('li'),details=element('details'),head=element('summary'),body=element('div','entry-body'); const date=String(item.date??'').slice(0,10),time=element('time',null,date); if(/^\d{4}-\d{2}-\d{2}$/.test(date)){time.dateTime=date;time.textContent=new Intl.DateTimeFormat('es-AR',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')).toUpperCase();} const icon=element('span','entry-icon');icon.setAttribute('aria-hidden','true'); head.append(time,element('span','entry-title',String(item.title??'')),element('span','entry-tag',String(item.tag??'')),icon); for(const paragraph of String(item.body??'').split(/\n\n+/).filter(Boolean))body.append(element('p',null,paragraph)); if(item.url){try{const url=new URL(item.url,location.href);if(['https:','http:'].includes(url.protocol)){const link=element('a',null,'Abrir enlace');link.href=url.href;link.rel='noopener';link.target='_blank';body.append(link);}}catch{}} details.append(head,body);li.append(details);return li; } function showPage(next,focus=false){ const pages=Math.max(1,Math.ceil(posts.length/pageSize));page=Math.max(0,Math.min(pages-1,next)); list.replaceChildren(...posts.slice(page*pageSize,(page+1)*pageSize).map(postRow)); pager.hidden=pages<=1;$('page-count').textContent='Página '+(page+1)+' de '+pages; $('previous-posts').disabled=page===0;$('next-posts').disabled=page===pages-1; $('journal-count').textContent=posts.length+' '+(posts.length===1?'entrada':'entradas'); list.setAttribute('aria-busy','false'); if(focus){$('journal-title').focus({preventScroll:true});$('posts').scrollIntoView({block:'start'});} } $('previous-posts').onclick=()=>showPage(page-1,true); $('next-posts').onclick=()=>showPage(page+1,true); function setPosts(value,failed=false){ posts=(Array.isArray(value)?value:[]).filter(item=>item&&typeof item==='object').slice().sort((a,b)=>String(b.date??'').localeCompare(String(a.date??''))); empty.hidden=posts.length>0; empty.textContent=failed?'No se pudieron cargar las entradas.':'Todavía no hay entradas.'; showPage(0); } const f=window.SUPABASE_CONFIG||{}; if(!/^https:\/\//.test(f.url||'')||!f.anonKey)setPosts(window.POSTS); else{ const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),6000); fetch(f.url.replace(/\/$/,'')+'/rest/v1/posts?select=id,date,title,tag,body,url&order=date.desc,created_at.desc',{ headers:{apikey:f.anonKey,Authorization:'Bearer '+f.anonKey},signal:controller.signal }).then(response=>{if(!response.ok)throw Error(response.status);return response.json();}) .then(value=>setPosts(value)).catch(()=>setPosts(window.POSTS,true)).finally(()=>clearTimeout(timeout)); }

// Approximate unique visitors: one random ID per browser profile, not per IP.
(async function showVisitCount() {
  const footer = document.querySelector('.bottom > span');
  const config = window.SUPABASE_CONFIG || {};
  if (!footer || !/^https:\/\//.test(config.url || '') || !config.anonKey) return;

  const visitorKey = 'gonzalo.zip.unique-visitor.v1';
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let visitorToken = null;
  try {
    let saved = localStorage.getItem(visitorKey);
    if (!uuidPattern.test(saved || '')) {
      saved = crypto.randomUUID();
      localStorage.setItem(visitorKey, saved);
      saved = localStorage.getItem(visitorKey);
    }
    if (uuidPattern.test(saved || '')) visitorToken = saved;
  } catch (_) {
    // If persistent storage is unavailable, show the total without incrementing it.
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(config.url.replace(/\/$/, '') + '/rest/v1/rpc/gonzalo_zip_unique_visits', {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        Authorization: 'Bearer ' + config.anonKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ visitor_token: visitorToken }),
      signal: controller.signal
    });
    if (!response.ok) return;
    const total = await response.json();
    if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) return;
    const number = document.createElement('span');
    number.id = 'visit-count';
    number.style.font = 'inherit';
    number.style.color = '#35373c';
    number.textContent = new Intl.NumberFormat('es-AR').format(total);
    footer.appendChild(document.createTextNode(' '));
    footer.appendChild(number);
  } catch (_) {
    // The rest of the site remains usable if the counter is unavailable.
  } finally {
    clearTimeout(timeout);
  }
})();
