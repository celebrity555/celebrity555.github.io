'use strict';
const $ = selector => document.querySelector(selector);
const root = document.body;
const portrait = matchMedia('(max-aspect-ratio: 1/1)');
const save = (key, value) => { try { localStorage.setItem('dock.'+key, value) } catch {} };
const read = key => { try { return localStorage.getItem('dock.'+key) } catch { return null } };
let paused = read('paused') === 'yes' || matchMedia('(prefers-reduced-motion:reduce)').matches;
let mode = ['day','night'].includes(read('mode')) ? read('mode') : 'auto';
let weather = 0, day = true, count = 0, toastTime, catTime;
const weatherNames = ['晴','雨','雪'];
const visited = new Set();
function announce(message) {
  clearTimeout(toastTime);
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  toastTime = setTimeout(() => $('#toast').hidden = true, 2300);
}
function label(button,text,icon) {
  button.setAttribute('aria-label',text);
  button.title = text;
  if(icon) button.querySelector('use').setAttribute('href','#'+icon);
}
function timeOfDay(){
  const t = new Date(), h = t.getHours();
  const auto = mode==='auto';
  day = auto ? h>=6 && h<19 : mode==='day';
  const dusk = auto && (h===6 || h===18);
  root.classList.toggle('day',day);
  root.classList.toggle('dusk',dusk);
  root.classList.toggle('wet',weather!==0);
  const phase = dusk ? h===6?'日出':'黄昏' : day?'白昼':'月夜';
  $('time').textContent = String(h).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
  $('#season').textContent = phase+' · '+weatherNames[weather];
  label($('#light'),day?'切到月夜':'切到白昼',day?'moon':'sun');
  label($('#weather'),'切换天气 · '+weatherNames[(weather+1)%3]);
  label($('#motion'),paused?'播放动画':'暂停动画',paused?'play':'pause');
  root.classList.toggle('paused',paused);
  $('meta[name="theme-color"]').content = day ? '#0082c4':'#071948';
}
function flip() {
  mode=day?'night':'day'; save('mode',mode); timeOfDay();
  announce(day?'白昼 · 阳光落在码头上':'月夜 · 等一颗流星');
}
$('#light').onclick=flip;
$('#weather').onclick=()=>{weather=(weather+1)%3;timeOfDay();announce(['天晴了','湖面落雨','山里下雪了'][weather]);paint()};
$('#motion').onclick=()=>{paused=!paused;save('paused',paused?'yes':'no');timeOfDay();announce(paused?'动画已暂停':'动画已恢复');if(!paused)start()};
timeOfDay(); setInterval(timeOfDay,15000);

const pages={
  work:['01 / PROJECT','Works On My Machine','电脑 · 项目'],
  cabin:['02 / JOURNAL','一次失败的修复','小屋 · 手记'],
  book:['03 / NOTES','路径里的小陷阱','书本 · 笔记'],
  ideas:['04 / IDEAS','还没写成代码的想法','天空 · 灵感'],
  hill:['05 / YINGSHAN','山那边的英山','远山 · 英山'],
  cat:['06 / TABBY','摸摸猫','码头 · 猫猫']
};
const texts=['喵，给你挪个位置。','呼噜呼噜……','今天的代码跑通了吗？','再摸一下，就陪你调试。','把那个井号拿掉试试？'];
const answers={
  zh:'中文可以留下。试着找一个在网址里有特殊含义的符号。',
  space:'普通空格在这次实验里没有触发错误。试试另一个符号。',
  tree:'圣诞树可以留下。它在单独的目录名里也通过了测试。',
  hash:'猜中了！直接拼接文件 URL 时，# 后面的内容会被当成片段。换用 pathToFileURL，井号会被编码为 %23，11 个样例全部通过。'
};
const panel=$('dialog'), article=$('#body');
function visit(id){
  $('#bubble').hidden=true;
  if(id==='cat') {
    if(panel.open) panel.close();
    clearTimeout(catTime);
    const bubble=$('#bubble');
    bubble.textContent=texts[count++%texts.length];bubble.hidden=false;
    $('.cat span').style.visibility='hidden';
    catTime=setTimeout(()=>{bubble.hidden=true;$('.cat span').style.visibility=''},2800);
    hearts=paused?[]:[0,1,2,3].map(i=>({at:elapsed+i*.14,x:Math.random()-.5}));
    return;
  }
  $('#eyebrow').textContent=pages[id]?.[0]||'LAKESIDE / MAP';
  $('#title').textContent=pages[id]?.[1]||'探索地图';
  if(id==='guide'){
    article.innerHTML='<div class="places"></div><p class="note">也可以直接点击风景里的物件。时钟使用你的本地时间，雨雪是场景特效。</p><button class="action" id="auto">跟随本地时间</button>';
    for(const [key,val] of Object.entries(pages)){
      const btn=document.createElement('button');
      btn.innerHTML='<b>'+(visited.has(key)?'✓':val[0].slice(0,2))+'</b>'+val[2];
      btn.onclick=()=>enter(key);
      $('.places').append(btn);
    }
    $('#auto').onclick=()=>{mode='auto';save('mode',mode);timeOfDay();panel.close();announce('已跟随本地时间')};
  }else{
    article.replaceChildren($('#'+id).content.cloneNode(true));
    if(id==='book') for(const guess of article.querySelectorAll('[data-guess]')){
      guess.onclick=()=>{
        for(const b of article.querySelectorAll('[data-guess]')) b.setAttribute('aria-pressed',String(b===guess));
        $('#answer').textContent=answers[guess.dataset.guess];
      };
    }
    if(id==='hill') $('#change').onclick=()=>{panel.close();flip()};
  }
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  $('#close').focus({preventScroll:true});
}
function enter(id){
  visited.add(id);
  document.querySelector('[data-place="'+id+'"]').classList.add('visited');
  visit(id);
}
for (const spot of document.querySelectorAll('.spot'))spot.onclick=()=>enter(spot.dataset.place);
$('#guide').onclick=()=>visit('guide');
$('#close').onclick=()=>panel.close();
panel.addEventListener('click',e=>{if(e.target===panel) panel.close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#bubble').hidden=true});

// Draw the moving details at pixel scale. The two backgrounds stay fixed.
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let W,H,mobile,elapsed=0,last=0,frame=0,hearts=[];
const particles=Array.from({length:190},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
function dot(x,y,w,h,color,alpha=1){
  ctx.globalAlpha=alpha;ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function paint(){
  if(!W)return;
  const t=elapsed;
  ctx.clearRect(0,0,W,H);
  for(let i=0;i<particles.length;i++){
    const [a,b,c,d]=particles[i];
    if(i<45){
      const x=(mobile?.04:.035)+a*(mobile?.82:.5);
      const y=mobile?.532+.085*b:.616+.096*b;
      const opacity=Math.pow((1+Math.cos(t*(1+c)+80*d))*.5,4);
      dot(x*W+4*Math.sin(t+c*22),y*H,3+10*d,1,'#fff5ad',opacity*.54);
    }
    if(i<20 && !day && !weather){
      const x=a*W,y=b*H*.365,v=Math.pow(.5+.5*Math.sin(t*1.8+c*40),6);
      dot(x-1,y,3,1,'#fff4cf',v*.82);dot(x,y-1,1,3,'#fff4cf',v*.82);
    }
    if(weather===1){
      const x=((a-t*.15)%1+1)%1*W,y=(b+t*(.74+.34*c))%1*H;
      dot(x,y,1,4+c*5,'#dbeaff',.2+.34*d);dot(x-1,y+4+c*5,1,3,'#dbeaff',.25);
    }else if(weather===2){
      dot(a*W+7*Math.cos(t+b*30),(b+t*(.037+.056*c))%1*H,1+d,1+d,'#fffffe',.36+.6*c);
    }else if(i<12){
      dot((.16*a+.07)*W+11*Math.sin(.8*t+44*b),H*(.72+.2*b)+9*Math.cos(t*.6+55*c),2,2,'#ffdf6b',.5+.48*Math.cos(t+d*17));
    }
  }
  if(!day&&!weather){
    const p=(t+6)%10;
    if(p<.9) for(let j=0;j<22;j++) dot(W*.69-p*W*.33+j*2,H*(.005+.23*p)-j,2,1,'#fff3bc',(1-j/22)*Math.sin(p/.9*Math.PI));
  }else if(day&&!weather){
    for(let i=0;i<3;i++){
      const x=W+42-((t+6)%24)/24*(W+105)+i*15,y=H*.287+Math.sin(t*.6+i)*6+i*3;
      for(let j=-4;j<=4;j++)dot(x+j,y+Math.abs(j)*Math.sin(t*5+i)*.65,1,1,'#0f3557',.85);
    }
  }
  const cx=mobile?.81:.868,cy=mobile?.683:.677;
  dot(cx*W,cy*H,1+Math.floor(t*5%9),1,'#91ffcf',.95);
  for(const heart of hearts){
    const u=t-heart.at;
    if(u<0||u>1)continue;
    ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,y)=>{
      [...row].forEach((pixel,x)=>{if(pixel==='1') dot((mobile?.56:.73)*W+heart.x*40+x,(mobile?.63:.61)*H-u*37+y,1,1,'#ff9397',1-u*u)});
    });
  }
}
function size(){
  mobile=portrait.matches;
  W=canvas.width=mobile?300:624;
  H=canvas.height=mobile?570:351;
  paint();
}
function start(){
  cancelAnimationFrame(frame);last=performance.now();
  function tick(now){
    if(paused||document.hidden)return;
    if(now-last>=40){elapsed+=Math.min(.1,(now-last)/1000);last=now;paint()}
    frame=requestAnimationFrame(tick);
  }
  if(!paused&&!document.hidden)frame=requestAnimationFrame(tick);
}
size();start();
portrait.addEventListener('change',size);
document.addEventListener('visibilitychange',start);
