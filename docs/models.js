import * as T from './three.js'
import {group,mesh,box,oval,cyl,line,std,lit,compact,pool,glow,PI,rand} from './scene.js'
const black=std(0x17181b,.42,.52),gunmetal=std(0x383b3c,.61,.4),steel=std(0x686962,.68,.32),brass=std(0xb0955a,.6,.33),brown=std(0x532d1c,.03,.62),gloves=std(0x282322),sleeve=std(0x292927),red=lit(0xff4315),ink=std(0x09090b)
// Local-space grain keeps the metal finish fixed as the weapon moves.
for(const material of [gunmetal,steel,black,gloves,sleeve,brown]){
 material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 partPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n partPos=position;')
 shader.fragmentShader='varying vec3 partPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 tooth=floor(partPos*vec3(1450.,1450.,1120.));
 float grain=fract(sin(dot(tooth,vec3(12.43,56.77,24.81)))*42372.3);
 float score=fract(sin(dot(floor(partPos*vec3(550.,550.,14.)),vec3(17.31,9.42,2.01)))*2344.);
 diffuseColor.rgb*=.74+.4*grain+.14*score;
 diffuseColor.rgb+=vec3(.024)*smoothstep(.975,1.,score)*grain;`)
 }
}
function tube(p,m,x,y,z,r,l,n=16){let o=cyl(p,m,x,y,z,r,r,l,n);o.rotation.x=PI/2;return o}
function screw(p,x,y,z,r=.004){tube(p,steel,x,y,z,r,.004,8);box(p,ink,x,y,z+.0025,r*1.5,r*.32,.001).rotation.z=.55}
function hand(g,x,y,z,left){
 let s=left?-1:1
 line(g,sleeve,[x+s*.2,y-.23,z+.36],[x,y-.02,z],.088,.051,16)
 line(g,black,[x+s*.03,y-.05,z+.066],[x,y-.01,z],.063,.056)
 oval(g,gloves,x,y,z,.061,.055,.076)
 for(let i=0;i<4;i++){
 let b=z-.059+i*.026;oval(g,gloves,x-s*.031,y+.027,b,.041,.029,.017).rotation.z=s*.35
 oval(g,black,x-s*.056,y+.032,b,.022,.021,.015)
 }
 oval(g,gloves,x+s*.03,y+.047,z+.02,.021,.025,.058).rotation.x=.36
}
export function weapon(parent,bow){
 let g=group(parent),p=group(g),body=bow?brown:gunmetal
 box(p,body,0,0,-.32,.094,.103,.46)
 box(p,black,0,-.045,-.348,.1,.045,.41)
 box(p,black,0,-.095,-.2,.062,.16,.09).rotation.x=-.24
 box(p,black,0,-.126,-.41,.079,.187,.128).rotation.x=.14
 for(let i=0;i<6;i++)box(p,gunmetal,0,-.09-i*.021,-.404-i*.003,.082,.006,.132)
 for(let s of [-1,1]){
 box(p,black,.048*s,0,-.304,.007,.065,.34)
 box(p,body,.052*s,.008,-.315,.009,.035,.288)
 for(let i=0;i<5;i++)box(p,gunmetal,.056*s,.007,-.22-i*.015,.005,.037,.005)
 for(let z of [-.16,-.32,-.45])line(p,steel,[s*.055,0,z],[s*.06,0,z],.007,.007,8)
 }
 if(!bow){
 tube(p,gunmetal,0,0,-.662,.054,.34,8)
 tube(p,black,0,.002,-.88,.022,.2)
 tube(p,gunmetal,0,.002,-.989,.031,.104)
 for(let i=0;i<6;i++)tube(p,black,0,.002,-.95-.012*i,.032,.006)
 for(let i=0;i<13;i++){
 box(p,black,0,.028,-.51-i*.024,.099,.016,.014)
 for(let s of [-1,1])box(p,ink,.051*s,-.004,-.51-i*.024,.01,.023,.014)
 }
 box(p,gunmetal,0,.06,-.8,.026,.093,.028)
 }else{
 box(p,black,0,.032,-.575,.074,.053,.69)
 for(let s of [-1,1]){
 let pts=[[s*.02,.033,-.86],[s*.16,.04,-.884],[s*.34,.059,-.78],[s*.45,.083,-.60],[s*.47,.096,-.54]]
 for(let i=0;i<4;i++){line(p,black,pts[i],pts[i+1],.028,.021,8);line(p,brown,pts[i].map((v,j)=>j===1?v+.014:v),pts[i+1].map((v,j)=>j===1?v+.014:v),.019,.014,8)}
 cyl(p,gunmetal,s*.47,.096,-.54,.055,.055,.027,24)
 cyl(p,brass,s*.47,.11,-.54,.031,.031,.009)
 line(p,steel,[s*.47,.099,-.5],[0,.076,-.24],.003)
 line(p,black,[s*.49,.09,-.555],[0,.064,-.84],.004)
 }
 tube(p,brass,0,.076,-.584,.007,.725)
 for(let s of [-1,1])box(p,red,.009*s,.08,-.32,.002,.033,.094).rotation.z=-s*.6
 cyl(p,steel,0,.076,-.966,0,.021,.083,4).rotation.x=-PI/2
 }
 for(let k of [-1,1]){box(p,gunmetal,k*.034,.053,-.465,.013,.017,.661);for(let i=0;i<34;i++)box(p,black,k*.032,.066,-.139-.019*i,.022,.012,.012)}
 box(p,black,0,.071,-.278,.106,.036,.16)
 box(p,gunmetal,0,.093,-.275,.092,.019,.13)
 for(let z of [-.31,-.253]){
 let frame=new T.Shape();frame.moveTo(-.054,.084);frame.lineTo(-.054,.169);frame.lineTo(-.034,.193);frame.lineTo(.034,.193);frame.lineTo(.054,.169);frame.lineTo(.054,.084)
 let hole=new T.Path();hole.moveTo(-.044,.103);hole.lineTo(.044,.103);hole.lineTo(.044,.164);hole.lineTo(.03,.182);hole.lineTo(-.03,.182);hole.lineTo(-.044,.164);hole.lineTo(-.044,.103);frame.holes.push(hole)
 mesh(p,new T.ExtrudeGeometry(frame,{depth:.018,bevelThickness:.001,bevelSize:.001,bevelSegments:1}),gunmetal,0,0,z)
 }
 for(let s of [-1,1]){
 box(p,black,s*.049,.13,-.276,.012,.081,.058);screw(p,s*.039,.092,-.193)
 screw(p,s*.046,.168,-.232,.003)
 }
 box(p,black,0,.187,-.276,.071,.013,.058)
 tube(p,black,0,.013,-.107,.051,.07,10)
 tube(p,gunmetal,0,.013,-.082,.044,.027,10)
 for(let x of [-.027,0,.027])screw(p,x,.018,-.067,.005)
 for(let k=0;k<3;k++)box(p,brass,-.02+k*.019,.067,-.19,.009,.006,.018)
 hand(p,-.044,-.086,-.60,true);hand(p,.028,-.137,-.182,false)
 compact(p)
 let dot=oval(g,red,0,.142,-.254,.002,.002,.002)
 glow(g,0,.142,-.252,0xff3213,.014,.014,.6)
 let flash=group(g,0,0,-1.056);glow(flash,0,0,0,0xff952a,.64,.57,.95);glow(flash,0,0,0,0xfff3b8,.36,.36,1)
 for(let i=0;i<8;i++)oval(flash,lit(0xffd670),0,0,-.07,.008,rand(.05,.15),.08).rotation.z=i*.84
 flash.visible=false
 return {g,flash}
}
const skin=std(0xb1a59c),pale=std(0xc2afa0),hollow=std(0x281316),fang=std(0xffedce),eye=lit(0xff3b0b),silk=std(0x4a1114,.11,.67),coat=std(0x211d23,.13,.74),boots=std(0x171315),blood=std(0x560e0a)
export function vampire(scene,variant){
 let g=group(scene),torso=group(g,0,.94,0),rig=group(torso),legs=[],arms=[],fabric=variant%3===0?silk:coat
 const shade=pool(g,0,0,2.1,1.55,0,.96)
 cyl(rig,fabric,0,.22,0,.301,.176,.59,12).scale.z=.66
 oval(rig,fabric,0,.414,.034,.32,.191,.19)
 cyl(rig,boots,0,.035,.01,.201,.215,.096).scale.z=.71
 box(rig,brass,0,.038,.16,.104,.068,.014)
 cyl(rig,skin,0,.557,.089,.106,.101,.214)
 for(let s of [-1,1]){
 oval(rig,coat,s*.122,.437,.166,.095,.282,.046).rotation.z=-s*.43
 oval(rig,fabric,s*.194,.559,-.046,.077,.236,.136).rotation.z=-s*.43
 line(rig,brass,[s*.155,.535,.205],[0,.297,.234],.008)
 for(let i=0;i<3;i++){let x=s*(.11+i*.089);let o=cyl(rig,fabric,x,-.18,-.13,.116,.028,.67+Math.sin(i*8)*.18,6);o.rotation.x=.35;o.rotation.z=s*.21}
 }
 box(rig,brass,0,.27,.234,.018,.105,.019);box(rig,brass,0,.291,.234,.066,.018,.02)
 let head=group(rig,0,.734,.183);head.rotation.x=.16
 oval(head,skin,0,.038,-.014,.147,.193,.153)
 oval(head,pale,0,-.044,.039,.122,.147,.117)
 oval(head,hollow,0,-.09,.145,.067,.058,.019)
 oval(head,blood,0,-.125,.15,.055,.02,.012)
 line(head,pale,[0,.033,.137],[0,-.045,.18],.016,.031)
 for(let s of [-1,1]){
 oval(head,skin,s*.147,.035,-.017,.03,.096,.041).rotation.z=-s*.48
 oval(head,hollow,s*.063,.021,.128,.057,.038,.024).rotation.z=s*.22
 oval(head,eye,s*.061,.018,.151,.027,.011,.009).rotation.z=s*.22
 oval(head,pale,s*.069,.056,.142,.077,.026,.026).rotation.z=s*.31
 oval(head,skin,s*.083,-.034,.108,.045,.028,.045)
 cyl(head,fang,s*.039,-.081,.164,.013,.002,.056,7)
 for(let i=0;i<3;i++)cyl(head,fang,s*(.005+i*.01),-.066,.165,.006,.004,.018,6)
 let a=group(g,.127*s,.95,0),k=group(a,0,-.45,0)
 line(a,coat,[0,0,0],[0,-.46,.02],.12,.083);line(k,boots,[0,0,0],[0,-.39,-.03],.098,.057);oval(k,boots,0,-.405,.055,.087,.078,.174);legs.push({a,k,s})
 let b=group(torso,.282*s,.44,.055),el=group(b,0,-.355,0)
 oval(b,fabric,0,-.05,0,.131,.158,.145);line(b,fabric,[0,0,0],[.02*s,-.373,0],.115,.079)
 line(el,coat,[0,0,0],[0,-.293,.025],.096,.059);line(el,silk,[0,-.244,.024],[0,-.291,.024],.074,.072)
 oval(el,skin,0,-.353,.044,.064,.097,.042)
 for(let i=-2;i<=2;i++){let x=i*.026;line(el,skin,[x,-.39,.044],[x*1.49,-.5+Math.abs(i)*.024,.083],.014,.009,6);line(el,ink,[x*1.49,-.5+Math.abs(i)*.024,.083],[x*1.57,-.55+Math.abs(i)*.024,.123],.01,.001,5)}
 arms.push({b,el,s})
 }
 compact(rig)
 for(let s of [-1,1])glow(torso,s*.061,.749,.343,0xff2609,.25,.133,.89)
 let burn=glow(torso,0,.24,.14,0xff7e0a,2,2.8,.97);burn.visible=false
 g.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
 return {g,burn,pose(t,walk,attack,stun){
 let swing=Math.sin(t);torso.rotation.x=.136+attack*.32-stun*.33;torso.position.y=.923+Math.abs(swing)*walk*.046+Math.sin(t*.41)*.014;torso.rotation.z=swing*.055
 for(let {a,k,s} of legs){a.rotation.x=-.13+s*swing*walk*.59;k.rotation.x=.22+walk*Math.max(0,s*Math.cos(t))*.68}
 for(let {b,el,s} of arms){b.rotation.x=-.39+s*swing*walk*.59-attack*.92-stun*.32;b.rotation.z=s*(.41+.17*Math.cos(t)+stun*.76);el.rotation.x=-.46-.25*Math.sin(t+s)}
 }}
}
