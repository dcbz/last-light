import {MathUtils,Vector3} from './three.js'
import {floorY} from './layout.js'

const {smoothstep:smooth,clamp,lerp}=MathUtils
const forward=new Vector3()

// Both skeletons react in local space. The direction stays in the world
// while a vampire turns to face the hunter during the shove.
export function staggerPose(e){
 const s=e.stagger,u=s.time/s.duration
 if(e.thrall)forward.set(Math.sin(e.angle),0,Math.cos(e.angle))
 else forward.set(0,0,1).applyQuaternion(e.g.quaternion)
 s.sin=forward.x;s.cos=forward.z
 s.x=s.cos*s.dx-s.sin*s.dz
 s.z=s.sin*s.dx+s.cos*s.dz
 s.weight=smooth(u,0,.085)*(1-smooth(u,.69,1))
 s.recoil=smooth(u,0,.15)*(1-smooth(u,.19,.56))
 s.catch=smooth(u,.24,.54)*(1-smooth(u,.59,.99))
 s.spread=smooth(u,.045,.23)*(1-smooth(u,.29,.77))
 s.twist=s.lead*(.35*s.recoil-.21*s.catch)
 s.bend=s.force*(.083*s.recoil+.165*s.catch)
 return s
}

// Keep the supporting boot behind as the hips move, then swing it past
// the other boot. Drive the phase from actual travel so hitting a wall
// doesn't make the feet keep running in place.
export function staggerFoot(e,side,out){
 const s=e.stagger,size=e.thrall?e.size:1
 const stride=e.thrall?.49:.46
 const phase=(s.travel/stride+(side===s.lead?0:1))%2
 const swing=Math.min(1,phase)
 const reach=stride*(2*smooth(swing,0,1)-phase-.5)
 const plant=smooth(s.time/s.duration,.47,.78)
 const along=lerp(reach,side*s.lead*.16,plant)
 const lift=.17*Math.sin(Math.PI*swing)*(1-plant)
 const x=side*(.155+.046*s.catch)+s.x*along,z=s.z*along
 const p=e.g.position
 const ground=floorY(p.x+size*(x*s.cos+z*s.sin),p.z+size*(z*s.cos-x*s.sin))
 out.set(x,(e.thrall?.038:.094)+lift+clamp((ground-p.y)/size,-.19,.19),z)
}

export function staggerArms(s,side,arm,elbow,wrist){
 const lead=side===s.lead
 const spread=s.force*s.spread,brace=s.force*s.catch
 arm.rotation.x-=(lead?1.04:.46)*spread+.62*brace
 arm.rotation.z+=side*((lead?.69:1.02)*spread+.21*brace)
 elbow.rotation.x+=.22*spread-(lead?.67:.42)*brace
 elbow.rotation.z+=side*.33*spread
 if(wrist)wrist.rotation.x+=.56*spread-.28*brace
}
