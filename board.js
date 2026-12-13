const SECTIONS=['meta','status','work','arch','fields','areas','rounds','history','decisions','areaset','spread','estnum','tgtnum'];
SECTIONS.forEach((s)=>dash.loader(s,{description:'Takes the "'+s+'" section of the board file.',fn:({answer})=>{const a=typeof answer==='string'?JSON.parse(answer):answer;if(!a||!Array.isArray(a[s]))throw new Error('Section '+s+' missing in the board file');return a[s];}}));
const AB={
  ok:(id)=>{const d=dash.data(id);return d.status==='ok'?d.data:null;},
  pct:(v)=>v==null?'—':(Math.round(v*10)/10).toFixed(1)+'%',
  col:(v)=>v==null?'var(--un)':v>=90?'var(--ok)':v>=60?'var(--mid)':'var(--lo)',
  day:(s)=>{if(!s)return '';const d=new Date(s);return isNaN(d)?s:(s.length>10?d3.timeFormat('%-d %b, %H:%M')(d):d3.utcFormat('%-d %b')(d));},
  fail:(el,id)=>{const d=dash.data(id);if(d.status==='error'){el.replaceChildren();const p=document.createElement('span');p.className='fail';p.textContent='Could not load this part.';el.append(p);return true;}if(d.status!=='ok'){el.textContent='—';return true;}return false;},
  svg:(el,W,H,label)=>d3.select(el).append('svg').attr('width',W).attr('height',H).attr('viewBox','0 0 '+W+' '+H).attr('role','img').attr('aria-label',label),
  tip:(el)=>{const t=d3.select(el).append('div').attr('class','tip').style('display','none');return{show:(ev,txt)=>{const [x,y]=d3.pointer(ev,el);t.style('display',null).text(txt);const w=t.node().offsetWidth;t.style('left',Math.max(0,Math.min(x+12,el.clientWidth-w))+'px').style('top',(y+14)+'px');},hide:()=>t.style('display','none')};}
};
window.AB=AB;
dash.draw('asof',(el)=>{if(AB.fail(el,'meta'))return;el.textContent=AB.day(AB.ok('meta')[0].as_of);});
dash.draw('metaf',(el)=>{if(AB.fail(el,'meta'))return;const v=AB.ok('meta')[0][el.dataset.f];el.textContent=v==null?'':String(v);});

dash.draw('ring',(el)=>{if(AB.fail(el,'status'))return;const r=AB.ok('status').find((x)=>x.id===el.dataset.k);el.replaceChildren();if(!r)return;
  const S=120,R=50,svg=AB.svg(el,S,S,r.label+': '+AB.pct(r.pct)+', '+r.n+' of '+r.of),g=svg.append('g').attr('transform','translate(60,60)');
  const arc=d3.arc().innerRadius(R-10).outerRadius(R).startAngle(0).cornerRadius(3);
  g.append('path').attr('d',arc({endAngle:2*Math.PI})).style('fill','var(--cds-chart-grid)');
  g.append('path').attr('d',arc({endAngle:2*Math.PI*r.pct/100})).style('fill',AB.col(r.pct));
  const a=2*Math.PI*0.6;g.append('line').attr('x1',Math.sin(a)*(R-14)).attr('y1',-Math.cos(a)*(R-14)).attr('x2',Math.sin(a)*(R+4)).attr('y2',-Math.cos(a)*(R+4)).style('stroke','var(--color-fg)').style('stroke-dasharray','2 2').style('stroke-width',1.5);
  g.append('text').attr('class','big').attr('text-anchor','middle').attr('dy','0.2em').text(AB.pct(r.pct));
  g.append('text').attr('text-anchor','middle').attr('dy','1.9em').text(r.n+' / '+r.of);});

dash.draw('pipe',(el)=>{if(AB.fail(el,'arch'))return;const rows=AB.ok('arch');el.replaceChildren();
  const W=el.clientWidth||700,groups=[...new Set(rows.map((r)=>r.group))],narrow=W<560,tip=AB.tip(el);
  const bw=narrow?W-20:Math.min(170,(W-20)/5-22),bh=78,gap=narrow?22:(W-20-5*bw)/4;
  let y=0;const pos=[];groups.forEach((gname,gi)=>{const items=rows.filter((r)=>r.group===gname);
    pos.push({head:gname,y});y+=22;items.forEach((r,i)=>{if(narrow){pos.push({r,x:10,y,last:i===items.length-1});y+=bh+gap;}else{pos.push({r,x:10+i*(bw+gap),y,last:i===items.length-1});}});if(!narrow)y+=bh;y+=gi<groups.length-1?26:4;});
  const svg=AB.svg(el,W,y,'Pipeline parts with success rates');
  svg.append('defs').append('marker').attr('id','abarr').attr('viewBox','0 0 10 10').attr('refX',9).attr('refY',5).attr('markerWidth',7).attr('markerHeight',7).attr('orient','auto').append('path').attr('d','M0,0L10,5L0,10z').style('fill','var(--color-fg-muted)');
  pos.forEach((p)=>{if(p.head){svg.append('text').attr('class','lab').attr('x',10).attr('y',p.y+14).style('font-weight',600).text(p.head);return;}
    const r=p.r,live=!/Engine/.test(r.group),g=svg.append('g').attr('transform','translate('+p.x+','+p.y+')').style('opacity',live?1:0.75);
    g.append('rect').attr('width',bw).attr('height',bh).attr('rx',8).style('fill','var(--color-bg)').style('stroke',AB.col(r.pct)).style('stroke-width',2).style('stroke-dasharray',r.pct==null?'4 3':null);
    g.append('text').attr('class','lab').attr('x',10).attr('y',20).text(r.part.length>24?r.part.slice(0,23)+'…':r.part);
    g.append('text').attr('class','big').attr('x',10).attr('y',50).style('fill',r.pct==null?'var(--color-fg-muted)':null).style('font-size',r.pct==null?'14px':null).text(r.pct==null?(r.gain!=null?'+'+r.gain+' pts':'unmeasured'):AB.pct(r.pct));
    g.append('rect').attr('x',10).attr('y',bh-16).attr('width',bw-20).attr('height',6).attr('rx',3).style('fill','var(--cds-chart-grid)');
    if(r.pct!=null)g.append('rect').attr('x',10).attr('y',bh-16).attr('width',(bw-20)*r.pct/100).attr('height',6).attr('rx',3).style('fill',AB.col(r.pct));
    g.append('rect').attr('width',bw).attr('height',bh).style('fill','transparent').on('pointerenter pointermove',(ev)=>tip.show(ev,r.part+': '+r.what+(r.n!=null?' '+r.n+' of '+r.of+'.':'')+(r.set?' '+r.kind+', '+r.set+(r.date?', '+AB.day(r.date):'')+'.':'')+' '+r.note)).on('pointerleave',tip.hide);
    if(!p.last){const l=narrow?[p.x+bw/2,p.y+bh+2,p.x+bw/2,p.y+bh+gap-2]:[p.x+bw+2,p.y+bh/2,p.x+bw+gap-2,p.y+bh/2];svg.append('line').attr('x1',l[0]).attr('y1',l[1]).attr('x2',l[2]).attr('y2',l[3]).style('stroke','var(--color-fg-muted)').style('stroke-width',1.5).attr('marker-end','url(#abarr)');}});});

dash.draw('lanecnt',(el)=>{const d=dash.data('work');el.textContent=d.status==='ok'?String(d.data.filter((w)=>w.lane===el.dataset.lane).length):'—';});
dash.draw('lane',(el)=>{if(AB.fail(el,'work'))return;el.replaceChildren();AB.ok('work').filter((w)=>w.lane===el.dataset.lane).forEach((w)=>{const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent=w.item;p.textContent=w.detail+' ('+AB.day(w.since)+', '+w.ref+')';d.append(s,p);el.append(d);});});

dash.draw('heat',(el)=>{if(AB.fail(el,'areaset'))return;const rows=AB.ok('areaset');el.replaceChildren();
  const W=el.clientWidth||400,lw=Math.min(150,W*0.38),cols=['s17','s18','s19'],names=['17th','18th','19th'],cw=(W-lw)/3,ch=28,H=22+rows.length*ch,tip=AB.tip(el);
  const svg=AB.svg(el,W,H,'Success per area on sets 17, 18 and 19');
  const c=d3.scaleLinear().domain([50,75,100]).range(['#d9822b','#f2d27a','#2e9e5b']).clamp(true);
  names.forEach((n,i)=>svg.append('text').attr('x',lw+i*cw+cw/2).attr('y',14).attr('text-anchor','middle').text(n));
  rows.forEach((r,ri)=>{const y=22+ri*ch;svg.append('text').attr('class','lab').attr('x',0).attr('y',y+ch/2+4).style('font-weight',r.field==='whole line'?600:null).text(r.field);
    cols.forEach((k,ci)=>{const g=svg.append('g');g.append('rect').attr('x',lw+ci*cw+1).attr('y',y+1).attr('width',cw-2).attr('height',ch-2).attr('rx',3).style('fill',c(r[k]));
      g.append('text').attr('x',lw+ci*cw+cw/2).attr('y',y+ch/2+4).attr('text-anchor','middle').style('fill','#1b1b1b').text(Math.round(r[k]));
      g.on('pointerenter pointermove',(ev)=>tip.show(ev,r.field+', '+names[ci]+' set: '+AB.pct(r[k])+' of 192 line-reads')).on('pointerleave',tip.hide);});});});

function hbars(el,id,lab,val,opt){if(AB.fail(el,id))return;const rows=AB.ok(id);el.replaceChildren();opt=opt||{};
  const W=el.clientWidth||400,lw=Math.min(150,W*0.4),vw=48,bh=20,H=rows.length*(bh+6),x=d3.scaleLinear().domain([opt.min||0,100]).range([0,W-lw-vw]),tip=AB.tip(el);
  const svg=AB.svg(el,W,H,opt.label||id);
  rows.forEach((r,i)=>{const y=i*(bh+6),g=svg.append('g');g.append('text').attr('class','lab').attr('x',0).attr('y',y+bh/2+4).text(r[lab]);
    g.append('rect').attr('x',lw).attr('y',y).attr('width',W-lw-vw).attr('height',bh).attr('rx',3).style('fill','var(--cds-chart-grid)');
    g.append('rect').attr('x',lw).attr('y',y).attr('width',Math.max(2,x(r[val]))).attr('height',bh).attr('rx',3).style('fill',opt.flat?'var(--mid)':AB.col(r[val]));
    g.append('text').attr('x',W).attr('y',y+bh/2+4).attr('text-anchor','end').text(AB.pct(r[val]));
    g.on('pointerenter pointermove',(ev)=>tip.show(ev,r[lab]+': '+AB.pct(r[val])+(r.n!=null?' ('+r.n+' of '+r.of+')':''))).on('pointerleave',tip.hide);});}
dash.draw('fields',(el)=>hbars(el,'fields','field','pct',{min:80,label:'Per-field success on 10 unseen sets'}));
dash.draw('causes',(el)=>hbars(el,'areas','area','pct',{flat:true,label:'Main cause of failing reads'}));

dash.draw('rounds',(el)=>{if(AB.fail(el,'rounds'))return;const data=AB.ok('rounds');el.replaceChildren();
  const W=el.clientWidth||600,H=240,m={t:10,r:8,b:24,l:36},tip=AB.tip(el);
  const x=d3.scalePoint().domain(data.map((d)=>d.round)).range([m.l,W-m.r]).padding(0.5),y=d3.scaleLinear().domain([0,70]).range([H-m.b,m.t]);
  const svg=AB.svg(el,W,H,'Lines fully right per unseen round, before and after its fixes');
  svg.append('g').attr('transform','translate('+m.l+',0)').call(d3.axisLeft(y).ticks(4).tickFormat((v)=>v+'%')).call((g)=>g.select('.domain').remove()).call((g)=>g.selectAll('line').attr('x2',W-m.l-m.r).style('stroke','var(--cds-chart-grid)'));
  svg.append('g').attr('transform','translate(0,'+(H-m.b)+')').call(d3.axisBottom(x).tickSize(0).tickFormat((d)=>W<500?d.replace('th',''):d)).call((g)=>g.select('.domain').style('stroke','var(--cds-chart-axis)'));
  svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(60)).attr('y2',y(60)).style('stroke','var(--color-fg)').style('stroke-dasharray','4 3');
  svg.append('text').attr('x',m.l+4).attr('y',y(60)-4).attr('text-anchor','start').text('sealed bar 60%');
  const gs=svg.append('g').selectAll('g').data(data).join('g');
  gs.filter((d)=>d.before!=null).append('line').attr('x1',(d)=>x(d.round)).attr('x2',(d)=>x(d.round)).attr('y1',(d)=>y(d.before)).attr('y2',(d)=>y(d.after)).style('stroke','var(--cds-chart-muted)').style('stroke-width',3);
  gs.filter((d)=>d.before!=null).append('circle').attr('cx',(d)=>x(d.round)).attr('cy',(d)=>y(d.before)).attr('r',4).style('fill','var(--cds-chart-muted)');
  gs.append('circle').attr('cx',(d)=>x(d.round)).attr('cy',(d)=>y(d.after)).attr('r',6).style('fill',(d)=>/FAIL|no gain/.test(d.result)?'var(--lo)':'var(--mid)');
  gs.append('text').attr('x',(d)=>x(d.round)).attr('y',(d)=>y(d.after)-10).attr('text-anchor','middle').text((d)=>W<500?'':Math.round(d.after));
  gs.append('rect').attr('x',(d)=>x(d.round)-14).attr('y',m.t).attr('width',28).attr('height',H-m.t-m.b).style('fill','transparent').on('pointerenter pointermove',(ev,d)=>tip.show(ev,d.round+' round ('+d.sets+', '+AB.day(d.date)+'): '+(d.before!=null?AB.pct(d.before)+' → ':'')+AB.pct(d.after)+', '+d.n+' of '+d.of+'. '+d.result+'. '+d.note)).on('pointerleave',tip.hide);});

dash.draw('spread',(el)=>{if(AB.fail(el,'spread'))return;const rows=AB.ok('spread');el.replaceChildren();
  const W=el.clientWidth||400,H=200,m={t:8,r:8,b:40,l:34},keys=['s17','s18','s19'],cl=['#9fb6e6','var(--mid)','#1d3f8f'],tip=AB.tip(el);
  const x0=d3.scaleBand().domain(rows.map((r)=>r.group)).range([m.l,W-m.r]).padding(0.25),x1=d3.scaleBand().domain(keys).range([0,x0.bandwidth()]).padding(0.08);
  const y=d3.scaleLinear().domain([-10,200]).range([H-m.b,m.t]);
  const svg=AB.svg(el,W,H,'Lines added by broad, partial and narrow rule groups on sets 17, 18, 19');
  svg.append('g').attr('transform','translate('+m.l+',0)').call(d3.axisLeft(y).ticks(4)).call((g)=>g.select('.domain').remove()).call((g)=>g.selectAll('line').attr('x2',W-m.l-m.r).style('stroke','var(--cds-chart-grid)'));
  svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(0)).attr('y2',y(0)).style('stroke','var(--cds-chart-axis)');
  rows.forEach((r)=>{const g=svg.append('g').attr('transform','translate('+x0(r.group)+',0)');
    keys.forEach((k,i)=>{const v=r[k];g.append('rect').attr('x',x1(k)).attr('y',y(Math.max(0,v))).attr('width',x1.bandwidth()).attr('height',Math.abs(y(v)-y(0))).style('fill',v<0?'var(--color-bad)':cl[i]).on('pointerenter pointermove',(ev)=>tip.show(ev,r.group+' ('+r.rules+' rules), '+['17th','18th','19th'][i]+' set: '+(v>0?'+':'')+v+' line-reads')).on('pointerleave',tip.hide);});
    svg.append('text').attr('class','lab').attr('x',x0(r.group)+x0.bandwidth()/2).attr('y',H-m.b+16).attr('text-anchor','middle').text(r.group.split(':')[0]);
    svg.append('text').attr('x',x0(r.group)+x0.bandwidth()/2).attr('y',H-m.b+30).attr('text-anchor','middle').text(r.rules+' rules');});
  const lg=svg.append('g').attr('transform','translate('+(W-m.r-150)+','+(m.t+4)+')');['17th','18th','19th'].forEach((n,i)=>{lg.append('rect').attr('x',i*50).attr('width',10).attr('height',10).style('fill',cl[i]);lg.append('text').attr('x',i*50+14).attr('y',9).text(n);});});

dash.draw('targets',(el)=>{if(AB.fail(el,'tgtnum'))return;const rows=AB.ok('tgtnum');el.replaceChildren();
  const W=el.clientWidth||400,rh=46,H=rows.length*rh,tip=AB.tip(el),svg=AB.svg(el,W,H,'Distance to each target');
  rows.forEach((r,i)=>{const y=i*rh,x=d3.scaleLinear().domain([0,r.max]).range([0,W-60]),met=r.lower?r.now<=r.bar:r.now>=r.bar,g=svg.append('g');
    g.append('text').attr('class','lab').attr('x',0).attr('y',y+13).text(r.target);
    g.append('rect').attr('y',y+20).attr('width',W-60).attr('height',14).attr('rx',3).style('fill','var(--cds-chart-grid)');
    g.append('rect').attr('y',y+20).attr('width',x(r.now)).attr('height',14).attr('rx',3).style('fill',met?'var(--ok)':'var(--lo)');
    g.append('line').attr('x1',x(r.bar)).attr('x2',x(r.bar)).attr('y1',y+16).attr('y2',y+38).style('stroke','var(--color-fg)').style('stroke-width',2);
    g.append('text').attr('x',W).attr('y',y+32).attr('text-anchor','end').text(met?'met':(Math.abs(r.bar-r.now).toFixed(1)+r.unit.trim()+' to go'));
    g.on('pointerenter pointermove',(ev)=>tip.show(ev,r.target+': now '+r.now+r.unit+', target '+r.bar+r.unit+' ('+r.note+', '+AB.day(r.date)+')')).on('pointerleave',tip.hide);});});

dash.draw('est',(el)=>{if(AB.fail(el,'estnum'))return;const rows=AB.ok('estnum');el.replaceChildren();
  const W=el.clientWidth||400,rh=40,H=rows.length*rh+18,x=d3.scaleLinear().domain([30,70]).range([14,W-20]),tip=AB.tip(el),svg=AB.svg(el,W,H,'Frozen estimates against measured results');
  svg.append('g').attr('transform','translate(0,'+(H-16)+')').call(d3.axisBottom(x).ticks(4).tickFormat((v)=>v+'%')).call((g)=>g.select('.domain').remove());
  rows.forEach((r,i)=>{const y=i*rh,p=(v)=>x(100*v/r.of),inr=r.actual>=r.lo&&r.actual<=r.hi,g=svg.append('g');
    g.append('text').attr('class','lab').attr('x',0).attr('y',y+12).text(r.item);
    g.append('rect').attr('x',p(r.lo)).attr('y',y+18).attr('width',p(r.hi)-p(r.lo)).attr('height',12).attr('rx',6).style('fill','var(--cds-chart-grid)').style('stroke','var(--cds-chart-muted)');
    g.append('line').attr('x1',p(r.mid)).attr('x2',p(r.mid)).attr('y1',y+18).attr('y2',y+30).style('stroke','var(--cds-chart-muted)').style('stroke-width',2);
    g.append('circle').attr('cx',p(r.actual)).attr('cy',y+24).attr('r',6).style('fill',inr?'var(--ok)':'var(--color-bad)');
    g.on('pointerenter pointermove',(ev)=>tip.show(ev,r.item+' ('+AB.day(r.date)+'): estimate '+r.mid+' ('+r.lo+'–'+r.hi+'), measured '+r.actual+' of '+r.of+(inr?', in range':', below range'))).on('pointerleave',tip.hide);});});

dash.draw('timeline',(el)=>{if(AB.fail(el,'history'))return;const rows=AB.ok('history');el.replaceChildren();
  const W=el.clientWidth||600,H=110,m={l:10,r:10},tip=AB.tip(el),pd=(s)=>new Date(s+'T12:00:00Z');
  const x=d3.scaleUtc().domain(d3.extent(rows,(r)=>pd(r.date))).range([m.l+6,W-m.r-6]),stc=(s)=>/Move|Old/.test(s)?'#8a63d2':/Disassembler/.test(s)?'var(--mid)':'var(--lo)';
  const svg=AB.svg(el,W,H,'Project timeline since October');
  svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',50).attr('y2',50).style('stroke','var(--cds-chart-axis)');
  svg.append('g').attr('transform','translate(0,62)').call(d3.axisBottom(x).ticks(W<500?3:6).tickFormat(d3.utcFormat('%-d %b'))).call((g)=>g.select('.domain').remove());
  const seen={};rows.forEach((r)=>{const k=r.date;seen[k]=(seen[k]||0)+1;const cy=50-(seen[k]-1)*11;
    svg.append('circle').attr('cx',x(pd(r.date))).attr('cy',cy).attr('r',5).style('fill',stc(r.stage)).style('stroke','var(--color-panel)').style('stroke-width',1.5).on('pointerenter pointermove',(ev)=>tip.show(ev,AB.day(r.date)+' · '+r.iteration+': '+r.outcome)).on('pointerleave',tip.hide);});
  svg.append('text').attr('x',Math.min(x(pd('2026-12-07')),W-m.r)).attr('y',100).attr('text-anchor',x(pd('2026-12-07'))>W-90?'end':'middle').style('fill','var(--color-fg)').text('▲ disassembler direction');});

dash.draw('tagcount',(el)=>{if(AB.fail(el,'decisions'))return;el.replaceChildren();['DECIDED','AGREED','NEW'].forEach((t)=>{const d=document.createElement('div');d.className='tagc '+t;const b=document.createElement('b');b.textContent=String(AB.ok('decisions').filter((r)=>r.tag===t).length);const s=document.createElement('span');s.className='mut';s.textContent=t;d.append(b,s);el.append(d);});});
dash.draw('decisions',(el)=>{if(AB.fail(el,'decisions'))return;el.replaceChildren();AB.ok('decisions').forEach((r)=>{const tr=document.createElement('tr');tr.dataset.key=[r.q,r.date,r.what].map(encodeURIComponent).join(',');[r.q,r.tag,r.what].forEach((v)=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});el.append(tr);});});
