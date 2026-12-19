// Index is the public network id. Keep the ten slots on each wheel stable.
export const pages=['Meydan','Şamata','Sokak','Sahne','Selamlar']
export const dances=[
 'Zeybek','Horon','Halay','Çiftetelli','Kaşık','Roman','Kolbastı','Kafkas','Erik Dalı','Misket',
 'Tavuk','Ördek','Penguen','Sinek avı','Kaşınma','Ağır çekim','Yere düştüm','Kafa sallama','Tavşan','Makarna',
 'Ay yürüyüşü','Robot','Kaykay','Dalgakıran','Kilit','İp atlama','Çapraz','Makas','Top sektir','Kaybolan zemin',
 'Gitar','Davul','DJ','Keman','Şef','Opera','Mikrofon','Disko','Rock','Piyano',
 'Dua et','Asker selamı','Alkış','Kahkaha','Selam ver','Zafer','Kalp','Baş selamı','Yüz kapat','El salla'
]
const tempo=[74,144,118,110,123,106,140,126,120,94,132,95,112,85,121,56,66,142,120,87,92,82,91,77,103,135,99,120,114,66,148,142,109,104,88,63,90,112,161,126,52,78,132,100,98,100,74,66,62,93]
const {PI,sin,cos,abs,max}=Math

// Angles in a neutral bind pose. Support and swing feet have separate timing.
// Shoulder lift, opening, elbow flexion and inward turn drive the hand path.
export function dancePose(id,time){
 const a=time*tempo[id]*PI/60,s=sin(a),c=cos(a),b=sin(2*a),k=cos(2*a),hop=max(0,b)
 const snap=Math.tanh(5*s),snap2=Math.tanh(4*b)
 let side=.05*s,drop=.075+.045*k,skip=0,bend=-.06,twist=.14*s,lean=.06*s,nod=.04*b,look=-.12*s,turn=0
 const limbs=[]
 for(const d of [-1,1]){
  const u=d*s,v=d*c,w=max(0,u),back=max(0,-u),lead=d>0
  let lift=.23+.18*v,open=.2,flex=.39,inside=.06,step=.36*w,knee=.56*w,spread=.12
  switch(id){
   case 0: // Proud hold, alternate high steps, settle into the planted knee.
    lift=.24;open=1.49+.22*v;flex=.15;step=w*w*1.14;knee=1.22*w*w
    drop=.12+.12*c;twist=.33*c;bend=.06;look=.43*s;nod=.12;break
   case 1: open=1.06+.14*b;flex=1.03+.31*k;lift=.22;step=.65*w;knee=w;skip=.068*hop;lean=.15*s;bend=-.23;break
   case 2: open=1.41;lift=.24+.15*k;flex=.25;step=.72*w;spread=.14+.32*back;side=.19*s;nod=.16*k;break
   case 3: open=1.17+.48*v;lift=.39+.14*u;flex=1.34-.3*v;side=.19*s;twist=.39*b;lean=-.22*s;step=.08*w;knee=.11*w;break
   case 4: open=.72+.32*v;lift=.68+.56*u;flex=.97+.52*b;inside=.41;step=.66*back;knee=.79*back;twist=.42*s;break
   case 5: open=1.24+.87*u;lift=.37;flex=.58+.46*v;side=.18*b;lean=.29*s;twist=-.29*c;nod=.14*b;break
   case 6: lift=.64+1.04*v;flex=.91;open=.34+.46*w;step=1.15*back;knee=.28*back;skip=.14*abs(c);bend=-.36;lean=.21*s;break
   case 7: open=lead?1.45:.23;lift=lead?.12:1;inside=lead?0:1.07;flex=lead?.1:1.25;step=w;knee=1.66*w;turn=.61*s;skip=.085*abs(c);break
   case 8: lift=lead?1.1+.36*b:.1;open=lead?1.87:.36;inside=lead?.2:.72;flex=lead?.32:1.36;step=.65*w;twist=.57*s;side=.13*c;break
   case 9: open=.61+.58*w;lift=.87+.44*v;flex=.73+.32*k;inside=.37;drop=.18+.13*k;lean=.3*c;look=.58*s;break
   case 10: open=.84+.48*k;lift=-.43;flex=1.94;inside=-.46;step=.66*w;knee=w;bend=-.48-.18*b;nod=.54*k;break
   case 11: open=.54+.25*v;lift=-.49;flex=.22;spread=.26;drop=.42;side=.19*s;lean=.31*s;nod=.29*b;break
   case 12: open=.32+.17*b;lift=-.08;flex=.04;step=.2*w;knee=.3*w;spread=.17;lean=.36*s;side=.12*s;break
   case 13: lift=1.65+.84*v;open=.93-.85*snap2;inside=.22+.31*snap2;flex=.21+.36*back;look=.74*s;nod=.38*c;twist=.48*s;break
   case 14: lift=lead?2.43+.18*k:-.68;open=lead?.35:.2;flex=lead?1.92:1.7;inside=lead?.24:-.45;lean=-.27;twist=.24*b;look=.34;break
   case 15: lift=.29-1.29*u;open=.15;flex=1.21;step=1.33*w-.67*back;knee=1.48*w+.5*back;skip=.16*abs(s);bend=-.38;twist=.46*s;break
   case 16: drop=.32*(1-c);lift=1.31+.61*s;open=.41+.63*w;flex=.18;lean=.25*s;bend=-.49*(1-c);step=0;knee=0;nod=.43*b;break
   case 17: lift=-.28;open=.24;flex=.48;bend=-.52+.39*b;nod=.74*b;look=.36*c;spread=.29;twist=.07*s;break
   case 18: lift=.79;open=.14;flex=1.09;inside=.35;skip=.34*hop;drop=.23*max(0,-b);step=0;knee=.85*hop;nod=.33*b;break
   case 19: lift=.86+.94*u;open=1.24+.82*v;flex=1.04+.91*d*sin(a-.84);lean=.45*s;bend=-.19+.24*c;nod=.36*sin(a-1);break
   case 20: lift=.26-.44*s*d;flex=.45;step=.53*u;knee=.75*w;spread=.07;side=-.08*s;bend=.18;turn=.82;look=-.47;break
   case 21: lift=.78+.74*d*snap;open=.43;flex=1.49+.23*snap2;inside=d*.63*snap;twist=.57*snap;nod=.19*snap2;look=.38*snap;step=.44*max(0,d*snap);break
   case 22: open=1.31-.34*u;lift=.26;flex=.15;turn=1.02+.33*s;lean=-.25*s;drop=.29+.14*c;skip=.24*hop;step=.44*w;spread=.31;look=.87;break
   case 23: lift=.48;open=1.34+.34*u;flex=.78+.66*sin(a+1.1*d);inside=-.85;side=.12*s;lean=.31*c;nod=.26*s;break
   case 24: lift=.57+.68*d*snap2;open=1.03+.41*d*snap;flex=1.17+.77*snap2;twist=-.48*snap;drop=.13+.11*snap2;look=.59*snap;break
   case 25: open=.42;lift=.17+.59*k;flex=.25+.21*b;skip=.33*hop;knee=.66*hop;step=.22*hop;drop=.13*max(0,-b);side=0;break
   case 26: lift=.68+.58*c;open=.19-.51*c;inside=.49;flex=.31;step=.27*v;spread=.16-.28*c;skip=.14*abs(s);twist=.53*s;break
   case 27: open=.19+.97*w;lift=.42-.89*u;flex=.46;step=.83*u;knee=.31*w;skip=.22*abs(c);side=.14*s;break
   case 28: lift=.28;open=.77;flex=.4;step=1.04*w;knee=.74*max(0,v);nod=.44;lean=.21*s;bend=-.27;break
   case 29: lift=1.34+.7*v;open=.87+.55*u;flex=.74+.58*k;drop=.58*max(0,-c);skip=.12*hop;nod=.36*s;turn=.34*b;break
   case 30: lift=lead?.61+.44*b:1.19;inside=lead?.97:.21;open=lead?-.11:.52;flex=lead?.83:1.06;spread=.33;bend=-.29;nod=.39*b;turn=-.54;break
   case 31: lift=.8+.64*u;open=.3;inside=.18;flex=.91+.8*v;drop=.24;bend=-.27;nod=.23*k;break
   case 32: lift=lead?1.99:.96+.11*k;open=lead?.36:.21;flex=lead?1.99:.47;inside=lead?.36:.34+.28*b;twist=.27*c;nod=.25*b;break
   case 33: lift=lead?1.43:1.21+.14*b;open=lead?.27:.52+.41*s;inside=lead?.12:.71;flex=lead?.64:1.28-.46*s;look=-.5;lean=-.22;break
   case 34: lift=1.2+.73*v;open=.51+.48*b;flex=.72+.48*u;inside=.23;twist=.42*s;nod=.28*c;step=.11*w;break
   case 35: open=1.28+.64*s;lift=.69;flex=.22;nod=-.39;bend=.19;twist=.29*c;drop=.04;step=0;knee=0;break
   case 36: lift=lead?1.07:.93+.93*s;open=lead?.09:.86+.27*c;inside=lead?.49:-.11;flex=lead?1.93:.19;lean=.25*s;nod=.19*b;break
   case 37: open=lead?2.43+.35*s:.26;lift=lead?.24:-.44;flex=lead?.12:1.76;inside=.29;side=.2*s;twist=.56*c;lean=-.26*s;break
   case 38: lift=.44;open=2.46+.31*v;flex=.23;drop=.16;nod=.54*b;skip=.12*hop;spread=.34;break
   case 39: lift=1.18+.18*d*b;open=.22+.13*v;flex=.23+.26*max(0,d*k);inside=.14;drop=.32;bend=-.26;look=.56*s;nod=.21;break
   case 40: lift=.93;open=.018;inside=.45;flex=1.58+.09*c;drop=.07;step=knee=side=twist=lean=0;bend=-.12+.06*b;nod=.32+.19*s;look=0;break
   case 41: lift=lead?1.16:.08;open=lead?1.1:.09;inside=lead?.94:0;flex=lead?1.72:.04;side=twist=lean=drop=step=knee=0;look=.33;nod=-.11+.08*s;break
   case 42: lift=1;open=.34-.28*b;inside=.33+.13*b;flex=1.05;step=0;knee=0;nod=.17*k;break
   case 43: lift=.55;open=-.07;inside=.73;flex=1.48;step=knee=0;bend=-.39+.31*s+.12*sin(6*a);nod=-.33+.17*b;lean=.19*s;break
   case 44: lift=.12;open=.14;flex=.19;step=knee=0;side=twist=lean=0;bend=-.51*(1-c);nod=.16*s;break
   case 45: lift=.15;open=2.43+.32*b;flex=.18;skip=.24*hop;step=.21*w;knee=.51*hop;nod=-.25;break
   case 46: lift=1.43;open=.53;inside=.78;flex=1.63+.1*s;twist=.16*c;nod=.13*s;step=knee=0;break
   case 47: lift=.15;open=.19;inside=.03;flex=.19;step=knee=0;drop=.03;bend=-.16*hop;nod=.58*hop;look=.18*s;break
   case 48: lift=lead?1.28:.24;open=lead?.18:.14;inside=lead?.54:.05;flex=lead?2.02:.17;step=knee=0;lean=-.18;bend=-.22;nod=.4;look=.19*b;break
   case 49: lift=lead?1.86:.13;open=lead?1.4+.43*b:.22;flex=lead?1.04:.21;inside=lead?-.64:.04;lean=.13*s;step=knee=0;break
  }
  limbs.push({lift,open,flex,inside,step,knee,spread})
 }
 return {limbs,side,drop,skip,bend,twist,lean,nod,look,turn}
}

export function perform(j,id,t,wolf){
 const {limbs,side,drop,skip,bend,twist,lean,nod,look,turn}=dancePose(id,t)
 const u=Math.min(1,t*4.7),mix=u*u*(3-2*u)
 const lerp=(a,b)=>a+mix*(b-a)
 function pose(bone,x,y,z){
  if(!bone)return
  const r=bone.rotation
  r.set(lerp(r.x,x),lerp(r.y,y),lerp(r.z,z))
 }
 const bendLeg=Math.acos(1-Math.min(.79,drop/(wolf?1.17:.87)))
 j.pivot.position.x+=mix*side
 j.pivot.position.y+=mix*(skip-drop)
 pose(j.pivot,0,turn,0)
 pose(j.spine,bend,twist,lean)
 pose(j.neck,nod,look,-.46*lean)
 for(let i=0;i<2;i++){
  const s=i?1:-1,{lift,open,flex,inside,step,knee,spread}=limbs[i]
  pose(j.arms[i],lift,s*inside,s*(open+(wolf?.1:0)))
  pose(j.elbows[i],flex,0,0)
  pose(j.legs[i],step+bendLeg,-.08*s,s*spread-side*.79)
  pose(j.knees[i],-knee-2*bendLeg,0,0)
  pose(j.ankles[i],bendLeg+.52*knee,0,-s*spread*.5)
 }
}
