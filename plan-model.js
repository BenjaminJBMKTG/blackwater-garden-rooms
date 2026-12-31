/* Draws the house plot to scale and moves the garden room to match the checker answers.
   Only for sight: the checker (pd-checker.js) decides the answer. */
(function(){
var svg=document.querySelector('[data-model]'),f=document.querySelector('form[data-pd-checker]');if(!svg)return;
var U=18,OX=420,OY=98,C=.866;
function p(x,y,z){return [(OX+(x-y)*C*U).toFixed(1),(OY+(x+y)*.5*U-(z||0)*U).toFixed(1)]}
function poly(c,a,o){return '<path class="'+c+'" '+(o||'')+' d="M'+a.map(function(q){return p.apply(0,q).join(' ')}).join('L')+'Z"/>'}
function line(c,a){return '<path class="'+c+'" d="M'+a.map(function(q){return p.apply(0,q).join(' ')}).join('L')+'"/>'}
function mix(a,b,t){return [0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function sh(x,y,z){return [x+z*.62,y-z*.3,0]}
function flat(t,x,y,c,rot){var q=p(x,y);var m=rot?'.866,-.5,.866,.5,':'.866,.5,-.866,.5,';return '<text class="'+c+'" transform="matrix('+m+q[0]+','+q[1]+')">'+t+'</text>'}
/* windows on a wall: axis 'y' = the wall facing left, 'x' = the wall facing right */
function pane(c,axis,k,a,b,z0,z1){return axis==='y'?poly(c,[[a,k,z0],[b,k,z0],[b,k,z1],[a,k,z1]]):poly(c,[[k,a,z0],[k,b,z0],[k,b,z1],[k,a,z1]])}
function tree(x,y,r,h){var a=p(x,y,h),s=p(x+h*.62,y-h*.3,0),b=p(x,y,0);return ['<ellipse class="shd" cx="'+s[0]+'" cy="'+s[1]+'" rx="'+r*U*1.05+'" ry="'+r*U*.6+'"/>','<path class="trunk" d="M'+b.join(' ')+'L'+a.join(' ')+'"/><circle class="tree" cx="'+a[0]+'" cy="'+a[1]+'" r="'+r*U+'"/>']}
function base(){var s='';
s+=poly('slab',[[-3.4,20.4,0],[30.4,20.4,0],[30.4,20.4,-.7],[-3.4,20.4,-.7]])+poly('slab2',[[30.4,20.4,0],[30.4,-.4,0],[30.4,-.4,-.7],[30.4,20.4,-.7]]);
s+=poly('ground',[[-3.4,-.4],[30.4,-.4],[30.4,20.4],[-3.4,20.4]])+poly('tar',[[-3.4,-.4],[-.7,-.4],[-.7,20.4],[-3.4,20.4]])+line('dash',[[-2.05,-.4],[-2.05,8.4]])+line('dash',[[-2.05,13.4],[-2.05,20.4]]);
s+=poly('grass',[[0,0],[30,0],[30,20],[0,20]])+poly('grain',[[0,0],[30,0],[30,20],[0,20]]);
s+='<path class="band2" fill-rule="evenodd" d="M'+[[0,0],[30,0],[30,20],[0,20]].map(function(q){return p(q[0],q[1]).join(' ')}).join('L')+'ZM'+[[2,2],[2,18],[28,18],[28,2]].map(function(q){return p(q[0],q[1]).join(' ')}).join('L')+'Z"/>'+line('inset',[[2,2],[28,2],[28,18],[2,18],[2,2]]);
s+=poly('path',[[0,7.4],[8,7.4],[8,8.6],[0,8.6]]);
s+=line('front',[[8,0],[8,20]]);
/* fence at the two far sides */
s+=poly('shd',[[0,0],[30,0],[31,-.5],[1,-.5]].slice(0,0).concat([[0,0,0],[0,20,0],sh(0,20,1.2),sh(0,0,1.2)]));
s+=poly('fen',[[0,0,0],[30,0,0],[30,0,1.2],[0,0,1.2]])+poly('fen2',[[0,0,0],[0,20,0],[0,20,1.2],[0,0,1.2]]);
return s}
function house(){var a=8,b=16,c=3,d=13,e=4.9,r=7.3,m=12,n=6.6,o=9.4,s='',i;
var shd='<path class="shd" d="M'+[[a,d,0],[b,d,0],sh(b+.3,d,e),sh(m,o,r),sh(m,n,r),sh(b,c,e),[b,c,0]].map(function(q){return p(q[0],q[1],0).join(' ')}).join('L')+'Z"/>';
s+=poly('w1',[[a,d,0],[b,d,0],[b,d,e],[a,d,e]])+poly('w2',[[b,d,0],[b,c,0],[b,c,e],[b,d,e]]);
[[9.1,10.6],[13.4,14.9]].forEach(function(q){s+=pane('win','y',d,q[0],q[1],2.95,4.15)+pane('win','y',d,q[0],q[1],.8,2.1)});
[[4.2,5.7],[7.3,8.8],[10.4,11.9]].forEach(function(q){s+=pane('win','x',b,q[0],q[1],2.95,4.15)});
s+=pane('win','x',b,4.2,8.4,.12,2.15)+pane('win','x',b,10.4,11.9,.9,2.1)+line('mul',[[b,5.6,.12],[b,5.6,2.15]])+line('mul',[[b,7,.12],[b,7,2.15]]);
var v=.35,A=[a-v,c-v,e],B=[b+v,c-v,e],D=[b+v,d+v,e],E=[a-v,d+v,e],R=[m,n,r],S=[m,o,r];
s+=poly('t3',[A,B,R])+poly('t3',[A,E,S,R])+poly('t1',[E,D,S])+poly('t2',[D,B,R,S]);
for(i=1;i<9;i++){var t=i/9;s+=line('til',[mix(E,S,t),mix(D,S,t)])+line('til',[mix(D,S,t),mix(B,R,t)])}
s+=line('rdg',[E,S,D])+line('rdg',[S,R,B]);
s+=poly('ch1',[[12.6,7.6,6.4],[13.4,7.6,6.4],[13.4,7.6,8.3],[12.6,7.6,8.3]])+poly('ch2',[[13.4,7.6,6.2],[13.4,6.8,6.2],[13.4,6.8,8.3],[13.4,7.6,8.3]])+poly('ch3',[[12.6,7.6,8.3],[13.4,7.6,8.3],[13.4,6.8,8.3],[12.6,6.8,8.3]]);
return [shd,s]}
function rm(x,y,h,pitch,bad){var w=4,l=4.6,X=x+w,Y=y+l,e=pitch?2.5:h,s='',i,mx=x+w/2;
var q=pitch?[[x,Y,0],[X,Y,0],sh(X,Y,e),sh(mx,Y,h),sh(mx,y,h),sh(X,y,e),[X,y,0]]:[[x,Y,0],[X,Y,0],sh(X,Y,h),sh(X,y,h),[X,y,0]];
var shd='<path class="shd dk" d="M'+q.map(function(k){return p(k[0],k[1],0).join(' ')}).join('L')+'Z"/>';
s+=poly('deck',[[x-.25,y-.25,.06],[X+.25,y-.25,.06],[X+.25,Y+.9,.06],[x-.25,Y+.9,.06]]);
s+=pitch?poly('g1',[[x,Y,0],[X,Y,0],[X,Y,e],[mx,Y,h],[x,Y,e]]):poly('g1',[[x,Y,0],[X,Y,0],[X,Y,h],[x,Y,h]]);
s+=poly('g2',[[X,Y,0],[X,y,0],[X,y,e],[X,Y,e]]);
for(i=1;i<18;i++)s+=line('brd',[[X,Y-l*i/18,0],[X,Y-l*i/18,e]]);
s+=pane('glow','y',Y,x+.25,X-.25,.12,2.12)+line('mul2',[[x+1.42,Y,.12],[x+1.42,Y,2.12]])+line('mul2',[[x+2.58,Y,.12],[x+2.58,Y,2.12]])+pane('glow','x',X,y+.8,y+2.2,.95,1.95);
if(pitch)s+=poly('t4',[[x-.15,Y+.15,e-.1],[mx,Y+.15,h],[mx,y-.15,h],[x-.15,y-.15,e-.1]])+poly('t5',[[X+.15,Y+.15,e-.1],[mx,Y+.15,h],[mx,y-.15,h],[X+.15,y-.15,e-.1]]);
else s+=poly('t4',[[x-.12,Y+.12,h],[X+.12,Y+.12,h],[X+.12,y-.12,h],[x-.12,y-.12,h]])+line('lip',[[x-.12,Y+.12,h],[X+.12,Y+.12,h],[X+.12,y-.12,h]]);
return [shd,'<g class="gr'+(bad?' no':'')+'">'+s+'</g>']}
function v(n){var e=f&&f.querySelector('input[name='+n+']:checked');return e?e.value:''}
function draw(){var P=v('position'),near=v('boundary')==='yes',roof=v('roof'),x=20.6,y=9.4,txt;
if(P==='side'){x=10.2;y=near?14.9:13.2}else if(P==='front'){x=near?.6:2.9;y=near?14.9:12.9}else if(near)x=25.5;
var pitch=roof==='dual'&&!near,h=near?2.5:pitch?4:3,bad=P==='front';
txt=bad?'needs permission':near?'2.5m max':roof==='dual'?'4m max':roof==='other'?'3m max':'3m, or 4m if dual-pitched';
var H=house(),G=rm(x,y,h,pitch,bad),s=base();
s+=flat('Within 2m of boundary: 2.5m max',8.9,19.35,'t on');
s+='<g class="shades">'+H[0]+G[0]+'</g>'+H[1]+G[1];
/* the height, measured on the room itself */
var q=p(x+4.9,y,0),q2=p(x+4.9,y,h),lx=+q[0]+10,ly=(+q[1]+ +q2[1])/2;
s+='<path class="ms" d="M'+q.join(' ')+'L'+q2.join(' ')+'M'+(q[0]-5)+' '+q[1]+'h10M'+(q2[0]-5)+' '+q2[1]+'h10"/>';
var top=p(x+2,y+2.3,h),o=P==='side'?[-150,-28]:P==='front'?[-90,-74]:near?[-20,-96]:[118,-92],tag=[+top[0]+o[0],+top[1]+o[1]];s+='<path class="ms" d="M'+top.join(' ')+'L'+tag.join(' ')+'"/><circle class="dot" cx="'+top[0]+'" cy="'+top[1]+'" r="3.5"/>';
s+='<g class="tag" transform="translate('+tag[0]+' '+tag[1]+')"><rect class="chip" rx="9"/><text class="t b" text-anchor="middle" y="-19">Garden room</text><text class="t" text-anchor="middle" data-h>'+txt+'</text></g>';
s+=flat('Road',-1.6,12.4,'t rd',1);
s+='<text class="t" text-anchor="end" x="'+(+p(8,20)[0]-8)+'" y="'+(+p(8,20)[1]+34)+'">Principal elevation</text><path class="ms" d="M'+p(8,20).join(' ')+'v20h-5"/>';
var hh=p(12,8,9.5);s+='<text class="t b" text-anchor="middle" x="'+hh[0]+'" y="'+hh[1]+'">House</text>';
s+=line('ms',[[28,6],[30,6]])+'<text class="t b" x="'+(+p(30,6)[0]+8)+'" y="'+(+p(30,6)[1]+6)+'">2m</text>';
s+=line('ms sc',[[24,21.6],[29,21.6]])+flat('5m',29.4,21.9,'t sm');
svg.querySelector('[data-draw]').innerHTML=s;var g=svg.querySelector('.tag'),b=[].map.call(g.querySelectorAll('text'),function(e){var k=e.getBBox();return k.width}),big=svg.clientWidth<500,W=Math.max(b[0],b[1])+24,T=big?-56:-39,c=g.querySelector('rect');c.setAttribute('x',-W/2);c.setAttribute('width',W);c.setAttribute('y',T);c.setAttribute('height',-T+(big?12:9))}
if(f){f.addEventListener('change',draw);f.addEventListener('reset',function(){setTimeout(draw,0)})}draw()})();
