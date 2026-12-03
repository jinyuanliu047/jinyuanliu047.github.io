(function () {
  'use strict';
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  root.dataset.nav = 'dock';
  root.classList.add('js');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var projects = Array.from(document.querySelectorAll('article[data-fields]'));
  var buttons = Array.from(document.querySelectorAll('[data-filter]'));
  var allowed = ['all', 'labor', 'political', 'finance'];
  var status = document.querySelector('.filter-status');
  var names = {all:'All research',labor:'Labor economics',political:'Political economy',finance:'Finance'};

  function setFilter(field, updateUrl, animate) {
    if (!allowed.includes(field)) field = 'all';
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.filter === field)); });
    var visible = [];
    projects.forEach(function (project) {
      var show = field === 'all' || project.dataset.fields.split(' ').includes(field);
      project.hidden = !show;
      if (show) visible.push(project);
    });
    document.querySelectorAll('.working-papers,.wip').forEach(function (section) {
      section.hidden = !Array.from(section.querySelectorAll('article')).some(function (article) { return !article.hidden; });
    });
    window.dispatchEvent(new Event('research-filter-change'));
    if (status) status.textContent = visible.length + ' project' + (visible.length === 1 ? '' : 's') + (field === 'all' ? '' : ' · ' + names[field]);
    document.querySelectorAll('[data-field-link]').forEach(function (link) {
      link.classList.toggle('selected', link.dataset.fieldLink === field);
    });
    if (animate && !reduced.matches) {
      visible.forEach(function (project, i) {
        project.dataset.visible = 'true';
        project.animate([{opacity:.25,transform:'translateY(15px)'},{opacity:1,transform:'translateY(0)'}], {duration:560,delay:i*35,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
      });
    }
    if (updateUrl) {
      var url = new URL(location.href);
      if (field === 'all') url.searchParams.delete('field'); else url.searchParams.set('field',field);
      history.replaceState(null,'',url);
    }
  }
  buttons.forEach(function (button) { button.addEventListener('click',function () { setFilter(button.dataset.filter,true,true); }); });
  document.querySelectorAll('[data-field-link]').forEach(function (link) {
    link.addEventListener('click',function (event) {
      event.preventDefault(); setFilter(link.dataset.fieldLink,true,true);
      document.getElementById('papers').scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});
    });
  });
  setFilter(params.get('field') || 'all',false,false);
  window.addEventListener('popstate',function () { setFilter(new URLSearchParams(location.search).get('field') || 'all',false,true); });

  var revealNodes = document.querySelectorAll('.statement-section,.field-card,.collection-head,.filter-bar,.paper,.wip article,.split-section');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) { entry.target.dataset.visible='true'; observer.unobserve(entry.target); } });
    },{threshold:.06,rootMargin:'0px 0px -24px 0px'});
    revealNodes.forEach(function (node) { node.classList.add('reveal'); observer.observe(node); });
  }

  var nav = document.querySelector('nav[aria-label="Main navigation"]');
  var navLinks = nav ? Array.from(nav.querySelectorAll('a[data-section]')) : [];
  var indicator = document.createElement('span'); indicator.className='nav-indicator'; indicator.setAttribute('aria-hidden','true');
  if (nav) nav.appendChild(indicator);
  function alignIndicator() {
    var active = nav && nav.querySelector('a[aria-current]');
    if (!active) return;
    indicator.style.width=active.offsetWidth+'px'; indicator.style.height=active.offsetHeight+'px';
    indicator.style.transform='translate('+active.offsetLeft+'px,'+active.offsetTop+'px)';
  }
  function setActive(id) {
    navLinks.forEach(function (link) { if (link.dataset.section===id) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); });
    alignIndicator();
  }
  var scrollFrame;
  function updateActive() {
    var marker = innerHeight * .28;
    var active = 'home';
    navLinks.forEach(function (link) {
      var section=document.getElementById(link.dataset.section);
      if (section && section.getBoundingClientRect().top <= marker) active=link.dataset.section;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight-15) active='education-section';
    setActive(active); scrollFrame=null;
  }
  window.addEventListener('scroll',function () { if (!scrollFrame) scrollFrame=requestAnimationFrame(updateActive); },{passive:true});
  window.addEventListener('resize',alignIndicator,{passive:true});
  document.fonts.ready.then(alignIndicator);
  navLinks.forEach(function (link) { link.addEventListener('click',function () { setActive(link.dataset.section); }); });
  updateActive();

  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.querySelectorAll('.field-card').forEach(function (card) {
      card.addEventListener('pointermove',function (event) {
        if (reduced.matches) return;
        var box=card.getBoundingClientRect(), x=(event.clientX-box.left)/box.width, y=(event.clientY-box.top)/box.height;
        card.style.setProperty('--px',(x*100)+'%'); card.style.setProperty('--py',(y*100)+'%');
        card.style.setProperty('--rx',((.5-y)*3)+'deg'); card.style.setProperty('--ry',((x-.5)*3)+'deg');
      });
      card.addEventListener('pointerleave',function () { card.style.setProperty('--rx','0deg'); card.style.setProperty('--ry','0deg'); });
    });
  }
  document.querySelectorAll('details').forEach(function (details) {
    var summary=details.querySelector('summary');
    if (!summary) return;
    var animating=false;
    summary.addEventListener('click',function (event) {
      if (reduced.matches || typeof details.animate!=='function') return;
      event.preventDefault();
      if (animating) return;
      animating=true;
      var start=details.offsetHeight, wasOpen=details.open;
      if (!wasOpen) details.open=true;
      var end=wasOpen?summary.offsetHeight:details.offsetHeight;
      details.style.overflow='hidden';
      var animation=details.animate([{height:start+'px'},{height:end+'px'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'});
      animation.onfinish=function () { details.open=!wasOpen; details.style.overflow=''; animating=false; };
      animation.oncancel=function () { details.style.overflow=''; animating=false; };
    });
  });
})();

(function () {
  'use strict';
  var root=document.documentElement, sidebar=document.getElementById('site-sidebar');
  var toggle=document.querySelector('.menu-toggle'), scrim=document.querySelector('.nav-scrim');
  var mobile=matchMedia('(max-width:959px)');
  function menu(open) {
    root.classList.toggle('nav-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
    sidebar.inert=mobile.matches&&!open;
    sidebar.setAttribute('aria-hidden',String(mobile.matches&&!open));
  }
  toggle.addEventListener('click',function(){menu(!root.classList.contains('nav-open'));});
  scrim.addEventListener('click',function(){menu(false);toggle.focus();});
  sidebar.querySelectorAll('nav a').forEach(function(a){a.addEventListener('click',function(){if(mobile.matches)menu(false);});});
  mobile.addEventListener('change',function(){menu(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&root.classList.contains('nav-open')){menu(false);toggle.focus();}});
  menu(false);
  var contact=document.querySelector('.sidebar-contact'), trigger=document.querySelector('.contact-trigger');
  function contactOpen(open){contact.classList.toggle('is-open',open);trigger.setAttribute('aria-expanded',String(open));}
  trigger.addEventListener('click',function(){contactOpen(true);});
  contact.addEventListener('pointerenter',function(){if(matchMedia('(hover:hover)').matches)contactOpen(true);});
  contact.addEventListener('pointerleave',function(){if(matchMedia('(hover:hover)').matches)contactOpen(false);});
  contact.addEventListener('focusin',function(){contactOpen(true);});
  contact.addEventListener('focusout',function(e){if(!contact.contains(e.relatedTarget))contactOpen(false);});
  document.addEventListener('pointerdown',function(e){if(!contact.contains(e.target))contactOpen(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')contactOpen(false);});
})();

(function () {
  'use strict';
  var canvas=document.createElement('canvas'), context=canvas.getContext('2d');
  var headings=Array.from(document.querySelectorAll('article h3'));
  function fitTitles() {
    headings.forEach(function(h){h.style.fontSize='';});
    if (!matchMedia('(min-width:960px)').matches || !context) return;
    var available=document.querySelector('main').clientWidth-74;
    var size=24;
    headings.forEach(function(h){
      var css=getComputedStyle(h);
      context.font=css.fontWeight+' 24px '+css.fontFamily;
      size=Math.min(size,24*Math.min(h.clientWidth||available,available)/context.measureText(h.textContent).width);
    });
    size=Math.max(18, Math.floor(size*10)/10);
    headings.forEach(function(h){h.style.fontSize=size+'px';});
  }
  var frame;
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(fitTitles);}
  document.fonts.ready.then(fitTitles);
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('research-filter-change',schedule);
  var clock=document.getElementById('beijing-clock');
  function tick(){if(clock){var now=new Date();clock.textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false}).format(now);clock.dateTime=now.toISOString();}}
  tick();setInterval(tick,30000);
})();

(function () {
  'use strict';
  var picker=document.querySelector('.collaboration-email-picker');
  if (!picker) return;
  var trigger=picker.querySelector('button'), popup=picker.querySelector('.collaboration-emails');
  function open(show) {
    if (show) {
      var box=picker.getBoundingClientRect();
      var preferred=matchMedia('(max-width:640px)').matches?box.left:box.right-popup.offsetWidth;
      var left=Math.max(16,Math.min(preferred,innerWidth-popup.offsetWidth-16));
      popup.style.left=(left-box.left)+'px';
    }
    picker.classList.toggle('is-open',show);
    trigger.setAttribute('aria-expanded',String(show));
  }
  trigger.addEventListener('click',function(){open(true);});
  picker.addEventListener('pointerenter',function(){if(matchMedia('(hover:hover)').matches)open(true);});
  picker.addEventListener('pointerleave',function(){if(matchMedia('(hover:hover)').matches&&!picker.contains(document.activeElement))open(false);});
  picker.addEventListener('focusin',function(){open(true);});
  picker.addEventListener('focusout',function(e){if(!picker.contains(e.relatedTarget))open(false);});
  document.addEventListener('pointerdown',function(e){if(!picker.contains(e.target))open(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&picker.classList.contains('is-open')){trigger.focus();open(false);}});
  window.addEventListener('resize',function(){if(picker.classList.contains('is-open'))open(true);},{passive:true});
})();

(function () {
  'use strict';
  var fine=matchMedia('(hover:hover) and (pointer:fine)');
  var reduced=matchMedia('(prefers-reduced-motion:reduce)');
  if (!fine.matches) return;
  var selector='.hero,.statement-section,.split-section,.paper,.wip article,.site-header,.mobile-header,.corner-tools,.field-filters,.profile-links a,.paper-links a,.sidebar-resources a,.site-header nav a,.contact-trigger,.theme-control,.collaboration-email-trigger,.collaboration-emails';
  document.querySelectorAll(selector).forEach(function(surface){
    surface.classList.add('cursor-surface');
    if(getComputedStyle(surface).position==='static')surface.classList.add('cursor-relative');
    var light=document.createElement('span');
    light.className='surface-light';light.setAttribute('aria-hidden','true');surface.appendChild(light);
  });
  var ambient=document.createElement('div');
  ambient.className='page-pointer-light';ambient.setAttribute('aria-hidden','true');document.body.appendChild(ambient);
  var frame=0, latest, active=[];
  function clear(){active.forEach(function(surface){surface.classList.remove('cursor-lit');});active=[];ambient.classList.remove('is-visible');}
  function paint(){
    frame=0;
    if(reduced.matches||!fine.matches){clear();return;}
    var next=latest.path.filter(function(node){return node.classList&&node.classList.contains('cursor-surface');});
    active.forEach(function(surface){if(!next.includes(surface))surface.classList.remove('cursor-lit');});
    next.forEach(function(surface){
      var box=surface.getBoundingClientRect();
      surface.style.setProperty('--light-x',(latest.x-box.left)+'px');
      surface.style.setProperty('--light-y',(latest.y-box.top)+'px');
      surface.classList.add('cursor-lit');
    });
    active=next;
    ambient.style.transform='translate3d('+(latest.x-320)+'px,'+(latest.y-320)+'px,0)';
    ambient.classList.add('is-visible');
  }
  document.addEventListener('pointermove',function(e){
    if(e.pointerType==='touch')return;
    latest={x:e.clientX,y:e.clientY,path:e.composedPath()};
    if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true});
  function stop(){cancelAnimationFrame(frame);frame=0;clear();}
  document.documentElement.addEventListener('pointerleave',stop);
  window.addEventListener('blur',stop);
  window.addEventListener('scroll',stop,{passive:true});
  reduced.addEventListener('change',stop);
  fine.addEventListener('change',stop);
})();
