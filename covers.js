/* Only the selected cover changes. The first photo stays underneath every frame. */
(() => {
  'use strict'
  const wall = document.querySelector('#folio')
  const toggle = document.querySelector('#motion')
  const entries = [...wall.querySelectorAll('.entry')]
  const order = entries.filter(a=>a.dataset.cycle).sort((a,b)=>a.dataset.cycle-b.dataset.cycle)
  const reduce = matchMedia('(prefers-reduced-motion:reduce)')
  const fine = matchMedia('(hover:hover) and (pointer:fine)')
  const visible = new Set()
  let active = null, hover = null, paused = false, cursor = 0, timer, version = 0

  const enabled = () => !wall.inert && !document.hidden && !paused && !reduce.matches
  function clear(){
    version++
    clearTimeout(timer)
    if(!active)return
    const entry=active
    active=null
    entry.classList.remove('playing')
    for(const layer of entry.querySelectorAll('.layer')){
      layer.classList.remove('shown')
      if(layer.tagName==='VIDEO')layer.pause()
      // Retain the last frame during the dissolve, then release the decoder.
      setTimeout(()=>layer.remove(),reduce.matches?0:420)
    }
  }
  function queue(delay){
    clear()
    if(!enabled()||!visible.size)return
    timer=setTimeout(()=>{
      if(!enabled())return
      if(hover&&visible.has(hover))return play(hover)
      for(let i=0;i<order.length;i++){
        const next=order[cursor]
        cursor=(cursor+1)%order.length
        if(visible.has(next))return play(next)
      }
    },delay)
  }
  function play(entry){
    const slot=entry.querySelector('.cover'), ticket=version
    const current=()=>ticket===version&&enabled()&&visible.has(entry)
    const end=()=>{if(ticket===version)queue(hover===entry?1800:1050)}
    active=entry
    entry.classList.add('playing')
    function put(layer){
      layer.className='layer'
      layer.setAttribute('aria-hidden','true')
      slot.append(layer)
    }
    function reveal(layer){
      if(!current())return
      for(const other of slot.querySelectorAll('.shown'))other.classList.remove('shown')
      layer.classList.add('shown')
    }
    if(entry.dataset.clip){
      const film=document.createElement('video')
      film.muted=film.defaultMuted=film.playsInline=true
      film.tabIndex=-1
      film.disablePictureInPicture=true
      film.disableRemotePlayback=true
      film.onplaying=()=>{if(current())reveal(film);else film.pause()}
      film.onended=end
      film.onerror=end
      film.src=entry.dataset.clip
      put(film)
      timer=setTimeout(end,11000)
      film.play().catch(end)
    }else{
      const frames=entry.dataset.frames.split(' ')
      const delay=frames.length===4?950:frames.length>1?1530:2100
      const show=async i=>{
        if(i===frames.length)return end()
        const im=new Image()
        im.alt=''
        im.src=frames[i]
        put(im)
        try{await im.decode()}catch{return end()}
        if(!current())return
        void im.offsetWidth
        reveal(im)
        timer=setTimeout(()=>show(i+1),delay)
      }
      show(0)
    }
  }

  // Resting over a project takes precedence over the slow, automatic sequence.
  function choose(entry){
    if(hover===entry||!enabled())return
    hover=entry
    if(active!==entry)queue(390)
  }
  function leave(entry){
    if(hover!==entry)return
    hover=null
    queue(900)
  }
  for(const entry of entries){
    entry.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&fine.matches)choose(entry)})
    entry.addEventListener('pointerleave',()=>leave(entry))
    entry.addEventListener('focus',()=>{if(entry.matches(':focus-visible'))choose(entry)})
    entry.addEventListener('blur',()=>leave(entry))
  }
  const observer=new IntersectionObserver(changes=>{
    for(const change of changes){
      const entry=change.target.closest('.entry')
      if(change.intersectionRatio>=.55)visible.add(entry)
      else visible.delete(entry)
    }
    if(hover&&!visible.has(hover))hover=null
    if(!active||!visible.has(active))queue(1100)
  },{threshold:[0,.55]})
  for(const entry of entries)observer.observe(entry.querySelector('.cover'))

  function reset(){
    hover=null
    const action=paused?'Play':'Pause'
    toggle.querySelector('span').textContent=action
    toggle.setAttribute('aria-label',action+' cover animations')
    toggle.title=action+' cover animations'
    toggle.classList.toggle('stopped',paused)
    queue(1050)
  }
  toggle.addEventListener('click',()=>{paused=!paused;reset()})
  document.addEventListener('visibilitychange',reset)
  reduce.addEventListener('change',reset)
  new MutationObserver(reset).observe(wall,{attributes:true,attributeFilter:['inert']})
  reset()
})()
