'use strict';
const { Plugin, ItemView, PluginSettingTab, Setting, Modal, Notice } = require('obsidian');
const VIEW = 'studyloop-fresh-view';
const W = [0.4872,1.4003,3.7145,13.8206,5.1618,1.2298,0.8975,0.0310,1.6474,0.1367,1.0461,2.1072,0.0793,0.3246,1.5870,0.2272,2.8755];
const DECAY = -0.5, FACTOR = Math.pow(0.9, 1/DECAY) - 1, SMIN = 0.001;
const clamp = (x,a,b) => Math.min(b, Math.max(a,x));
function today(d){ d = d || new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function dn(s){ const p=String(s).split('-').map(Number); return Math.floor(Date.UTC(p[0],p[1]-1,p[2])/86400000); }
function fromDn(n){ const d=new Date(n*86400000); return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0'); }
const addDays=(s,n)=>fromDn(dn(s)+n);
const elapsed=(a,b)=>dn(b)-dn(a);
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return c==='&'?'&amp;':c==='<'?'&lt;':c==='>'?'&gt;':c==='"'?'&quot;':'&#39;'; }); }
function uid(){ return (typeof crypto!=='undefined'&&crypto.randomUUID)?crypto.randomUUID():String(Date.now()+Math.random()); }

module.exports = class StudyLoopFresh extends Plugin {
  async onload(){
    const raw = await this.loadData();
    this.data = Object.assign({items:[],cfg:{retention:0.9,w:W.slice(),fuzz:true},stats:{date:today(),count:0}}, raw||{});
    if(!Array.isArray(this.data.items)) this.data.items=[];
    if(!this.data.cfg || typeof this.data.cfg!=='object') this.data.cfg={retention:0.9,w:W.slice(),fuzz:true};
    if(!Array.isArray(this.data.cfg.w)||this.data.cfg.w.length<17) this.data.cfg.w=W.slice();
    if(!this.data.stats) this.data.stats={date:today(),count:0};
    this.addRibbonIcon('book-open','StudyLoop',()=>this.open());
    this.registerView(VIEW, leaf=>new LoopView(leaf,this));
    this.addCommand({id:'sl-open',name:'StudyLoop: open',callback:()=>this.open()});
    this.addCommand({id:'sl-add',name:'StudyLoop: quick add',callback:()=>new AddModal(this.app,this).open()});
    this.addSettingTab(new LoopSettings(this.app,this));
    this.status = this.addStatusBarItem();
    this.registerInterval(window.setInterval(()=>this.badge(),60000));
    this.badge();
    console.log('StudyLoop fresh loaded');
  }
  onunload(){}
  save(){ return this.saveData(this.data); }
  cfg(){ return this.data.cfg; }
  badge(){
    const n=this.due().length;
    if(this.status) this.status.textContent = 'StudyLoop: '+(n?n+' due':'caught up');
    document.title=(n?'('+n+') ':'')+document.title.replace(/^$\d+$\s*/,'');
  }
  due(){ return this.data.items.filter(i=>i.due<=today()).sort((a,b)=>a.due.localeCompare(b.due)); }
  async open(){
    const ws=this.app.workspace; let leaf=ws.getLeavesOfType(VIEW)[0];
    if(!leaf){ leaf=ws.getRightLeaf(false)||ws.getLeaf(true); if(leaf) await leaf.setViewState({type:VIEW,active:true}); }
    if(leaf) ws.revealLeaf(leaf);
  }
  R(t,s){ return Math.pow(1+FACTOR*Math.max(0,t)/Math.max(s,SMIN),DECAY); }
  initS(g){ return clamp(this.data.cfg.w[g-1],SMIN,36500); }
  initD(g){ return clamp(this.data.cfg.w[4]-(g-1)*this.data.cfg.w[5],1,10); }
  nextD(d,g){ const w=this.data.cfg.w; return clamp(w[7]*this.initD(4)+(1-w[7])*(d-w[6]*(g-3)),1,10); }
  sInc(s,d,r,g){ const w=this.data.cfg.w; let inc=Math.exp(w[8])*(11-d)*Math.pow(s,-w[9])*(Math.exp(w[10]*(1-r))-1); if(g===2)inc*=w[15]; if(g===4)inc*=w[16]; return clamp(s*(1+inc),SMIN,36500); }
  sFail(s,d,r){ const w=this.data.cfg.w; const v=w[11]*Math.pow(d,-w[12])*(Math.pow(s+1,w[13])-1)*Math.exp(w[14]*(1-r)); return clamp(Math.min(v,s),SMIN,36500); }
  iv(s,r,seed){ let n=clamp(Math.round(s/FACTOR*(Math.pow(r,1/DECAY)-1)),1,36500);
    if(this.data.cfg.fuzz&&n>=8&&seed!=null){ let h=2166136261; const t=String(seed); for(let k=0;k<t.length;k++){h^=t.charCodeAt(k);h=Math.imul(h,16777619);} n=clamp(Math.round(n+((h>>>0)/4294967295 * 2-1)*0.05*n),1,36500); }
    return n; }
  sim(i,g){ const t=i.lastReviewed?elapsed(i.lastReviewed,today()):0; const s0=i.s==null?null:clamp(i.s,SMIN,36500); const r=s0==null?null:this.R(t,s0); let d,s;
    if(s0==null){d=this.initD(g);s=this.initS(g);} else {d=this.nextD(i.d,g);s=g===1?this.sFail(s0,d,r):this.sInc(s0,d,r,g);}
    return {d:d,s:s,iv:this.iv(s,this.data.cfg.retention,i.id+'|'+g+'|'+today())}; }
  rate(i,g){ const o=this.sim(i,g); i.d=o.d;i.s=o.s;i.lastReviewed=today();i.due=addDays(today(),o.iv);i.reps=(i.reps||0)+1;
    if(this.data.stats.date!==today())this.data.stats={date:today(),count:0}; this.data.stats.count++; this.save(); this.badge(); return o; }
  add(o){ this.data.items.push(Object.assign({id:uid(),subject:'',title:'',body:'',s:null,d:null,due:addDays(today(),1),created:today(),lastReviewed:null,reps:0},o)); this.save(); this.badge(); }
  del(id){ this.data.items=this.data.items.filter(i=>i.id!==id); this.save(); this.badge(); }
};

class LoopView extends ItemView {
  constructor(leaf,p){ super(leaf); this.p=p; this.tab='review'; }
  getViewType(){return VIEW;} getDisplayText(){return 'StudyLoop';} getIcon(){return 'book-open';}
  async onOpen(){
    const el=this.contentEl; el.empty(); el.classList.add('sl-wrap'); el.tabIndex=0;
    el.innerHTML='<div style="padding:16px;font-family:sans-serif">'
      +'<h2>StudyLoop <small style="font-size:11px;color:var(--text-muted)">FSRS</small></h2>'
      +'<div id="sl-nav" style="display:flex;gap:6px;margin-bottom:12px"></div>'
      +'<div id="sl-box"></div></div>';
    this._click=e=>this.click(e); this._key=e=>this.key(e);
    el.addEventListener('click',this._click); el.addEventListener('keydown',this._key);
    this.render();
  }
  onClose(){ this.contentEl.removeEventListener('click',this._click); this.contentEl.removeEventListener('keydown',this._key); }
  q(s){return this.contentEl.querySelector(s);}
  render(){
    const p=this.p, nav=this.q('#sl-nav'), box=this.q('#sl-box');
    nav.innerHTML=['review','add','library'].map(t=>'<button data-tab="'+t+'"'+(t===this.tab?' style="background:var(--interactive-accent);color:var(--text-on-accent)"':'')+'>'+t+'</button>').join('');
    box.innerHTML='<div style="display:flex;gap:10px;margin-bottom:12px;font-size:12px;color:var(--text-muted)">'
      +'<span>'+p.data.items.length+' learned</span><span>'+p.due().length+' due</span><span>'+(p.data.stats.date===today()?p.data.stats.count:0)+' done today</span></div>';
    if(this.tab==='review') this.review(box);
    else if(this.tab==='add') this.addForm(box);
    else this.library(box);
  }
  review(box){
    const p=this.p,q=p.due();
    if(!q.length){ box.innerHTML+='<div style="padding:28px;text-align:center;color:var(--text-muted)">All caught up. '
      +(p.data.items.length?'Next: '+p.data.items.map(i=>i.due).sort()[0]:'Add something first.')
      +'<br><button data-tab="add" style="margin-top:12px">+ Log something new</button></div>'; return; }
    const i=q[0], labs=['Again','Hard','Good','Easy'], pv=[1,2,3,4].map(g=>p.sim(i,g).iv);
    const r=i.s==null?null:p.R(elapsed(i.lastReviewed||today(),today()),i.s);
    box.innerHTML+='<div style="background:var(--background-primary-alt);border:1px solid var(--background-modifier-border);border-radius:12px;padding:18px">'
      +(i.subject?'<span style="font-size:10px;color:var(--interactive-accent)">'+esc(i.subject)+'</span><br>':'')
      +'<div style="font-size:18px;font-weight:700;margin:8px 0">'+esc(i.title)+'</div>'
      +'<div id="sl-ans" style="display:none;white-space:pre-wrap;border-top:1px dashed var(--background-modifier-border);padding-top:12px;margin-top:12px">'+(esc(i.body)||'<i>No details saved.</i>')+'</div>'
      +'<button id="sl-flip" style="width:100%;margin-top:12px">Show what I wrote</button>'
      +'<div id="sl-rates" style="display:none;gap:6px;margin-top:10px;flex-wrap:wrap"></div>'
      +'<div style="font-size:11px;color:var(--text-muted);margin-top:10px">D '+(i.d==null?'-':i.d.toFixed(2))+' | S '+(i.s==null?'new':Math.round(i.s)+'d')+' | R '+(r==null?'-':Math.round(r*100)+'%')+' | '+q.length+' in queue</div></div>';
    this.q('#sl-flip').onclick=()=>{ this.q('#sl-ans').style.display='block'; this.q('#sl-rates').style.display='flex'; this.q('#sl-flip').style.display='none';
      this.q('#sl-rates').innerHTML=[1,2,3,4].map((g,k)=>'<button data-g="'+g+'" style="flex:1;min-width:70px;color:#fff;background:'+['#e17055','#d68910','#00b894','#0984e3'][k]+'">'+labs[k]+'<br><small>'+pv[k]+'d</small></button>').join(''); };
  }
  addForm(box){
    box.innerHTML+='<div style="background:var(--background-primary-alt);border:1px solid var(--background-modifier-border);border-radius:12px;padding:18px">'
      +'<input id="sl-sub" placeholder="Subject (e.g. Biology)" style="width:100%;margin-bottom:8px">'
      +'<input id="sl-ti" placeholder="What did you learn? *" style="width:100%;margin-bottom:8px">'
      +'<textarea id="sl-bo" placeholder="Details / answer" style="width:100%;min-height:80px;margin-bottom:8px"></textarea>'
      +'<button id="sl-save" style="background:var(--interactive-accent);color:var(--text-on-accent)">Save to my loop</button>'
      +'<div style="font-size:11px;color:var(--text-muted);margin-top:8px">First review tomorrow. Space flips, 1-4 rate.</div></div>';
    this.q('#sl-save').onclick=()=>{ const t=this.q('#sl-ti').value.trim(); if(!t)return new Notice('Give it a title');
      this.p.add({subject:this.q('#sl-sub').value.trim(),title:t,body:this.q('#sl-bo').value.trim()});
      new Notice('Saved! First review tomorrow.'); this.tab='library'; this.render(); };
  }
  library(box){
    const p=this.p; if(!p.data.items.length){ box.innerHTML+='<div style="color:var(--text-muted)">Your log is empty.</div>'; return; }
    box.innerHTML+=p.data.items.slice().sort((a,b)=>a.due.localeCompare(b.due)).map(i=>
      '<div style="display:flex;gap:10px;align-items:center;background:var(--background-primary-alt);border:1px solid var(--background-modifier-border);border-radius:10px;padding:10px 12px;margin-bottom:7px">'
      +'<div style="flex:1;min-width:0"><b style="font-size:13px">'+esc(i.title)+'</b><div style="font-size:11px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(esc(i.subject)||'General')+' | '+(esc(i.body)||'-')+'</div></div>'
      +'<div style="font-size:11px;color:var(--text-muted);text-align:right">'+(i.due<=today()?'Due now':i.due)+'<br>D '+(i.d||5).toFixed(1)+' S '+(i.s==null?'new':Math.round(i.s)+'d')+'</div>'
      +'<button data-del="'+esc(i.id)+'" title="Delete">x</button></div>').join('');
  }
  click(e){
    const t=e.target.closest('[data-tab],[data-g],[data-del]'); if(!t)return;
    if(t.dataset.tab){ this.tab=t.dataset.tab; this.render(); return; }
    if(t.dataset.del){ if(confirm('Remove this card?')){ this.p.del(t.dataset.del); this.render(); } return; }
    if(t.dataset.g){ const q=this.p.due(); if(!q.length)return; const o=this.p.rate(q[0],Number(t.dataset.g));
      new Notice(['','Again','Hard','Good','Easy'][Number(t.dataset.g)]+' -> next in '+o.iv+'d'); this.render(); }
  }
  key(e){
    if(/input|textarea|select/i.test(document.activeElement.tagName))return;
    if(this.tab!=='review')return;
    const f=this.q('#sl-flip'), r=this.q('#sl-rates');
    if((e.key===' '||e.key==='Enter')&&f&&f.style.display!=='none'){ e.preventDefault(); f.click(); }
    else if('1234'.indexOf(e.key)>=0&&r&&r.style.display!=='none'){ e.preventDefault(); const b=this.q('[data-g="'+e.key+'"]'); if(b)b.click(); }
  }
}

class AddModal extends Modal {
  constructor(app,p){ super(app); this.p=p; }
  onOpen(){ const c=this.contentEl; c.empty(); this.titleEl.setText('Log something you learned'); const v={subject:'',title:'',body:''};
    new Setting(c).setName('Subject').addText(t=>t.onChange(x=>v.subject=x));
    new Setting(c).setName('What did you learn?').addText(t=>t.onChange(x=>v.title=x));
    new Setting(c).setName('Details').addTextArea(t=>t.onChange(x=>v.body=x));
    new Setting(c).addButton(b=>b.setButtonText('Save').setCta().onClick(()=>{ if(!v.title.trim())return new Notice('Give it a title'); this.p.add(v); new Notice('Saved!'); const l=this.app.workspace.getLeavesOfType(VIEW)[0]; if(l&&l.view&&l.view.render)l.view.render(); this.close(); })); }
  onClose(){ this.contentEl.empty(); }
}
class LoopSettings extends PluginSettingTab {
  constructor(app,p){ super(app,p); this.p=p; }
  display(){ const c=this.containerEl; c.empty(); c.createEl('h2',{text:'StudyLoop'});
    new Setting(c).setName('Desired retention').setDesc('Anki default is 90%.')
      .addSlider(s=>s.setLimits(70,97,1).setValue(Math.round(this.p.cfg().retention*100)).onChange(v=>{this.p.cfg().retention=v/100;this.p.save();}));
    new Setting(c).setName('Open review queue').addButton(b=>b.setButtonText('Open').setCta().onClick(()=>this.p.open()));
  }
}
