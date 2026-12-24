(() => {
  'use strict'
  const one = s => document.querySelector(s)
  const all = s => [...document.querySelectorAll(s)]
  const html = document.documentElement
  const home = one('#folio'), rail = one('.rail'), dock = one('.dock'), reader = one('.reader')
  const pane = one('.scroll'), viewer = one('#viewer')
  const pages = new Map(all('[data-page]').map(p => [p.dataset.page, p]))
  const keys = [...pages.keys()].filter(key => key !== 'about')
  const compact = matchMedia('(max-width:740px)')
  const reduce = matchMedia('(prefers-reduced-motion:reduce)')
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)')
  const base = location.href.split('#')[0], homeTitle = document.title
  const serial = n => String(n).padStart(2,'0')
  const link = e => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey
  let current = '', origin = null, savedTop = 0, generation = 0, resizeFrame = 0
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

  const films=all('.movie video')
  const pauseFilms=()=>films.forEach(v=>v.pause())
  function showFilm(video,on){
    const area=video.closest('.study'), button=area.querySelector('.play-study')
    area.querySelector('.plates').hidden=on
    area.querySelector('.movie').hidden=!on
    button.setAttribute('aria-expanded',String(on))
    button.textContent=on?'Show photograph':button.dataset.label
    if(on)video.play().catch(()=>{})
    else video.pause()
  }
  for(const video of films){
    video.closest('.study').querySelector('.play-study').addEventListener('click',()=>{
      showFilm(video,video.parentElement.hidden)
    })
    const buttons=[...video.parentElement.querySelectorAll('[data-time]')]
    for(const b of buttons)b.addEventListener('click',()=>{
      video.currentTime=Number(b.dataset.time)
      video.play().catch(()=>{})
    })
    video.addEventListener('timeupdate',()=>{
      const active=buttons.findLast(b=>Number(b.dataset.time)<=video.currentTime)
      for(const b of buttons){
        if(b===active)b.setAttribute('aria-current','true')
        else b.removeAttribute('aria-current')
      }
    })
  }
  viewer.addEventListener('toggle',()=>{if(viewer.open)pauseFilms()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseFilms()})
  reduce.addEventListener('change',pauseFilms)

  // The middle row contains the actual homepage. Reserve separate space
  // for its projected edge and label before fitting the two preview prints.
  function measure() {
    if (reader.hidden) return
    const w = Math.max(1,home.offsetWidth), h = Math.max(1,home.offsetHeight)
    const lane = compact.matches ? 0 : reader.offsetLeft
    const mid = compact.matches ? innerHeight/2 : reader.offsetTop+reader.offsetHeight/2
    const height = reader.offsetHeight
    const scale = compact.matches ? .27 : Math.min(lane*.82/w,height*.31/h)
    const y = mid - (compact.matches ? 0 : 17)
    const indexHeight = Math.ceil(h*scale*1.24) + 48
    home.style.setProperty('--hub', (compact.matches ? w*.12 : lane*.45) + 'px')
    home.style.setProperty('--center', (y+window.scrollY) + 'px')
    home.style.setProperty('--ratio', scale)
    home.style.setProperty('--peek',scale*1.069)
    rail.style.setProperty('--index-height',indexHeight+'px')
    rail.style.setProperty('--print-width',Math.max(0,Math.min(lane*.62,(height-indexHeight)*.52))+'px')
    if (compact.matches) html.classList.remove('peeking')
  }
  function resize() {
    if(reader.hidden)return
    html.classList.add('resizing')
    measure()
    cancelAnimationFrame(resizeFrame)
    resizeFrame=requestAnimationFrame(()=>requestAnimationFrame(()=>html.classList.remove('resizing')))
  }
  window.addEventListener('resize',resize)
  document.fonts.ready.then(resize)
  function peek(on){
    if(!current||compact.matches)return
    html.classList.toggle('peeking',on)
  }
  dock.addEventListener('pointerenter',()=>{if(finePointer.matches)peek(true)})
  dock.addEventListener('pointerleave',()=>peek(false))
  dock.addEventListener('focus',()=>{if(dock.matches(':focus-visible'))peek(true)})
  dock.addEventListener('blur',()=>peek(false))

  function setProject(id){
    films.forEach(v=>showFilm(v,false))
    for(const [key,el] of pages) el.hidden = id!==key
    for(const a of all('#folio [data-to]')){
      if(a.dataset.to===id)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    const n=keys.indexOf(id)
    one('.turn').hidden=n<0
    one('.about-back').hidden=n>=0
    for(const preview of all('.neighbor'))preview.hidden=n<0
    if(n>=0){
      one('.count').textContent=serial(n+1)+' / '+serial(keys.length)
      for(const [selector,side,delta] of [['.prev','.above',-1],['.next','.below',1]]){
        const a=one(selector), preview=one(side)
        const key=keys[(n+keys.length+delta)%keys.length]
        const cover=one('.entry[data-to="'+key+'"] .cover')
        const title=pages.get(key).querySelector('h2').textContent
        a.href=preview.href='#'+key
        a.dataset.to=preview.dataset.to=key
        preview.querySelector('img').src=cover.dataset.preview
        preview.querySelector('.caption').textContent=title
        preview.setAttribute('aria-label',a.getAttribute('aria-label')+' — '+title)
      }
    }
    const article=pages.get(id)
    const heading=article.querySelector('h2')
    pane.scrollTop=0
    document.title=heading.textContent+' — '+one('h1').textContent
    return heading
  }

  function openPage(id){
    const old=current
    const fresh=reader.hidden
    generation++
    current=id
    if(fresh){
      origin=one('.entry[data-to="'+id+'"]')||one('.info [data-to="'+id+'"]')
      savedTop=window.scrollY
      home.inert=true
      html.classList.add('locked')
      reader.hidden=rail.hidden=false
    }
    reader.inert=rail.inert=false
    const heading=setProject(id)
    if(!old){
      measure()
      // Commit the initial projection before starting the entry transition.
      void reader.offsetWidth
      html.classList.add('present')
    }else if(!reduce.matches){
      const page=pages.get(id)
      page.animate([{opacity:.24,transform:'translateX(9px)'},{opacity:1,transform:'translateX(0)'}],{duration:185,easing:'ease-out'})
    }
    heading.focus({preventScroll:true})
  }
  function closePage(){
    pauseFilms()
    const ticket=++generation
    current=''
    const complete=()=>{
      if(generation!==ticket)return
      rail.hidden=reader.hidden=true
      home.inert=false
      html.classList.remove('locked')
      for(const a of all('#folio [data-to][aria-current]'))a.removeAttribute('aria-current')
      document.title=homeTitle
      window.scrollTo(0,savedTop)
      origin?.focus({preventScroll:true})
    }
    rail.inert=reader.inert=true
    html.classList.remove('present','peeking')
    if(reduce.matches)return complete()
    const moves=[...home.getAnimations(),...reader.getAnimations()]
    Promise.allSettled(moves.map(t=>t.finished)).then(complete)
  }
  function render(){
    const key=location.hash.slice(1)
    const dest=pages.has(key)?key:''
    if(dest===current)return
    if(viewer.open)viewer.close()
    if(dest)openPage(dest)
    else closePage()
  }
  function go(id){
    if(id===current){pane.scrollTop=0;return}
    if(!current)history.pushState({viaIndex:true},'',base+'#'+id)
    else history.replaceState(history.state,'',base+'#'+id)
    render()
  }
  function back(){
    if(!current)return
    if(history.state?.viaIndex)history.back()
    else { history.replaceState(null,'',base);render() }
  }
  for(const a of all('[data-to]')){
    a.addEventListener('click',e=>{
      if(!link(e))return
      e.preventDefault()
      go(a.dataset.to)
    })
  }
  for(const a of all('.return,.dock,.about-back')){
    a.addEventListener('click',e=>{
      if(!link(e))return
      e.preventDefault()
      back()
    })
  }
  window.addEventListener('popstate',render)
  window.addEventListener('hashchange',render)
  window.addEventListener('keydown',e=>{
    if(document.fullscreenElement||!current||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||viewer.open)return
    if(e.key==='Escape'){e.preventDefault();back();return}
    if(e.target.tagName==='VIDEO')return
    if(current!=='about'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      e.preventDefault()
      go(one(e.key==='ArrowLeft'?'.prev':'.next').dataset.to)
    }
  })
  render()
})()
