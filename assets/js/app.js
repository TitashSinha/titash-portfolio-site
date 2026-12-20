const all = s => [...document.querySelectorAll(s)]
const switches = all('#mode,#show-edits,.note-toggle')
function read(key){try{return sessionStorage.getItem(key)}catch{return null}}
function write(key,value){try{sessionStorage.setItem(key,value)}catch{}}
function editing(on){
  document.body.classList.toggle('editing',on)
  switches.forEach(button=>{
    button.setAttribute('aria-pressed',on)
    const state=button.querySelector('.state')
    if(state)state.textContent=on?'On':'Off'
    else button.textContent=on?'Hide editor’s note':'Editor’s note available'
  })
  all('.edit').forEach(el=>el.hidden=!on)
}
function restore(){editing(read('portfolio-editor')==='true')}
restore()
addEventListener('pageshow',restore)
switches.forEach(button=>button.onclick=()=>{
  const on=button.getAttribute('aria-pressed')!=='true'
  editing(on)
  write('portfolio-editor',String(on))
})
const archive=document.querySelector('#archive')
const filters=all('[data-filter]')
function filter(value){
  filters.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===value))
  all('[data-type]').forEach(a=>a.hidden=value!=='0'&&!a.dataset.type.includes(value))
  write('archive-filter',value)
}
filters.forEach(b=>b.onclick=()=>filter(b.dataset.filter))
function openArchive(){
  if(!archive||!/^#(row-|archive)/.test(location.hash))return
  archive.open=true
  filter(read('archive-filter')||'0')
  const row=document.getElementById(location.hash.slice(1))
  if(row?.hidden)filter('0')
  if(row)requestAnimationFrame(()=>{row.scrollIntoView({block:row===archive?'start':'center'});if(row!==archive)row.focus({preventScroll:true})})
}
openArchive()
addEventListener('hashchange',openArchive)
const from=new URLSearchParams(location.search).get('from')
all('.return').forEach(a=>{
  if(from==='experience'){
    a.href='../index.html#experience'
    a.textContent='← Employment records'
  }else if(from==='archive'||a.hash==='#archive'){
    a.href='../index.html#row-'+location.pathname.split('/').pop().split('.')[0]
    a.textContent='← Browse more work'
  }
})

const sections=all('main>section[id]')
function highlight(){
  const active=sections.filter(s=>s.getBoundingClientRect().top<innerHeight*.4).pop()
  if(!active)return
  all('nav a').forEach(a=>a.dataset.id===(active.id==='experience'?'about':active.id)?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
}
addEventListener('scroll',highlight,{passive:true})
highlight()
document.querySelector('#copy')?.addEventListener('click',async()=>{
  const status=document.querySelector('[role=status]')
  const address=document.querySelector('#copy').previousElementSibling
  try{
    await navigator.clipboard.writeText(address.textContent)
    status.textContent='Copied. The rest is between you and your inbox.'
  }catch{
    clearBurst()
    getSelection().selectAllChildren(address)
    status.textContent='Address selected. Use your copy shortcut.'
    return
  }
  celebrate(document.querySelector('#copy'))
})
const wide=matchMedia('(min-width:901px)')
all('.scrap').forEach(el=>{
  const handle=el.querySelector('button')
  let x=0,y=0,start,z=3
  function move(a,b){
    const r=el.getBoundingClientRect()
    x=Math.max(x+10-r.left,Math.min(a,x+innerWidth-28-r.right))
    y=Math.max(-55,Math.min(b,65))
    el.style.translate=x+'px '+y+'px'
    all('.scrap').forEach(s=>s.style.zIndex='')
    el.style.zIndex=z
  }
  handle.onpointerdown=e=>{
    if(!wide.matches)return
    start=[e.clientX-x,e.clientY-y]
    handle.setPointerCapture(e.pointerId)
  }
  handle.onpointermove=e=>{
    if(start&&handle.hasPointerCapture(e.pointerId))move(e.clientX-start[0],e.clientY-start[1])
  }
  handle.onlostpointercapture=()=>start=null
  handle.onkeydown=e=>{
    const delta={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]}[e.key]
    if(delta){e.preventDefault();move(x+delta[0],y+delta[1])}
  }
  function reset(){
    x=y=0
    el.style.translate=el.style.zIndex=''
    handle.disabled=!wide.matches

  }
  reset()
  addEventListener('resize',reset)
  document.querySelector('#reset').addEventListener('click',reset)
})
const legacy={ '#links':'contact','#summary':'about' }
if(legacy[location.hash])document.getElementById(legacy[location.hash])?.scrollIntoView()



// Music and pencil are independent. The MP3 itself has been attenuated for phones.
const still=matchMedia('(prefers-reduced-motion: reduce)')
const fine=matchMedia('(pointer: fine) and (hover: hover)')
const soundButton=document.querySelector('#background-sound')
const track=new Audio()
track.loop=true
track.preload='none'
track.src=new URL('../audio/beloved.mp3',document.currentScript.src).href
soundButton.title='Beloved by Roa · via Chosic'
let musicOn=true, fadeFrame, retry=false
try{musicOn=localStorage.getItem('portfolio-music')!=='off'}catch{}
let fadeLevel=0,duck=1,mobileGain
track.volume=0
const needsGain=track.volume!==0
function applyLevel(){
  if(mobileGain)mobileGain.gain.value=fadeLevel*duck
  else track.volume=fadeLevel*duck
}
function prepareGain(){
  if(!needsGain||mobileGain||location.protocol==='file:')return
  try{
    unlock()
    const node=context.createMediaElementSource(track)
    mobileGain=context.createGain()
    node.connect(mobileGain).connect(context.destination)
    applyLevel()
  }catch{}
}
track.addEventListener('loadedmetadata',()=>{
  const pos=Number(read('track-time'))
  if(pos>0 && pos<track.duration)track.currentTime=pos
},{once:true})
function pauseMusic(){
  cancelAnimationFrame(fadeFrame)
  if(track.currentTime)write('track-time',String(track.currentTime))
  track.pause()
  fadeLevel=0
  applyLevel()
}
function fadeMusic(target){
  cancelAnimationFrame(fadeFrame)
  const start=performance.now(), initial=fadeLevel
  function step(t){
    const fraction=Math.max(0,Math.min(1,(t-start)/(target?950:340)))
    fadeLevel=initial+(target-initial)*fraction
    applyLevel()
    if(fraction<1)fadeFrame=requestAnimationFrame(step)
    else if(!target)pauseMusic()
  }
  fadeFrame=requestAnimationFrame(step)
}
let attempt=0
const musicTip=document.getElementById('music-tip')
let tipShown=false
function hideMusicTip(){
  if(musicTip)musicTip.hidden=true
}
function musicLabel(label){
  if(label!=='Play')hideMusicTip()
  soundButton.setAttribute('aria-pressed',String(label==='On'))
  soundButton.querySelector('span').textContent=label
}
function syncMusic(){
  const id=++attempt
  retry=false
  if(document.hidden)return pauseMusic()
  if(!musicOn){
    musicLabel('Off')
    return track.paused?pauseMusic():fadeMusic(0)
  }
  cancelAnimationFrame(fadeFrame)
  if(track.paused){
    musicLabel('Play')
    track.preload='auto'
    if(!fadeLevel){fadeLevel=.001;applyLevel()}
  }
  track.play().then(()=>{
    if(id!==attempt||!musicOn||document.hidden)return
    musicLabel('On')
    fadeMusic(1)
  }).catch(()=>{
    if(id!==attempt||!musicOn)return
    retry=true
    musicLabel('Play')
    if(musicTip&&!tipShown&&!document.hidden){
      tipShown=true
      musicTip.hidden=false
      setTimeout(hideMusicTip,15000)
    }
  })
}
soundButton.onclick=()=>{
  musicOn=retry||track.paused||!musicOn
  try{localStorage.setItem('portfolio-music',musicOn?'on':'off')}catch{}
  syncMusic()
}
syncMusic()

let context, sample, pencil
function unlock(){
  try{
    context ||= new AudioContext()
    if(context.state!=='running')context.resume().catch(()=>{})
    if(!sample){
      const bytes=atob(window.portfolioSounds.pen)
      sample=context.createBuffer(1,bytes.length/2,32000)
      const data=sample.getChannelData(0)
      for(let i=0;i<data.length;i++){
        const value=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8)
        data[i]=(value>=32768?value-65536:value)/32768
      }
    }
  }catch{}
}
function stopPen(){
  if(pencil){pencil.stop();pencil.disconnect();pencil=null}
}
function scratch(){
  if(still.matches||document.hidden)return
  try{
    unlock()
    if(!sample)return
    stopPen()
    const pen=context.createBufferSource()
    pen.buffer=sample
    pen.connect(context.destination)
    pen.onended=()=>{pen.disconnect();if(pencil===pen)pencil=null}
    pen.start()
    pencil=pen
    // A blocked context must never play a stale stroke later.
    setTimeout(()=>{if(pencil===pen)stopPen()},760)
  }catch{}
}
function userGesture(e){
  if(musicOn||soundButton.contains(e.target))prepareGain()
  if(musicOn&&(retry||track.paused)&&!soundButton.contains(e.target))syncMusic()
  if(!still.matches&&(e.target.closest?.('#mode,#show-edits,.note-toggle')||document.querySelector('.edit:not([hidden])')))unlock()
}
for(const type of ['pointerdown','keydown','click','touchend'])document.addEventListener(type,userGesture,true)

const edits=all('.edit').map(note=>{
  const del=note.querySelector('del')
  let ink
  if(del){
    ink=document.createElement('span')
    ink.className='ink-line'
    ink.append(...del.childNodes)
    del.append(ink)
    for(const node of [...note.childNodes]){
      if(node===del||node.nodeName==='BR')continue
      const span=document.createElement('span')
      span.className='explanation'
      node.replaceWith(span)
      span.append(node)
    }
  }else note.classList.add('hand-edit')
  return {note,ink,played:false,region:note.closest('section,article')}
})
let busy=false
function complete(edit){
  edit.played=true
  edit.note.classList.remove('waiting','drawing')
  edit.note.classList.add('finished')
}
function checkEdits(){
  if(document.hidden||busy||still.matches)return
  const top=document.querySelector('header').offsetHeight
  const middle=(innerHeight+top)/2
  const ready=edits.filter(e=>{
    if(e.played||e.note.hidden)return false
    const r=(e.ink||e.note).getBoundingClientRect()
    const section=e.region.getBoundingClientRect()
    const visible=r.bottom>top&&r.top<innerHeight
    const here=section.top<middle&&section.bottom>middle
    return visible&&(here||Math.abs((r.top+r.bottom)/2-middle)<innerHeight*.23)
  })
  if(!ready.length)return
  const edit=ready[0]
  busy=true
  edit.played=true
  const bounds=edit.note.getBoundingClientRect()
  const line=(edit.ink||edit.note).getClientRects()[0]
  if(line){
    edit.note.style.setProperty('--pen-start',Math.max(0,line.left-bounds.left)+'px')
    edit.note.style.setProperty('--pen-end',Math.min(bounds.width-24,line.right-bounds.left-10)+'px')
    edit.note.style.setProperty('--pen-top',(line.top-bounds.top+line.height/2-22)+'px')
  }
  edit.note.classList.add('drawing')
  scratch()
  setTimeout(()=>{complete(edit);busy=false;checkEdits()},720)
}
function refreshEdits(){
  for(const edit of edits){
    if(edit.note.hidden){
      if(edit.played)complete(edit)
      stopPen()
    }else if(still.matches||edit.played)complete(edit)
    else edit.note.classList.add('waiting')
  }
  requestAnimationFrame(checkEdits)
}
const changes=new MutationObserver(refreshEdits)
edits.forEach(({note})=>changes.observe(note,{attributes:true,attributeFilter:['hidden']}))
refreshEdits()
addEventListener('scroll',checkEdits,{passive:true})
addEventListener('resize',checkEdits)
document.fonts.ready.then(checkEdits)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){attempt++;stopPen();pauseMusic();hideSpark()}
  else{syncMusic();checkEdits()}
})
addEventListener('pagehide',()=>{stopPen();pauseMusic()})
addEventListener('pageshow',e=>{if(e.persisted){syncMusic();checkEdits()}})



let burst, animation, burstTimer, restoreFrame
// Respect reduced motion unless this visitor opts in to the copy celebration.
const confettiControl=document.querySelector('#allow-confetti')
if(confettiControl){
  try{confettiControl.checked=localStorage.getItem('ts-confetti')!=='off'}catch{}
  confettiControl.addEventListener('change',()=>{
    try{localStorage.setItem('ts-confetti',confettiControl.checked?'on':'off')}catch{}
    if(!confettiControl.checked)clearBurst()
  })
}
function clearBurst(){
  clearTimeout(burstTimer)
  animation?.destroy()
  animation=null
  burst?.remove()
  burst=null
  cancelAnimationFrame(restoreFrame)
  if(duck===1)return
  const started=performance.now(),start=duck
  function restore(t){
    const progress=Math.min(1,Math.max(0,(t-started)/280))
    duck=start+(1-start)*progress
    applyLevel()
    if(progress<1)restoreFrame=requestAnimationFrame(restore)
  }
  restoreFrame=requestAnimationFrame(restore)
}
// Shubh Dubey, Confetti. https://lottiefiles.com/free-animation/confetti-3ofTs67sBx
// https://lottiefiles.com/page/license
function celebrate(button){
  if(!confettiControl?.checked||!window.lottie||!window.confettiData)return
  clearBurst()
  cancelAnimationFrame(restoreFrame)
  const box=button.getBoundingClientRect()
  const width=Math.min(innerWidth,900,Math.max(240,(box.top-52)*16/9))
  const left=Math.max(0,Math.min(innerWidth-width,box.left+box.width/2-width/2))
  burst=document.createElement('div')
  burst.className='confetti'
  burst.style.width=width+'px'
  burst.style.left=left+'px'
  burst.style.bottom=(innerHeight-box.top+2)+'px'
  burst.setAttribute('aria-hidden','true')
  document.body.append(burst)
  try{
    animation=window.lottie.loadAnimation({
      container:burst,renderer:'svg',loop:false,autoplay:false,
      animationData:JSON.parse(JSON.stringify(window.confettiData))
    })
    const current=animation
    const finish=()=>{if(animation===current)clearBurst()}
    current.addEventListener('complete',finish)
    current.addEventListener('data_failed',finish)
    burstTimer=setTimeout(finish,current.getDuration()*1000+450)
    duck=0.2
    applyLevel()
    current.play()
  }catch{clearBurst()}
}
addEventListener('pagehide',clearBurst)
const desk=document.querySelector('.desk')
const spark=document.createElement('span')
spark.className='desk-spark'
spark.setAttribute('aria-hidden','true')
function hideSpark(){spark.remove()}
if(desk){
  desk.addEventListener('pointermove',e=>{
    if(still.matches||!fine.matches||e.pointerType!=='mouse'||e.buttons||!getSelection()?.isCollapsed){
      hideSpark()
      return
    }
    if(!spark.isConnected)document.body.append(spark)
    const x=e.clientX+(e.clientX>innerWidth-42?-34:18)
    spark.style.transform='translate('+x+'px,'+(e.clientY-19)+'px)'
  })
  for(const event of ['pointerleave','pointerdown','pointercancel','gotpointercapture','dragstart'])desk.addEventListener(event,hideSpark)
  document.addEventListener('selectionchange',()=>{if(!getSelection()?.isCollapsed)hideSpark()})
  for(const event of ['scroll','blur','keydown'])addEventListener(event,hideSpark)
  fine.addEventListener('change',hideSpark)
}
const heading=document.querySelector('#campaigns h3')||all('.filters button').find(b=>b.textContent.toLowerCase()==='creative campaigns')
if(heading){
  const label=document.createElement('span')
  label.className='campaign-label'
  label.append(...heading.childNodes)
  heading.append(label)
  if(!still.matches&&'IntersectionObserver' in window){
    label.classList.add('undrawn')
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){
        label.classList.remove('undrawn')
        observer.disconnect()
      }
    })
    observer.observe(heading)
  }
}
still.addEventListener('change',()=>{
  if(still.matches){
    clearBurst();hideSpark();stopPen()
    document.querySelector('.undrawn')?.classList.remove('undrawn')
    refreshEdits()
  }
})



// Save only catalogue IDs. Resolve titles and links from the site's own markup.
const recentKey='opened-work-v2'
const board=document.querySelector('#recent-files')
const catalog=all('#work a.folder,#campaigns .strip a,#archive .archive a')
const entryId=a=>a.getAttribute('href').split('?')[0]
function historyList(){
  try{
    const list=JSON.parse(read(recentKey)||'[]')
    return Array.isArray(list)?list:[]
  }catch{return []}
}
function record(id){
  write(recentKey,JSON.stringify([id,...historyList().filter(x=>x!==id)]))
}
function displayFiles(){
  if(!board)return
  board.replaceChildren()
  for(const id of historyList()){
    const source=catalog.find(a=>entryId(a)===id)
    if(!source)continue
    const card=document.createElement('a')
    const title=source.querySelector('h3,strong')
    const label=source.querySelector('.deliverable,span:not(.cue)')
    const text=(title?.textContent||source.firstChild.nextSibling.textContent).replace('↗','').trim()
    const [brand,kind]=text.split(' · ')
    const name=document.createElement('b')
    name.textContent=brand
    const type=document.createElement('span')
    type.textContent=kind||label?.firstChild.textContent.replace('↗','').trim()||''
    card.href=id.startsWith('projects/')?id+'?from=desk':source.href
    card.append(name,type)
    card.onclick=()=>record(id)
    board.append(card)
  }
  const total=board.childElementCount
  document.querySelector('#desk-count').textContent=total
  document.querySelector('#empty-desk').hidden=total>0
}
if(board){
  for(const a of catalog){
    const visit=()=>{record(entryId(a));displayFiles()}
    a.addEventListener('click',visit)
    a.addEventListener('auxclick',e=>{if(e.button===1)visit()})
  }
  displayFiles()
  addEventListener('pageshow',displayFiles)
  document.querySelector('#reset').addEventListener('click',()=>{
    write(recentKey,'[]')
    displayFiles()
    document.querySelector('#empty-desk').firstChild.textContent='All tidy. '
  })
}else{
  const id='projects/'+location.pathname.split('/').pop()
  if(document.querySelector('.case'))record(id)
  if(from==='desk')all('.return').forEach(a=>{
    a.href='../index.html#visitor-desk'
    a.textContent='← Back to your desk'
  })
}


