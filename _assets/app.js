const $ = id => document.getElementById(id);
function menu(open) {
  $('links').classList.toggle('open', open);
  $('menu').setAttribute('aria-expanded', open);
}
$('menu').onclick = () => menu(!$('links').classList.contains('open'));
$('links').onclick = () => menu(false);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('links').classList.contains('open')) {
    menu(false);
    $('menu').focus();
  }
});

const recipes = [
  ['Neon Drift','cyan purple pink','00E7FF 7852FF FF38DE',0,0],
  ['Solar Flare','pink red orange sunset','FF299C FF363A FFAB28',1,112],
  ['Mint Circuit','green teal blue','4DFF90 00ECD0 308AFF',0,-91],
  ['Ice Field','blue cyan white','376EFF 57DFFF ECFFFF',2,-40],
  ['Golden Hour','orange yellow gold','FF580A FFB630 FFF494',1,158],
  ['Rose Quartz','purple pink white','C375FF FF88BA FFEAF1',2,45],
  ['Deep Space','navy blue purple','11207A 404AFF 952EFF',0,-16],
  ['Acid Rain','yellow green teal','EAFF32 58FF14 00D597',1,-140],
  ['Ember','red orange amber','B70920 FF4816 FF9425',2,133],
  ['Lagoon','blue teal green','064BDE 07D4D5 82FFB6',0,-70]
].map(([name,tags,hex,mode,hue])=>({name,tags,colors:hex.split(' ').map(c=>'#'+c),mode,hue}));
const modes = ['Wave','Pulse','Static'];
const gradient = r => 'linear-gradient(115deg,'+r.colors.join(',')+')';
if ($('query')) {
  function search(){
    const terms = $('query').value.toLowerCase().trim().split(/\s+/);
    const matches = recipes.filter(r => terms.every(t =>
      [r.name,r.tags,modes[r.mode],...r.colors].join(' ').toLowerCase().includes(t)));
    $('count').textContent = matches.length + (matches.length===1?' effect':' effects');
    $('results').innerHTML = matches.map(r => `<a href="index.html#effect-${recipes.indexOf(r)}"><i style="background:${gradient(r)}"></i><strong>${r.name} ↗</strong><span>${modes[r.mode]} · ${r.tags.split(' ').slice(0,3).join(' / ')}</span></a>`).join('') || '<p>No effects found. Try a color like blue or pink.</p>';
  }
  $('query').oninput = search;
  search();
}
if ($('studio')) {
  const tabs = [...document.querySelectorAll('[role=tab]')];
  let selected, mode, phase=0, paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys=[];
  for(let row=0; row<5; row++){
    let x=10;
    const widths=[[...Array(13).fill(1),2],[1.5,...Array(12).fill(1),1.5],[1.75,...Array(11).fill(1),2.25],[2.25,...Array(10).fill(1),2.75],[1.25,1.25,1.25,6.25,1.25,1.25,1.25,1.25]][row];
    widths.forEach(w=>{
      const key=document.createElementNS('http://www.w3.org/2000/svg','rect');
      const width=w*43-5;
      for(const [attr,v] of Object.entries({x,y:12+43*row,width,height:38,rx:6}))
        key.setAttribute(attr,v);
      $('keyboard').append(key);
      keys.push([key,(x+width/2)/660]);
      x+=w*43;
    });
  }
  function paint(){
    const rgb=selected.colors.map(c=>c.slice(1).match(/../g).map(v=>parseInt(v,16)));
    const intensity=$('light').value/100*(mode===1?.58+.42*Math.cos(phase*2*Math.PI):1);
    for(const [key,x] of keys){
      const t=mode===0?1-Math.cos((x-phase)*2*Math.PI):x*2;
      const i=t<1?0:1;
      const color=rgb[i].map((c,k)=>Math.round((c+(rgb[i+1][k]-c)*(t-i))*intensity));
      key.setAttribute('fill','rgb('+color.join(',')+')');
    }
  }
  function update(){
    $('pattern').textContent=selected.name+' / '+modes[mode];
    $('level').textContent=$('light').value+'%';
    $('period').disabled=mode===2;
    $('duration').textContent=mode===2?'Off':$('period').value+' s';
    $('pause').hidden=mode===2;
    $('pause').textContent=paused?'Play':'Pause';
    paint();
  }
  function setMode(i){
    mode=i;
    tabs.forEach((tab,n)=>{
      tab.setAttribute('aria-selected',n===i);
      tab.tabIndex=n===i?0:-1;
    });
    $('board').setAttribute('aria-labelledby',tabs[i].id);
    update();
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>setMode(i);
    tab.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const next=(i+(e.key==='ArrowRight'?1:2))%3;
      tabs[next].focus();
      setMode(next);
    };
  });
  function select(i){
    selected=recipes[i];
    $('palette').value=i;
    $('current').textContent=selected.name;
    $('photo').style.filter='hue-rotate('+selected.hue+'deg)';
    $('colors').innerHTML=selected.colors.map(c=>`<span style="--c:${c}">${c}</span>`).join('');
    [...$('swatches').children].forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
    setMode(selected.mode);
  }
  recipes.forEach((r,i)=>{
    $('palette').add(new Option(r.name,i));
    if(i>=5)return;
    const b=document.createElement('button');
    b.title=r.name;
    b.setAttribute('aria-label',r.name);
    b.style.background=gradient(r);
    b.onclick=()=>select(i);
    $('swatches').append(b);
  });
  $('palette').onchange=e=>select(+e.target.value);
  $('pause').onclick=()=>{paused=!paused;update()};
  $('period').oninput=$('light').oninput=update;
  $('export').onclick=()=>{
    const data={palette:selected.name,colors:selected.colors,motion:modes[mode],cycleSeconds:mode===2?0:+$('period').value,brightnessPercent:+$('light').value};
    const link=document.createElement('a');
    link.download='Aisynax-'+selected.name+'.json';
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  function loadRecipe(){
    const match=location.hash.match(/^#effect-(\d)$/);
    if(match){
      select(+match[1]);
      history.replaceState(null,'','#studio');
      $('studio').scrollIntoView();
    }
  }
  select(0);
  addEventListener('hashchange',loadRecipe);
  loadRecipe();
  let last=0;
  function animate(now){
    if(now-last>32){
      if(!paused && mode!==2){
        phase=(phase+Math.min(now-last,80)/(1000*$('period').value))%1;
        paint();
      }
      last=now;
    }
    requestAnimationFrame(animate);
  }
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting)frame=requestAnimationFrame(animate);
    else cancelAnimationFrame(frame);
  });
  let frame;
  observer.observe($('keyboard'));
  function estimate(){
    const amps=$('leds').value*.06*$('bright').value/100;
    $('amps').textContent=amps.toFixed(3)+' A';
    $('watts').textContent=(5*amps).toFixed(2)+' W';
    $('number').textContent=$('leds').value;
    $('percent').textContent=$('bright').value+'%';
  }
  $('leds').oninput=$('bright').oninput=estimate;
  estimate();
}
