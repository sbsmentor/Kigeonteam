/* 멘토키우기 — 5팀 전용 방치형 RPG (도트 그래픽)
   IDLE.mount(el,{me,name,team:[{id,name}],R,toast}) / IDLE.stop()
   저장: localStorage 'kg_idle_<팀원>' + Firebase team5/idle/<팀원> (팀 순위) */
(function(){
'use strict';
const W=200,H=112,GY=92;               // 도트 화면 크기 · 땅 높이
const OUT='#1b1530';
const SAVE_V=1, KILLS=6, BOSS_T=30, OFF_MAX=12*3600;
const RANKS=['신입멘토','경력멘토','선임','책임','수석','팀장','부장','원장'];
const rankName=r=>r<RANKS.length?RANKS[r]:'원장 ★'+(r-RANKS.length+1);
const FOES=[['전화안받음','#6cc04a'],['생각해볼게요','#4aa3e0'],['가격부담','#e0b84a'],['부모님반대','#e06a4a'],['타학원비교','#a46ce0'],['노쇼','#4ad0c0'],['국비만찾음','#e04a9a'],['시간안맞음','#9ab04a'],['다음에올게요','#e0884a'],['읽씹','#7a8ae0']];
const BOSSES=['마감의 드래곤','환불 드래곤','노쇼 드래곤','비교견적 드래곤','월말 드래곤'];
const CH=[ // 배경 색 세트 (10스테이지마다 바뀜)
  {nm:'강남역 밤',sky:['#0d1030','#24205a','#4a2f6e'],far:'#1c1d3d',near:'#262a52',win:'#ffd76a',gnd:'#3a3550',gnd2:'#2c2840'},
  {nm:'신논현 노을',sky:['#2a1a3a','#8a3a5a','#f08a5a'],far:'#3a2448',near:'#4a2a4a',win:'#ffe08a',gnd:'#5a3a3a',gnd2:'#462c30'},
  {nm:'테헤란로 새벽',sky:['#0e2238','#2a5a7a','#8ac0d0'],far:'#1c3a52',near:'#24465e',win:'#d0f0ff',gnd:'#3a4a58',gnd2:'#2c3a46'},
  {nm:'비 오는 강남',sky:['#111a22','#22323e','#3a4e5a'],far:'#1a262e',near:'#22323a',win:'#9ad0ff',gnd:'#2a363e',gnd2:'#1e2a30'},
  {nm:'마감 전날',sky:['#1a0808','#4a1010','#8a2a1a'],far:'#2a0e0e',near:'#3a1414',win:'#ff9a4a',gnd:'#3a1a1a',gnd2:'#2a1010'}
];
const SUITS=[['#25406e','#1a1a22','#f2f2f2','#d83a3a'],['#7a2f4a','#3a2418','#fff2f2','#f0c040'],['#2f6a4a','#2a1a12','#f2fff2','#3a7ad8'],['#5a4a8a','#101018','#f2f2ff','#e07a2a']];
const U={
  atk:{nm:'화술',ds:'공격력',ic:'⚔️',base:8,gr:1.1},
  hp:{nm:'멘탈',ds:'체력',ic:'❤️',base:8,gr:1.1},
  crit:{nm:'기세',ds:'치명타 확률',ic:'🔥',base:40,gr:1.22,max:55},
  cd:{nm:'한방',ds:'치명타 피해',ic:'💥',base:60,gr:1.16},
  spd:{nm:'순발력',ds:'공격 속도',ic:'⚡',base:80,gr:1.25,max:50},
  gold:{nm:'클로징',ds:'매출 획득',ic:'💰',base:120,gr:1.2}
};
const SK=[
  {id:'burst',nm:'기세 폭발',st:5,cd:8,ds:'앞 고객에게 공격력 6배'},
  {id:'call',nm:'콜 폭탄',st:15,cd:14,ds:'무작위 고객에게 2배 × 6연타'},
  {id:'close',nm:'등록 확정',st:30,cd:28,ds:'일반 고객 즉시 처치 · 보스에게 25배'},
  {id:'rush',nm:'마감 러시',st:50,cd:40,ds:'8초 동안 공격 속도 2배'}
];
const P2=Math.pow, fl=Math.floor;
// 장비 (뽑기) — 등급: 0일반 1희귀 2영웅 3전설 4신화
const RAR=[['일반','#9aa4b8',60],['희귀','#3ccf7a',28],['영웅','#a96bff',9],['전설','#ffa52e',2.6],['신화','#ff3d6a',.4]];
const SLOT={wp:['무기','공격력','⚔️'],su:['정장','체력','👔'],ac:['장신구','매출 획득','💍']};
const ITEMS={wp:['모나미 볼펜','3색 볼펜','만년필','황금 만년필','드래곤 깃펜'],su:['기본 정장','다림질 셔츠','맞춤 정장','명품 정장','전설의 정장'],ac:['무선 헤드셋','스마트워치','행운의 명함','황금 명함','계약의 반지']};
const PEN=['#3a7ad8','#2fb36b','#a35cff','#ff9a2a','#ff3a5a'];
const itemBonus=(r,lv)=>lv>0?[.1,.25,.6,1.5,4][r]*(1+.5*(lv-1)):0;
const GACHA1=100, GACHA11=1000;
const QUESTS=[['login','출근 도장 찍기',1,100],['kill','고객 200명 응대',200,80],['boss','보스 2회 처치',2,100],['up','성장 강화 30회',30,60],['skill','스킬 20회 사용',20,60],['comp','동료 레벨업 5회',5,60],['gacha','뽑기 1회',1,50]];
const QALL=200;
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };
const val={
  atk:L=>(4+3*L)*P2(3,fl(L/25)), hp:L=>(60+15*L)*P2(2,fl(L/25)), crit:L=>Math.min(.6,.05+.01*L),
  cd:L=>1.5+.1*L, spd:L=>1+.04*L, gold:L=>1+.1*L
};
const cost=(k,L)=>Math.ceil(U[k].base*P2(U[k].gr,L));
const compCost=(i,L)=>Math.ceil(25*P2(12,i)*P2(1.12,L));
const compDps=(i,L)=>L>0?6*P2(6,i)*L*P2(3,fl(L/25)):0;
const mHp=n=>14*P2(1.13,n-1), mDmg=n=>4*P2(1.115,n-1), mGold=n=>1.5*P2(1.135,n-1);
const isBoss=n=>n%10===0;
// 금액은 만원 단위: 1e4만=1억, 1e8만=1조, 1e12만=1경, 1e16만=1해
function money(n){ n=Math.max(0,n); if(n<1e4) return Math.floor(n).toLocaleString()+'만';
  const T=[[1e20,'자'],[1e16,'해'],[1e12,'경'],[1e8,'조'],[1e4,'억']];
  for(const [d,s] of T) if(n>=d) return (n/d>=1e4?(n/d).toExponential(2):(n/d).toFixed(n/d<10?2:1))+s; }
function num(n){ if(n<1e4) return Math.round(n).toLocaleString(); const T=[[1e16,'경'],[1e12,'조'],[1e8,'억'],[1e4,'만']]; for(const [d,s] of T) if(n>=d) return (n/d>=1e4?(n/d).toExponential(1):(n/d).toFixed(1))+s; }

let G=null;   // 실행 중인 게임
function newSave(){ return {v:SAVE_V,ts:Date.now(),stage:1,maxStage:1,best:1,gold:0,total:0,kills:0,lv:{atk:0,hp:0,crit:0,cd:0,spd:0,gold:0},comp:{},rank:0,pts:0,farm:false,gem:300,items:{},bossClr:{},day:{d:'',c:{},got:{}}}; }
function fix(S){ S.gem=S.gem||0; S.items=S.items||{}; S.bossClr=S.bossClr||{}; S.day=S.day||{d:'',c:{},got:{}}; if(S.day.d!==today()) S.day={d:today(),c:{login:1},got:{}}; return S; }
const qAdd=(S,k,n)=>{ fix(S); S.day.c[k]=(S.day.c[k]||0)+(n||1); };
const qReady=S=>QUESTS.some(q=>(S.day.c[q[0]]||0)>=q[2]&&!S.day.got[q[0]])||(QUESTS.every(q=>S.day.got[q[0]])&&!S.day.got.all);

function mount(el,ctx){
  stop();
  el.innerHTML=`<div class="id-wrap">
   <div class="id-hud"><div><small>직급</small><b id="idRank"></b></div><div><small>스테이지</small><b id="idStage"></b></div><div class="g"><small>매출</small><b id="idGold"></b></div><div class="d"><small>기세석</small><b id="idGem"></b></div></div>
   <div class="id-cv"><canvas id="idCv"></canvas><button id="idBoss" class="id-boss" hidden>보스 도전</button></div>
   <div class="id-tabs"><button data-t="up" class="on">성장</button><button data-t="comp">동료</button><button data-t="eq">뽑기</button><button data-t="qs">퀘스트<i id="idQd"></i></button><button data-t="pro">승진</button><button data-t="rk">순위</button></div>
   <div class="id-mul" id="idMul"><button data-m="1" class="on">×1</button><button data-m="10">×10</button><button data-m="max">MAX</button></div>
   <div class="id-list" id="idList"></div>
   <div class="id-pop" id="idPop" hidden></div></div>`;
  const key='kg_idle_'+ctx.me;
  let S=null; try{ S=JSON.parse(localStorage.getItem(key)||'null'); }catch(e){}
  if(!S||S.v!==SAVE_V) S=newSave(); fix(S);
  const g=G={el,ctx,key,S,tab:'up',mul:'1',cv:el.querySelector('#idCv'),raf:0,last:0,dirty:true,
    hero:null,mons:[],fx:[],txt:[],proj:[],spawned:0,killed:0,bossT:0,scroll:0,walk:0,dead:0,rush:0,skT:{},compT:{},shake:0,lastSave:Date.now(),lastCloud:0,team:ctx.team||[]};
  g.others=g.team.filter(m=>m.id!==ctx.me);
  g.suit=id=>SUITS[Math.max(0,g.team.findIndex(m=>m.id===id))%SUITS.length];
  // 서버 저장본이 더 앞서 있으면 그걸로 (다른 기기에서 키운 것)
  if(ctx.R){ ctx.R('idle/'+ctx.me).once('value').then(sn=>{ const c=sn.val(); if(G!==g||!c||!c.save) return; try{ const cs=JSON.parse(c.save); if(cs.v===SAVE_V&&score(cs)>score(g.S)){ g.S=fix(cs); startStage(g); g.dirty=true; } }catch(e){} }).catch(()=>{}); }
  // 자리 비운 사이 매출
  const away=Math.min(OFF_MAX,(Date.now()-(S.ts||Date.now()))/1000);
  startStage(g);
  if(away>60) offline(g,away);
  el.querySelector('.id-tabs').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; g.tab=b.dataset.t; [...b.parentNode.children].forEach(x=>x.classList.toggle('on',x===b)); el.querySelector('#idMul').style.display=(g.tab==='up'||g.tab==='comp')?'':'none'; el.querySelector('#idList').scrollTop=0; g.dirty=true; if(g.tab==='rk') loadRank(g); };
  el.querySelector('#idMul').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; g.mul=b.dataset.m; [...b.parentNode.children].forEach(x=>x.classList.toggle('on',x===b)); g.dirty=true; };
  el.querySelector('#idList').onclick=e=>{ const b=e.target.closest('button[data-a]'); if(!b||b.disabled) return; act(g,b.dataset.a,b.dataset.k); };
  el.querySelector('#idBoss').onclick=()=>{ g.S.farm=false; g.S.stage=Math.min(g.S.stage+1,g.S.maxStage); startStage(g); };
  g.onVis=()=>{ if(document.hidden){ save(g,true); } else { const a=(Date.now()-g.S.ts)/1000; if(a>30) offline(g,Math.min(OFF_MAX,a)); g.last=0; } };
  document.addEventListener('visibilitychange',g.onVis);
  g.onUnload=()=>save(g,true); window.addEventListener('pagehide',g.onUnload);
  fit(g); g.onRs=()=>fit(g); window.addEventListener('resize',g.onRs);
  const loop=t=>{ if(G!==g) return; if(!g.cv.isConnected){ stop(); return; }
    const dt=g.last?Math.min(.1,(t-g.last)/1000):0; g.last=t;
    step(g,dt); draw(g,t/1000); if(g.dirty) ui(g); hud(g);
    if(Date.now()-g.lastSave>5000) save(g,Date.now()-g.lastCloud>30000);
    g.raf=requestAnimationFrame(loop); };
  g.raf=requestAnimationFrame(loop);
}
function stop(){ if(!G) return; const g=G; save(g,true); G=null; cancelAnimationFrame(g.raf); document.removeEventListener('visibilitychange',g.onVis); window.removeEventListener('pagehide',g.onUnload); window.removeEventListener('resize',g.onRs); }
const score=s=>(s.rank||0)*1e6+(s.pts||0)*1e3+(s.maxStage||0)+Math.log10(1+(s.total||0))/100;
function save(g,cloud){ const S=g.S; S.ts=Date.now(); g.lastSave=Date.now();
  try{ localStorage.setItem(g.key,JSON.stringify(S)); }catch(e){}
  if(cloud&&g.ctx.R){ g.lastCloud=Date.now(); try{ g.ctx.R('idle/'+g.ctx.me).set({name:g.ctx.name||'',stage:S.stage,best:S.best,rank:S.rank,pts:S.pts,total:Math.round(S.total),kills:S.kills,ts:S.ts,save:JSON.stringify(S)}).catch(()=>{}); }catch(e){} } }
function fit(g){ const w=g.cv.parentNode.clientWidth||360, d=Math.min(3,window.devicePixelRatio||1); g.cv.width=Math.round(w*d); g.cv.height=Math.round(w*d*H/W); g.sc=g.cv.width/W; g.cx=g.cv.getContext('2d'); }

/* ---------- 능력치 ---------- */
const rankMul=S=>1+.25*(S.pts||0);
function eqBest(S,sl){ let b=null; ITEMS[sl].forEach((n,r)=>{ const lv=(S.items||{})[sl+r]||0; if(lv&&(!b||itemBonus(r,lv)>itemBonus(b.r,b.lv))) b={r,lv,n}; }); return b; }
const eqB=(S,sl)=>{ const b=eqBest(S,sl); return b?itemBonus(b.r,b.lv):0; };
function stats(g){ const S=g.S, L=S.lv, rm=rankMul(S);
  return {atk:val.atk(L.atk)*rm*(1+eqB(S,'wp')), hp:val.hp(L.hp)*rm*(1+eqB(S,'su')), crit:val.crit(L.crit), cd:val.cd(L.cd), spd:val.spd(L.spd)*(g.rush>0?2:1), gold:val.gold(L.gold)*rm*(1+eqB(S,'ac'))}; }
function compDpsAll(g){ return g.others.reduce((a,m,i)=>a+compDps(i,g.S.comp[m.id]||0)*rankMul(g.S),0); }
function dps(g){ const s=stats(g); return s.atk*s.spd*(1+s.crit*(s.cd-1))+compDpsAll(g); }

/* ---------- 스테이지 ---------- */
function startStage(g){ const S=g.S; g.mons=[]; g.proj=[]; g.spawned=0; g.killed=0; g.bossT=isBoss(S.stage)?BOSS_T:0; g.hero={x:48,hp:stats(g).hp,atkT:0,anim:0,hit:0}; g.dead=0; g.dirty=true; }
function spawn(g){ const n=g.S.stage, boss=isBoss(n);
  if(boss){ if(g.spawned) return; g.spawned=1; g.mons.push({x:W+30,boss:true,hp:mHp(n)*12,max:mHp(n)*12,dmg:mDmg(n)*2,gold:mGold(n)*10,nm:BOSSES[fl(n/10-1)%BOSSES.length],c:'#c0384a',t:0,atkT:0,hit:0,w:44}); return; }
  if(g.spawned>=KILLS||g.mons.length>=3) return;
  const lastX=g.mons.length?Math.max(...g.mons.map(m=>m.x)):0; if(lastX>W-6) return;
  const f=FOES[(n*7+g.spawned*3)%FOES.length], kind=fl((n-1)/10)%3;
  g.spawned++; g.mons.push({x:Math.max(W+8,lastX+26),boss:false,hp:mHp(n),max:mHp(n),dmg:mDmg(n),gold:mGold(n),nm:f[0],c:f[1],kind,t:Math.random()*6,atkT:.6,hit:0,w:16}); }
function step(g,dt){ const S=g.S, h=g.hero, st=stats(g);
  if(g.rush>0) g.rush-=dt; if(g.shake>0) g.shake-=dt;
  g.fx=g.fx.filter(f=>(f.t+=dt)<f.d); g.txt=g.txt.filter(f=>(f.t+=dt)<f.d);
  if(g.dead>0){ g.dead-=dt; if(g.dead<=0){ if(isBoss(S.stage)||S.stage>1){ S.stage=Math.max(1,S.stage-1); } S.farm=true; startStage(g); } return; }
  h.hp=Math.min(st.hp,h.hp+st.hp*.01*dt);   // 멘탈 회복
  spawn(g);
  const front=g.mons.filter(m=>m.hp>0).sort((a,b)=>a.x-b.x)[0];
  const reach=front&&front.x-front.w/2<=h.x+16;
  // 걷기 (앞에 고객이 없으면 화면이 흘러감)
  if(!reach){ const v=34*dt; g.scroll+=v; g.walk+=dt; g.mons.forEach(m=>m.x-=v); }
  let prev=null; g.mons.slice().sort((a,b)=>a.x-b.x).forEach(m=>{ m.t+=dt; if(m.hit>0) m.hit-=dt; if(m.hp<=0) return;
    const stopX=prev?Math.max(h.x+12+m.w/2,prev.x+prev.w/2+m.w/2-2):h.x+12+m.w/2; prev=m; if(m.x>stopX){ m.x=Math.max(stopX,m.x-(m.boss?10:16)*dt); }
    else if(m===front){ m.atkT-=dt; if(m.atkT<=0){ m.atkT=m.boss?1.0:1.3; h.hp-=m.dmg; h.hit=.15; g.txt.push({x:h.x,y:GY-26,s:'-'+num(m.dmg),c:'#ff6a6a',t:0,d:.8,sz:7}); if(m.boss) g.shake=.15; } } });
  if(h.hit>0) h.hit-=dt; h.anim+=dt;
  if(h.hp<=0){ g.dead=1.6; g.txt.push({x:h.x+10,y:GY-40,s:'멘탈 붕괴…',c:'#ffb0b0',t:0,d:1.6,sz:9}); return; }
  // 영웅 공격
  h.atkT-=dt; if(reach&&h.atkT<=0){ h.atkT=1/st.spd; h.swing=.18; const cr=Math.random()<st.crit; hitM(g,front,st.atk*(cr?st.cd:1),cr); g.fx.push({k:'slash',x:front.x-front.w/2,y:GY-12-(front.boss?10:0),t:0,d:.18,cr}); }
  if(h.swing>0) h.swing-=dt;
  // 동료
  g.others.forEach((m,i)=>{ const L=S.comp[m.id]||0; if(!L) return; g.compT[m.id]=(g.compT[m.id]||Math.random())-dt;
    if(g.compT[m.id]<=0&&front&&front.x<W){ g.compT[m.id]=1.5; g.proj.push({x:compX(i),y:GY-16,tx:front,t:0,d:.45,dmg:compDps(i,L)*rankMul(S)*1.5,from:i}); } });
  g.proj=g.proj.filter(p=>{ p.t+=dt; if(p.t>=p.d){ const m=p.tx.hp>0?p.tx:g.mons.find(x=>x.hp>0); if(m) hitM(g,m,p.dmg,false,true); return false; } return true; });
  // 스킬
  SK.forEach(s=>{ if(S.maxStage<s.st) return; g.skT[s.id]=(g.skT[s.id]??2)-dt; if(g.skT[s.id]>0||!reach) return; g.skT[s.id]=s.cd; useSkill(g,s,front,st); });
  // 처치
  g.mons=g.mons.filter(m=>{ if(m.hp>0) return true; if(m.deadT==null){ m.deadT=0; } m.deadT+=dt; return m.deadT<.35; });
  if(g.bossT>0){ g.bossT-=dt; if(g.bossT<=0&&g.mons.some(m=>m.boss&&m.hp>0)){ g.txt.push({x:W/2,y:50,s:'시간 초과! 다시 준비',c:'#ffb0b0',t:0,d:1.8,sz:10}); S.stage=Math.max(1,S.stage-1); S.farm=true; startStage(g); return; } }
  if(isBoss(S.stage)?g.spawned&&!g.mons.some(m=>m.hp>0)&&g.killed>=1:g.killed>=KILLS) next(g);
}
function compX(i){ return 31-i*15; }
function hitM(g,m,d,cr,small){ if(!m||m.hp<=0) return; m.hp-=d; m.hit=.1;
  g.txt.push({x:m.x+(Math.random()*8-4),y:GY-(m.boss?44:24),s:num(d),c:cr?'#ffb02e':small?'#9ad8ff':'#fff',t:0,d:.7,sz:cr?10:small?6:7,cr});
  if(m.hp<=0) kill(g,m); }
function kill(g,m){ const S=g.S, gd=m.gold*stats(g).gold; S.gold+=gd; S.total+=gd; S.kills++; g.killed++; g.dirty=true; qAdd(S,'kill');
  if(m.boss){ qAdd(S,'boss'); const first=!S.bossClr[S.stage]; S.bossClr[S.stage]=1; const gm=first?50:5; S.gem+=gm; g.txt.push({x:m.x,y:GY-64,s:'💎 +'+gm,c:'#7ae0ff',t:0,d:1.4,sz:8}); }
  g.txt.push({x:m.x,y:GY-(m.boss?54:32),s:'+'+money(gd),c:'#ffd84a',t:0,d:1,sz:7});
  for(let i=0;i<(m.boss?14:5);i++) g.fx.push({k:'coin',x:m.x,y:GY-8,vx:(Math.random()*2-1)*30,vy:-40-Math.random()*40,t:0,d:.7});
  g.fx.push({k:'poof',x:m.x,y:GY-8,t:0,d:.35,big:m.boss}); }
function next(g){ const S=g.S; if(!S.farm) S.stage++;   // 반복(파밍) 중엔 같은 스테이지
  if(S.stage>S.maxStage){ S.maxStage=S.stage; }
  S.best=Math.max(S.best||1,S.maxStage);
  if(isBoss(S.stage)&&!S.farm) g.txt.push({x:W/2,y:44,s:'BOSS STAGE',c:'#ff5a6a',t:0,d:1.6,sz:12});
  startStage(g); }
function useSkill(g,s,front,st){ qAdd(g.S,'skill'); g.cut={nm:s.nm,id:s.id,t:0}; const nmTxt=(c)=>g.txt.push({x:g.hero.x+8,y:GY-56,s:s.nm+'!',c,t:0,d:1,sz:9});
  if(s.id==='burst'){ nmTxt('#ffb02e'); g.fx.push({k:'burst',x:front.x,y:GY-14,t:0,d:.55},{k:'ring',x:front.x,y:GY-14,t:0,d:.5,c:'255,170,60'},{k:'flash',t:0,d:.2,c:'255,200,120'}); for(let i=0;i<14;i++) g.fx.push({k:'spark',x:front.x,y:GY-14,vx:Math.cos(i/14*6.28)*70,vy:Math.sin(i/14*6.28)*50,t:0,d:.5,c:'#ffb02e'}); g.shake=.2; hitM(g,front,st.atk*6,true); }
  if(s.id==='call'){ nmTxt('#9ad8ff'); g.fx.push({k:'ring',x:g.hero.x,y:GY-22,t:0,d:.4,c:'120,210,255'}); for(let i=0;i<6;i++) g.proj.push({x:g.hero.x,y:GY-20,tx:g.mons.filter(m=>m.hp>0)[i%Math.max(1,g.mons.filter(m=>m.hp>0).length)]||front,t:-i*.08,d:.35,dmg:st.atk*2,from:-1}); }
  if(s.id==='close'){ nmTxt('#7dffb0'); g.fx.push({k:'stamp',x:front.x,y:GY-20,t:0,d:.8},{k:'ring',x:front.x,y:GY-16,t:0,d:.45,c:'255,60,100'},{k:'flash',t:0,d:.15,c:'255,255,255'}); g.shake=.25; if(front.boss) hitM(g,front,st.atk*25,true); else hitM(g,front,front.hp+1,true); }
  if(s.id==='rush'){ nmTxt('#ff7ad0'); g.rush=8; g.fx.push({k:'ring',x:g.hero.x,y:GY-20,t:0,d:.5,c:'255,120,210'}); } }
function offline(g,sec){ const S=g.S, n=S.stage, kps=Math.min(.8,dps(g)/(mHp(n)*(isBoss(n)?12:1)))*.6, gd=mGold(n)*stats(g).gold*kps*sec;
  S.ts=Date.now(); if(gd<1) return; S.gold+=gd; S.total+=gd; S.kills+=fl(kps*sec);
  const h=fl(sec/3600), m=fl(sec%3600/60);
  pop(g,`<h3>자리 비운 사이</h3><p>${h?h+'시간 ':''}${m}분 동안 팀이 대신 영업했어요</p><div class="big">+${money(gd)}</div><p class="s">고객 ${fl(kps*sec).toLocaleString()}명 응대 · 최대 12시간까지 쌓여요</p><button class="id-btn" data-close>받기</button>`); }
function pop(g,html,cls){ const p=g.el.querySelector('#idPop'); p.innerHTML=`<div class="box ${cls||''}">${html}</div>`; p.hidden=false; p.onclick=e=>{ if(e.target.closest('[data-close]')||e.target===p){ p.hidden=true; } }; }

/* ---------- 구매 · 승진 ---------- */
function buyCount(base,lv,max,mul,gold,costF){ let n=0,c=0; const lim=mul==='max'?1e4:+mul;
  while(n<lim&&lv+n<(max??Infinity)){ const k=costF(lv+n); if(c+k>gold) break; c+=k; n++; }
  if(mul!=='max'&&n<lim){ // 모자라도 ×10의 총액을 보여 주기
    let c2=0; for(let i=0;i<lim&&lv+i<(max??Infinity);i++) c2+=costF(lv+i); return {n:0,c:c2,ok:false,want:Math.min(lim,(max??Infinity)-lv)}; }
  return {n,c,ok:n>0,want:n}; }
function act(g,a,k){ const S=g.S;
  if(a==='up'){ const u=U[k], r=buyCount(u.base,S.lv[k],u.max,g.mul,S.gold,L=>cost(k,L)); if(!r.ok) return; S.gold-=r.c; S.lv[k]+=r.n; qAdd(S,'up',r.n); if(k==='hp') g.hero.hp+=val.hp(S.lv[k])*rankMul(S)-val.hp(S.lv[k]-r.n)*rankMul(S); }
  if(a==='comp'){ const i=g.others.findIndex(m=>m.id===k), L=S.comp[k]||0, r=buyCount(0,L,null,g.mul,S.gold,l=>compCost(i,l)); if(!r.ok) return; S.gold-=r.c; S.comp[k]=L+r.n; qAdd(S,'comp',r.n); }
  if(a==='pro'){ const p=proPts(S); if(p<1) return; if(!confirm(`${rankName(S.rank+1)}(으)로 승진할까요?\n스테이지·매출·성장·동료 레벨이 처음으로 돌아가고, 승진 포인트 ${p}점(모든 능력 +${p*25}%)을 받습니다.`)) return;
    const keep={rank:S.rank+1,pts:(S.pts||0)+p,best:S.best,total:S.total,kills:S.kills,gem:S.gem+p*100,items:S.items,bossClr:{},day:S.day}; Object.assign(S,newSave(),keep); startStage(g);
    g.txt.push({x:W/2,y:50,s:rankName(S.rank)+' 승진!',c:'#ffd84a',t:0,d:2.4,sz:13}); save(g,true); }
  if(a==='gacha'){ const n=+k, c=n===11?GACHA11:GACHA1; if(S.gem<c) return; S.gem-=c; qAdd(S,'gacha'); const got=[];
    for(let i=0;i<n;i++){ let x=Math.random()*100, r=0; for(;r<RAR.length-1;r++){ if(x<RAR[r][2]) break; x-=RAR[r][2]; } if(n===11&&i===10&&r<2) r=2;   // 11연차 마지막은 영웅 이상
      const sl=['wp','su','ac'][fl(Math.random()*3)], id=sl+r, isNew=!S.items[id]; S.items[id]=(S.items[id]||0)+1; got.push({sl,r,nw:isNew,lv:S.items[id]}); }
    const best=Math.max(...got.map(x=>x.r));
    pop(g,`<h3>${n===11?'11연속 뽑기':'뽑기'} 결과</h3><div class="id-gc">${got.map((x,i)=>`<div class="gc r${x.r}" style="--rc:${RAR[x.r][1]};animation-delay:${i*.09}s"><div class="gi">${SLOT[x.sl][2]}</div><b>${ITEMS[x.sl][x.r]}</b><small>${RAR[x.r][0]}${x.nw?' · NEW':' · Lv.'+x.lv}</small></div>`).join('')}</div>${best>=3?`<p class="lg" style="color:${RAR[best][1]}">✨ ${RAR[best][0]} 등장! ✨</p>`:''}<button class="id-btn" data-close>확인</button>`,best>=3?'r'+best:'');
    save(g,true); }
  if(a==='q'){ const q=QUESTS.find(x=>x[0]===k); if(k==='all'){ if(S.day.got.all||!QUESTS.every(x=>S.day.got[x[0]])) return; S.day.got.all=1; S.gem+=QALL; }
    else { if(!q||S.day.got[k]||(S.day.c[k]||0)<q[2]) return; S.day.got[k]=1; S.gem+=q[3]; } }
  if(a==='farm'){ S.farm=!S.farm; if(!S.farm){ S.stage=S.maxStage; startStage(g); } }
  g.dirty=true; }
const proPts=S=>S.maxStage>=40?Math.max(1,fl(S.maxStage/10)-3):0;

/* ---------- 화면 아래 메뉴 ---------- */
function hud(g){ const S=g.S, e=g.el;
  const set=(id,v)=>{ const x=e.querySelector(id); if(x&&x.textContent!==v) x.textContent=v; };
  set('#idRank',rankName(S.rank)); set('#idStage',(isBoss(S.stage)?'BOSS ':'')+S.stage+(S.farm?' (반복)':'')); set('#idGold',money(S.gold)); set('#idGem','💎 '+Math.floor(S.gem).toLocaleString()); fix(S); const qd=e.querySelector('#idQd'); if(qd) qd.className=qReady(S)?'on':'';
  const bb=e.querySelector('#idBoss'); bb.hidden=!S.farm; if(S.farm) bb.textContent=isBoss(S.stage+1)?'보스 도전':'앞으로 진행';
  if(fl(Date.now()/400)!==g._ut){ g._ut=fl(Date.now()/400); g.dirty=true; } }
function ui(g){ g.dirty=false; const S=g.S, L=g.el.querySelector('#idList'), st=stats(g); let h='';
  const row=(ic,nm,lv,ds,a,k,r,dis)=>`<div class="id-row"><div class="ic">${ic}</div><div class="tx"><b>${nm} <em>Lv.${lv}</em></b><span>${ds}</span></div><button class="id-btn${r.ok?'':' no'}" data-a="${a}" data-k="${k}" ${dis||!r.ok?'disabled':''}>${dis?'MAX':`<small>${r.want>1||g.mul!=='1'?'+'+r.want+' ':''}</small>${money(r.c)}`}</button></div>`;
  if(g.tab==='up'){ for(const k in U){ const u=U[k], lv=S.lv[k], mx=u.max!=null&&lv>=u.max, r=mx?{ok:false,c:0,want:0}:buyCount(u.base,lv,u.max,g.mul,S.gold,l=>cost(k,l));
      const cur=k==='atk'?num(st.atk):k==='hp'?num(st.hp):k==='crit'?(st.crit*100).toFixed(0)+'%':k==='cd'?(st.cd*100).toFixed(0)+'%':k==='spd'?(val.spd(lv)).toFixed(2)+'회/초':'×'+st.gold.toFixed(2);
      h+=row(u.ic,u.nm,lv,`${u.ds} ${cur}${k==='atk'||k==='hp'?` · ${25-lv%25}레벨 뒤 ×${k==='atk'?3:2} 돌파`:''}`,'up',k,r,mx); }
    h+=`<div class="id-note">초당 매출력 <b>${num(dps(g))}</b> · 처치 ${S.kills.toLocaleString()}명 · 누적 매출 ${money(S.total)}</div><div class="id-sh">스킬 (자동 사용)</div>`;
    SK.forEach(s=>{ const on=S.maxStage>=s.st, cd=Math.max(0,g.skT[s.id]??0);
      h+=`<div class="id-row${on?'':' off'}"><div class="ic">${{burst:'🔥',call:'📞',close:'✅',rush:'⏰'}[s.id]}</div><div class="tx"><b>${s.nm}</b><span>${s.ds} · 재사용 ${s.cd}초</span></div><div class="cdv">${on?(cd>0?Math.ceil(cd)+'초':'준비'):s.st+'스테이지 해금'}</div></div>`; }); }
  if(g.tab==='eq'){ h+=`<div class="id-ga"><div class="t">💎 장비 뽑기</div><div class="s">무기는 공격력, 정장은 체력, 장신구는 매출을 올려요. 같은 장비가 또 나오면 레벨업.</div>
      <div class="bt"><button class="id-btn" data-a="gacha" data-k="1" ${S.gem<GACHA1?'disabled':''}>1회<small>💎 ${GACHA1}</small></button><button class="id-btn hot" data-a="gacha" data-k="11" ${S.gem<GACHA11?'disabled':''}>11회<small>💎 ${GACHA11} · 영웅↑ 1개 확정</small></button></div>
      <div class="pr">${RAR.map(r=>`<span style="color:${r[1]}">${r[0]} ${r[2]}%</span>`).join('')}</div></div>`;
    for(const sl in SLOT){ const b=eqBest(S,sl); h+=`<div class="id-sh">${SLOT[sl][2]} ${SLOT[sl][0]} · 착용: ${b?`<b style="color:${RAR[b.r][1]}">${b.n} Lv.${b.lv}</b> (${SLOT[sl][1]} +${Math.round(itemBonus(b.r,b.lv)*100)}%)`:'없음'}</div><div class="id-inv">`+
      ITEMS[sl].map((n,r)=>{ const lv=S.items[sl+r]||0; return `<div class="iv${lv?'':' no'}${b&&b.r===r?' eq':''}" style="--rc:${RAR[r][1]}"><b>${lv?n:'???'}</b><small>${lv?'Lv.'+lv+' · +'+Math.round(itemBonus(r,lv)*100)+'%':RAR[r][0]}</small></div>`; }).join('')+'</div>'; } }
  if(g.tab==='qs'){ fix(S); h+=`<div class="id-note">매일 자정에 새로 바뀌어요 · 보상은 💎 기세석</div>`;
    QUESTS.forEach(q=>{ const c=Math.min(q[2],S.day.c[q[0]]||0), done=c>=q[2], got=S.day.got[q[0]];
      h+=`<div class="id-row${got?' off':''}"><div class="ic">${got?'✔️':'📋'}</div><div class="tx"><b>${q[1]}</b><span><i class="qb"><i style="width:${c/q[2]*100}%"></i></i>${c}/${q[2]} · 💎 ${q[3]}</span></div><button class="id-btn${done&&!got?'':' no'}" data-a="q" data-k="${q[0]}" ${done&&!got?'':'disabled'}>${got?'완료':done?'받기':'진행 중'}</button></div>`; });
    const allDone=QUESTS.every(q=>S.day.got[q[0]]);
    h+=`<div class="id-row bonus"><div class="ic">🎁</div><div class="tx"><b>오늘 퀘스트 모두 완료</b><span>보너스 💎 ${QALL}</span></div><button class="id-btn${allDone&&!S.day.got.all?'':' no'}" data-a="q" data-k="all" ${allDone&&!S.day.got.all?'':'disabled'}>${S.day.got.all?'완료':'받기'}</button></div>`; }
  if(g.tab==='comp'){ if(!g.others.length) h+='<div class="id-note">함께할 팀원이 없습니다.</div>';
    g.others.forEach((m,i)=>{ const lv=S.comp[m.id]||0, r=buyCount(0,lv,null,g.mul,S.gold,l=>compCost(i,l));
      h+=row(`<span class="av" style="background:${g.suit(m.id)[0]}">${(m.name||'?').slice(-2)}</span>`,m.name+' 멘토',lv,lv?`초당 ${num(compDps(i,lv)*rankMul(S))} · 전화 던지기`:'영입하면 뒤에서 같이 싸워요','comp',m.id,r); });
    h+='<div class="id-note">팀원은 5팀만 영입할 수 있어요. 25레벨마다 ×3 돌파.</div>'; }
  if(g.tab==='pro'){ const p=proPts(S);
    h+=`<div class="id-pro"><div class="rk">${rankName(S.rank)}</div><div>승진 포인트 <b>${S.pts||0}</b> · 모든 능력·매출 <b>+${(S.pts||0)*25}%</b></div>
      <div class="nx">다음 직급: <b>${rankName(S.rank+1)}</b></div>
      ${p?`<button class="id-btn big" data-a="pro" data-k="">승진하기 (+${p}점)</button>`:`<div class="lk">최고 ${S.maxStage}스테이지 · <b>40스테이지</b>에 도달하면 승진할 수 있어요</div>`}
      <p>승진하면 스테이지·매출·성장·동료 레벨이 처음으로 돌아가는 대신 포인트가 영구로 쌓입니다. 멀리 갈수록 포인트가 많아요 (40스테이지 1점, 이후 10스테이지마다 +1점).</p></div>
      <button class="id-btn" data-a="farm" data-k="" style="width:100%;margin-top:8px">${S.farm?'반복 끄고 최고 스테이지로':'지금 스테이지 반복(파밍) 켜기'}</button>`; }
  if(g.tab==='rk'){ h+=g.rankHtml||'<div class="id-note">불러오는 중…</div>'; }
  if(h!==g._lh){ g._lh=h; L.innerHTML=h; } }
function loadRank(g){ if(!g.ctx.R){ g.rankHtml='<div class="id-note">순위를 불러올 수 없습니다.</div>'; g.dirty=true; return; }
  save(g,true);
  g.ctx.R('idle').once('value').then(sn=>{ const v=sn.val()||{}; const L=Object.entries(v).map(([id,x])=>({id,...x})).filter(x=>g.team.some(m=>m.id===x.id)).sort((a,b)=>(b.rank-a.rank)||(b.pts-a.pts)||(b.best-a.best)||(b.total-a.total));
    g.rankHtml=L.length?L.map((x,i)=>`<div class="id-row${x.id===g.ctx.me?' me':''}"><div class="ic n">${i+1}</div><div class="tx"><b>${x.name||''} <em>${rankName(x.rank||0)}</em></b><span>최고 ${x.best||1}스테이지 · 누적 ${money(x.total||0)} · 처치 ${(x.kills||0).toLocaleString()}</span></div></div>`).join(''):'<div class="id-note">아직 기록이 없습니다.</div>';
    g.dirty=true; }).catch(e=>{ g.rankHtml='<div class="id-note">순위를 불러오지 못했습니다: '+e.message+'</div>'; g.dirty=true; }); }

/* ---------- 2D 그래픽 (벡터, 큰 머리 캐릭터) ---------- */
const TAU=Math.PI*2;
function rr(c,x,y,w,h,r){ c.beginPath(); c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h); }
function circ(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,TAU); }
function ell(c,x,y,rx,ry){ c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU); }
function fillS(c,fill,lw){ c.fillStyle=fill; c.fill(); c.lineWidth=lw||.9; c.strokeStyle=OUT; c.stroke(); }
function shade(hex,k){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255; const f=v=>Math.max(0,Math.min(255,Math.round(k>0?v+(255-v)*k:v*(1+k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; }
function lg(c,y0,y1,a,b){ const g=c.createLinearGradient(0,y0,0,y1); g.addColorStop(0,a); g.addColorStop(1,b); return g; }

function drawMentor(c,x,y,col,o){ o=o||{}; const [suit,hair,shirt,tie]=col, sk='#ffd9b8';
  const step=o.walk?Math.sin(o.walk*12):0, bob=o.walk?Math.abs(Math.sin(o.walk*12))*.8:Math.sin((o.t||0)*3)*.4;
  c.save(); c.translate(x,y); c.scale(.74,.74);
  c.fillStyle='rgba(0,0,0,.35)'; ell(c,0,1,10,2.2); c.fill();
  // 다리 · 구두
  [[-3,step],[3,-step]].forEach(([lx,s])=>{ rr(c,lx-2.2,-9,4.4,8.5+s*.6,1.5); fillS(c,'#2b2d42',.8); ell(c,lx+.8,-.6+s*.3,3.4,1.7); fillS(c,'#151520',.8); });
  c.translate(0,-bob);
  // 뒷팔
  c.save(); c.translate(-5,-18); c.rotate(.25+step*.15); rr(c,-2,0,4,9,2); fillS(c,shade(suit,-.2)); c.restore();
  // 몸통
  rr(c,-7,-21,14,13,4); fillS(c,lg(c,-21,-8,shade(suit,.15),shade(suit,-.15)));
  c.beginPath(); c.moveTo(-3,-21); c.lineTo(0,-15); c.lineTo(3,-21); c.closePath(); c.fillStyle=shirt; c.fill();
  c.beginPath(); c.moveTo(0,-19); c.lineTo(1.3,-16); c.lineTo(0,-11); c.lineTo(-1.3,-16); c.closePath(); c.fillStyle=tie; c.fill();
  // 머리
  circ(c,0,-30,10); fillS(c,lg(c,-40,-20,'#ffe6cf',sk));
  c.beginPath(); c.arc(0,-31,10.4,Math.PI*1.02,Math.PI*1.98); c.quadraticCurveTo(7,-30,3,-33); c.quadraticCurveTo(-1,-30,-4,-33); c.quadraticCurveTo(-7,-29,-10.2,-30); c.closePath(); fillS(c,lg(c,-41,-30,shade(hair,.25),hair));
  c.fillStyle='rgba(255,255,255,.35)'; ell(c,-3,-37,3.5,1.2); c.fill();
  // 눈 · 볼 · 입
  if(o.hurt){ c.strokeStyle=OUT; c.lineWidth=1; c.beginPath(); c.moveTo(1,-31); c.lineTo(4,-28); c.moveTo(4,-31); c.lineTo(1,-28); c.stroke(); }
  else { ell(c,3,-29.5,1.5,2.2); c.fillStyle=OUT; c.fill(); circ(c,3.5,-30.5,.6); c.fillStyle='#fff'; c.fill(); ell(c,-2.5,-29.5,1.3,2); c.fillStyle=OUT; c.fill(); }
  c.fillStyle='rgba(255,120,120,.45)'; ell(c,5.5,-26.5,1.8,1); c.fill();
  c.strokeStyle=OUT; c.lineWidth=.8; c.beginPath(); c.arc(2.5,-25.8,1.5,.2,Math.PI-.2); c.stroke();
  // 헤드셋
  c.strokeStyle='#5b6478'; c.lineWidth=1.6; c.beginPath(); c.arc(0,-31,11,Math.PI*1.15,Math.PI*1.85); c.stroke();
  rr(c,-12,-33,3.4,6,1.5); fillS(c,'#4a5266',.7); c.strokeStyle='#4a5266'; c.lineWidth=.9; c.beginPath(); c.moveTo(-10,-27); c.quadraticCurveTo(-8,-23,-3,-24); c.stroke(); circ(c,-3,-24,1); c.fillStyle='#2b2f3a'; c.fill();
  // 앞팔 + 대형 볼펜 (공격 때 휘두름)
  const sw=o.swing>0?o.swing/.18:0, ang=sw>0?(-2.1+(1-sw)*2.6):-.35+Math.sin((o.t||0)*3)*.05;
  c.save(); c.translate(5,-19); c.rotate(ang+1.57);
  rr(c,-2,0,4,9,2); fillS(c,suit); circ(c,0,10,2.2); fillS(c,sk,.7);
  c.save(); c.translate(0,10); c.rotate(-1.57);
  rr(c,-1.6,-1.8,22,3.6,1.8); fillS(c,lg(c,-2,2,shade(o.pen||'#3a7ad8',.35),o.pen||'#3a7ad8'));
  c.beginPath(); c.moveTo(20,-1.8); c.lineTo(25,0); c.lineTo(20,1.8); c.closePath(); fillS(c,'#e8e8f0',.7); rr(c,-3,-2.2,3,4.4,1); fillS(c,'#ffd34a',.7);
  if(sw>0){ c.globalAlpha=sw*.8; c.strokeStyle='#ffffff'; c.lineWidth=3; c.beginPath(); c.arc(0,0,22,-1.2,.2); c.stroke(); c.globalAlpha=1; }
  c.restore(); c.restore();
  if(o.flash){ c.globalCompositeOperation='source-atop'; c.fillStyle='rgba(255,80,80,.35)'; c.fillRect(-15,-45,30,47); c.globalCompositeOperation='source-over'; }
  c.restore(); }

function drawFoe(c,m){ const x=m.x, y=GY, b=Math.sin(m.t*6), dead=m.hp<=0, col=m.c, hit=m.hit>0;
  c.save(); if(dead){ const k=(m.deadT||0)/.35; c.globalAlpha=Math.max(0,1-k); c.translate(x,y); c.scale(1+k*.4,1-k*.6); c.translate(-x,-y); }
  c.fillStyle='rgba(0,0,0,.3)'; ell(c,x,y+1,9,2); c.fill();
  const body=lg(c,y-22,y,shade(col,.35),shade(col,-.2));
  let ey;
  if(m.kind===0){ const sq=1+b*.06; c.beginPath(); c.moveTo(x-10*sq,y); c.bezierCurveTo(x-11*sq,y-9/sq,x-6,y-17/sq,x,y-17/sq); c.bezierCurveTo(x+6,y-17/sq,x+11*sq,y-9/sq,x+10*sq,y); c.closePath(); fillS(c,body,1); ey=y-9/sq; }
  else if(m.kind===1){ c.beginPath(); c.moveTo(x-5,y-17); c.lineTo(x-8,y-24); c.lineTo(x-2,y-18); c.closePath(); fillS(c,'#fff1d6'); c.beginPath(); c.moveTo(x+5,y-17); c.lineTo(x+8,y-24); c.lineTo(x+2,y-18); c.closePath(); fillS(c,'#fff1d6');
    ell(c,x,y-10+b*.6,9,9); fillS(c,body,1); ell(c,x-4,y-.8,2.6,1.4); fillS(c,shade(col,-.3)); ell(c,x+4,y-.8,2.6,1.4); fillS(c,shade(col,-.3)); ey=y-11+b*.6; }
  else { rr(c,x-10,y-20+b*.5,20,19,6); fillS(c,body,1); rr(c,x-13,y-14,4,8,2); fillS(c,shade(col,-.15)); rr(c,x+9,y-14,4,8,2); fillS(c,shade(col,-.15)); c.fillStyle='rgba(0,0,0,.15)'; circ(c,x+4,y-6,2); c.fill(); circ(c,x-5,y-15,1.4); c.fill(); ey=y-12+b*.5; }
  c.fillStyle='rgba(255,255,255,.45)'; ell(c,x-4,ey-5,3,1.5); c.fill();
  // 눈 (화난)
  [[-3.6,1],[3.6,-1]].forEach(([dx,s])=>{ ell(c,x+dx,ey,2.6,3); fillS(c,'#fff',.7); circ(c,x+dx-.8,ey+.6,1.4); c.fillStyle=OUT; c.fill(); circ(c,x+dx-1.2,ey,.5); c.fillStyle='#fff'; c.fill();
    c.strokeStyle=OUT; c.lineWidth=1.1; c.beginPath(); c.moveTo(x+dx-2.6*s,ey-4.2); c.lineTo(x+dx+2.4*s,ey-3); c.stroke(); });
  c.strokeStyle=OUT; c.lineWidth=.9; c.beginPath(); c.arc(x,ey+6,2.2,Math.PI+.4,-.4); c.stroke();
  if(hit){ c.globalCompositeOperation='source-atop'; c.fillStyle='rgba(255,255,255,.65)'; c.fillRect(x-14,y-26,28,27); c.globalCompositeOperation='source-over'; }
  c.restore();
  if(!dead) hpBar(c,x-9,y-(m.kind===1?27:m.kind===0?21:24),18,m.hp/m.max,'#ff5a5a'); }

function drawBoss(c,m){ const x=m.x, y=GY, wf=Math.sin(m.t*4), col='#c93a52', dk='#7d1f37', hit=m.hit>0;
  c.save(); if(m.hp<=0){ const k=(m.deadT||0)/.35; c.globalAlpha=Math.max(0,1-k); }
  c.fillStyle='rgba(0,0,0,.35)'; ell(c,x+2,y+1,26,3); c.fill();
  // 날개
  c.save(); c.translate(x+6,y-30); c.rotate(-.2+wf*.25); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(10,-26,30,-22); c.quadraticCurveTo(24,-14,26,-6); c.quadraticCurveTo(16,-10,14,-2); c.quadraticCurveTo(8,-6,0,4); c.closePath(); fillS(c,lg(c,-26,4,'#e0667a',dk),1); c.restore();
  // 꼬리
  c.beginPath(); c.moveTo(x+10,y-8); c.quadraticCurveTo(x+30,y-2,x+34,y-16); c.lineTo(x+38,y-18); c.lineTo(x+33,y-11); c.quadraticCurveTo(x+28,y+2,x+8,y-2); c.closePath(); fillS(c,col,1);
  // 몸 · 다리
  ell(c,x+4,y-18,17,14); fillS(c,lg(c,y-32,y-4,shade(col,.25),shade(col,-.2)),1);
  ell(c,x+1,y-15,9,9); fillS(c,'#ffd98a',.8);
  rr(c,x-6,y-8,7,9,3); fillS(c,shade(col,-.1)); rr(c,x+8,y-8,7,9,3); fillS(c,shade(col,-.1));
  // 목 · 머리
  c.beginPath(); c.moveTo(x-8,y-24); c.quadraticCurveTo(x-14,y-34,x-16,y-40); c.lineTo(x-8,y-42); c.quadraticCurveTo(x-4,y-32,x+2,y-28); c.closePath(); fillS(c,col,1);
  const hy=y-44+wf*.8;
  c.beginPath(); c.moveTo(x-12,hy-7); c.lineTo(x-9,hy-17); c.lineTo(x-7,hy-6); c.closePath(); fillS(c,'#fff1d6'); c.beginPath(); c.moveTo(x-4,hy-6); c.lineTo(x,hy-15); c.lineTo(x,hy-4); c.closePath(); fillS(c,'#fff1d6');
  rr(c,-0+x-22,hy-8,22,14,7); fillS(c,lg(c,hy-8,hy+6,shade(col,.3),col),1);
  rr(c,x-30,hy-1,12,7,3.5); fillS(c,shade(col,.1),1);
  ell(c,x-12,hy-2,3,3.4); fillS(c,'#ffe14a',.8); ell(c,x-13,hy-1.6,1,2.4); c.fillStyle=OUT; c.fill();
  c.strokeStyle=OUT; c.lineWidth=1.2; c.beginPath(); c.moveTo(x-17,hy-6); c.lineTo(x-9,hy-5); c.stroke();
  circ(c,x-27,hy+1,.8); c.fillStyle=OUT; c.fill();
  if(m.hp>0&&fl(m.t*2)%4===0){ const g=c.createRadialGradient(x-36,hy+3,1,x-36,hy+3,10); g.addColorStop(0,'rgba(255,240,150,.95)'); g.addColorStop(.5,'rgba(255,120,40,.7)'); g.addColorStop(1,'rgba(255,60,20,0)'); c.fillStyle=g; circ(c,x-36,hy+3,10); c.fill(); }
  if(hit){ c.globalCompositeOperation='source-atop'; c.fillStyle='rgba(255,255,255,.55)'; c.fillRect(x-42,y-70,90,72); c.globalCompositeOperation='source-over'; }
  c.restore(); }

function hpBar(c,x,y,w,p,col){ rr(c,x-.5,y-.5,w+1,3,1.5); c.fillStyle='rgba(20,15,40,.85)'; c.fill(); rr(c,x,y,Math.max(0,w*Math.min(1,p)),2,1); c.fillStyle=col; c.fill(); }

// 배경: 시드 고정 빌딩 · 가로등
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const BLD=[0,1].map(L=>{ const r=rnd(L?7:3), a=[]; let x=0; while(x<512){ const w=14+fl(r()*20), h=(L?24:38)+fl(r()*(L?26:30)); a.push({x,w,h,r:r(),win:[...Array(40)].map(()=>r()<.5)}); x+=w+(L?4:1)+fl(r()*6); } return a; });
const STARS=(()=>{ const r=rnd(11); return [...Array(36)].map(()=>[r()*W,r()*48,r()]); })();
const CLOUD=[[20,18,1],[90,10,.8],[150,24,1.2],[230,14,.9]];
function bg(g,c,t){ const ch=CH[fl((g.S.stage-1)/10)%CH.length], sky=ch.sky;
  const sg=c.createLinearGradient(0,0,0,GY); sg.addColorStop(0,sky[0]); sg.addColorStop(.6,sky[1]); sg.addColorStop(1,sky[2]); c.fillStyle=sg; c.fillRect(0,0,W,GY);
  STARS.forEach(([x,y,s])=>{ c.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.5+s*9)); c.fillStyle='#fff'; circ(c,x,y,.35+s*.3); c.fill(); }); c.globalAlpha=1;
  const mg=c.createRadialGradient(W-30,16,2,W-30,16,16); mg.addColorStop(0,'rgba(255,248,220,.9)'); mg.addColorStop(.35,'rgba(255,240,200,.35)'); mg.addColorStop(1,'rgba(255,240,200,0)'); c.fillStyle=mg; circ(c,W-30,16,16); c.fill(); c.fillStyle='#fff6dc'; circ(c,W-30,16,5); c.fill();
  c.fillStyle='rgba(255,255,255,.08)'; CLOUD.forEach(([cx,cy,s])=>{ const x=((cx-g.scroll*.05)%260+260)%260-30; ell(c,x,cy,14*s,3.5*s); c.fill(); ell(c,x+6*s,cy-2.5*s,8*s,3.5*s); c.fill(); });
  BLD.forEach((L,li)=>{ const sp=li?.45:.18, off=(g.scroll*sp)%512, base=GY-(li?2:8);
    L.forEach(b=>{ for(const k of [0,512]){ const x=b.x-off+k; if(x>W||x+b.w<0) continue;
      c.fillStyle=lg(c,base-b.h,base,li?shade(ch.near,.12):shade(ch.far,.08),li?ch.near:ch.far); rr(c,x,base-b.h,b.w,b.h+2,li?1.5:1); c.fill();
      if(li&&b.r>.6){ c.fillStyle=li?ch.near:ch.far; c.fillRect(x+b.w/2-.5,base-b.h-5,1,5); c.fillStyle='#ff5a6a'; circ(c,x+b.w/2,base-b.h-5,.9); c.fill(); }
      c.fillStyle=ch.win; let wi=0; for(let yy=base-b.h+3;yy<base-4;yy+=5) for(let xx=x+2.5;xx<x+b.w-3;xx+=4.5){ if(b.win[wi++%40]){ c.globalAlpha=li?.85:.45; rr(c,xx,yy,2.2,2.6,.6); c.fill(); } } c.globalAlpha=1; } }); });
  // 네온 간판
  const so=(g.scroll*.45)%320, sx=200-so+(so>200?320:0); c.save(); c.shadowColor='#ff4a8a'; c.shadowBlur=6; rr(c,sx,GY-46,30,10,3); c.fillStyle='#ff4a8a'; c.fill(); c.restore(); rr(c,sx+1.5,GY-44.5,27,7,2); c.fillStyle='#2a1030'; c.fill(); c.font='bold 5px sans-serif'; c.textAlign='center'; c.fillStyle='#ffd0ea'; c.fillText('SBS GAME',sx+15,GY-39.2);
  // 땅
  c.fillStyle=lg(c,GY,H,ch.gnd,ch.gnd2); c.fillRect(0,GY,W,H-GY);
  c.fillStyle='rgba(255,255,255,.08)'; c.fillRect(0,GY,W,1.2);
  c.strokeStyle='rgba(0,0,0,.22)'; c.lineWidth=.6; const go=g.scroll%18; for(let x=-go;x<W+18;x+=18){ c.beginPath(); c.moveTo(x,GY+1); c.lineTo(x-4,GY+8); c.stroke(); } c.beginPath(); c.moveTo(0,GY+8.5); c.lineTo(W,GY+8.5); c.stroke();
  c.fillStyle='rgba(255,216,74,.85)'; const lo=g.scroll%26; for(let x=-lo;x<W;x+=26){ rr(c,x,GY+14,12,1.8,.9); c.fill(); }
  // 가로등
  const lp=(g.scroll*1)%120; for(const k of [0,120,240]){ const x=150-lp+k; if(x<-10||x>W+10) continue; c.fillStyle='#2a2a3a'; c.fillRect(x-.6,GY-34,1.2,34); c.fillRect(x-.6,GY-34,6,1.2);
    const lg2=c.createRadialGradient(x+5,GY-32,0,x+5,GY-32,14); lg2.addColorStop(0,'rgba(255,230,150,.55)'); lg2.addColorStop(1,'rgba(255,230,150,0)'); c.fillStyle=lg2; circ(c,x+5,GY-32,14); c.fill(); c.fillStyle='#fff3c0'; circ(c,x+5,GY-32.5,1.3); c.fill(); }
}
function draw(g,t){ const c=g.cx, S=g.S, h=g.hero, me=g.ctx.me, s=g.sc, sh=g.shake>0?(Math.random()*2-1)*1.2:0;
  c.setTransform(s,0,0,s,sh*s,sh*.5*s); c.clearRect(-5,-5,W+10,H+10);
  bg(g,c,t);
  const fighting=g.mons.some(m=>m.hp>0&&m.x-m.w/2<=h.x+16);
  g.others.forEach((m,i)=>{ if(!(S.comp[m.id]>0)) return; drawMentor(c,compX(i),GY,g.suit(m.id),{walk:fighting?0:g.walk+i*.13,t:t+i,pen:'#e05aa0'}); });
  const wb=eqBest(S,'wp'), pen=wb?PEN[wb.r]:'#3a7ad8';
  if(g.rush>0&&g.dead<=0){ const ag=c.createRadialGradient(h.x,GY-20,2,h.x,GY-20,22); ag.addColorStop(0,'rgba(255,120,210,.45)'); ag.addColorStop(1,'rgba(255,120,210,0)'); c.fillStyle=ag; circ(c,h.x,GY-20,22); c.fill();
    c.strokeStyle='rgba(255,180,230,.7)'; c.lineWidth=.8; for(let i=0;i<5;i++){ const yy=GY-8-i*8, xx=h.x-14-((t*120+i*37)%30); c.beginPath(); c.moveTo(xx,yy); c.lineTo(xx-10,yy); c.stroke(); } }
  if(wb&&wb.r>=3&&g.dead<=0){ c.save(); c.shadowColor=pen; c.shadowBlur=8; }
  if(g.dead<=0) drawMentor(c,h.x,GY,g.suit(me),{walk:fighting?0:g.walk,swing:h.swing,flash:h.hit>0,t,pen});
  if(wb&&wb.r>=3&&g.dead<=0) c.restore();
  if(g.dead>0){ c.globalAlpha=.55; c.save(); c.translate(h.x,GY); c.rotate(-1.4); c.translate(-h.x,-GY); drawMentor(c,h.x,GY,g.suit(me),{hurt:true}); c.restore(); c.globalAlpha=1; }
  g.mons.slice().sort((a,b)=>b.x-a.x).forEach(m=>m.boss?drawBoss(c,m):drawFoe(c,m));
  // 던진 전화
  g.proj.forEach(p=>{ if(p.t<0) return; const k=Math.min(1,p.t/p.d), tx=p.tx.x, x=p.x+(tx-p.x)*k, y=p.y-Math.sin(k*Math.PI)*16+(GY-12-p.y)*k;
    c.save(); c.translate(x,y); c.rotate(k*9); rr(c,-2,-3.2,4,6.4,1.2); fillS(c,'#2b2f3a',.6); rr(c,-1.3,-2.4,2.6,4.2,.6); c.fillStyle=p.from<0?'#ffae5a':'#7ad8ff'; c.fill(); c.restore(); });
  // 효과
  g.fx.forEach(f=>{ const k=f.t/f.d;
    if(f.k==='slash'){ c.save(); c.globalAlpha=1-k; c.shadowColor=f.cr?'#ff9a2a':'#bfe4ff'; c.shadowBlur=6; c.strokeStyle=f.cr?'#ffd27a':'#fff'; c.lineWidth=(f.cr?3:2)*(1-k*.5); c.beginPath(); c.arc(f.x-4,f.y,10+k*4,-1.1,1.1); c.stroke(); c.restore(); }
    if(f.k==='coin'){ const x=f.x+f.vx*f.t, y=Math.min(GY-1.5,f.y+f.vy*f.t+120*f.t*f.t); c.globalAlpha=1-k*.5; ell(c,x,y,1.8,1.8*Math.abs(Math.cos(f.t*12))+.3); c.fillStyle='#ffd34a'; c.fill(); c.strokeStyle='#b8860b'; c.lineWidth=.5; c.stroke(); c.globalAlpha=1; }
    if(f.k==='poof'){ const r=(f.big?22:10)*k+2; for(let i=0;i<7;i++){ const a=i*TAU/7; c.fillStyle=`rgba(255,255,255,${.7*(1-k)})`; circ(c,f.x+Math.cos(a)*r,f.y+Math.sin(a)*r*.6-4,2.6*(1-k)+.5); c.fill(); } }
    if(f.k==='burst'){ const r=6+26*k, gr=c.createRadialGradient(f.x,f.y,0,f.x,f.y,r); gr.addColorStop(0,`rgba(255,240,170,${1-k})`); gr.addColorStop(.5,`rgba(255,130,40,${.8*(1-k)})`); gr.addColorStop(1,'rgba(255,60,20,0)'); c.fillStyle=gr; circ(c,f.x,f.y,r); c.fill(); }
    if(f.k==='ring'){ c.strokeStyle=`rgba(${f.c},${1-k})`; c.lineWidth=3*(1-k)+.5; circ(c,f.x,f.y,4+k*30); c.stroke(); }
    if(f.k==='spark'){ const x=f.x+f.vx*f.t, y=f.y+f.vy*f.t+40*f.t*f.t; c.fillStyle=f.c; c.globalAlpha=1-k; circ(c,x,y,1.3*(1-k)+.3); c.fill(); c.globalAlpha=1; }
    if(f.k==='flash'){ c.fillStyle=`rgba(${f.c},${.45*(1-k)})`; c.fillRect(0,0,W,H); }
    if(f.k==='stamp'){ const sc=1+Math.max(0,.4-k)*2; c.save(); c.globalAlpha=k>.6?(1-k)/.4:1; c.translate(f.x,f.y-6); c.rotate(-.18); c.scale(sc,sc); rr(c,-13,-6,26,12,3); c.strokeStyle='#ff3a5a'; c.lineWidth=1.6; c.stroke(); c.fillStyle='rgba(255,58,90,.15)'; c.fill(); c.font='bold 7px sans-serif'; c.textAlign='center'; c.fillStyle='#ff3a5a'; c.fillText('등록완료',0,2.5); c.restore(); } });
  if(g.rush>0){ c.fillStyle=`rgba(255,110,200,${.12+.08*Math.sin(t*12)})`; c.fillRect(0,0,W,H); }
  if(g.dead<=0) hpBar(c,h.x-9,GY-36,18,h.hp/stats(g).hp,'#4ade80');
  // 글자
  const T=(str,x,y,sz,col,al,w)=>{ c.font=`${w||800} ${sz}px Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`; c.textAlign=al||'center'; c.lineJoin='round'; c.lineWidth=Math.max(1.2,sz*.28); c.strokeStyle='rgba(20,12,40,.9)'; c.strokeText(str,x,y); c.fillStyle=col; c.fillText(str,x,y); };
  const tag=(str,x,y,bgc)=>{ c.font=`700 4.6px Pretendard, 'Malgun Gothic', sans-serif`; const w=c.measureText(str).width+5; rr(c,x-w/2,y-4.4,w,6,3); c.fillStyle=bgc; c.fill(); c.fillStyle='#fff'; c.textAlign='center'; c.fillText(str,x,y); };
  const fr=g.mons.filter(m=>m.hp>0&&!m.boss).sort((a,b)=>a.x-b.x)[0]; if(fr&&fr.x<W) tag(fr.nm,fr.x,GY-(fr.kind===1?30:fr.kind===0?24:27),'rgba(30,20,50,.75)');
  tag(g.ctx.name||'',h.x,GY-39,'rgba(40,120,80,.85)');
  g.others.forEach((m,i)=>{ if(S.comp[m.id]>0) tag(m.name,compX(i),GY-(i%2?42:36),'rgba(150,50,110,.8)'); });
  const boss=g.mons.find(m=>m.boss&&m.hp>0);
  T(`STAGE ${S.stage}`,6,10,7.5,isBoss(S.stage)?'#ff7a8a':'#fff','left',900);
  T(CH[fl((S.stage-1)/10)%CH.length].nm,6,17,4.6,'#c9c3e6','left',600);
  if(!isBoss(S.stage)){ for(let i=0;i<KILLS;i++){ circ(c,W-34+i*5,6.5,1.7); c.fillStyle=i<g.killed?'#ffd34a':'rgba(255,255,255,.22)'; c.fill(); } }
  if(boss){ T(boss.nm,W/2,10,6.5,'#ffb0bb','center',900); const bw=110, x0=W/2-bw/2; rr(c,x0-1,13,bw+2,5,2.5); c.fillStyle='rgba(20,10,30,.85)'; c.fill(); rr(c,x0,14,bw*Math.max(0,boss.hp/boss.max),3,1.5); c.fillStyle=lg(c,14,17,'#ff7a8a','#d0304a'); c.fill();
    rr(c,x0,19.5,bw*Math.max(0,g.bossT/BOSS_T),1.6,.8); c.fillStyle=g.bossT<8?'#ff6a6a':'#ffd34a'; c.fill(); T(Math.ceil(Math.max(0,g.bossT))+'초',x0+bw+9,19,5,'#fff'); }
  g.txt.forEach(f=>{ const k=f.t/f.d; c.globalAlpha=k>.7?(1-k)/.3:1; const pop=f.cr&&k<.15?1.35:1; T(f.s,f.x,f.y-k*12,f.sz*.85*pop,f.c); c.globalAlpha=1; });
  // 스킬 아이콘 (오른쪽 아래, 쿨타임)
  SK.forEach((sk,i)=>{ const on=S.maxStage>=sk.st, x=W-10-(SK.length-1-i)*13, y=H-9, cd=Math.max(0,g.skT[sk.id]??0);
    circ(c,x,y,5.4); c.fillStyle=on?'rgba(30,24,60,.85)':'rgba(30,30,40,.6)'; c.fill(); c.strokeStyle=on?(cd>0?'#5a5f88':'#ffd34a'):'#3a3d50'; c.lineWidth=.8; c.stroke();
    c.font='6px sans-serif'; c.textAlign='center'; c.globalAlpha=on?1:.35; c.fillText({burst:'🔥',call:'📞',close:'✅',rush:'⏰'}[sk.id],x,y+2.1); c.globalAlpha=1;
    if(on&&cd>0){ c.fillStyle='rgba(0,0,0,.55)'; c.beginPath(); c.moveTo(x,y); c.arc(x,y,5.4,-Math.PI/2,-Math.PI/2+TAU*cd/sk.cd); c.closePath(); c.fill(); } });
  if(g.cut){ g.cut.t+=1/60; const k=g.cut.t/1.1; if(k>=1) g.cut=null; else { const sl=k<.15?k/.15:k>.8?(1-k)/.2:1, col={burst:'255,150,40',call:'90,190,255',close:'255,70,110',rush:'255,110,210'}[g.cut.id];
    c.save(); c.globalAlpha=sl; const gy=c.createLinearGradient(0,0,W,0); gy.addColorStop(0,`rgba(${col},0)`); gy.addColorStop(.3,`rgba(${col},.85)`); gy.addColorStop(.7,`rgba(${col},.85)`); gy.addColorStop(1,`rgba(${col},0)`); c.fillStyle=gy; c.fillRect(0,32,W,16);
    c.fillStyle='rgba(255,255,255,.5)'; c.fillRect(0,32,W,.6); c.fillRect(0,47.4,W,.6); T(g.cut.nm,W/2+(1-sl)*30,43.5,9,'#fff','center',900); c.restore(); } }
  if(g.dead>0){ c.fillStyle='rgba(20,0,20,.35)'; c.fillRect(0,0,W,H); T('잠깐 숨 고르는 중…',W/2,H/2,8,'#ffd0d0'); }
  c.setTransform(1,0,0,1,0,0);
}

window.IDLE={mount,stop,css:`
.id-wrap{color:#eef0ff;margin:-4px -2px -2px}
.id-hud{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:6px;margin-bottom:8px}.id-hud>div{background:linear-gradient(180deg,#262a44,#1a1d30);border:1px solid #363b5c;border-radius:12px;padding:7px 10px;line-height:1.25;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}.id-hud small{display:block;font-size:10.5px;color:#9aa0c8;font-weight:700}.id-hud b{font-size:15px;color:#fff;white-space:nowrap;font-weight:900}.id-hud .g b{color:#ffd34a;text-shadow:0 0 10px rgba(255,211,74,.35)}
.id-cv{position:relative;border-radius:16px;overflow:hidden;box-shadow:0 0 0 2px #3a3f66,0 10px 30px rgba(0,0,0,.55);background:#000}.id-cv canvas{display:block;width:100%}
.id-boss{position:absolute;right:10px;bottom:10px;font:inherit;font-size:13px;font-weight:900;color:#fff;background:linear-gradient(180deg,#ff6a7e,#d6304a);border:0;border-radius:999px;padding:8px 14px;box-shadow:0 3px 0 #8a1428,0 6px 16px rgba(214,48,74,.5);cursor:pointer;animation:idbl 1.2s infinite}@keyframes idbl{50%{transform:scale(1.06)}}
.id-tabs{display:flex;gap:4px;margin:12px 0 6px;background:#14162a;padding:4px;border-radius:14px}.id-tabs button{flex:1;font:inherit;font-size:13px;font-weight:800;color:#8a90b8;background:transparent;border:0;border-radius:10px;padding:9px 0;cursor:pointer}.id-tabs button.on{color:#2a1a00;background:linear-gradient(180deg,#ffe27a,#ffc23a);box-shadow:0 2px 8px rgba(255,194,58,.35)}
.id-mul{display:flex;gap:4px;justify-content:flex-end;margin-bottom:6px}.id-mul button{font:inherit;font-size:11.5px;font-weight:800;color:#8a90b8;background:#1a1d30;border:1px solid #2e3354;border-radius:999px;padding:4px 11px;cursor:pointer}.id-mul button.on{color:#fff;border-color:#7a82c8;background:#2a2f50}
.id-list{display:flex;flex-direction:column;gap:7px;min-height:200px}
.id-row{display:grid;grid-template-columns:42px 1fr auto;gap:10px;align-items:center;background:linear-gradient(180deg,#22263e,#1a1d31);border:1px solid #30355a;border-radius:14px;padding:8px 10px}.id-row.off{opacity:.45}.id-row.me{border-color:#ffd34a;box-shadow:0 0 0 1px #ffd34a inset}
.id-row .ic{width:42px;height:42px;display:grid;place-items:center;font-size:21px;background:radial-gradient(circle at 30% 25%,#3a4070,#1a1d34);border-radius:12px}.id-row .ic.n{font-size:17px;font-weight:900;color:#ffd34a}
.id-row .av{width:36px;height:36px;display:grid;place-items:center;font-size:11.5px;font-weight:800;color:#fff;border-radius:50%;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}
.id-row .tx{min-width:0;line-height:1.35}.id-row .tx b{display:block;font-size:14px;color:#fff;font-weight:800}.id-row .tx em{font-style:normal;font-size:11.5px;color:#ffd34a;margin-left:4px;font-weight:800}.id-row .tx span{display:block;font-size:11.5px;color:#9aa0c8;word-break:keep-all}
.id-row .cdv{font-size:12px;font-weight:800;color:#7ad8ff;white-space:nowrap}
.id-btn{font:inherit;font-size:13px;font-weight:900;color:#3a2400;background:linear-gradient(180deg,#ffe27a,#ffbe2e);border:0;border-radius:12px;padding:8px 12px;min-width:86px;box-shadow:0 3px 0 #c98a10;cursor:pointer;white-space:nowrap;line-height:1.2}.id-btn small{display:block;font-size:10px;font-weight:700}
.id-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #c98a10}.id-btn.no,.id-btn:disabled{background:#2e3352;color:#7a80a8;box-shadow:0 3px 0 #1c2038;cursor:default}
.id-btn.big{width:100%;font-size:16px;padding:13px;margin:10px 0}
.id-note{font-size:12px;color:#8a90b8;text-align:center;padding:6px 0}.id-note b{color:#fff}
.id-pro{background:linear-gradient(180deg,#262a48,#1a1d31);border:1px solid #363b5c;border-radius:16px;padding:16px;text-align:center;font-size:13.5px;line-height:1.6}.id-pro .rk{font-size:24px;font-weight:900;color:#ffd34a;margin-bottom:4px;text-shadow:0 0 14px rgba(255,211,74,.35)}.id-pro .nx{margin-top:6px;color:#9aa0c8}.id-pro .nx b{color:#fff}.id-pro .lk{margin:12px 0;color:#ff9aa8;font-weight:700}.id-pro p{font-size:12px;color:#8a90b8;margin:6px 0 0;word-break:keep-all}
.id-pop{position:fixed;inset:0;z-index:999;background:rgba(5,5,20,.6);backdrop-filter:blur(3px);display:grid;place-items:center;padding:20px}.id-pop[hidden]{display:none}.id-pop .box{background:linear-gradient(180deg,#2a2e50,#1a1d31);border:1px solid #4a5080;border-radius:20px;padding:22px;text-align:center;color:#eef0ff;max-width:320px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.6)}
.id-pop h3{margin:0 0 6px;font-size:18px;color:#ffd34a;font-weight:900}.id-pop p{margin:4px 0;font-size:13px}.id-pop .big{font-size:28px;font-weight:900;color:#ffd34a;margin:12px 0;text-shadow:0 0 16px rgba(255,211,74,.4)}.id-pop .s{color:#8a90b8;font-size:11.5px}
.id-hud{grid-template-columns:1fr .9fr 1.25fr 1.1fr!important}.id-hud .d b{color:#7ae0ff;font-size:14px}
.id-tabs i{display:none}.id-tabs i.on{display:inline-block;width:6px;height:6px;border-radius:50%;background:#ff4a6a;margin-left:3px;vertical-align:top;box-shadow:0 0 6px #ff4a6a}
.id-sh{font-size:12.5px;font-weight:800;color:#c9c3e6;margin:10px 2px 0}.id-sh b{font-weight:900}
.id-row.bonus{border-color:#7a5cff;background:linear-gradient(180deg,#2c2458,#1d1a3a)}
.qb{display:inline-block;width:70px;height:5px;border-radius:3px;background:#2e3352;margin-right:6px;vertical-align:1px;overflow:hidden}.qb i{display:block;height:100%;background:linear-gradient(90deg,#7ae0ff,#4ade80)}
.id-ga{background:radial-gradient(120% 100% at 50% 0%,#4a2a7a,#1d1a3a 70%);border:1px solid #5a4a9a;border-radius:16px;padding:14px;text-align:center}.id-ga .t{font-size:18px;font-weight:900;color:#fff}.id-ga .s{font-size:12px;color:#b8b0e0;margin:4px 0 12px;word-break:keep-all}.id-ga .bt{display:flex;gap:8px}.id-ga .bt .id-btn{flex:1;padding:11px 6px}.id-btn.hot{background:linear-gradient(180deg,#ff8ad0,#d64ab0);color:#fff;box-shadow:0 3px 0 #8a1a70}.id-btn.hot:disabled{background:#2e3352;color:#7a80a8;box-shadow:0 3px 0 #1c2038}
.id-ga .pr{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 10px;margin-top:10px;font-size:10.5px;font-weight:700}
.id-inv{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:5px}.id-inv .iv{background:#1a1d31;border:1.5px solid var(--rc);border-radius:10px;padding:7px 3px;text-align:center;line-height:1.25;min-width:0}.id-inv .iv b{display:block;font-size:10.5px;color:#fff;word-break:keep-all}.id-inv .iv small{font-size:9.5px;color:var(--rc);font-weight:700}.id-inv .iv.no{opacity:.35;border-style:dashed}.id-inv .iv.eq{box-shadow:0 0 0 1px var(--rc),0 0 12px var(--rc)}
.id-gc{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px;margin:12px 0 4px;max-height:52vh;overflow:auto}
.id-gc .gc{background:radial-gradient(circle at 50% 20%,color-mix(in srgb,var(--rc) 35%,#1a1d31),#1a1d31 75%);border:1.5px solid var(--rc);border-radius:12px;padding:8px 4px;line-height:1.25;opacity:0;animation:gcin .45s cubic-bezier(.2,1.4,.4,1) forwards}.id-gc .gc .gi{font-size:22px}.id-gc .gc b{display:block;font-size:11px;color:#fff;margin-top:2px;word-break:keep-all}.id-gc .gc small{font-size:9.5px;color:var(--rc);font-weight:800}
.id-gc .gc.r3,.id-gc .gc.r4{box-shadow:0 0 14px var(--rc);animation:gcin .45s cubic-bezier(.2,1.4,.4,1) forwards,gcglow 1.2s .5s infinite alternate}
@keyframes gcin{0%{opacity:0;transform:rotateY(90deg) scale(.6)}100%{opacity:1;transform:none}}@keyframes gcglow{to{box-shadow:0 0 24px var(--rc)}}
.id-pop .box.r3{border-color:#ffa52e;box-shadow:0 0 40px rgba(255,165,46,.45)}.id-pop .box.r4{border-color:#ff3d6a;box-shadow:0 0 50px rgba(255,61,106,.55)}.id-pop .lg{font-size:15px;font-weight:900;margin:8px 0 0}
.id-pop .box{max-width:420px!important}.id-pop .id-btn{margin-top:14px;width:100%;font-size:15px}
`};
})();
