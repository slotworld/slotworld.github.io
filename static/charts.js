/* Charts for the Speed, RL and Planning sections: plain SVG, redrawn on resize, colors from CSS variables. */
(function(){
  var NS='http://www.w3.org/2000/svg';
  var tip=document.createElement('div'); tip.className='ctip'; document.body.appendChild(tip);
  function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
  function txt(p,x,y,s,cls,anchor){var t=el('text',{x:x,y:y,'class':cls||'','text-anchor':anchor||'start'},p);t.textContent=s;return t;}
  function hover(node,html){
    node.addEventListener('mousemove',function(e){tip.innerHTML=html;tip.style.opacity=1;
      var x=e.clientX+14,y=e.clientY+14; if(x+tip.offsetWidth>innerWidth-8)x=e.clientX-tip.offsetWidth-14; tip.style.left=x+'px';tip.style.top=y+'px';});
    node.addEventListener('mouseleave',function(){tip.style.opacity=0;});
  }
  function fmt(v){return v>=1e5?Math.round(v/1e3)+'k':v>=1e4?(v/1e3).toFixed(1)+'k':v.toLocaleString('en-US');}
  function hm(s){return s<60?Math.round(s)+' s':s<3600?(s/60).toFixed(1)+' min':(s/3600).toFixed(1)+' h';}
  function logx(v,lo,hi,x0,x1){return x0+(Math.log10(v)-Math.log10(lo))/(Math.log10(hi)-Math.log10(lo))*(x1-x0);}

  /* 1. Speed: linear bars (peak, batched), so the length difference is the real ratio; tick = one environment */
  function speed(box){
    var W=box.clientWidth, panels=W<640?1:2, gap=40, pw=(W-(panels-1)*gap)/panels;
    var data=[
      {t:'Dynamics steps / s',ratio:'315×',sub:'vs IWS',hi:2e5,step:5e4,rows:[['LPWM','t',28,28],['IWS','o',483,640],['SlotWorld','b',9224,201000]]},
      {t:'Decoded frames / s',ratio:'109×',sub:'vs IWS',hi:2.4e4,step:6e3,rows:[['LPWM','t',24,24],['IWS','o',114,210],['SlotWorld','b',5569,22800]]}];
    var rowH=46, top=34, H=top+3*rowH+40, svg=el('svg',{width:W,height:H*(panels==1?2:1),role:'img','aria-label':'Throughput of LPWM, IWS and SlotWorld on a linear scale'},null);
    data.forEach(function(d,i){
      var ox=panels==1?0:i*(pw+gap), oy=panels==1?i*H:0, g=el('g',{transform:'translate('+ox+','+oy+')'},svg);
      var x0=78,x1=pw-(panels==1?30:64); function lx(v){return x0+v/d.hi*(x1-x0);}
      txt(g,0,14,d.t,'c-title');
      for(var v=0;v<=d.hi+1;v+=d.step){var x=lx(v);el('line',{x1:x,x2:x,y1:top-6,y2:top+3*rowH,'class':'c-grid'},g);txt(g,x,top+3*rowH+16,v?(v/1e3)+'k':'0','c-axis','middle');}
      d.rows.forEach(function(r,j){
        var y=top+j*rowH+12, x=Math.max(lx(r[3]),x0+3), xt=lx(r[2]), rad=Math.min(4,(x-x0)/2);
        txt(g,0,y+14,r[0],'c-lab'+(r[1]=='b'?' c-ours':''));
        el('path',{d:'M'+x0+','+y+'H'+(x-rad)+'a'+rad+','+rad+' 0 0 1 '+rad+','+rad+'v'+(20-2*rad)+'a'+rad+','+rad+' 0 0 1 -'+rad+','+rad+'H'+x0+'z','class':'c-'+r[1]},g);
        if(r[1]=='b') el('line',{x1:xt,x2:xt,y1:y-5,y2:y+25,'class':'c-tick'},g);
        var vx=r[1]=='b'?x-8:x+8; txt(g,vx,y+15,fmt(r[3]),'c-val'+(r[1]=='b'?' c-strong c-inbar':''),r[1]=='b'?'end':'start');
        var hit=el('rect',{x:0,y:y-8,width:pw,height:rowH-4,fill:'transparent'},g);
        hover(hit,'<b>'+r[0]+'</b><br>'+d.t+'<br>peak, batched: '+r[3].toLocaleString('en-US')+'<br>one environment: '+r[2].toLocaleString('en-US'));
      });
      /* ratio label: right-aligned in the empty space above the SlotWorld bar, on a card-coloured patch so grid lines don't run through it */
      var rx=x1, by=top+rowH+22, bg=el('rect',{x:rx-128,y:by-30,width:136,height:54,'class':'c-mask'},g);
      txt(g,rx,by+2,d.ratio,'c-big','end'); txt(g,rx,by+18,'faster than IWS','c-ratio','end');
    });
    box.replaceChildren(svg);
  }

  /* 2. RL training time: dumbbell on a log time axis */
  function rltime(box){
    var W=box.clientWidth, rows=[['4M',29,7560],['8M',56,15120],['16M',114,30240],['32M',222,56160]];
    var narrow=W<480, x0=narrow?44:84,x1=W-(narrow?22:28),lo=10,hi=1e5,top=12,rowH=44,H=top+rows.length*rowH+34;
    var svg=el('svg',{width:W,height:H,role:'img','aria-label':'PPO training time inside SlotWorld and inside IWS'},null);
    (narrow?[[10,'10 s'],[60,'1 min'],[3600,'1 h'],[36000,'10 h']]:[[10,'10 s'],[60,'1 min'],[600,'10 min'],[3600,'1 h'],[36000,'10 h']]).forEach(function(t){var x=logx(t[0],lo,hi,x0,x1);el('line',{x1:x,x2:x,y1:top-4,y2:top+rows.length*rowH,'class':'c-grid'},svg);txt(svg,x,top+rows.length*rowH+18,t[1],'c-axis','middle');});
    rows.forEach(function(r,j){
      var y=top+j*rowH+rowH/2, a=logx(r[1],lo,hi,x0,x1), b=logx(r[2],lo,hi,x0,x1);
      txt(svg,0,y+5,narrow?r[0]:r[0]+' steps','c-lab');   /* phone: "4M" (the title already says PPO steps) */
      el('line',{x1:a,x2:b,y1:y,y2:y,'class':'c-link'},svg);
      el('circle',{cx:a,cy:y,r:6,'class':'c-b c-dot'},svg); el('circle',{cx:b,cy:y,r:6,'class':'c-o c-dot'},svg);
      txt(svg,a,y-11,hm(r[1]),'c-val c-strong','middle'); txt(svg,b,y-11,hm(r[2]),'c-val','middle');
      txt(svg,(a+b)/2,y+18,'~'+Math.round(r[2]/r[1]/10)*10+'× faster','c-ratio','middle');
      var hit=el('rect',{x:0,y:y-rowH/2,width:W,height:rowH,fill:'transparent'},svg);
      hover(hit,'<b>'+r[0]+' PPO steps</b><br>SlotWorld: '+hm(r[1])+'<br>IWS: '+hm(r[2]));
    });
    box.replaceChildren(svg);
  }

  /* 3. Real games won out of 20, with the even line */
  function rlwins(box){
    var W=box.clientWidth, cats=['4M','8M','16M','32M'], s=[[16,15,15,19],[18,17,18,19]];
    var l=34,r=W-8,top=22,bot=196,H=bot+34, y=function(v){return bot-(v/20)*(bot-top);};
    var svg=el('svg',{width:W,height:H,role:'img','aria-label':'Real games won by the SlotWorld policy out of 20'},null);
    [0,5,10,15,20].forEach(function(v){el('line',{x1:l,x2:r,y1:y(v),y2:y(v),'class':v==0?'c-base':'c-grid'},svg);txt(svg,l-8,y(v)+4,v,'c-axis','end');});
    el('line',{x1:l,x2:r,y1:y(10),y2:y(10),'class':'c-even'},svg);
    var gw=(r-l)/cats.length, bw=Math.min(30,gw/3.4);
    cats.forEach(function(c,i){
      var cx=l+gw*(i+.5);
      s.forEach(function(ser,k){
        var x=cx+(k?2:-bw-2)/1+ (k?0:0), v=ser[i], yy=y(v);
        var p=el('path',{d:'M'+x+','+bot+'V'+(yy+4)+'a4,4 0 0 1 4,-4h'+(bw-8)+'a4,4 0 0 1 4,4V'+bot+'z','class':k?'c-b c-hatch':'c-b'},svg);
        txt(svg,x+bw/2,yy-7,v,'c-val c-strong','middle');
        hover(p,'<b>SlotWorld, '+c+' steps</b><br>vs IWS '+(k?'32M':c)+' steps<br>'+v+' of 20 real games won');
      });
      txt(svg,cx,bot+18,c,'c-axis','middle');
    });
    box.replaceChildren(svg);
  }

  /* 4. Planning success, grouped by task */
  function plan(box){
    var W=box.clientWidth, tasks=['PushT','Cube','Reacher'], ms=[['LeWM','t',[67.3,49.3,23.3]],['DINO-WM','o',[65.3,59.3,44.7]],['SlotWorld','b',[82.0,69.3,61.3]]];
    var l=34,r=W-4,top=16,bot=200,H=bot+30, y=function(v){return bot-(v/100)*(bot-top);};
    var svg=el('svg',{width:W,height:H,role:'img','aria-label':'Planning success rate by task'},null);
    [0,25,50,75,100].forEach(function(v){el('line',{x1:l,x2:r,y1:y(v),y2:y(v),'class':v==0?'c-base':'c-grid'},svg);txt(svg,l-8,y(v)+4,v+(v==100?'%':''),'c-axis','end');});
    var gw=(r-l)/tasks.length, bw=Math.min(26,(gw-18)/3-2);
    tasks.forEach(function(t,i){
      var x=l+gw*(i+.5)-(3*bw+4)/2;
      ms.forEach(function(m,k){
        var v=m[2][i], xx=x+k*(bw+2), yy=y(v);
        var p=el('path',{d:'M'+xx+','+bot+'V'+(yy+4)+'a4,4 0 0 1 4,-4h'+(bw-8)+'a4,4 0 0 1 4,4V'+bot+'z','class':'c-'+m[1]},svg);
        if(m[1]=='b') txt(svg,xx+bw/2,yy-7,v.toFixed(0),'c-val c-strong','middle');
        hover(p,'<b>'+m[0]+'</b><br>'+t+': '+v.toFixed(1)+'% success');
      });
      txt(svg,l+gw*(i+.5),bot+18,t,'c-axis','middle');
    });
    box.replaceChildren(svg);
  }

  var charts=[['ch-speed',speed],['ch-rltime',rltime],['ch-rlwins',rlwins],['ch-plan',plan]];
  function draw(){charts.forEach(function(c){var b=document.getElementById(c[0]);if(b)c[1](b);});}
  draw(); var t; addEventListener('resize',function(){clearTimeout(t);t=setTimeout(draw,120);});
})();
