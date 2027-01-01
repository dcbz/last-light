import {coop} from './coop-hideout.js'
import {openRoom,roomCode} from './rtc.js'

export function setupLobby(panel,brief,enterHouse,descent){
 const $=s=>document.querySelector(s)
 let mode='',cancel=null,paired=false
 const status=text=>{
  if($('#lobbyStatus').textContent!==text)$('#lobbyStatus').textContent=text
 }
 function reset(message=''){
  cancel?.();cancel=null
  const localGuest=mode==='local'&&coop.seat===2
  mode=''
  coop.stop()
  $('#roomOptions').hidden=false
  for(const id of ['invitation','secondWindow','popupError','coopHouse','coopPlan','coopDescent','leaveRoom'])$('#'+id).hidden=true
  status(message)
  // Same-browser guests have an isolated save slot. Return to the primary
  // profile before starting a solo or online session in that window.
  if(localGuest){
   const url=new URL(location.href)
   url.searchParams.delete('coop')
   location.replace(url.href)
  }
 }
 function begin(kind,text){
  if(coop.session)coop.stop()
  mode=kind
  $('#roomOptions').hidden=true
  $('#leaveRoom').hidden=false
  $('#leaveRoom').textContent='Cancel'
  status(text)
 }
 function online(join){
  begin('online',join?'Connecting to host…':'Creating room…')
  cancel=openRoom({join,
   onCode(code){
    $('#invitation').hidden=false
    $('#roomCode').textContent=code
    $('#copyCode').textContent='Copy code'
    status('Share this code with your partner.')
   },
   onConnect(channel,host){coop.connect(channel,host)},
   onClose(message){
    // A running hunt must see the lost seat before its session is cleared.
    if(!coop.online)return reset(message)
    mode='';cancel=null
    coop.disconnected()
    $('#roomOptions').hidden=false
    $('#invitation').hidden=$('#leaveRoom').hidden=true
    status(message)
    $('#teamStatus').textContent=message
    $('#teamStatus').hidden=false
   }
  })
 }
 coop.configure({
  onFull(){reset('Both seats are taken.')},
  onUnavailable(){reset('This browser does not support same-device play.')},
  onPresence(live,host,ready){
   const leader=coop.session?.roster.get(1)
   const starting=live&&!host&&leader?.loading&&!leader.houseLoading
   const text=starting?'Host is loading the hunt…':live?(host?'Host':'Guest')+' · '+(ready?'2 hunters ready':'Connecting partner…'):''
   if(mode||!coop.session){
    const team=$('#teamStatus')
    if(team.textContent!==text)team.textContent=text
    team.hidden=!live
   }
   $('#deploy').disabled=$('#depart').disabled=live&&!host
   if(live&&!host){
    if($('#deploy span').textContent!=='Waiting for host')$('#deploy span').textContent='Waiting for host'
   }
   else if($('#deploy span').textContent==='Waiting for host')$('#deploy span').textContent=$('#descentIntro').hidden?'Begin assault':'Begin descent'
   $('#coopHouse').hidden=$('#coopPlan').hidden=$('#coopDescent').hidden=!live||!ready
   $('#secondWindow').hidden=mode!=='local'||!host||live
   if(live!==paired){
    paired=live
    $('#leaveRoom').textContent=live?'Leave room':'Cancel'
    $('#localCoop').classList.toggle('paired',live)
   }
   if(live){
    $('#popupError').hidden=$('#invitation').hidden=true
    status(starting?text:text+(host?' · You start the hunt.':' · The host starts the hunt.'))
   }else if(mode)status(host?'Waiting for a second hunter…':'Waiting for host…')
  }
 })
 $('#localCoop').onclick=()=>panel('lobby')
 $('#hostRoom').onclick=()=>online('')
 $('#joinRoom').onsubmit=e=>{
  e.preventDefault()
  const code=roomCode($('#roomInput').value)
  if(!code)return status('Enter the eight characters from your host.')
  online(code)
 }
 $('#copyCode').onclick=async()=>{
  try{
   await navigator.clipboard.writeText($('#roomCode').textContent)
   $('#copyCode').textContent='Copied'
  }catch{
   const range=document.createRange()
   range.selectNodeContents($('#roomCode'))
   const selection=window.getSelection()
   selection.removeAllRanges();selection.addRange(range)
   status('Select Copy to share the code.')
  }
 }
 $('#localPlay').onclick=()=>{
  begin('local','Finding hunters…')
  try{coop.start()}catch{reset('Browser privacy settings blocked same-device play.')}
 }
 $('#secondWindow').onclick=()=>{
  const url=new URL(location.href)
  url.searchParams.set('coop','join')
  const partner=window.open(url.href,'lastlightPartner','popup,width=860,height=700')
  $('#popupError').hidden=!!partner
  partner?.focus()
 }
 $('#leaveRoom').onclick=()=>reset()
 $('#coopHouse').onclick=()=>{panel(null);enterHouse()}
 $('#coopPlan').onclick=brief
 $('#coopDescent').onclick=descent
 if(new URLSearchParams(globalThis.location?.search).get('coop')==='join'){
  panel('lobby');$('#localPlay').onclick()
 }
 return {dismiss(){if(mode&&!paired)reset()}}
}
