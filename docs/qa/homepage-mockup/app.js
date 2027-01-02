const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],img=n=>`../../../public/images/${n}.webp`,ic=n=>`<svg class="i"><use href="#${n}"/></svg>`;
const still=typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
const names=['Rui Santos','Tiago Rocha','Ana Silva','Inês Lopes','Diogo Alves','Maria Reis','José Luz','Eva Pinto','David Vila','André Lima'];
const ini=n=>n.split(' ').map(w=>w[0]).join(''),yes=i=>i!==1&&i!==9;

/* theme + header */
$('#theme').onclick=()=>{const d=document.documentElement;d.dataset.theme=d.dataset.theme==='dark'?'light':'dark'};
if(location.search.includes('dark'))document.documentElement.dataset.theme='dark';

/* hero roll call */
$('#seats').innerHTML=names.map((n,i)=>`<span class="${yes(i)?'in':''}">${ini(n)}</span>`).join('');
if(!still){const order=[4,0,2,3,5,6,7,8],s=$$('#seats span');s.forEach(e=>e.classList.remove('in'));$('#n').textContent=0;
  order.forEach((k,i)=>setTimeout(()=>{s[k].classList.add('in');$('#n').textContent=i+1},i<4?1100+i*600:3200+(i-4)*220))}

/* week */
const top_=`<div class="ph">${ic('sh')}<div><b>Amigos de Quinta</b><small>Equipa independente</small></div>${ic('be')}</div>`;
const tk=`<div class="tk"><u>QUI · 21:00</u><b>Jogo de quinta</b><span>Campo do Bairro</span></div>`;
const tabs=a=>`<div class="tabs">${['Plantel','Equipas','Local','Chat'].map(t=>`<span class="${t===a?'on':''}">${t}</span>`).join('')}</div>`;
const row=(n,s,c='')=>`<div><i class="av" style="font-style:normal">${ini(n)}</i>${n}<span class="${c}">${s}</span></div>`;
const pos=[[50,90],[22,70],[50,72],[78,70],[24,48],[50,50],[76,48],[30,24],[70,24],[50,14]];
const pitch=`<div class="pit"><svg viewBox="0 0 100 112" preserveAspectRatio="none"><path d="M4 4h92v104H4zM4 56h92M28 4v16h44V4M28 108V92h44v16"/><circle cx="50" cy="56" r="13"/></svg>${names.map((n,i)=>`<span class="${yes(i)?'':'q'}" style="--n:${i};left:${pos[i][0]}%;top:${pos[i][1]}%">${ini(n)}</span>`).join('')}</div>`;
const ph=b=>`<div class="phone">${top_}<div class="bd">${b}</div></div>`;
const screens=[
 ph(`<h4>Nova convocatória</h4><div class="seg"><span class="on">Jogo</span><span>Treino</span></div><div class="fd"><small>Nome</small>Jogo de quinta</div><div class="two"><div class="fd"><small>Dia</small>Quinta-feira</div><div class="fd"><small>Hora</small>21:00</div></div><div class="fd"><small>Local</small>Campo do Bairro</div><div class="two"><div class="fd"><small>Vagas</small>10</div><div class="fd"><small>Custo do campo</small>48 €</div></div><div class="fd"><small>Quem pode confirmar</small>Plantel e convidados com link</div><div class="pb">Convocar atletas</div>`),
 ph(`${tk}${tabs('Plantel')}<div><b>8/10 confirmados</b></div><div class="bar" style="--w:80%"><i></i></div><div class="cnt"><span class="on"><b>8</b>Confirmados</span><span><b>2</b>Sem resposta</span><span><b>0</b>Ausências</span></div><div class="rows">${[0,1,2,3,4,9].map(i=>row(names[i],yes(i)?ic('ok')+'Confirmado':ic('ck')+'Sem resposta',yes(i)?'ok':'')).join('')}</div>`),
 ph(`${tabs('Equipas')}<div class="seg"><span class="on">Campo</span><span>Lista</span></div>${pitch}<div class="fd"><small>Mural de avisos</small>Tragam camisola branca e escura.</div><div class="fd"><small>Chat do jogo · Ana Silva</small>Levo as bolas.</div>`),
 ph(`<h4>Cronómetro</h4><div class="clock"><b id="clk">32:14</b>2.ª parte</div><div class="score"><span>Brancos<b style="display:block">3</b></span>–<span>Escuros<b style="display:block">2</b></span></div><div class="rows">${row('Inês Lopes',"Golo · 12'")}${row('Rui Santos',"Golo · 20'")}${row('Eva Pinto',"Golo · 27'")}${row('David Vila',"Golo · 29'")}</div><div class="pb">Registar golo</div>`),
 ph(`<h4>Cobranças</h4><div class="sum"><small>Recebido de 48 €</small><br><b>36 €</b><div class="bar" style="--w:75%;margin-top:.6rem;background:#ffffff2b"><i style="background:#c6ff00"></i></div><small>6 € por atleta · 8 confirmados</small></div><b>Por validar</b><div class="rows">${row('Maria Reis','MB WAY · Rever comprovativo')}</div><b>Pendentes e pagos</b><div class="rows">${row('José Luz','Pendente')}${row('Rui Santos',ic('ok')+'Pago','ok')}${row('Ana Silva',ic('ok')+'Pago','ok')}${row('Inês Lopes',ic('ok')+'Pago','ok')}</div>`)];
const week=[
 ['Segunda','Convocas o plantel','Marcas o jogo com dia, hora, campo e custo. Partilhas a convocatória com o grupo onde já falam.','Quem vem de fora confirma pelo link, sem criar conta.','website/kick'],
 ['Terça','As respostas chegam','Vês quem confirmou, quem não pode e quem ainda não disse nada. A contagem está sempre certa, sem reler o chat.','Uma lista, em vez de quarenta mensagens.','website/field-mobile'],
 ['Quarta','Preparas o jogo','Olhas para os confirmados em campo, deixas avisos no mural e combinas o resto no chat do jogo.','O chat fica junto da convocatória.','website/stadium'],
 ['Quinta, 21h00','Jogam','O cronómetro conta o tempo e os golos ali mesmo, no telemóvel. No fim, guardas o resultado.','O cronómetro é grátis e funciona sem conta.','website/field'],
 ['Sexta','Acertas as contas','O custo do campo divide-se pelos confirmados. Os atletas pagam à equipa, enviam o comprovativo e tu validas.','MB WAY, transferência ou dinheiro.','website/bola']];
$('#days').innerHTML=`<div class="rail" aria-hidden="true"><b></b><svg><use href="#ball"/></svg></div>`+week.map((d,i)=>`<li><div class="inl" aria-hidden="true"><img src="${img(d[4])}" alt="">${screens[i].replace(' id="clk"','')}</div><p class="when">${d[0]}</p><h3>${d[1]}</h3><p>${d[2]}</p><p class="fact">${d[3]}</p></li>`).join('');
$('#stage').innerHTML=week.map((d,i)=>`<img class="bk" src="${img(d[4])}" alt="">`).join('')+screens.map(s=>`<div class="scr">${s}</div>`).join('');
let day=-1;const lis=$$('#days li'),rail=$('.rail'),faq=$('.faq');
function scroll(){
  $('.top').classList.toggle('on',scrollY>innerHeight*.6);
  const mid=innerHeight/2;let b=0;lis.forEach((l,i)=>{if(l.getBoundingClientRect().top<mid)b=i});
  if(b!==day){day=b;$$('.bk').forEach((e,i)=>e.classList.toggle('on',i===b));$$('.scr').forEach((e,i)=>e.classList.toggle('on',i===b))}
  const r=rail.getBoundingClientRect();rail.style.setProperty('--p',Math.min(1,Math.max(0,(mid-r.top)/(r.height||1))));
  const f=faq.getBoundingClientRect();faq.style.setProperty('--z',Math.min(1,Math.max(0,(innerHeight-f.top)/(innerHeight+f.height))));
}
addEventListener('scroll',()=>requestAnimationFrame(scroll),{passive:true});addEventListener('resize',scroll);scroll();
let sec=32*60+14;if(!still)setInterval(()=>{if(day===3){sec++;$('#clk').textContent=`${sec/60|0}:${String(sec%60).padStart(2,'0')}`}},1000);

/* four seats */
const seats=[
 ['Direção do clube','Dirijo o clube','Tens a época à frente: equipas, adversários e competições no mesmo calendário.',[['Vês','Nome, escalão e estado de cada equipa'],['Geres','Épocas, adversários e associação de equipas'],['Não abres','Plantéis e pagamentos sem permissão da equipa']],'website/huddle','50% 45%'],
 ['Treinador ou organizador','Preparo o jogo','Sabes com quem contas antes de chegares ao campo.',[['Vês','Confirmados, ausências e respostas em falta'],['Fazes','Convocas, avisas e registas o resultado'],['Partilhas','Tarefas com o staff, com as permissões que o dono da equipa define']],'website/jb-hero-capitao-homem-4x5','50% 30%'],
 ['Atleta','Só quero jogar','Abres a convocatória, dizes se vais e segues com o teu dia.',[['Vês','Hora, campo e quem já confirmou'],['Pagas','A tua parte, com comprovativo'],['Custa','Nada. Os atletas não compram um plano']],'tiago','50% 15%'],
 ['Convidado','Vou desenrascar a equipa','Faltava um e ligaram-te. O link chega para confirmares.',[['Recebes','O link da convocatória'],['Confirmas','Com o teu email, sem criar conta'],['Voltas','À resposta com um código, se mudares de ideias']],'website/jb-chegada','86% 50%']];
$('#panels').innerHTML=seats.map((s,i)=>`<article class="pan ${i===1?'on':''}" style="--o:${s[5]}"><img src="${img(s[4])}" alt=""><button aria-expanded="${i===1}"><span>${s[0]}</span></button><div class="in"><h3>${s[1]}</h3><p>${s[2]}</p><dl>${s[3].map(d=>`<dt>${d[0]}</dt><dd>${d[1]}</dd>`).join('')}</dl></div></article>`).join('');
$$('.pan button').forEach((b,i)=>b.onclick=()=>$$('.pan').forEach((p,j)=>{p.classList.toggle('on',i===j);p.querySelector('button').setAttribute('aria-expanded',i===j)}));

/* season map */
const T=[['Seniores',70,[[150,'Unidos da Serra','Taça Regional','12 set',1],[290,'Real do Vale','Liga de Inverno','10 out',1],[430,'Atlético da Ponte','Liga de Inverno','14 nov',1],[640,'Estrelas do Rio','Liga de Inverno','9 jan',0],[800,'Real do Vale','Liga de Inverno','20 fev',0],[1010,'Unidos da Serra','Taça Regional','17 abr',0]]],
 ['Sub-17',160,[[220,'Escola do Monte','Torneio de Outono','26 set',1],[360,'Juventude da Vila','Torneio de Outono','31 out',1],[690,'Escola do Monte','Liga Jovem','23 jan',0],[880,'Atlético da Ponte','Liga Jovem','13 mar',0]]],
 ['Feminina',250,[[340,'Leoas do Cais','Liga de Inverno','24 out',1],[500,'Bairro Novo','Liga de Inverno','28 nov',1],[740,'Leoas do Cais','Liga de Inverno','6 fev',0],[950,'Estrelas do Rio','Taça Regional','3 abr',0]]]];
const M=['Set','Out','Nov','Dez','Jan','Fev','Mar','Abr'];
$('#map').innerHTML=`<svg viewBox="0 0 1100 290" role="group" aria-label="Calendário da época por equipa">${M.map((m,i)=>`<text x="${135+i*122}" y="18">${m}</text><path d="M${128+i*122} 6V280" stroke="#ffffff14"/>`).join('')}${T.map((t,k)=>`<g class="gr" data-k="${k}"><path class="ln" d="M120 ${t[1]}H1090"/><text class="nm" x="0" y="${t[1]+7}">${t[0]}</text>${t[2].map((f,j)=>{const n=!f[4]&&(j===0||t[2][j-1][4]);return`<g class="fx" tabindex="0" role="button" aria-label="${t[0]} contra ${f[1]}, ${f[3]}" data-f="${k},${j}"><circle cx="${f[0]}" cy="${t[1]}" r="22" style="fill:transparent;stroke:none"/><circle class="${f[4]?'played':n?'next':''}" cx="${f[0]}" cy="${t[1]}" r="${n?12:9}"/></g>`}).join('')}</g>`).join('')}</svg>`;
function fix(k,j){const f=T[k][2][j];$$('.fx').forEach(e=>e.classList.toggle('sel',e.dataset.f===k+','+j));$('#detail').innerHTML=`<b>${T[k][0]} – ${f[1]}</b><span>${f[2]}</span><span>${f[3]}</span><span>${f[4]?'Realizado':'Agendado'}</span>`}
$$('.fx').forEach(e=>{const g=()=>fix(...e.dataset.f.split(',').map(Number));e.onclick=g;e.onfocus=g;e.onkeydown=v=>(v.key==='Enter'||v.key===' ')&&(v.preventDefault(),g())});fix(0,3);
$('#pick').innerHTML=['Todas',...T.map(t=>t[0])].map((t,i)=>`<button class="press" aria-pressed="${!i}">${t}</button>`).join('');
$$('#pick button').forEach((b,i)=>b.onclick=()=>{$$('#pick button').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('.gr').forEach((g,k)=>{g.classList.toggle('dim',i&&k!==i-1);g.classList.toggle('hl',k===i-1)});if(i)fix(i-1,T[i-1][2].findIndex(f=>!f[4]))});

/* secretary */
const R=[['Contem comigo!','9 de 10 confirmados','O Tiago vai. Só falta o André.','André, falta a tua resposta. Jogas connosco na quinta às 21h?'],['Talvez chegue tarde.','8 de 10 confirmados','O Tiago ainda não confirmou.','Tiago, podemos contar contigo na quinta? A que horas consegues chegar?'],['Não responde','8 de 10 confirmados','Faltam as respostas do Tiago e do André.','Tiago e André, conseguem vir ao jogo de quinta às 21h?']];
/* always-on signal: replies flow in from the left, the draft flows out to the right */
$('#sig').innerHTML=[-1,1].map(s=>[-2,-1,0,1,2].map(i=>`<path class="wv" data-s="${s}" data-i="${i}" opacity="${i?.35:1}" stroke-width="${i?1:1.6}"/>`).join('')).join('')+[0,1,2,3,4,5].map(()=>'<circle class="dot" r="3.2" fill="#fff" stroke="none"/>').join('')+`<circle class="halo" r="54" stroke-dasharray="1 6" stroke-width="2"/><g class="bl"><circle r="42" fill="#062522" stroke-width="2"/>${[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0-17V-31L-13-36M0-31 13-36" stroke-width="1.6"/>`).join('')}<path class="core" d="M0-17 16-5 10 14H-10L-16-5Z" fill="currentColor" stroke-width="2"/></g>`;
const sig=(()=>{
  const waves=$$('#sig .wv'),dots=$$('#sig .dot'),ball=$('#sig .bl'),halo=$('#sig .halo'),core=$('#sig .core');
  let t=0,last=0,energy=0,frame=0;
  // x runs -300..300; amplitude fades to zero at the ball so the strands plug into it
  const y=(x,i)=>{const d=(Math.abs(x)-46)/254,fade=Math.min(1,d*2.4);return fade*(1+energy*.45)*((24+i*5)*Math.sin(x*.034-t*2.1+i*.22)+7*Math.sin(x*.013-t*1.2+i*.5))+i*3*(1-fade)};
  const draw=()=>{
    waves.forEach(w=>{const s=+w.dataset.s,i=+w.dataset.i;let d='';for(let x=46;x<=302;x+=8)d+=(d?'L':'M')+s*x+' '+y(s*x,i).toFixed(1);w.setAttribute('d',d)});
    dots.forEach((c,k)=>{const p=(t*.17+k/dots.length)%1,x=-300+p*600,on=Math.abs(x)>46;c.setAttribute('cx',x);c.setAttribute('cy',on?y(x,0):0);c.setAttribute('opacity',on?Math.min(1,(300-Math.abs(x))/50):0)});
    ball.setAttribute('transform',`rotate(${(t*16)%360})`);halo.setAttribute('transform',`rotate(${(-t*9)%360}) scale(${1+.035*Math.sin(t*1.8)+energy*.08})`);
    halo.setAttribute('opacity',.6+.25*Math.sin(t*1.8));core.setAttribute('fill-opacity',.32+.18*Math.sin(t*1.8)+energy*.35)};
  const tick=now=>{const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;energy*=Math.exp(-dt*1.5);t+=dt*(1+energy*2.6);draw();frame=requestAnimationFrame(tick)};
  draw();
  // runs all the time it can be seen; no work is done while it is off screen
  if(!still)new IntersectionObserver(es=>{cancelAnimationFrame(frame);if(es.at(-1).isIntersecting){last=performance.now();frame=requestAnimationFrame(tick)}}).observe($('#sig'));
  return{kick:()=>{if(!still)energy=1}}})();
$('#ops').innerHTML=R.map(r=>`<button class="press">${r[0]}</button>`).join('');
function reply(i){$$('#ops button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));$('#tally').textContent=R[i][1];$('#read').textContent=R[i][2];$('#draft').textContent=R[i][3];$('#appr').textContent='Aprovar rascunho';sig.kick()}
$$('#ops button').forEach((b,i)=>b.onclick=()=>reply(i));reply(1);$('#appr').onclick=e=>e.target.textContent='Aprovado por ti';

/* plans: same numbers as src/constants/plans.ts */
const P=[['Grátis',3,25,10,0,0],['Básico',5,35,30,4.99,3.99],['Amador',10,50,100,9.99,7.99],['Profissional',25,100,300,24.99,19.99],['Campeão']];
let per='m';const eur=n=>n.toLocaleString('pt-PT',{minimumFractionDigits:n%1?2:0})+' €';
function plan(){const v=+$('#tr').value,p=P.find(x=>v<=x[1])||P[4],free=p===P[0],c=p===P[4];$('#tr').style.setProperty('--v',(v-1)/25*100+'%');
 $('#tr').setAttribute('aria-valuetext',v>25?'Mais de 25 equipas':`${v} equipas`);
 $('#tn').textContent=v>25?'25+':v;$('#tl').textContent=v===1?'equipa':'equipas';$('#pn').textContent=p[0];$('.per').style.visibility=free||c?'hidden':'';
 $('#pp').innerHTML=c?'Sob consulta':eur(per==='m'?p[4]:p[5])+(free?'':` <small>por mês${per==='a'?', no plano anual':''}</small>`);
 $('#ps').textContent=free?'Disponível. Podes começar sem clube.':c?'Uma proposta para a dimensão das tuas equipas.':'Em acesso antecipado. A inscrição não ativa o plano.';
 $('#pl').innerHTML=c?'<li>Equipas, atletas e eventos<b>À medida</b></li>':[['Equipas ativas',p[1]],['Atletas por equipa',p[2]],['Eventos por mês',p[3]]].map(l=>`<li>${l[0]}<b>${l[1]}</b></li>`).join('');
 $('#pc').textContent=free?'Criar equipa grátis':c?'Falar connosco':'Entrar na lista de espera'}
$('#tr').oninput=plan;$$('.per button').forEach(b=>b.onclick=()=>{per=b.dataset.p;$$('.per button').forEach(x=>x.setAttribute('aria-pressed',x===b));plan()});plan();

/* questions on the tunnel wall */
const Q=[['Quanto custa começar?','0 €','O plano Grátis dá para 3 equipas, 25 atletas por equipa e 10 eventos por mês.','Ver planos'],
['Preciso de ter um clube?','Não.','Crias uma equipa independente e fazes logo a primeira convocatória. O clube só faz sentido quando houver épocas e adversários para gerir.'],
['Os atletas têm de pagar?','Não.','Os atletas usam a aplicação sem comprar um plano. Um convidado confirma pelo link, sem criar conta.'],
['Posso juntar a equipa a um clube mais tarde?','Sim.','Se fores dono da equipa, crias um clube com ela ou associas a um que administras. O histórico vai contigo.'],
['O clube vê as contas da minha equipa?','Só se deixares.','O dono do clube vê o nome, o escalão e o estado. O plantel e os pagamentos dependem das permissões da tua equipa.'],
['A IA fala com os atletas por mim?','Não.','O Secretário escreve rascunhos e tu revês cada mensagem antes do envio. Está em desenvolvimento.'],
['Já posso comprar um plano pago?','Ainda não.','Os planos pagos estão em acesso antecipado. Na lista de espera guardamos o plano que escolheste, sem o ativar.']];
$('#qs').innerHTML=Q.map((q,i)=>`<li><button aria-expanded="${!i}" aria-controls="a${i}">${q[0]}</button><div class="ans ${i?'':'on'}" id="a${i}"><strong style="${q[1].length>9?'font-size:clamp(3.6rem,6.6vw,6rem)':''}">${q[1]}</strong><p>${q[2]}</p></div></li>`).join('');
$$('#qs button').forEach((b,i)=>b.onclick=()=>{$$('#qs button').forEach((x,j)=>x.setAttribute('aria-expanded',i===j));$$('.ans').forEach((a,j)=>a.classList.toggle('on',i===j))});

const menu=o=>{$('.top').classList.toggle('open',o);$('#menu').setAttribute('aria-expanded',o)};$('#menu').onclick=()=>menu(!$('.top').classList.contains('open'));$$('#nav a').forEach(a=>a.addEventListener('click',()=>menu(false)));addEventListener('keydown',e=>e.key==='Escape'&&menu(false));

/* closing ticket: one illustration per kind of team; rotates until the visitor picks one */
(()=>{const box=$('.end-t'),bs=$$('.imgpick button'),im=$$('.ticket .r img');let k=0,seen=false,hold=false,picked=false;
  const show=n=>{k=n;bs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));im.forEach((m,i)=>{m.classList.toggle('on',i===n);i===n?m.removeAttribute('aria-hidden'):m.setAttribute('aria-hidden','true')})};
  bs.forEach((b,i)=>b.addEventListener('click',()=>{picked=true;show(i)}));
  if(still)return;
  new IntersectionObserver(es=>{seen=es.at(-1).isIntersecting},{threshold:.35}).observe(box);
  const wrap=$('.end-t .wrap');
  ['mouseenter','focusin'].forEach(e=>wrap.addEventListener(e,()=>{hold=true}));['mouseleave','focusout'].forEach(e=>wrap.addEventListener(e,()=>{hold=false}));
  setInterval(()=>{if(seen&&!hold&&!picked)show((k+1)%im.length)},4500)})();

/* roadmap: tactics board, the ball goes to the feature being explained */
(()=>{const pitch=$('#pitch'),ps=$$('.pc'),ball=$('#pball'),say=$('#say'),order=[1,3,4,5,2,0];let k=0,seen=false,hold=false,picked=false;
  const at=p=>[p.offsetLeft,p.offsetTop];
  const lay=()=>{const o=order.map(i=>at(ps[i]));$('#passes').innerHTML=`<path d="M${o.map(q=>q.join(' ')).join('L')}Z"/>`;put()};
  const put=()=>{const [x,y]=at(ps[order[k]]);ball.style.transform=`translate(${x+30}px,${y+22}px)`};
  const show=n=>{k=n;const p=ps[order[n]];ps.forEach(q=>q.setAttribute('aria-pressed',String(q===p)));say.innerHTML=`<b>${p.innerText.trim()}.</b> ${p.dataset.t}`;put()};
  ps.forEach((p,i)=>p.addEventListener('click',()=>{picked=true;say.setAttribute('aria-live','polite');show(order.indexOf(i))}));
  new ResizeObserver(lay).observe(pitch);lay();
  if(still)return;say.setAttribute('aria-live','off');
  new IntersectionObserver(es=>{seen=es.at(-1).isIntersecting},{threshold:.4}).observe(pitch);
  const f=$('.field');['mouseenter','focusin'].forEach(e=>f.addEventListener(e,()=>{hold=true}));['mouseleave','focusout'].forEach(e=>f.addEventListener(e,()=>{hold=false}));
  setInterval(()=>{if(seen&&!hold&&!picked)show((k+1)%order.length)},4200)})();

/* footer language menu; in the mockup only the footer is translated */
(()=>{const b=$('#lang'),m=$('#langs'),os=$$('#langs button'),f=$('.foot');
  const slots=[$('.fb p'),...$$('.foot nav h3'),...$$('.foot nav li :is(a,button)')];
  const TX={pt:slots.map(e=>e.textContent),
    en:['From a game with friends to the club season.','Product','Club and AI','Help','Legal','How it works','Plans','Roadmap','Free timer','For clubs','AI Secretary','Waiting list','Questions','Contact','Privacy','Terms and Conditions','Legal Notice','Manage cookies'],
    es:['Del partido entre amigos a la temporada del club.','Producto','Club e IA','Ayuda','Legal','Cómo funciona','Planes','Roadmap','Cronómetro gratis','Para clubes','Secretario IA','Lista de espera','Dudas','Contacto','Privacidad','Términos y condiciones','Aviso legal','Gestionar cookies'],
    fr:['Du match entre amis à la saison du club.','Produit','Club et IA','Aide','Mentions','Comment ça marche','Offres','Roadmap','Chronomètre gratuit','Pour les clubs','Secrétaire IA','Liste d’attente','Questions','Contact','Confidentialité','Conditions générales','Mentions légales','Gérer les cookies']};
  const open=(o,back)=>{m.hidden=!o;b.setAttribute('aria-expanded',String(o));if(o)os.find(x=>x.getAttribute('aria-checked')==='true')?.focus({preventScroll:true});else if(back)b.focus({preventScroll:true})};
  b.onclick=()=>open(m.hidden);
  os.forEach((o,i)=>{o.tabIndex=-1;o.onclick=()=>{os.forEach(x=>x.setAttribute('aria-checked',String(x===o)));b.querySelector('b').textContent=o.textContent;f.lang=o.dataset.l;slots.forEach((e,k)=>{e.textContent=TX[o.dataset.l][k]});open(false,true)}});
  m.onkeydown=e=>{const i=os.indexOf(document.activeElement),to={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:os.length-1}[e.key];if(to!==undefined){e.preventDefault();os[(to+os.length)%os.length].focus()}else if(e.key==='Escape')open(false,true);else if(e.key==='Tab')open(false)};
  document.addEventListener('pointerdown',e=>{if(!m.hidden&&!e.target.closest('.lang'))open(false)})})();
