(() => {
  'use strict'
  const $ = s => document.querySelector(s)
  const all = s => [...document.querySelectorAll(s)]
  const viewer=$('#viewer')
  const unmodified=e=>e.button===0&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&!e.shiftKey
  // The image sequence belongs to the open project only. Full-size plates keep their legends.
  const image=$('#large'), stage=$('.stage'), lens=$('.zoom')
  let items=[],i=0,drag=null,moved=false
  function zoom(on,x=.5,y=.5){
    if(on&&!image.naturalWidth)return
    stage.classList.toggle('zoomed',on)
    lens.setAttribute('aria-label',on?'Fit image':'Zoom in')
    lens.querySelector('path').setAttribute('d','M16 16l5 5 M7 10.5H14M18 10.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 0 1 15 0'+(on?'':'M10.5 7V14'))
    image.removeAttribute('style')
    if(on){
      const w=stage.clientWidth,h=stage.clientHeight
      const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight)
      const ratio=Math.max(scale*2,Math.min(1.22,scale*3.6))
      image.style.width=Math.round(image.naturalWidth*ratio)+'px'
      image.style.height=Math.round(image.naturalHeight*ratio)+'px'
      stage.scrollTo(image.offsetWidth*x-w/2,image.offsetHeight*y-h/2)
    }else stage.scrollTo(0,0)
  }
  function view(n){
    i=(n+items.length)%items.length
    const a=items[i]
    zoom(false)
    image.alt=a.querySelector('img').alt
    image.src=a.href
    $('.view-title').textContent=a.closest('article').querySelector('h2').textContent
    $('.counter').textContent=(i+1)+' / '+items.length
    $('.legend p').textContent=a.nextElementSibling.textContent
    if(!viewer.open)viewer.showModal()
  }
  all('.picture').forEach(a=>a.addEventListener('click',e=>{
    if(!unmodified(e)||!viewer.showModal)return
    e.preventDefault()
    items=[...a.closest('article').querySelectorAll('.picture')]
    view(items.indexOf(a))
  }))
  $('.close').onclick=()=>viewer.close()
  $('.previous').onclick=()=>view(i-1)
  $('.following').onclick=()=>view(i+1)
  lens.onclick=()=>zoom(!stage.classList.contains('zoomed'))
  viewer.addEventListener('keydown',e=>{
    if(stage.classList.contains('zoomed'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();view(i+(e.key==='ArrowLeft'?-1:1))}
  })
  viewer.addEventListener('close',()=>zoom(false))
  window.addEventListener('resize',()=>{if(viewer.open)zoom(false)})
  stage.addEventListener('pointerdown',e=>{
    moved=false
    if(e.pointerType!=='mouse'||!stage.classList.contains('zoomed'))return
    drag={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop}
    stage.setPointerCapture(e.pointerId)
    stage.classList.add('dragging')
  })
  stage.addEventListener('pointermove',e=>{
    if(!drag)return
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY
    if(Math.abs(dx)+Math.abs(dy)>4)moved=true
    if(moved)stage.scrollTo(drag.left+dx,drag.top+dy)
  })
  stage.addEventListener('lostpointercapture',()=>{drag=null;stage.classList.remove('dragging')})
  stage.addEventListener('click',e=>{
    if(moved||!image.naturalWidth)return
    if(stage.classList.contains('zoomed'))return zoom(false)
    const b=stage.getBoundingClientRect()
    const s=Math.min(b.width/image.naturalWidth,b.height/image.naturalHeight)
    const x=.5+(e.clientX-b.left-b.width/2)/(image.naturalWidth*s)
    const y=.5+(e.clientY-b.top-b.height/2)/(image.naturalHeight*s)
    if(x<0||x>1||y<0||y>1)viewer.close()
    else zoom(true,x,y)
  })
})()
