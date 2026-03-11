import { useState, useEffect, useCallback, useReducer } from "react";

// ══════════════════════════════════════════════════════════════════
// CONSTANTS & DATA
// ══════════════════════════════════════════════════════════════════
const ROLES = {
  SUPER_ADMIN:"Super-Admin (Amir International)", ADMIN:"Admin (Amir)",
  D_U:"Dieuwrigne Universelle", D_D:"Dieuwrigne Dynamique",
  D_P:"Dieuwrigne Pilote",      D_PV:"Dieuwrigne Polyvant",
  DIEUWRIGNE:"Dieuwrigne",      TALOUBE:"Taloube",
};
const RC={[ROLES.SUPER_ADMIN]:"#E8B95A",[ROLES.ADMIN]:"#A78BFA",[ROLES.D_U]:"#34D399",
  [ROLES.D_D]:"#60A5FA",[ROLES.D_P]:"#FB923C",[ROLES.D_PV]:"#F472B6",
  [ROLES.DIEUWRIGNE]:"#2DD4BF",[ROLES.TALOUBE]:"#C9963A"};
const METHODS=["Wave","Orange Money","Espèces","Virement"];
const fmt=(n)=>new Intl.NumberFormat("fr-SN",{maximumFractionDigits:0}).format(n||0)+" F";
const pct=(a,b)=>b>0?Math.min(100,Math.round(a/b*100)):0;
const uid=()=>Date.now()+Math.floor(Math.random()*9999);
const today=()=>new Date().toISOString().split("T")[0];
const nowT=()=>new Date().toTimeString().slice(0,5);
const isAdmin=(u)=>u?.role===ROLES.SUPER_ADMIN||u?.role===ROLES.ADMIN;
const canManage=(u,ev)=>isAdmin(u)||ev?.managerId===u?.id;
const canCollect=(u,ev)=>isAdmin(u)||ev?.collectorId===u?.id;
const canSupervise=(u,ev)=>isAdmin(u)||ev?.supervisorId===u?.id;
const relTime=(d)=>{const diff=Date.now()-new Date(d);const m=Math.floor(diff/60000);if(m<1)return"À l'instant";if(m<60)return`${m}m`;if(m<1440)return`${Math.floor(m/60)}h`;return`${Math.floor(m/1440)}j`;};

// SEED DATA
const U0=[
  {id:1,name:"Moussa Diop",    email:"moussa@cofeel.sn",   phone:"77 100 0001",role:ROLES.SUPER_ADMIN,groupId:null,daaraId:null,avatar:"MD",active:true},
  {id:2,name:"Aminata Ndiaye", email:"aminata@cofeel.sn",  phone:"77 100 0002",role:ROLES.ADMIN,      groupId:1,   daaraId:null,avatar:"AN",active:true},
  {id:3,name:"Ibrahima Fall",  email:"ibrahima@cofeel.sn", phone:"77 100 0003",role:ROLES.D_U,        groupId:1,   daaraId:null,avatar:"IF",active:true},
  {id:4,name:"Fatou Sarr",     email:"fatou@cofeel.sn",    phone:"77 100 0004",role:ROLES.D_D,        groupId:2,   daaraId:1,   avatar:"FS",active:true},
  {id:5,name:"Omar Sow",       email:"omar@cofeel.sn",     phone:"77 100 0005",role:ROLES.TALOUBE,    groupId:2,   daaraId:1,   avatar:"OS",active:true},
  {id:6,name:"Aissatou Ba",    email:"aissatou@cofeel.sn", phone:"77 100 0006",role:ROLES.DIEUWRIGNE, groupId:1,   daaraId:null,avatar:"AB",active:true},
  {id:7,name:"Cheikh Mbaye",   email:"cheikh@cofeel.sn",   phone:"77 100 0007",role:ROLES.D_P,        groupId:3,   daaraId:2,   avatar:"CM",active:true},
  {id:8,name:"Rokhaya Ciss",   email:"rokhaya@cofeel.sn",  phone:"77 100 0008",role:ROLES.TALOUBE,    groupId:3,   daaraId:2,   avatar:"RC",active:true},
];
const G0=[
  {id:1,name:"Groupe Al-Amin",type:"groupe",leaderId:3,description:"Groupe principal",createdAt:"2025-01-01"},
  {id:2,name:"Daara Touba",   type:"daara", leaderId:4,description:"Daara de Touba",  createdAt:"2025-01-05"},
  {id:3,name:"Daara Médina",  type:"daara", leaderId:7,description:"Daara de Médina", createdAt:"2025-01-10"},
];
const EV0=[
  {id:1,title:"Collecte Ramadan 2025",description:"Collecte pour le mois béni de Ramadan.",
   startDate:"2025-03-01",endDate:"2025-03-31",status:"active",
   managerId:3,collectorId:4,supervisorId:6,createdBy:1,totalCollected:850000,
   objectives:[
     {id:1,title:"Soutien aux nécessiteux",targetAmount:500000,collected:420000},
     {id:2,title:"Réparation de la mosquée",targetAmount:300000,collected:250000},
     {id:3,title:"Iftar communautaire",targetAmount:200000,collected:180000},
   ],
   dailyValidations:{
     "2025-03-01":{total:150000,validatedBy:3,validatedAt:"2025-03-01T22:45:00"},
     "2025-03-02":{total:200000,validatedBy:3,validatedAt:"2025-03-02T23:10:00"},
     "2025-03-03":{total:175000,validatedBy:3,validatedAt:"2025-03-03T22:30:00"},
   }},
  {id:2,title:"Hivernage 2025",description:"Projets d'hivernage : eau, alimentation.",
   startDate:"2025-07-01",endDate:"2025-09-30",status:"active",
   managerId:2,collectorId:7,supervisorId:3,createdBy:1,totalCollected:320000,
   objectives:[
     {id:4,title:"Infrastructure eau",targetAmount:400000,collected:180000},
     {id:5,title:"Aide alimentaire",  targetAmount:250000,collected:140000},
   ],
   dailyValidations:{}},
];
const PO0=[
  {id:1,userId:5,eventId:1,title:"Mon engagement Ramadan",targetAmount:50000,note:"Insha Allah"},
  {id:2,userId:8,eventId:1,title:"Contribution mensuelle", targetAmount:30000,note:""},
  {id:3,userId:4,eventId:1,title:"Objectif collecteur",    targetAmount:100000,note:""},
  {id:4,userId:6,eventId:2,title:"Hivernage - ma part",    targetAmount:25000,note:""},
];
const C0=[
  {id:1, eventId:1,objectiveId:1,personalObjId:1,userId:5,amount:25000,method:"Wave",        date:"2025-03-01",time:"14:30",screenshotName:"wave_25k.jpg",  status:"validated",        collectorOk:true, supervisorOk:true, notes:"Envoi confirmé",     createdAt:"2025-03-01T14:30:00"},
  {id:2, eventId:1,objectiveId:2,personalObjId:null,userId:8,amount:15000,method:"Orange Money",date:"2025-03-02",time:"16:00",screenshotName:null,           status:"pending_collector",collectorOk:false,supervisorOk:false,notes:"",                  createdAt:"2025-03-02T16:00:00"},
  {id:3, eventId:1,objectiveId:1,personalObjId:1,userId:5,amount:25000,method:"Wave",        date:"2025-03-02",time:"11:20",screenshotName:"wave_25k_2.jpg",status:"validated",        collectorOk:true, supervisorOk:true, notes:"",                  createdAt:"2025-03-02T11:20:00"},
  {id:4, eventId:1,objectiveId:3,personalObjId:null,userId:6,amount:50000,method:"Espèces",   date:"2025-03-03",time:"10:15",screenshotName:"reçu.jpg",      status:"pending_supervisor",collectorOk:true, supervisorOk:false,notes:"Remis en main propre",createdAt:"2025-03-03T10:15:00"},
  {id:5, eventId:2,objectiveId:4,personalObjId:4,userId:6,amount:20000,method:"Wave",        date:"2025-07-05",time:"09:00",screenshotName:"wave_20k.jpg",  status:"validated",        collectorOk:true, supervisorOk:true, notes:"",                  createdAt:"2025-07-05T09:00:00"},
  {id:6, eventId:1,objectiveId:2,personalObjId:3,userId:4,amount:30000,method:"Virement",    date:"2025-03-03",time:"16:45",screenshotName:"virement.jpg",  status:"validated",        collectorOk:true, supervisorOk:true, notes:"",                  createdAt:"2025-03-03T16:45:00"},
  {id:7, eventId:2,objectiveId:5,personalObjId:null,userId:7,amount:45000,method:"Orange Money",date:"2025-07-08",time:"14:00",screenshotName:"om_45k.jpg", status:"pending_collector",collectorOk:false,supervisorOk:false,notes:"",                  createdAt:"2025-07-08T14:00:00"},
];
const N0=[
  {id:1,icon:"🌙",title:"Bienvenue sur Cofeel Minanul Baxil Xadim!",       body:"La plateforme est opérationnelle.",                                  target:"all",read:false,date:new Date(Date.now()-172800000).toISOString()},
  {id:2,icon:"🎯",title:"Définissez vos objectifs",     body:"Ramadan 2025 est actif. Posez votre objectif personnel.",           target:"all",read:false,date:new Date(Date.now()-86400000).toISOString()},
  {id:3,icon:"💰",title:"Contribution à valider",       body:"Omar Sow a soumis 15 000 F via Orange Money.",                      target:4,    read:false,date:new Date(Date.now()-3600000).toISOString()},
  {id:4,icon:"⏳",title:"En attente superviseur",       body:"Votre contribution de 50 000 F attend la validation superviseur.",   target:6,    read:false,date:new Date(Date.now()-7200000).toISOString()},
  {id:5,icon:"💰",title:"Contribution à valider",       body:"Cheikh Mbaye a soumis 45 000 F via Orange Money.",                  target:7,    read:false,date:new Date(Date.now()-1800000).toISOString()},
];

// ══════════════════════════════════════════════════════════════════
// CSS INJECTION
// ══════════════════════════════════════════════════════════════════
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Playfair+Display:wght@600;700&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{height:100%;overscroll-behavior:none;}
body{font-family:'Outfit',sans-serif;background:#06080F;color:#EEF2FF;}
::-webkit-scrollbar{display:none;}
input,select,textarea,button{font-family:'Outfit',sans-serif;}
:root{
  --bg:#06080F;--s1:#0F1525;--s2:#162034;--s3:#1C2A42;
  --bd:#1E3050;--bd2:#253A58;
  --gold:#C9963A;--goldL:#E8B95A;--goldG:rgba(201,150,58,0.13);--goldB:rgba(201,150,58,0.3);
  --green:#22C55E;--greenG:rgba(34,197,94,0.11);--greenB:rgba(34,197,94,0.28);
  --red:#EF4444;--redG:rgba(239,68,68,0.11);--redB:rgba(239,68,68,0.3);
  --blue:#3B82F6;--blueG:rgba(59,130,246,0.11);--blueB:rgba(59,130,246,0.28);
  --purple:#A78BFA;--purpleG:rgba(167,139,250,0.11);
  --text:#EEF2FF;--sub:#8BA4C8;--muted:#4E6585;--r:14px;
}
.outer{
  display:flex;align-items:center;justify-content:center;min-height:100vh;
  background:
    radial-gradient(ellipse at 15% 25%,rgba(201,150,58,0.07),transparent 52%),
    radial-gradient(ellipse at 85% 75%,rgba(59,130,246,0.05),transparent 50%),
    #06080F;
}
.phone{
  width:390px;height:844px;border-radius:46px;background:var(--bg);
  display:flex;flex-direction:column;overflow:hidden;position:relative;
  box-shadow:0 0 0 1px rgba(255,255,255,0.07),0 0 0 10px #111318,0 0 0 12px #1a1d25,0 50px 120px rgba(0,0,0,0.85),inset 0 1px 0 rgba(255,255,255,0.06);
}
.notch{height:44px;background:var(--bg);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.np{width:126px;height:34px;background:#000;border-radius:20px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;}
.np-c{width:10px;height:10px;border-radius:50%;background:#111;}
.np-s{width:26px;height:6px;border-radius:3px;background:#111;}
.hbar{height:26px;background:var(--bg);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.hpill{width:126px;height:5px;background:rgba(255,255,255,0.18);border-radius:3px;}
.pscreen{flex:1;display:flex;flex-direction:column;overflow:hidden;position:relative;}
.tb{height:54px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;background:var(--bg);border-bottom:1px solid var(--bd);flex-shrink:0;}
.tb-logo{display:flex;align-items:center;gap:9px;}
.tb-icon{width:34px;height:34px;border-radius:10px;background:linear-gradient(145deg,var(--gold),var(--goldL));display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(201,150,58,0.35);overflow:hidden;}
.tb-name{font-family:'Playfair Display',serif;font-size:19px;font-weight:700;color:var(--goldL);}
.tb-title{font-size:16px;font-weight:700;color:var(--text);}
.tbr{display:flex;align-items:center;gap:7px;}
.ib{width:36px;height:36px;border-radius:11px;background:var(--s1);border:1px solid var(--bd);display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:16px;position:relative;flex-shrink:0;transition:border-color 0.15s;}
.ib:active{opacity:0.7;}
.nd{position:absolute;top:5px;right:5px;width:7px;height:7px;background:var(--red);border-radius:50%;border:1.5px solid var(--bg);}
.upill{display:flex;align-items:center;gap:7px;background:var(--s1);border:1px solid var(--bd);border-radius:11px;padding:4px 10px 4px 4px;cursor:pointer;}
.upill-n{font-size:12px;font-weight:600;max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.screen{flex:1;overflow-y:auto;overflow-x:hidden;}
.screen::-webkit-scrollbar{display:none;}
.pg{padding:14px 14px 0;}
.bnav{height:70px;background:var(--s1);border-top:1px solid var(--bd);display:flex;align-items:stretch;flex-shrink:0;padding:0 6px;}
.bni{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;border-radius:14px;padding:4px 2px;position:relative;transition:background 0.15s;}
.bni.on{background:var(--goldG);}
.bni-ic{font-size:21px;line-height:1;}
.bni-lb{font-size:9px;font-weight:700;letter-spacing:0.4px;color:var(--muted);}
.bni.on .bni-lb{color:var(--gold);}
.nbadge{position:absolute;top:4px;right:calc(50% - 18px);background:var(--red);color:#fff;border-radius:8px;font-size:9px;font-weight:800;padding:1px 5px;border:1.5px solid var(--bg);}
.av{border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;flex-shrink:0;}
.sg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;}
.st{background:var(--s2);border:1px solid var(--bd);border-radius:16px;padding:13px 12px;position:relative;overflow:hidden;}
.st::after{content:'';position:absolute;bottom:-14px;right:-14px;width:56px;height:56px;border-radius:50%;opacity:0.07;}
.st.gold::after{background:var(--goldL);}
.st.green::after{background:var(--green);}
.st.blue::after{background:var(--blue);}
.st.purple::after{background:var(--purple);}
.st-bar{width:100%;height:3px;border-radius:2px;margin-bottom:10px;}
.st-ic{font-size:20px;margin-bottom:6px;display:block;}
.st-v{font-size:16px;font-weight:800;line-height:1.1;color:var(--text);}
.st-l{font-size:10px;color:var(--muted);margin-top:3px;font-weight:500;}
.pb{border-radius:99px;overflow:hidden;background:rgba(255,255,255,0.06);}
.pb-f{height:100%;border-radius:99px;transition:width 0.6s ease;}
.chip{display:inline-flex;align-items:center;gap:3px;padding:3px 9px;border-radius:20px;font-size:10px;font-weight:700;}
.cg{background:var(--greenG);color:var(--green);border:1px solid var(--greenB);}
.ca{background:var(--goldG);color:var(--goldL);border:1px solid var(--goldB);}
.cb{background:var(--blueG);color:var(--blue);border:1px solid var(--blueB);}
.cp_{background:var(--purpleG);color:var(--purple);border:1px solid rgba(167,139,250,0.3);}
.cr{background:var(--redG);color:var(--red);border:1px solid var(--redB);}
.cm{background:rgba(255,255,255,0.05);color:var(--sub);border:1px solid var(--bd);}
.card{background:var(--s2);border:1px solid var(--bd);border-radius:var(--r);}
.cp2{padding:14px;}
.card+.card{margin-top:10px;}
.btn{width:100%;padding:14px;border:none;border-radius:14px;font-size:14px;font-weight:700;cursor:pointer;transition:opacity 0.12s,transform 0.1s;letter-spacing:0.2px;}
.btn:active{opacity:0.8;transform:scale(0.97);}
.bg{background:linear-gradient(135deg,var(--gold),var(--goldL));color:#06080F;box-shadow:0 6px 20px rgba(201,150,58,0.28);}
.bo{background:transparent;border:1px solid var(--bd);color:var(--text);}
.bgr{background:var(--greenG);border:1px solid var(--greenB);color:var(--green);}
.br{background:var(--redG);border:1px solid var(--redB);color:var(--red);}
.bb{background:var(--blueG);border:1px solid var(--blueB);color:var(--blue);}
.sm{padding:9px 14px;font-size:12px;border-radius:11px;width:auto;}
.xs{padding:6px 11px;font-size:11px;border-radius:9px;width:auto;}
.fg{margin-bottom:12px;}
.fl{display:block;font-size:10px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:var(--muted);margin-bottom:5px;}
.fi{width:100%;padding:11px 13px;background:var(--s1);border:1px solid var(--bd);border-radius:12px;color:var(--text);font-size:13px;outline:none;transition:border-color 0.15s;}
.fi:focus{border-color:var(--gold);}
.fi-xl{font-size:22px;font-weight:800;color:var(--goldL);padding:13px;}
.frow{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
select.fi{-webkit-appearance:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='7'%3E%3Cpath d='M0 0l5.5 6L11 0' stroke='%234E6585' fill='none' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;}
select.fi option{background:var(--s2);}
textarea.fi{resize:none;}
.mpills{display:flex;gap:7px;flex-wrap:wrap;margin-top:5px;}
.mpill{padding:8px 14px;border-radius:20px;background:var(--s2);border:1.5px solid var(--bd);font-size:12px;font-weight:600;cursor:pointer;color:var(--sub);transition:all 0.12s;}
.mpill:active{transform:scale(0.95);}
.mpill.sel{background:var(--goldG);border-color:var(--goldB);color:var(--goldL);}
.sov{position:absolute;inset:0;z-index:400;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,0.7);backdrop-filter:blur(5px);}
.sh{background:var(--s1);border-radius:26px 26px 0 0;border:1px solid var(--bd);border-bottom:none;max-height:92%;display:flex;flex-direction:column;box-shadow:0 -20px 60px rgba(0,0,0,0.5);}
.shp{width:40px;height:4px;background:var(--bd2);border-radius:2px;margin:11px auto 0;flex-shrink:0;}
.shh{padding:13px 18px 0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}
.sht{font-size:16px;font-weight:700;}
.shx{width:30px;height:30px;border-radius:9px;background:var(--s2);border:1px solid var(--bd);display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:14px;color:var(--muted);}
.shb{padding:14px 18px 28px;overflow-y:auto;flex:1;}
.shb::-webkit-scrollbar{display:none;}
.al{padding:11px 13px;border-radius:12px;font-size:12px;margin-bottom:12px;display:flex;gap:7px;line-height:1.45;}
.al-i{background:var(--blueG);border:1px solid var(--blueB);color:#93C5FD;}
.al-w{background:var(--goldG);border:1px solid var(--goldB);color:var(--goldL);}
.al-s{background:var(--greenG);border:1px solid var(--greenB);color:#86EFAC;}
.al-e{background:var(--redG);border:1px solid var(--redB);color:#FCA5A5;}
.li{padding:11px 0;border-bottom:1px solid var(--bd);display:flex;align-items:center;gap:10px;}
.li:last-child{border-bottom:none;}
.li-m{flex:1;min-width:0;}
.li-t{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.li-s{font-size:11px;color:var(--muted);margin-top:2px;}
.sech{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
.sect{font-size:15px;font-weight:700;}
.seca{font-size:12px;font-weight:600;color:var(--gold);cursor:pointer;}
.steps{display:flex;align-items:center;margin:10px 0 8px;}
.sstep{flex:1;text-align:center;}
.sdot{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;margin:0 auto 3px;}
.sdone{background:var(--greenG);color:var(--green);border:1.5px solid var(--greenB);}
.sact{background:var(--goldG);color:var(--gold);border:1.5px solid var(--goldB);}
.sidle{background:rgba(255,255,255,0.04);color:var(--muted);border:1.5px solid var(--bd);}
.sl{font-size:9px;color:var(--muted);font-weight:600;}
.sline{flex-shrink:0;width:22px;height:2px;background:var(--bd);margin-bottom:14px;border-radius:1px;}
.sline.done{background:var(--green);}
.ec{background:var(--s2);border:1px solid var(--bd);border-radius:18px;margin-bottom:12px;overflow:hidden;}
.ech{padding:14px 14px 11px;border-bottom:1px solid var(--bd);}
.ecb{padding:12px 14px;}
.etit{font-size:14px;font-weight:700;margin-bottom:3px;}
.edat{font-size:11px;color:var(--muted);}
.cc{background:var(--s2);border:1px solid var(--bd);border-radius:16px;padding:14px;margin-bottom:9px;}
.cam{font-size:20px;font-weight:800;color:var(--goldL);}
.pob{background:var(--s1);border:1px solid var(--bd);border-radius:12px;padding:12px;margin-bottom:8px;}
.pob.mine{border-color:rgba(201,150,58,0.3);background:rgba(201,150,58,0.04);}
.ni{padding:12px;border-radius:14px;background:var(--s2);border:1px solid var(--bd);margin-bottom:8px;display:flex;gap:10px;}
.ni.unr{border-color:rgba(201,150,58,0.3);background:rgba(201,150,58,0.05);}
.ni-ic{width:38px;height:38px;border-radius:11px;background:var(--goldG);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;}
.ni-t{font-size:12px;font-weight:700;margin-bottom:2px;}
.ni-b{font-size:11px;color:var(--muted);line-height:1.4;}
.ni-d{font-size:10px;color:var(--muted);margin-top:4px;}
.gc{background:var(--s2);border:1px solid var(--bd);border-radius:16px;padding:13px;margin-bottom:9px;}
.gc-n{font-size:14px;font-weight:700;}
.gc-avs{display:flex;margin-top:9px;}
.gc-av{margin-right:-5px;border:2px solid var(--s2);border-radius:50%;}
.tabs{display:flex;gap:7px;margin-bottom:13px;overflow-x:auto;padding-bottom:2px;}
.tabs::-webkit-scrollbar{display:none;}
.tab{padding:7px 14px;border-radius:20px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid var(--bd);background:var(--s2);color:var(--muted);white-space:nowrap;flex-shrink:0;transition:all 0.12s;}
.tab.on{background:var(--goldG);border-color:var(--goldB);color:var(--gold);}
.si{display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--bd);}
.si:last-child{border-bottom:none;}
.si-l{font-size:13px;font-weight:600;}
.si-v{font-size:12px;color:var(--muted);}
.tog{width:44px;height:24px;border-radius:12px;cursor:pointer;position:relative;transition:background 0.2s;flex-shrink:0;}
.tog-t{position:absolute;top:2px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left 0.2s;box-shadow:0 2px 4px rgba(0,0,0,0.3);}
.rtile{background:var(--s2);border:1px solid var(--bd);border-radius:14px;padding:13px;margin-bottom:9px;}
.rbig{font-size:20px;font-weight:800;color:var(--goldL);}
.lsc{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 26px;background:radial-gradient(ellipse at 50% 10%,rgba(201,150,58,0.1),transparent 60%);}
.lorb{width:90px;height:90px;border-radius:26px;background:linear-gradient(145deg,var(--gold),var(--goldL));display:flex;align-items:center;justify-content:center;margin-bottom:16px;box-shadow:0 10px 36px rgba(201,150,58,0.35),0 0 0 1px rgba(232,185,90,0.3);overflow:hidden;}
.ltit{font-family:'Playfair Display',serif;font-size:28px;font-weight:700;color:var(--goldL);}
.lsub{font-size:12px;color:var(--muted);margin:4px 0 32px;text-align:center;line-height:1.55;}
.dvd{height:1px;background:var(--bd);margin:12px 0;}
.empty{text-align:center;padding:36px 16px;}
.empty-ic{font-size:42px;opacity:0.25;margin-bottom:8px;}
.empty-t{font-size:13px;font-weight:500;color:var(--muted);}
@keyframes slideUp{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);}}
@keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
.su{animation:slideUp 0.28s ease both;}
.fi-a{animation:fadeIn 0.2s ease;}
`;

function useStyles(){useEffect(()=>{const el=document.createElement("style");el.textContent=CSS;document.head.appendChild(el);return()=>{try{document.head.removeChild(el);}catch(_){}};},[]); }

// ══════════════════════════════════════════════════════════════════
// SMALL COMPONENTS
// ══════════════════════════════════════════════════════════════════
function Av({init,color,size=32,style}){
  return <div className="av" style={{width:size,height:size,fontSize:size*0.34,background:(color||"#888")+"22",color:color||"#888",...(style||{})}}>{init}</div>;
}
function Pb({val,color,h=5}){
  const c=color||"linear-gradient(90deg,var(--gold),var(--goldL))";
  return <div className="pb" style={{height:h}}><div className="pb-f" style={{width:`${Math.min(val,100)}%`,background:c}}/></div>;
}
function RoleBadge({role}){
  const c=RC[role]||"#888";
  return <span style={{fontSize:10,background:c+"18",color:c,border:`1px solid ${c}28`,borderRadius:10,padding:"2px 8px",fontWeight:700,display:"inline-block"}}>{role}</span>;
}
function Toggle({on,onToggle}){
  return <div className="tog" style={{background:on?"var(--green)":"var(--bd)"}} onClick={onToggle}><div className="tog-t" style={{left:on?22:2}}/></div>;
}
function Sheet({title,onClose,children}){
  return (
    <div className="sov fi-a" onClick={(e)=>e.target.className==="sov fi-a"&&onClose()}>
      <div className="sh">
        <div className="shp"/>
        <div className="shh">
          <span className="sht">{title}</span>
          <button className="shx" onClick={onClose}>✕</button>
        </div>
        <div className="shb">{children}</div>
      </div>
    </div>
  );
}
function StepBar({collectorOk,supervisorOk}){
  return (
    <div className="steps">
      <div className="sstep"><div className={`sdot ${collectorOk?"sdone":"sact"}`}>{collectorOk?"✓":"1"}</div><div className="sl">Collecteur</div></div>
      <div className={`sline${collectorOk?" done":""}`}/>
      <div className="sstep"><div className={`sdot ${supervisorOk?"sdone":collectorOk?"sact":"sidle"}`}>{supervisorOk?"✓":"2"}</div><div className="sl">Superviseur</div></div>
      <div className={`sline${supervisorOk?" done":""}`}/>
      <div className="sstep"><div className={`sdot ${supervisorOk?"sdone":"sidle"}`}>{supervisorOk?"✓":"3"}</div><div className="sl">Finalisé</div></div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// LOGIN
// ══════════════════════════════════════════════════════════════════
function Login({users,onLogin}){
  const [sel,setSel]=useState("");
  return (
    <div className="lsc su">
      <div className="lorb">
        <svg width="52" height="52" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <text x="4" y="44" fontFamily="Playfair Display,serif" fontWeight="700" fontSize="44" fill="#06080F">C</text>
          <path d="M44 18c-2-3-5.5-3.5-7.5-1.2L35 18.2l-1.5-1.4c-2-2.2-5.5-1.8-7.5 1.2-1.6 2.6-1 5.8 1.4 7.8L35 33l7.6-7.2c2.4-2 3-5.2 1.4-7.8z" fill="#EF4444"/>
        </svg>
      </div>
      <div className="ltit">Cofeel</div>
      <div style={{fontSize:13,fontWeight:700,color:"var(--goldL)",letterSpacing:1,marginTop:2,marginBottom:0}}>Minanul Baxil Xadim</div>
      <div className="lsub">Plateforme de Collecte de Fonds YESSAL GUI</div>
      <div className="fg" style={{width:"100%"}}>
        <label className="fl">Sélectionnez votre compte</label>
        <select className="fi" value={sel} onChange={e=>setSel(e.target.value)}>
          <option value="">— Choisir —</option>
          {users.map(u=><option key={u.id} value={u.id}>{u.name} · {u.role}</option>)}
        </select>
      </div>
      <button className="btn bg" disabled={!sel} onClick={()=>onLogin(+sel)} style={{width:"100%"}}>
        Se Connecter →
      </button>
      <div style={{marginTop:24,fontSize:11,color:"var(--muted)",textAlign:"center"}}>Cofeel Minanul Baxil Xadim © 2025 · v2.0</div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// HOME
// ══════════════════════════════════════════════════════════════════
function Home({user,events,contributions,users,groups,personalObjs,setSheet}){
  const myC=contributions.filter(c=>c.userId===user.id);
  const myTotal=myC.reduce((s,c)=>s+c.amount,0);
  const activeEvts=events.filter(e=>e.status==="active");
  const allTotal=events.reduce((s,e)=>s+(e.totalCollected||0),0);
  const pendingCount=contributions.filter(c=>{
    if(c.supervisorOk||c.status==="rejected")return false;
    const ev=events.find(e=>e.id===c.eventId);
    if(!ev)return false;
    if(canCollect(user,ev)&&!c.collectorOk)return true;
    if(canSupervise(user,ev)&&c.collectorOk&&!c.supervisorOk)return true;
    return false;
  }).length;
  const myPObjs=personalObjs.filter(p=>p.userId===user.id);

  return (
    <div className="screen">
      <div className="pg">
        <div style={{padding:"8px 0 14px"}}>
          <div style={{fontSize:12,color:"var(--muted)",marginBottom:2}}>Assalamu Alaikum 👋</div>
          <div style={{fontSize:22,fontWeight:800,marginBottom:5}}>{user.name}</div>
          <RoleBadge role={user.role}/>
        </div>

        <div className="sg">
          {[
            {ic:"💰",v:fmt(allTotal),l:"Total Collecté",    bar:"linear-gradient(90deg,var(--gold),var(--goldL))",cls:"gold"},
            {ic:"🎯",v:activeEvts.length,l:"Évén. Actifs", bar:"linear-gradient(90deg,var(--green),#4ADE80)",cls:"green"},
            {ic:"💸",v:fmt(myTotal),l:"Mes Contributions",  bar:"linear-gradient(90deg,var(--blue),#60A5FA)",cls:"blue"},
            {ic:"⏳",v:pendingCount,l:"À Valider",          bar:"linear-gradient(90deg,var(--purple),#C4B5FD)",cls:"purple"},
          ].map((s,i)=>(
            <div key={i} className={`st ${s.cls}`}>
              <div className="st-bar" style={{background:s.bar}}/>
              <span className="st-ic">{s.ic}</span>
              <div className="st-v">{s.v}</div>
              <div className="st-l">{s.l}</div>
            </div>
          ))}
        </div>

        {myPObjs.length>0&&(
          <div style={{marginBottom:14}}>
            <div className="sech"><span className="sect">Mes Objectifs Personnels</span>
              <span className="seca" onClick={()=>setSheet({type:"personal_obj"})}>+ Ajouter</span>
            </div>
            {myPObjs.map(po=>{
              const ev=events.find(e=>e.id===po.eventId);
              const done=contributions.filter(c=>c.userId===user.id&&c.eventId===po.eventId&&c.supervisorOk).reduce((s,c)=>s+c.amount,0);
              const p=pct(done,po.targetAmount);
              return (
                <div key={po.id} className="pob mine">
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                    <div><div style={{fontWeight:700,fontSize:13}}>{po.title}</div><div style={{fontSize:11,color:"var(--muted)"}}>{ev?.title}</div></div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontWeight:800,color:"var(--goldL)",fontSize:14}}>{fmt(done)}</div>
                      <div style={{fontSize:10,color:"var(--muted)"}}>/ {fmt(po.targetAmount)}</div>
                    </div>
                  </div>
                  <Pb val={p} h={6}/>
                  <div style={{fontSize:10,color:p>=100?"var(--green)":"var(--muted)",marginTop:3}}>{p>=100?"✅ Objectif atteint!":`${p}% atteint`}</div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{marginBottom:14}}>
          <div className="sech"><span className="sect">Événements Actifs</span></div>
          {activeEvts.length===0
            ? <div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">Aucun événement actif</div></div></div>
            : activeEvts.map(ev=>{
              const tt=ev.objectives?.reduce((s,o)=>s+o.targetAmount,0)||0;
              const p=pct(ev.totalCollected,tt);
              return (
                <div key={ev.id} className="ec su">
                  <div className="ech">
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                      <div><div className="etit">{ev.title}</div><div className="edat">{ev.startDate} → {ev.endDate}</div></div>
                      <span className="chip cg">Actif</span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                      <span style={{fontSize:18,fontWeight:800,color:"var(--goldL)"}}>{fmt(ev.totalCollected)}</span>
                      <span style={{fontSize:11,color:"var(--muted)",alignSelf:"flex-end"}}>/ {fmt(tt)}</span>
                    </div>
                    <Pb val={p} h={6} color="linear-gradient(90deg,var(--green),#4ADE80)"/>
                    <div style={{fontSize:10,color:"var(--muted)",marginTop:3}}>{p}% atteint</div>
                  </div>
                  <div className="ecb">
                    <button className="btn bg" style={{padding:12}} onClick={()=>setSheet({type:"contribute",event:ev})}>💰 Contribuer</button>
                  </div>
                </div>
              );
            })
          }
        </div>

        <div style={{marginBottom:14}}>
          <div className="sech"><span className="sect">Mes Contributions Récentes</span></div>
          <div className="card cp2">
            {myC.length===0
              ? <div className="empty"><div className="empty-ic">💸</div><div className="empty-t">Aucune contribution</div></div>
              : myC.slice(-4).reverse().map(c=>{
                const ev=events.find(e=>e.id===c.eventId);
                return (
                  <div key={c.id} className="li">
                    <div style={{width:38,height:38,borderRadius:11,background:"var(--goldG)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>💰</div>
                    <div className="li-m">
                      <div className="li-t">{fmt(c.amount)} · {c.method}</div>
                      <div className="li-s">{ev?.title} · {c.date}</div>
                    </div>
                    <span className={`chip ${c.supervisorOk?"cg":c.collectorOk?"cb":"ca"}`}>{c.supervisorOk?"✓ Validé":c.collectorOk?"Superviseur…":"En cours"}</span>
                  </div>
                );
              })
            }
          </div>
        </div>
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// EVENTS
// ══════════════════════════════════════════════════════════════════
function Events({user,events,setEvents,users,setSheet}){
  const [showCreate,setShowCreate]=useState(false);
  const admin=isAdmin(user);

  return (
    <div className="screen">
      <div className="pg">
        {admin&&<button className="btn bg" style={{marginBottom:14}} onClick={()=>setShowCreate(true)}>＋ Créer un Événement</button>}
        {events.map(ev=>{
          const mgr=users.find(u=>u.id===ev.managerId);
          const col=users.find(u=>u.id===ev.collectorId);
          const sup=users.find(u=>u.id===ev.supervisorId);
          const tt=ev.objectives?.reduce((s,o)=>s+o.targetAmount,0)||0;
          const p=pct(ev.totalCollected,tt);

          return (
            <div key={ev.id} className="ec su">
              <div className="ech">
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div><div className="etit">{ev.title}</div><div className="edat">📅 {ev.startDate} → {ev.endDate}</div></div>
                  <span className={`chip ${ev.status==="active"?"cg":"cm"}`}>{ev.status==="active"?"Actif":"Clôturé"}</span>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",margin:"9px 0 5px"}}>
                  <span style={{fontSize:20,fontWeight:800,color:"var(--goldL)"}}>{fmt(ev.totalCollected)}</span>
                  <span style={{fontSize:11,color:"var(--muted)",alignSelf:"flex-end"}}>/ {fmt(tt)}</span>
                </div>
                <Pb val={p} h={6} color="linear-gradient(90deg,var(--green),#4ADE80)"/>
                <div style={{fontSize:10,color:"var(--muted)",marginTop:3,marginBottom:10}}>{p}% · {ev.objectives?.length||0} objectifs</div>

                {ev.objectives?.map(obj=>(
                  <div key={obj.id} style={{marginBottom:7}}>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
                      <span style={{color:"var(--sub)"}}>{obj.title}</span>
                      <span style={{color:"var(--gold)",fontWeight:700}}>{fmt(obj.collected)} / {fmt(obj.targetAmount)}</span>
                    </div>
                    <Pb val={pct(obj.collected,obj.targetAmount)} h={4}/>
                  </div>
                ))}

                <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:10}}>
                  {[["Gérant",mgr],["Collecteur",col],["Superviseur",sup]].map(([lbl,u])=>u&&(
                    <div key={lbl} style={{display:"flex",alignItems:"center",gap:5,background:"var(--s1)",border:"1px solid var(--bd)",borderRadius:8,padding:"3px 8px"}}>
                      <span style={{fontSize:9,color:"var(--muted)"}}>{lbl}</span>
                      <Av init={u.avatar} color={RC[u.role]} size={18}/>
                      <span style={{fontSize:11,fontWeight:600}}>{u.name.split(" ")[0]}</span>
                    </div>
                  ))}
                </div>

                {/* Daily validations summary */}
                {Object.keys(ev.dailyValidations||{}).length>0&&(
                  <div style={{marginTop:10,padding:"8px 10px",background:"var(--s1)",borderRadius:10,border:"1px solid var(--bd)"}}>
                    <div style={{fontSize:10,color:"var(--muted)",marginBottom:4,letterSpacing:0.8,textTransform:"uppercase"}}>Validations journalières</div>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                      {Object.entries(ev.dailyValidations).map(([date,dv])=>(
                        <div key={date} style={{background:"var(--greenG)",border:"1px solid var(--greenB)",borderRadius:7,padding:"3px 8px",fontSize:10}}>
                          <span style={{color:"var(--muted)"}}>{date.slice(5)}</span>
                          <span style={{color:"var(--green)",fontWeight:700,marginLeft:4}}>{fmt(dv.total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="ecb" style={{display:"flex",flexDirection:"column",gap:7}}>
                {ev.status==="active"&&(
                  <button className="btn bg" style={{padding:11}} onClick={()=>setSheet({type:"contribute",event:ev})}>💰 Contribuer</button>
                )}
                {(canManage(user,ev))&&ev.status==="active"&&(
                  <button className="btn bo" style={{padding:9}} onClick={()=>setSheet({type:"daily",event:ev})}>📅 Validation Journalière</button>
                )}
                {admin&&(
                  <div style={{display:"flex",gap:7}}>
                    <button className="btn bb sm" style={{flex:1}} onClick={()=>setSheet({type:"objectives",event:ev})}>🎯 Objectifs</button>
                    <button className="btn bo sm" style={{flex:1}} onClick={()=>setSheet({type:"edit_event",event:ev})}>✏️ Modifier</button>
                    {ev.status==="active"
                      ? <button className="btn br sm" style={{flex:1}} onClick={()=>setEvents(events.map(e=>e.id===ev.id?{...e,status:"closed"}:e))}>Clôturer</button>
                      : <button className="btn bgr sm" style={{flex:1}} onClick={()=>setEvents(events.map(e=>e.id===ev.id?{...e,status:"active"}:e))}>Rouvrir</button>
                    }
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {events.length===0&&<div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">Aucun événement</div></div></div>}
        <div style={{height:16}}/>
      </div>
      {showCreate&&(
        <Sheet title="Créer un Événement" onClose={()=>setShowCreate(false)}>
          <CreateEventForm users={users} onSubmit={(data)=>{
            setEvents([...events,{...data,id:uid(),totalCollected:0,objectives:[],dailyValidations:{},status:"active"}]);
            setShowCreate(false);
          }}/>
        </Sheet>
      )}
    </div>
  );
}

function CreateEventForm({users,onSubmit,initial={}}){
  const [f,setF]=useState({title:"",description:"",startDate:today(),endDate:"",managerId:"",collectorId:"",supervisorId:"",...initial});
  const s=(k,v)=>setF({...f,[k]:v});
  return (
    <>
      <div className="fg"><label className="fl">Titre *</label><input className="fi" value={f.title} onChange={e=>s("title",e.target.value)} placeholder="Ex: Collecte Ramadan 2025"/></div>
      <div className="fg"><label className="fl">Description</label><textarea className="fi" rows={2} value={f.description} onChange={e=>s("description",e.target.value)}/></div>
      <div className="frow">
        <div className="fg"><label className="fl">Début *</label><input type="date" className="fi" value={f.startDate} onChange={e=>s("startDate",e.target.value)}/></div>
        <div className="fg"><label className="fl">Fin *</label><input type="date" className="fi" value={f.endDate} onChange={e=>s("endDate",e.target.value)}/></div>
      </div>
      {[["managerId","Gérant de l'Événement"],["collectorId","Collecteur"],["supervisorId","Superviseur"]].map(([k,lbl])=>(
        <div key={k} className="fg"><label className="fl">{lbl} *</label>
          <select className="fi" value={f[k]} onChange={e=>s(k,e.target.value)}>
            <option value="">— Choisir —</option>
            {users.map(u=><option key={u.id} value={u.id}>{u.name} · {u.role}</option>)}
          </select>
        </div>
      ))}
      <div className="al al-i">📢 Une notification sera envoyée à tous les membres pour définir leur objectif personnel.</div>
      <button className="btn bg" onClick={()=>{
        if(!f.title||!f.endDate||!f.managerId||!f.collectorId||!f.supervisorId){alert("Remplissez tous les champs obligatoires");return;}
        onSubmit({...f,managerId:+f.managerId,collectorId:+f.collectorId,supervisorId:+f.supervisorId});
      }}>Créer l'Événement</button>
    </>
  );
}

// ══════════════════════════════════════════════════════════════════
// CONTRIBUTE SHEET
// ══════════════════════════════════════════════════════════════════
function ContributeSheet({event:ev,user,personalObjs,onClose,onSubmit}){
  const [f,setF]=useState({objectiveId:ev.objectives?.[0]?.id||"",personalObjId:"",amount:"",method:"Wave",date:today(),time:nowT(),notes:"",screenshotName:""});
  const s=(k,v)=>setF({...f,[k]:v});
  const myPO=personalObjs.filter(p=>p.userId===user.id&&p.eventId===ev.id);

  return (
    <Sheet title={`Contribuer — ${ev.title}`} onClose={onClose}>
      <div className="al al-i">📤 Effectuez d'abord votre envoi, puis enregistrez-le ici avec capture d'écran.</div>
      {ev.objectives?.length>0&&(
        <div className="fg"><label className="fl">Objectif de l'Événement</label>
          <select className="fi" value={f.objectiveId} onChange={e=>s("objectiveId",e.target.value)}>
            {ev.objectives.map(o=><option key={o.id} value={o.id}>{o.title} ({fmt(o.targetAmount)})</option>)}
          </select>
        </div>
      )}
      {myPO.length>0&&(
        <div className="fg"><label className="fl">Mon Objectif Personnel (optionnel)</label>
          <select className="fi" value={f.personalObjId} onChange={e=>s("personalObjId",e.target.value)}>
            <option value="">— Aucun —</option>
            {myPO.map(p=><option key={p.id} value={p.id}>{p.title} · cible {fmt(p.targetAmount)}</option>)}
          </select>
        </div>
      )}
      <div className="fg">
        <label className="fl">Montant (FCFA) *</label>
        <input type="number" className="fi fi-xl" placeholder="25 000" value={f.amount} onChange={e=>s("amount",e.target.value)}/>
      </div>
      <div className="fg">
        <label className="fl">Moyen d'Envoi *</label>
        <div className="mpills">
          {METHODS.map(m=><span key={m} className={`mpill${f.method===m?" sel":""}`} onClick={()=>s("method",m)}>{m}</span>)}
        </div>
      </div>
      <div className="frow">
        <div className="fg"><label className="fl">Date *</label><input type="date" className="fi" value={f.date} onChange={e=>s("date",e.target.value)}/></div>
        <div className="fg"><label className="fl">Heure *</label><input type="time" className="fi" value={f.time} onChange={e=>s("time",e.target.value)}/></div>
      </div>
      <div className="fg">
        <label className="fl">Capture d'Écran</label>
        <input type="file" accept="image/*" className="fi" style={{padding:"9px"}} onChange={e=>s("screenshotName",e.target.files[0]?.name||"")}/>
        {f.screenshotName&&<div style={{fontSize:11,color:"var(--green)",marginTop:4}}>✅ {f.screenshotName}</div>}
      </div>
      <div className="fg"><label className="fl">Notes</label><textarea className="fi" rows={2} value={f.notes} onChange={e=>s("notes",e.target.value)} placeholder="Informations supplémentaires..."/></div>
      <button className="btn bg" onClick={()=>{
        if(!f.amount||!f.time){alert("Montant et heure sont obligatoires");return;}
        onSubmit({...f,objectiveId:+f.objectiveId,personalObjId:+f.personalObjId||null,amount:+f.amount});
      }}>✅ Soumettre la Contribution</button>
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════
// OBJECTIVES SHEET
// ══════════════════════════════════════════════════════════════════
function ObjectivesSheet({event:ev,onClose,onSave}){
  const [objs,setObjs]=useState(JSON.parse(JSON.stringify(ev.objectives||[])));
  const add=()=>setObjs([...objs,{id:uid(),title:"",targetAmount:0,collected:0}]);
  const upd=(id,k,v)=>setObjs(objs.map(o=>o.id===id?{...o,[k]:v}:o));
  const del=(id)=>setObjs(objs.filter(o=>o.id!==id));
  return (
    <Sheet title={`Objectifs — ${ev.title}`} onClose={onClose}>
      <div className="al al-i">Définissez les objectifs de collecte visibles par tous les membres.</div>
      {objs.map(obj=>(
        <div key={obj.id} style={{background:"var(--s2)",borderRadius:12,border:"1px solid var(--bd)",padding:"11px 13px",marginBottom:9}}>
          <div className="fg" style={{marginBottom:8}}><label className="fl">Titre</label>
            <input className="fi" value={obj.title} onChange={e=>upd(obj.id,"title",e.target.value)} placeholder="Ex: Soutien familles"/></div>
          <div className="fg" style={{marginBottom:8}}><label className="fl">Montant Cible (FCFA)</label>
            <input type="number" className="fi" value={obj.targetAmount} onChange={e=>upd(obj.id,"targetAmount",+e.target.value)}/></div>
          <button className="btn br xs" onClick={()=>del(obj.id)}>✕ Supprimer</button>
        </div>
      ))}
      <button className="btn bo" style={{marginBottom:10}} onClick={add}>＋ Ajouter un Objectif</button>
      <button className="btn bg" onClick={()=>onSave(objs)}>Sauvegarder</button>
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════
// DAILY VALIDATION SHEET
// ══════════════════════════════════════════════════════════════════
function DailySheet({event:ev,contributions,users,onClose,onValidate}){
  const t=today();
  const todayC=contributions.filter(c=>c.eventId===ev.id&&c.date===t&&c.supervisorOk);
  const total=todayC.reduce((s,c)=>s+c.amount,0);
  const done=!!ev.dailyValidations?.[t];
  return (
    <Sheet title="Validation Journalière" onClose={onClose}>
      {done
        ? <div className="al al-s">✅ La journée du {t} a déjà été validée.<br/>Total enregistré: {fmt(ev.dailyValidations[t]?.total||0)}</div>
        : <>
          <div style={{textAlign:"center",padding:"14px 0 18px"}}>
            <div style={{fontSize:10,color:"var(--muted)",letterSpacing:1,textTransform:"uppercase",marginBottom:4}}>Total Validé Aujourd'hui</div>
            <div style={{fontSize:36,fontWeight:800,color:"var(--goldL)"}}>{fmt(total)}</div>
            <div style={{fontSize:12,color:"var(--muted)",marginTop:3}}>{todayC.length} contribution(s) superviseur-validée(s)</div>
          </div>
          <div className="al al-w">⚠️ Irréversible : le total journalier sera figé et de nouvelles contributions pourront être saisies demain.</div>
          {todayC.map(c=>{
            const u=users.find(u=>u.id===c.userId);
            return (
              <div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid var(--bd)",fontSize:12}}>
                <span style={{color:"var(--sub)"}}>{u?.name} · {c.method} · {c.time}</span>
                <span style={{color:"var(--goldL)",fontWeight:700}}>{fmt(c.amount)}</span>
              </div>
            );
          })}
          {todayC.length===0&&<div className="al al-i" style={{marginTop:8}}>Aucune contribution validée aujourd'hui.</div>}
          <div style={{height:14}}/>
          <button className="btn bg" onClick={()=>onValidate(t,total)}>Valider la Journée du {t}</button>
        </>
      }
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════
// PERSONAL OBJECTIVES SHEET
// ══════════════════════════════════════════════════════════════════
function PersonalObjSheet({user,events,personalObjs,setPersonalObjs,onClose}){
  const activeEvts=events.filter(e=>e.status==="active");
  const [f,setF]=useState({eventId:activeEvts[0]?.id||"",title:"",targetAmount:"",note:""});
  const s=(k,v)=>setF({...f,[k]:v});
  const mine=personalObjs.filter(p=>p.userId===user.id);
  return (
    <Sheet title="Mes Objectifs Personnels" onClose={onClose}>
      <div className="al al-i">📌 Vos objectifs personnels vous aident à suivre votre propre engagement de contribution.</div>
      {mine.map(po=>{
        const ev=events.find(e=>e.id===po.eventId);
        return (
          <div key={po.id} className="pob mine">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontWeight:700,fontSize:13}}>{po.title}</div>
                <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{ev?.title} · Cible: {fmt(po.targetAmount)}</div>
                {po.note&&<div style={{fontSize:11,color:"var(--sub)",marginTop:2}}>📝 {po.note}</div>}
              </div>
              <button className="btn br xs" onClick={()=>setPersonalObjs(personalObjs.filter(p=>p.id!==po.id))}>✕</button>
            </div>
          </div>
        );
      })}
      <div className="dvd"/>
      <div style={{fontSize:13,fontWeight:700,marginBottom:12}}>＋ Ajouter un Objectif</div>
      <div className="fg"><label className="fl">Événement *</label>
        <select className="fi" value={f.eventId} onChange={e=>s("eventId",e.target.value)}>
          {activeEvts.map(ev=><option key={ev.id} value={ev.id}>{ev.title}</option>)}
        </select>
      </div>
      <div className="fg"><label className="fl">Titre *</label>
        <input className="fi" value={f.title} onChange={e=>s("title",e.target.value)} placeholder="Ex: Mon engagement Ramadan"/>
      </div>
      <div className="fg"><label className="fl">Montant Cible (FCFA) *</label>
        <input type="number" className="fi" value={f.targetAmount} onChange={e=>s("targetAmount",e.target.value)} placeholder="50 000"/>
      </div>
      <div className="fg"><label className="fl">Note Personnelle</label>
        <textarea className="fi" rows={2} value={f.note} onChange={e=>s("note",e.target.value)} placeholder="Insha Allah..."/>
      </div>
      <button className="btn bg" onClick={()=>{
        if(!f.title||!f.targetAmount||!f.eventId){alert("Remplissez les champs obligatoires");return;}
        setPersonalObjs([...personalObjs,{id:uid(),userId:user.id,eventId:+f.eventId,title:f.title,targetAmount:+f.targetAmount,note:f.note}]);
        setF({eventId:activeEvts[0]?.id||"",title:"",targetAmount:"",note:""});
      }}>Ajouter cet Objectif</button>
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════
// MY CONTRIBUTIONS
// ══════════════════════════════════════════════════════════════════
function MyContribs({user,contributions,events,personalObjs,setSheet}){
  const myC=contributions.filter(c=>c.userId===user.id).sort((a,b)=>b.createdAt?.localeCompare(a.createdAt));
  const myTotal=myC.reduce((s,c)=>s+c.amount,0);
  const validated=myC.filter(c=>c.supervisorOk).reduce((s,c)=>s+c.amount,0);
  const pending=myC.filter(c=>!c.supervisorOk&&c.status!=="rejected").reduce((s,c)=>s+c.amount,0);
  const myPO=personalObjs.filter(p=>p.userId===user.id);

  return (
    <div className="screen">
      <div className="pg">
        <div className="card cp2" style={{marginBottom:14,background:"linear-gradient(135deg,rgba(201,150,58,0.1),rgba(201,150,58,0.03))",border:"1px solid rgba(201,150,58,0.22)"}}>
          <div style={{textAlign:"center",padding:"4px 0 10px"}}>
            <div style={{fontSize:10,color:"var(--muted)",letterSpacing:1,textTransform:"uppercase"}}>Total de mes Contributions</div>
            <div style={{fontSize:32,fontWeight:800,color:"var(--goldL)",margin:"4px 0"}}>{fmt(myTotal)}</div>
          </div>
          <div style={{display:"flex",justifyContent:"space-around"}}>
            <div style={{textAlign:"center"}}><div style={{fontSize:14,fontWeight:700,color:"var(--green)"}}>{fmt(validated)}</div><div style={{fontSize:10,color:"var(--muted)"}}>✅ Validé</div></div>
            <div style={{width:1,background:"var(--bd)"}}/>
            <div style={{textAlign:"center"}}><div style={{fontSize:14,fontWeight:700,color:"var(--goldL)"}}>{fmt(pending)}</div><div style={{fontSize:10,color:"var(--muted)"}}>⏳ En cours</div></div>
          </div>
        </div>

        {myPO.length>0&&(
          <div style={{marginBottom:14}}>
            <div className="sech"><span className="sect">Mes Objectifs</span><span className="seca" onClick={()=>setSheet({type:"personal_obj"})}>+ Ajouter</span></div>
            {myPO.map(po=>{
              const ev=events.find(e=>e.id===po.eventId);
              const done=contributions.filter(c=>c.userId===user.id&&c.eventId===po.eventId&&c.supervisorOk).reduce((s,c)=>s+c.amount,0);
              const p=pct(done,po.targetAmount);
              return (
                <div key={po.id} className="pob mine">
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                    <div><div style={{fontWeight:700,fontSize:13}}>{po.title}</div><div style={{fontSize:11,color:"var(--muted)"}}>{ev?.title}</div></div>
                    <div style={{textAlign:"right"}}><div style={{fontWeight:800,color:"var(--goldL)",fontSize:13}}>{fmt(done)}</div><div style={{fontSize:10,color:"var(--muted)"}}>/ {fmt(po.targetAmount)}</div></div>
                  </div>
                  <Pb val={p} h={5}/>
                  <div style={{fontSize:10,color:p>=100?"var(--green)":"var(--muted)",marginTop:3}}>{p>=100?"✅ Atteint!":p+"% atteint"}</div>
                </div>
              );
            })}
          </div>
        )}

        {myPO.length===0&&(
          <button className="btn bo" style={{marginBottom:14}} onClick={()=>setSheet({type:"personal_obj"})}>🎯 Définir mon Objectif Personnel</button>
        )}

        <div className="sech"><span className="sect">Historique ({myC.length})</span></div>
        {myC.length===0
          ? <div className="card cp2"><div className="empty"><div className="empty-ic">💸</div><div className="empty-t">Aucune contribution</div></div></div>
          : myC.map(c=>{
            const ev=events.find(e=>e.id===c.eventId);
            const obj=ev?.objectives?.find(o=>o.id===c.objectiveId);
            return (
              <div key={c.id} className="cc su">
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                  <div>
                    <div className="cam">{fmt(c.amount)}</div>
                    <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{c.method} · {c.date} à {c.time}</div>
                    <div style={{fontSize:11,color:"var(--sub)"}}>{ev?.title}{obj?` · ${obj.title}`:""}</div>
                  </div>
                  <span className={`chip ${c.supervisorOk?"cg":c.collectorOk?"cb":c.status==="rejected"?"cr":"ca"}`}>
                    {c.supervisorOk?"✓ Validé":c.collectorOk?"Superviseur…":c.status==="rejected"?"Rejeté":"Collecteur…"}
                  </span>
                </div>
                {c.screenshotName&&<div style={{fontSize:11,color:"var(--green)",marginBottom:4}}>📸 {c.screenshotName}</div>}
                {c.notes&&<div style={{fontSize:11,color:"var(--muted)",marginBottom:6}}>📝 {c.notes}</div>}
                <StepBar collectorOk={c.collectorOk} supervisorOk={c.supervisorOk}/>
              </div>
            );
          })
        }
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// VALIDATION
// ══════════════════════════════════════════════════════════════════
function Validate({user,contributions,setContributions,events,users,addNotif}){
  const admin=isAdmin(user);
  const pending=contributions.filter(c=>{
    if(c.supervisorOk||c.status==="rejected")return false;
    const ev=events.find(e=>e.id===c.eventId);
    if(!ev)return false;
    if(admin)return true;
    if(canCollect(user,ev)&&!c.collectorOk)return true;
    if(canSupervise(user,ev)&&c.collectorOk&&!c.supervisorOk)return true;
    return false;
  });

  const doValidate=(id,type)=>{
    setContributions(contributions.map(c=>{
      if(c.id!==id)return c;
      const ev=events.find(e=>e.id===c.eventId);
      const contrib=users.find(u=>u.id===c.userId);
      if(type==="collector"){
        addNotif({icon:"✅",title:"Collecteur a validé",body:`${fmt(c.amount)} de ${contrib?.name} → en attente superviseur.`,target:ev?.supervisorId});
        addNotif({icon:"⏳",title:"Validation en cours",body:`Votre contribution de ${fmt(c.amount)} validée par le collecteur.`,target:c.userId});
        return{...c,collectorOk:true,status:"pending_supervisor"};
      }
      addNotif({icon:"🎉",title:"Contribution Validée!",body:`Votre contribution de ${fmt(c.amount)} est entièrement validée.`,target:c.userId});
      return{...c,supervisorOk:true,status:"validated"};
    }));
  };

  const doReject=(id)=>{
    setContributions(contributions.map(c=>{
      if(c.id!==id)return c;
      const contrib=users.find(u=>u.id===c.userId);
      addNotif({icon:"❌",title:"Contribution Rejetée",body:`Votre contribution de ${fmt(c.amount)} a été rejetée. Veuillez resoumettre.`,target:c.userId});
      return{...c,status:"rejected"};
    }));
  };

  return (
    <div className="screen">
      <div className="pg">
        <div style={{padding:"8px 0 14px"}}>
          <div style={{fontSize:12,color:"var(--muted)"}}>Contributions à valider</div>
          <div style={{fontSize:24,fontWeight:800,marginTop:2}}>{pending.length} en attente</div>
        </div>
        {pending.length===0
          ? <div className="card cp2"><div className="empty"><div className="empty-ic">✅</div><div className="empty-t">Tout est à jour!</div></div></div>
          : pending.map(c=>{
            const ev=events.find(e=>e.id===c.eventId);
            const contrib=users.find(u=>u.id===c.userId);
            const obj=ev?.objectives?.find(o=>o.id===c.objectiveId);
            const myCanCollect=!c.collectorOk&&(canCollect(user,ev)||admin);
            const myCanSuper=c.collectorOk&&!c.supervisorOk&&(canSupervise(user,ev)||admin);
            return (
              <div key={c.id} className="cc su">
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                  <div>
                    <div className="cam">{fmt(c.amount)}</div>
                    <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{contrib?.name} · {c.method}</div>
                    <div style={{fontSize:11,color:"var(--sub)"}}>{ev?.title}{obj?` · ${obj.title}`:""}</div>
                    <div style={{fontSize:11,color:"var(--muted)"}}>📅 {c.date} à {c.time}</div>
                    {c.screenshotName&&<div style={{fontSize:11,color:"var(--green)",marginTop:2}}>📸 {c.screenshotName}</div>}
                    {c.notes&&<div style={{fontSize:11,color:"var(--sub)",marginTop:2}}>📝 {c.notes}</div>}
                  </div>
                  <Av init={contrib?.avatar} color={RC[contrib?.role]} size={44}/>
                </div>
                <StepBar collectorOk={c.collectorOk} supervisorOk={c.supervisorOk}/>
                <div style={{display:"flex",gap:7,marginTop:8}}>
                  {myCanCollect&&<button className="btn bgr sm" style={{flex:1}} onClick={()=>doValidate(c.id,"collector")}>✅ Valider (Collecteur)</button>}
                  {myCanSuper&&<button className="btn bg sm" style={{flex:1}} onClick={()=>doValidate(c.id,"supervisor")}>✅ Valider (Superviseur)</button>}
                  {(myCanCollect||myCanSuper)&&<button className="btn br xs" onClick={()=>doReject(c.id)}>✕ Rejeter</button>}
                </div>
              </div>
            );
          })
        }

        {contributions.filter(c=>c.status==="rejected").length>0&&(
          <div style={{marginTop:10}}>
            <div className="sech"><span className="sect" style={{color:"var(--red)"}}>Contributions Rejetées</span></div>
            {contributions.filter(c=>c.status==="rejected").map(c=>{
              const u=users.find(u=>u.id===c.userId);
              return (
                <div key={c.id} className="cc" style={{borderColor:"rgba(239,68,68,0.25)"}}>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <div><div className="cam" style={{color:"var(--red)"}}>{fmt(c.amount)}</div>
                      <div style={{fontSize:11,color:"var(--muted)"}}>{u?.name} · {c.method} · {c.date}</div></div>
                    <span className="chip cr">❌ Rejeté</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// REPORTS
// ══════════════════════════════════════════════════════════════════
function Reports({events,contributions,users,groups}){
  const [tab,setTab]=useState("events");
  const [filterEvt,setFilterEvt]=useState("all");
  const [filterGrp,setFilterGrp]=useState("all");
  const [dateFrom,setDateFrom]=useState("");
  const [dateTo,setDateTo]=useState("");

  const filtered=contributions.filter(c=>{
    if(!c.supervisorOk)return false;
    if(filterEvt!=="all"&&c.eventId!==+filterEvt)return false;
    if(dateFrom&&c.date<dateFrom)return false;
    if(dateTo&&c.date>dateTo)return false;
    if(filterGrp!=="all"){
      const g=groups.find(g=>g.id===+filterGrp);
      if(!g)return false;
      const ids=users.filter(u=>(g.type==="daara"?u.daaraId:u.groupId)===g.id).map(u=>u.id);
      if(!ids.includes(c.userId))return false;
    }
    return true;
  });

  const grandTotal=filtered.reduce((s,c)=>s+c.amount,0);
  const byEvent=events.map(ev=>{const ec=filtered.filter(c=>c.eventId===ev.id);return{...ev,count:ec.length,total:ec.reduce((s,c)=>s+c.amount,0)};}).sort((a,b)=>b.total-a.total);
  const byGroup=groups.map(g=>{
    const ids=users.filter(u=>(g.type==="daara"?u.daaraId:u.groupId)===g.id).map(u=>u.id);
    const gc=filtered.filter(c=>ids.includes(c.userId));
    return{...g,count:gc.length,total:gc.reduce((s,c)=>s+c.amount,0),memberCount:ids.length};
  }).sort((a,b)=>b.total-a.total);
  const byUser=users.map(u=>{const uc=filtered.filter(c=>c.userId===u.id);return{...u,count:uc.length,total:uc.reduce((s,c)=>s+c.amount,0)};}).filter(u=>u.count>0).sort((a,b)=>b.total-a.total);
  const byMethod=METHODS.map(m=>{const mc=filtered.filter(c=>c.method===m);return{m,count:mc.length,total:mc.reduce((s,c)=>s+c.amount,0)};});
  const daily={};filtered.forEach(c=>{daily[c.date]=(daily[c.date]||0)+c.amount;});
  const dailyArr=Object.entries(daily).sort((a,b)=>a[0].localeCompare(b[0]));
  const maxDay=Math.max(...dailyArr.map(([,v])=>v),1);

  return (
    <div className="screen">
      <div className="pg">
        <div className="card cp2" style={{marginBottom:12,background:"linear-gradient(135deg,rgba(201,150,58,0.1),rgba(201,150,58,0.02))",border:"1px solid rgba(201,150,58,0.22)"}}>
          <div style={{fontSize:10,color:"var(--muted)",letterSpacing:1,textTransform:"uppercase"}}>Total Global Validé</div>
          <div style={{fontSize:28,fontWeight:800,color:"var(--goldL)",margin:"3px 0 2px"}}>{fmt(grandTotal)}</div>
          <div style={{fontSize:11,color:"var(--muted)"}}>{filtered.length} transactions · {events.filter(e=>e.status==="active").length} événements actifs</div>
        </div>

        <div className="card cp2" style={{marginBottom:12}}>
          <div style={{fontSize:12,fontWeight:700,marginBottom:10}}>🔍 Filtres</div>
          <div className="fg" style={{marginBottom:9}}><label className="fl">Événement</label>
            <select className="fi" value={filterEvt} onChange={e=>setFilterEvt(e.target.value)}>
              <option value="all">Tous</option>{events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          </div>
          <div className="fg" style={{marginBottom:9}}><label className="fl">Groupe / Daara</label>
            <select className="fi" value={filterGrp} onChange={e=>setFilterGrp(e.target.value)}>
              <option value="all">Tous</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name} ({g.type})</option>)}
            </select>
          </div>
          <div className="frow">
            <div className="fg"><label className="fl">Du</label><input type="date" className="fi" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/></div>
            <div className="fg"><label className="fl">Au</label><input type="date" className="fi" value={dateTo} onChange={e=>setDateTo(e.target.value)}/></div>
          </div>
        </div>

        <div className="tabs">
          {[["events","📅 Événements"],["groups","👥 Groupes"],["members","👤 Membres"],["methods","💳 Moyens"],["daily","📈 Journalier"]].map(([id,lbl])=>(
            <div key={id} className={`tab${tab===id?" on":""}`} onClick={()=>setTab(id)}>{lbl}</div>
          ))}
        </div>

        {tab==="events"&&byEvent.map(ev=>(
          <div key={ev.id} className="rtile">
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
              <div><div style={{fontWeight:700,fontSize:13}}>{ev.title}</div><div style={{fontSize:11,color:"var(--muted)"}}>{ev.startDate} → {ev.endDate}</div></div>
              <span className={`chip ${ev.status==="active"?"cg":"cm"}`}>{ev.status==="active"?"Actif":"Clôturé"}</span>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <span style={{fontSize:11,color:"var(--muted)"}}>{ev.count} contrib.</span>
              <span className="rbig">{fmt(ev.total)}</span>
            </div>
            {ev.total>0&&<Pb val={pct(ev.total,grandTotal)} h={4}/>}
          </div>
        ))}

        {tab==="groups"&&byGroup.map(g=>(
          <div key={g.id} className="rtile">
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
              <div><div style={{fontWeight:700,fontSize:13}}>{g.name}</div><div style={{fontSize:11,color:"var(--muted)"}}>{g.memberCount} membre(s) · {g.type}</div></div>
              <span className={`chip ${g.type==="daara"?"cg":"ca"}`}>{g.type}</span>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <span style={{fontSize:11,color:"var(--muted)"}}>{g.count} contrib.</span>
              <span className="rbig">{fmt(g.total)}</span>
            </div>
            {g.total>0&&grandTotal>0&&<Pb val={pct(g.total,grandTotal)} h={4}/>}
          </div>
        ))}

        {tab==="members"&&(byUser.length===0
          ? <div className="card cp2"><div className="empty"><div className="empty-ic">👤</div><div className="empty-t">Aucune donnée</div></div></div>
          : byUser.map(u=>(
            <div key={u.id} className="rtile">
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  <Av init={u.avatar} color={RC[u.role]} size={38}/>
                  <div>
                    <div style={{fontWeight:700,fontSize:13}}>{u.name}</div>
                    <div style={{fontSize:10,color:"var(--muted)"}}>{u.count} contrib. · <RoleBadge role={u.role}/></div>
                  </div>
                </div>
                <span className="rbig">{fmt(u.total)}</span>
              </div>
              {u.total>0&&grandTotal>0&&<div style={{marginTop:8}}><Pb val={pct(u.total,grandTotal)} h={4}/></div>}
            </div>
          ))
        )}

        {tab==="methods"&&(
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>
            {byMethod.map(({m,count,total})=>(
              <div key={m} className="st gold">
                <div className="st-bar" style={{background:"linear-gradient(90deg,var(--gold),var(--goldL))"}}/>
                <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>{m}</div>
                <div style={{fontSize:18,fontWeight:800,color:"var(--goldL)"}}>{fmt(total)}</div>
                <div style={{fontSize:10,color:"var(--muted)",marginTop:2}}>{count} transaction(s)</div>
                {total>0&&grandTotal>0&&<div style={{marginTop:6}}><Pb val={pct(total,grandTotal)} h={3}/></div>}
              </div>
            ))}
          </div>
        )}

        {tab==="daily"&&(dailyArr.length===0
          ? <div className="card cp2"><div className="empty"><div className="empty-ic">📈</div><div className="empty-t">Aucune donnée</div></div></div>
          : dailyArr.map(([date,total])=>(
            <div key={date} className="rtile">
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                <span style={{fontSize:12,color:"var(--sub)",fontWeight:600}}>{date}</span>
                <span style={{fontWeight:800,color:"var(--goldL)",fontSize:14}}>{fmt(total)}</span>
              </div>
              <Pb val={pct(total,maxDay)} h={5}/>
            </div>
          ))
        )}
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// OBJECTIFS & RÉALISATIONS  (vue selon rôle)
// ══════════════════════════════════════════════════════════════════
function Objectifs({user,events,contributions,users,groups,personalObjs}){
  const admin=isAdmin(user);

  // Détecter si l'utilisateur est leader d'un groupe/daara
  const myLeadGroups=groups.filter(g=>g.leaderId===user.id);
  const isLeader=myLeadGroups.length>0;

  // ── VUE ADMIN / SUPER-ADMIN ───────────────────────────────────
  if(admin) return <ObjectifsAdmin user={user} events={events} contributions={contributions} users={users} groups={groups} personalObjs={personalObjs}/>;

  // ── VUE LEADER DE GROUPE ──────────────────────────────────────
  if(isLeader) return <ObjectifsLeader user={user} events={events} contributions={contributions} users={users} groups={groups} myLeadGroups={myLeadGroups} personalObjs={personalObjs}/>;

  // ── VUE MEMBRE STANDARD ───────────────────────────────────────
  return <ObjectifsMembre user={user} events={events} contributions={contributions} personalObjs={personalObjs}/>;
}

// ─── ADMIN : vue globale tous membres + objectifs événements ────
function ObjectifsAdmin({user,events,contributions,users,groups,personalObjs}){
  const [tab,setTab]=useState("global");
  const [selEvt,setSelEvt]=useState("all");

  const validC=contributions.filter(c=>c.supervisorOk);
  const filtC=selEvt==="all"?validC:validC.filter(c=>c.eventId===+selEvt);
  const grandTotal=filtC.reduce((s,c)=>s+c.amount,0);

  // Objectifs événements + réalisations
  const evObjs=events.flatMap(ev=>(ev.objectives||[]).map(obj=>{
    const real=validC.filter(c=>c.eventId===ev.id&&c.objectiveId===obj.id).reduce((s,c)=>s+c.amount,0);
    return{...obj,eventTitle:ev.title,eventId:ev.id,realized:real};
  }));
  const filtEvObjs=selEvt==="all"?evObjs:evObjs.filter(o=>o.eventId===+selEvt);

  // Par membre : objectifs perso + réalisations
  const memberStats=users.map(u=>{
    const uc=filtC.filter(c=>c.userId===u.id);
    const total=uc.reduce((s,c)=>s+c.amount,0);
    const myPO=personalObjs.filter(p=>p.userId===u.id);
    const poWithReal=myPO.map(po=>{
      const real=validC.filter(c=>c.userId===u.id&&c.eventId===po.eventId).reduce((s,c)=>s+c.amount,0);
      const ev=events.find(e=>e.id===po.eventId);
      return{...po,realized:real,eventTitle:ev?.title||""};
    });
    return{...u,total,count:uc.length,personalObjs:poWithReal};
  }).sort((a,b)=>b.total-a.total);

  // Par groupe : total collecté vs objectifs cumulés
  const groupStats=groups.map(g=>{
    const mids=users.filter(u=>(g.type==="daara"?u.daaraId:u.groupId)===g.id).map(u=>u.id);
    const gc=filtC.filter(c=>mids.includes(c.userId));
    const total=gc.reduce((s,c)=>s+c.amount,0);
    const poTotal=personalObjs.filter(p=>mids.includes(p.userId)).reduce((s,p)=>s+p.targetAmount,0);
    return{...g,total,memberCount:mids.length,poTotal};
  }).sort((a,b)=>b.total-a.total);

  return(
    <div className="screen">
      <div className="pg">
        {/* Filtre événement */}
        <div className="fg" style={{marginBottom:12}}>
          <label className="fl">Filtrer par Événement</label>
          <select className="fi" value={selEvt} onChange={e=>setSelEvt(e.target.value)}>
            <option value="all">Tous les événements</option>
            {events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        </div>

        {/* Grand total */}
        <div style={{background:"linear-gradient(135deg,rgba(201,150,58,0.12),rgba(201,150,58,0.03))",border:"1px solid rgba(201,150,58,0.25)",borderRadius:16,padding:"13px 14px",marginBottom:12}}>
          <div style={{fontSize:10,color:"var(--muted)",letterSpacing:1,textTransform:"uppercase"}}>Total Global Réalisé</div>
          <div style={{fontSize:30,fontWeight:800,color:"var(--goldL)",margin:"3px 0 2px"}}>{fmt(grandTotal)}</div>
          <div style={{fontSize:11,color:"var(--muted)"}}>{filtC.length} contributions validées · {users.length} membres</div>
        </div>

        <div className="tabs">
          {[["global","🌍 Vue Globale"],["objectives","🎯 Objectifs"],["members","👤 Membres"],["groups","👥 Groupes"]].map(([id,lbl])=>(
            <div key={id} className={`tab${tab===id?" on":""}`} onClick={()=>setTab(id)}>{lbl}</div>
          ))}
        </div>

        {/* ── GLOBAL : objectifs événements avec barre de progression ── */}
        {tab==="global"&&(
          <>
            <div style={{fontSize:12,fontWeight:700,color:"var(--muted)",marginBottom:10,textTransform:"uppercase",letterSpacing:0.8}}>Objectifs des Événements</div>
            {filtEvObjs.length===0
              ? <div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">Aucun objectif défini</div></div></div>
              : filtEvObjs.map(obj=>{
                const p=pct(obj.realized,obj.targetAmount);
                const over=obj.realized>obj.targetAmount;
                return(
                  <div key={obj.id} style={{background:"var(--s2)",border:`1px solid ${over?"var(--greenB)":"var(--bd)"}`,borderRadius:14,padding:"12px 13px",marginBottom:9}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                      <div style={{flex:1,marginRight:10}}>
                        <div style={{fontWeight:700,fontSize:13}}>{obj.title}</div>
                        <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>📅 {obj.eventTitle}</div>
                      </div>
                      {over
                        ? <span className="chip cg">✅ Dépassé</span>
                        : p>=75
                          ? <span className="chip ca">🔥 {p}%</span>
                          : <span className="chip cm">{p}%</span>
                      }
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5}}>
                      <span style={{color:"var(--sub)"}}>Réalisé</span>
                      <span style={{fontWeight:800,color:over?"var(--green)":"var(--goldL)"}}>{fmt(obj.realized)}</span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:7}}>
                      <span style={{color:"var(--sub)"}}>Objectif</span>
                      <span style={{color:"var(--muted)"}}>{fmt(obj.targetAmount)}</span>
                    </div>
                    <Pb val={p} h={7} color={over?"linear-gradient(90deg,var(--green),#4ADE80)":"linear-gradient(90deg,var(--gold),var(--goldL))"}/>
                    {over&&<div style={{fontSize:10,color:"var(--green)",marginTop:3}}>+{fmt(obj.realized-obj.targetAmount)} au-dessus de l'objectif</div>}
                  </div>
                );
              })
            }
          </>
        )}

        {/* ── OBJECTIFS : tous les objectifs perso de tous les membres ── */}
        {tab==="objectives"&&(
          <>
            <div style={{fontSize:12,fontWeight:700,color:"var(--muted)",marginBottom:10,textTransform:"uppercase",letterSpacing:0.8}}>Objectifs Personnels de Tous les Membres</div>
            {personalObjs.length===0
              ? <div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">Aucun objectif personnel défini</div></div></div>
              : personalObjs.map(po=>{
                const u=users.find(u=>u.id===po.userId);
                const ev=events.find(e=>e.id===po.eventId);
                const real=validC.filter(c=>c.userId===po.userId&&c.eventId===po.eventId).reduce((s,c)=>s+c.amount,0);
                const p=pct(real,po.targetAmount);
                return(
                  <div key={po.id} style={{background:"var(--s2)",border:"1px solid var(--bd)",borderRadius:14,padding:"12px 13px",marginBottom:8}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                      <div style={{display:"flex",gap:9,alignItems:"center"}}>
                        <Av init={u?.avatar} color={RC[u?.role]} size={34}/>
                        <div>
                          <div style={{fontWeight:700,fontSize:13}}>{u?.name}</div>
                          <div style={{fontSize:11,color:"var(--muted)"}}>{ev?.title}</div>
                          <div style={{fontSize:11,color:"var(--sub)",fontStyle:"italic"}}>"{po.title}"</div>
                        </div>
                      </div>
                      <span className={`chip ${p>=100?"cg":p>=50?"ca":"cm"}`}>{p}%</span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5}}>
                      <span style={{color:"var(--sub)"}}>Réalisé / Objectif</span>
                      <span style={{fontWeight:700,color:"var(--goldL)"}}>{fmt(real)} / {fmt(po.targetAmount)}</span>
                    </div>
                    <Pb val={p} h={6} color={p>=100?"linear-gradient(90deg,var(--green),#4ADE80)":"linear-gradient(90deg,var(--gold),var(--goldL))"}/>
                    {po.note&&<div style={{fontSize:10,color:"var(--muted)",marginTop:4}}>📝 {po.note}</div>}
                  </div>
                );
              })
            }
          </>
        )}

        {/* ── MEMBRES : détail contribution + objectifs par membre ── */}
        {tab==="members"&&memberStats.map(u=>(
          <div key={u.id} style={{background:"var(--s2)",border:"1px solid var(--bd)",borderRadius:16,padding:"13px",marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{display:"flex",gap:10,alignItems:"center"}}>
                <Av init={u.avatar} color={RC[u.role]} size={42}/>
                <div>
                  <div style={{fontWeight:700,fontSize:14}}>{u.name}</div>
                  <RoleBadge role={u.role}/>
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>{u.count} contribution(s)</div>
                </div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:18,fontWeight:800,color:"var(--goldL)"}}>{fmt(u.total)}</div>
                <div style={{fontSize:10,color:"var(--muted)"}}>total réalisé</div>
              </div>
            </div>
            {/* Objectifs personnels */}
            {u.personalObjs.length===0
              ? <div style={{fontSize:11,color:"var(--muted)",fontStyle:"italic",paddingLeft:4}}>Aucun objectif personnel défini</div>
              : u.personalObjs.map(po=>{
                const p=pct(po.realized,po.targetAmount);
                return(
                  <div key={po.id} style={{background:"var(--s1)",borderRadius:10,padding:"9px 11px",marginBottom:7,border:`1px solid ${p>=100?"var(--greenB)":"var(--bd)"}`}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                      <div>
                        <div style={{fontSize:12,fontWeight:600}}>{po.title}</div>
                        <div style={{fontSize:10,color:"var(--muted)"}}>{po.eventTitle}</div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <span style={{fontSize:13,fontWeight:800,color:p>=100?"var(--green)":"var(--goldL)"}}>{fmt(po.realized)}</span>
                        <div style={{fontSize:10,color:"var(--muted)"}}>/ {fmt(po.targetAmount)}</div>
                      </div>
                    </div>
                    <Pb val={p} h={5} color={p>=100?"linear-gradient(90deg,var(--green),#4ADE80)":"linear-gradient(90deg,var(--gold),var(--goldL))"}/>
                    <div style={{fontSize:10,marginTop:3,color:p>=100?"var(--green)":"var(--muted)"}}>{p>=100?"✅ Atteint":p+"% atteint"}</div>
                  </div>
                );
              })
            }
          </div>
        ))}

        {/* ── GROUPES : total par groupe + pourcentage objectifs ── */}
        {tab==="groups"&&groupStats.map(g=>{
          const p=pct(g.total,g.poTotal);
          const members=users.filter(u=>(g.type==="daara"?u.daaraId:u.groupId)===g.id);
          return(
            <div key={g.id} style={{background:"var(--s2)",border:"1px solid var(--bd)",borderRadius:16,padding:"13px",marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                <div>
                  <div style={{fontWeight:700,fontSize:14}}>{g.name}</div>
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{g.memberCount} membres · {g.type}</div>
                </div>
                <span className={`chip ${g.type==="daara"?"cg":"ca"}`}>{g.type}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5}}>
                <span style={{color:"var(--sub)"}}>Total Réalisé</span>
                <span style={{fontWeight:800,color:"var(--goldL)",fontSize:16}}>{fmt(g.total)}</span>
              </div>
              {g.poTotal>0&&(
                <>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:6}}>
                    <span style={{color:"var(--sub)"}}>Objectifs cumulés membres</span>
                    <span style={{color:"var(--muted)"}}>{fmt(g.poTotal)}</span>
                  </div>
                  <Pb val={p} h={7} color="linear-gradient(90deg,var(--gold),var(--goldL))"/>
                  <div style={{fontSize:10,color:"var(--muted)",marginTop:3}}>{p}% des objectifs atteints</div>
                </>
              )}
              <div style={{display:"flex",marginTop:10}}>
                {members.slice(0,8).map(m=>(
                  <div key={m.id} style={{marginRight:-5,border:"2px solid var(--s2)",borderRadius:"50%"}} title={m.name}>
                    <Av init={m.avatar} color={RC[m.role]} size={28}/>
                  </div>
                ))}
                {members.length>8&&<div style={{fontSize:10,color:"var(--muted)",marginLeft:12,alignSelf:"center"}}>+{members.length-8}</div>}
              </div>
            </div>
          );
        })}

        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ─── LEADER : ses membres + objectifs globaux et détaillés ──────
function ObjectifsLeader({user,events,contributions,users,groups,myLeadGroups,personalObjs}){
  const [selGroup,setSelGroup]=useState(myLeadGroups[0]?.id||null);
  const [expandedUser,setExpandedUser]=useState(null);
  const validC=contributions.filter(c=>c.supervisorOk);
  const curGroup=groups.find(g=>g.id===selGroup);
  const members=users.filter(u=>(curGroup?.type==="daara"?u.daaraId:u.groupId)===curGroup?.id);
  const memberIds=members.map(m=>m.id);

  const groupTotal=validC.filter(c=>memberIds.includes(c.userId)).reduce((s,c)=>s+c.amount,0);
  const groupPOTotal=personalObjs.filter(p=>memberIds.includes(p.userId)).reduce((s,p)=>s+p.targetAmount,0);
  const groupP=pct(groupTotal,groupPOTotal);

  const memberStats=members.map(m=>{
    const mc=validC.filter(c=>c.userId===m.id);
    const total=mc.reduce((s,c)=>s+c.amount,0);
    const myPO=personalObjs.filter(p=>p.userId===m.id).map(po=>{
      const real=validC.filter(c=>c.userId===m.id&&c.eventId===po.eventId).reduce((s,c)=>s+c.amount,0);
      const ev=events.find(e=>e.id===po.eventId);
      return{...po,realized:real,eventTitle:ev?.title||""};
    });
    const mainPOTarget=myPO.reduce((s,p)=>s+p.targetAmount,0);
    return{...m,total,count:mc.length,personalObjs:myPO,mainPOTarget};
  }).sort((a,b)=>b.total-a.total);

  return(
    <div className="screen">
      <div className="pg">
        {/* Sélecteur de groupe si leader de plusieurs */}
        {myLeadGroups.length>1&&(
          <div className="fg" style={{marginBottom:12}}>
            <label className="fl">Mon Groupe / Daara</label>
            <select className="fi" value={selGroup} onChange={e=>setSelGroup(+e.target.value)}>
              {myLeadGroups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        )}

        {/* Résumé groupe */}
        <div style={{background:"linear-gradient(135deg,rgba(34,197,94,0.1),rgba(34,197,94,0.02))",border:"1px solid var(--greenB)",borderRadius:16,padding:"13px 14px",marginBottom:12}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <div style={{fontSize:10,color:"var(--muted)",letterSpacing:1,textTransform:"uppercase"}}>Réalisations de mon Groupe</div>
              <div style={{fontSize:11,color:"var(--sub)",marginTop:2}}>{curGroup?.name} · {members.length} membres</div>
            </div>
            <span className={`chip ${curGroup?.type==="daara"?"cg":"ca"}`}>{curGroup?.type}</span>
          </div>
          <div style={{fontSize:28,fontWeight:800,color:"var(--green)",margin:"8px 0 4px"}}>{fmt(groupTotal)}</div>
          {groupPOTotal>0&&(
            <>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:5,color:"var(--muted)"}}>
                <span>Objectifs cumulés membres</span><span>{fmt(groupPOTotal)}</span>
              </div>
              <Pb val={groupP} h={7} color="linear-gradient(90deg,var(--green),#4ADE80)"/>
              <div style={{fontSize:10,color:"var(--green)",marginTop:3}}>{groupP}% des objectifs membres atteints</div>
            </>
          )}
        </div>

        <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>Détail par Membre</div>

        {memberStats.map(m=>{
          const isExpanded=expandedUser===m.id;
          const mP=pct(m.total,m.mainPOTarget);
          return(
            <div key={m.id} style={{background:"var(--s2)",border:"1px solid var(--bd)",borderRadius:16,marginBottom:9,overflow:"hidden"}}>
              {/* En-tête membre — cliquable pour agrandir */}
              <div style={{padding:"12px 13px",cursor:"pointer"}} onClick={()=>setExpandedUser(isExpanded?null:m.id)}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{display:"flex",gap:9,alignItems:"center"}}>
                    <Av init={m.avatar} color={RC[m.role]} size={38}/>
                    <div>
                      <div style={{fontWeight:700,fontSize:13}}>{m.name}</div>
                      <div style={{fontSize:11,color:"var(--muted)"}}>{m.count} contrib. · <RoleBadge role={m.role}/></div>
                    </div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:16,fontWeight:800,color:"var(--goldL)"}}>{fmt(m.total)}</div>
                    {m.mainPOTarget>0&&<div style={{fontSize:10,color:"var(--muted)"}}>/ {fmt(m.mainPOTarget)} obj.</div>}
                    <div style={{marginTop:3}}><span style={{fontSize:12}}>{isExpanded?"▲":"▼"}</span></div>
                  </div>
                </div>
                {m.mainPOTarget>0&&<div style={{marginTop:8}}>
                  <Pb val={mP} h={5} color={mP>=100?"linear-gradient(90deg,var(--green),#4ADE80)":"linear-gradient(90deg,var(--gold),var(--goldL))"}/>
                  <div style={{fontSize:10,color:"var(--muted)",marginTop:2}}>{mP}% de l'objectif global atteint</div>
                </div>}
              </div>
              {/* Détail objectifs personnels — expandable */}
              {isExpanded&&(
                <div style={{borderTop:"1px solid var(--bd)",padding:"11px 13px",background:"var(--s1)"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",marginBottom:8,textTransform:"uppercase",letterSpacing:0.8}}>Objectifs Personnels</div>
                  {m.personalObjs.length===0
                    ? <div style={{fontSize:11,color:"var(--muted)",fontStyle:"italic"}}>Aucun objectif défini</div>
                    : m.personalObjs.map(po=>{
                      const p=pct(po.realized,po.targetAmount);
                      return(
                        <div key={po.id} style={{background:"var(--s2)",borderRadius:10,padding:"9px 11px",marginBottom:7,border:`1px solid ${p>=100?"var(--greenB)":"var(--bd)"}`}}>
                          <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                            <div>
                              <div style={{fontSize:12,fontWeight:600}}>{po.title}</div>
                              <div style={{fontSize:10,color:"var(--muted)"}}>{po.eventTitle}</div>
                              {po.note&&<div style={{fontSize:10,color:"var(--sub)",fontStyle:"italic"}}>"{po.note}"</div>}
                            </div>
                            <div style={{textAlign:"right"}}>
                              <span style={{fontSize:14,fontWeight:800,color:p>=100?"var(--green)":"var(--goldL)"}}>{fmt(po.realized)}</span>
                              <div style={{fontSize:10,color:"var(--muted)"}}>/ {fmt(po.targetAmount)}</div>
                            </div>
                          </div>
                          <Pb val={p} h={5} color={p>=100?"linear-gradient(90deg,var(--green),#4ADE80)":"linear-gradient(90deg,var(--gold),var(--goldL))"}/>
                          <div style={{fontSize:10,marginTop:3,color:p>=100?"var(--green)":"var(--muted)"}}>{p>=100?"✅ Objectif atteint!":p+"% atteint"}</div>
                        </div>
                      );
                    })
                  }
                  {/* Toutes les contributions du membre */}
                  <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",margin:"10px 0 7px",textTransform:"uppercase",letterSpacing:0.8}}>Contributions Validées</div>
                  {contributions.filter(c=>c.userId===m.id&&c.supervisorOk).map(c=>{
                    const ev=events.find(e=>e.id===c.eventId);
                    return(
                      <div key={c.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid var(--bd)",fontSize:12}}>
                        <span style={{color:"var(--sub)"}}>{c.date} · {c.method}</span>
                        <span style={{fontWeight:700,color:"var(--goldL)"}}>{fmt(c.amount)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ─── MEMBRE STANDARD : uniquement ses propres objectifs ─────────
function ObjectifsMembre({user,events,contributions,personalObjs}){
  const validC=contributions.filter(c=>c.userId===user.id&&c.supervisorOk);
  const myTotal=validC.reduce((s,c)=>s+c.amount,0);
  const myPO=personalObjs.filter(p=>p.userId===user.id).map(po=>{
    const real=validC.filter(c=>c.eventId===po.eventId).reduce((s,c)=>s+c.amount,0);
    const ev=events.find(e=>e.id===po.eventId);
    return{...po,realized:real,eventTitle:ev?.title||""};
  });
  const totalPOTarget=myPO.reduce((s,p)=>s+p.targetAmount,0);
  const globalP=pct(myTotal,totalPOTarget);

  return(
    <div className="screen">
      <div className="pg">
        {/* Résumé personnel */}
        <div style={{background:"linear-gradient(135deg,rgba(201,150,58,0.12),rgba(201,150,58,0.03))",border:"1px solid rgba(201,150,58,0.28)",borderRadius:16,padding:"14px",marginBottom:14}}>
          <div style={{fontSize:10,color:"var(--muted)",letterSpacing:1,textTransform:"uppercase"}}>Mes Réalisations</div>
          <div style={{fontSize:30,fontWeight:800,color:"var(--goldL)",margin:"4px 0 2px"}}>{fmt(myTotal)}</div>
          {totalPOTarget>0&&(
            <>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12,margin:"6px 0 4px",color:"var(--muted)"}}>
                <span>Total de mes objectifs</span><span>{fmt(totalPOTarget)}</span>
              </div>
              <Pb val={globalP} h={8} color={globalP>=100?"linear-gradient(90deg,var(--green),#4ADE80)":"linear-gradient(90deg,var(--gold),var(--goldL))"}/>
              <div style={{fontSize:11,marginTop:4,color:globalP>=100?"var(--green)":"var(--muted)",fontWeight:600}}>{globalP>=100?"🎉 Tous mes objectifs sont atteints!":globalP+"% de mes objectifs atteints"}</div>
            </>
          )}
        </div>

        {myPO.length===0
          ? <div style={{textAlign:"center",padding:"32px 16px"}}>
              <div style={{fontSize:40,marginBottom:10,opacity:0.3}}>🎯</div>
              <div style={{fontSize:13,color:"var(--muted)",marginBottom:16}}>Vous n'avez pas encore défini d'objectifs personnels.</div>
            </div>
          : myPO.map(po=>{
            const p=pct(po.realized,po.targetAmount);
            const over=po.realized>po.targetAmount;
            return(
              <div key={po.id} style={{background:"var(--s2)",border:`1px solid ${over?"var(--greenB)":p>=50?"var(--goldB)":"var(--bd)"}`,borderRadius:16,padding:"13px",marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                  <div>
                    <div style={{fontWeight:700,fontSize:14}}>{po.title}</div>
                    <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>📅 {po.eventTitle}</div>
                    {po.note&&<div style={{fontSize:11,color:"var(--sub)",marginTop:2,fontStyle:"italic"}}>"{po.note}"</div>}
                  </div>
                  <span className={`chip ${over?"cg":p>=75?"ca":"cm"}`}>{over?"✅ Atteint":p+"%"}</span>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <div style={{textAlign:"center",flex:1}}>
                    <div style={{fontSize:20,fontWeight:800,color:over?"var(--green)":"var(--goldL)"}}>{fmt(po.realized)}</div>
                    <div style={{fontSize:10,color:"var(--muted)"}}>Réalisé</div>
                  </div>
                  <div style={{width:1,background:"var(--bd)"}}/>
                  <div style={{textAlign:"center",flex:1}}>
                    <div style={{fontSize:20,fontWeight:800,color:"var(--muted)"}}>{fmt(po.targetAmount)}</div>
                    <div style={{fontSize:10,color:"var(--muted)"}}>Objectif</div>
                  </div>
                  <div style={{width:1,background:"var(--bd)"}}/>
                  <div style={{textAlign:"center",flex:1}}>
                    <div style={{fontSize:20,fontWeight:800,color:po.realized>=po.targetAmount?"var(--green)":"var(--red)"}}>{fmt(Math.abs(po.targetAmount-po.realized))}</div>
                    <div style={{fontSize:10,color:"var(--muted)"}}>{over?"Surplus":"Restant"}</div>
                  </div>
                </div>
                <Pb val={p} h={8} color={over?"linear-gradient(90deg,var(--green),#4ADE80)":p>=50?"linear-gradient(90deg,var(--gold),var(--goldL))":"linear-gradient(90deg,#EF4444,#FB923C)"}/>
              </div>
            );
          })
        }
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// MORE (Notifs / Membres / Groupes / Paramètres)
// ══════════════════════════════════════════════════════════════════
function More({user,users,setUsers,groups,setGroups,notifications,setNotifications,events,addNotif}){
  const admin=isAdmin(user);
  const [tab,setTab]=useState("notifs");
  const [showAddMember,setShowAddMember]=useState(false);
  const [showAddGroup,setShowAddGroup]=useState(false);
  const [showProfile,setShowProfile]=useState(false);
  const [notifSettings,setNotifSettings]=useState({newContrib:true,validation:true,newEvent:true,dailyVal:true});

  const myN=notifications.filter(n=>n.target==="all"||n.target===user.id).sort((a,b)=>new Date(b.date)-new Date(a.date));
  const unread=myN.filter(n=>!n.read).length;

  return (
    <div className="screen">
      <div className="pg">
        <div className="card cp2" style={{marginBottom:12,display:"flex",alignItems:"center",gap:12}}>
          <Av init={user.avatar} color={RC[user.role]} size={52}/>
          <div style={{flex:1}}>
            <div style={{fontWeight:800,fontSize:15}}>{user.name}</div>
            <div style={{marginTop:3}}><RoleBadge role={user.role}/></div>
            <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{user.email} · {user.phone}</div>
          </div>
          <button className="btn bo xs" onClick={()=>setShowProfile(true)}>✏️</button>
        </div>

        <div className="tabs">
          <div className={`tab${tab==="notifs"?" on":""}`} onClick={()=>setTab("notifs")}>🔔 {unread>0?`(${unread}) `:""}Notifs</div>
          {admin&&<div className={`tab${tab==="members"?" on":""}`} onClick={()=>setTab("members")}>👤 Membres</div>}
          {admin&&<div className={`tab${tab==="groups"?" on":""}`} onClick={()=>setTab("groups")}>👥 Groupes</div>}
          <div className={`tab${tab==="settings"?" on":""}`} onClick={()=>setTab("settings")}>⚙️ Réglages</div>
        </div>

        {tab==="notifs"&&(
          <>
            {unread>0&&<button className="btn bo" style={{padding:"9px",marginBottom:10}} onClick={()=>setNotifications(notifications.map(n=>({...n,read:true})))}>Tout marquer comme lu</button>}
            {myN.length===0
              ? <div className="card cp2"><div className="empty"><div className="empty-ic">🔔</div><div className="empty-t">Aucune notification</div></div></div>
              : myN.map(n=>(
                <div key={n.id} className={`ni${!n.read?" unr":""}`} onClick={()=>setNotifications(notifications.map(x=>x.id===n.id?{...x,read:true}:x))}>
                  <div className="ni-ic">{n.icon}</div>
                  <div style={{flex:1}}>
                    <div className="ni-t">{n.title}</div>
                    <div className="ni-b">{n.body}</div>
                    <div className="ni-d">{relTime(n.date)}</div>
                  </div>
                  {!n.read&&<div style={{width:7,height:7,borderRadius:"50%",background:"var(--gold)",flexShrink:0,marginTop:4}}/>}
                </div>
              ))
            }
          </>
        )}

        {tab==="members"&&admin&&(
          <>
            <button className="btn bg" style={{padding:"10px",marginBottom:10}} onClick={()=>setShowAddMember(true)}>＋ Ajouter un Membre</button>
            <div className="card cp2">
              {users.map(u=>{
                const grp=groups.find(g=>g.id===u.groupId);
                const daara=groups.find(g=>g.id===u.daaraId);
                return (
                  <div key={u.id} className="li">
                    <Av init={u.avatar} color={RC[u.role]} size={40}/>
                    <div className="li-m">
                      <div className="li-t">{u.name}</div>
                      <div style={{display:"flex",gap:5,marginTop:3,flexWrap:"wrap",alignItems:"center"}}>
                        <RoleBadge role={u.role}/>
                        {grp&&<span style={{fontSize:10,color:"var(--muted)"}}>{grp.name}</span>}
                        {daara&&<span style={{fontSize:10,color:"var(--green)"}}>{daara.name}</span>}
                      </div>
                      <div style={{fontSize:10,color:"var(--muted)",marginTop:2}}>{u.email} · {u.phone}</div>
                    </div>
                    <div style={{width:8,height:8,borderRadius:"50%",background:u.active?"var(--green)":"var(--muted)",flexShrink:0}}/>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab==="groups"&&admin&&(
          <>
            <button className="btn bg" style={{padding:"10px",marginBottom:10}} onClick={()=>setShowAddGroup(true)}>＋ Créer Groupe / Daara</button>
            {groups.map(g=>{
              const leader=users.find(u=>u.id===g.leaderId);
              const members=users.filter(u=>(g.type==="daara"?u.daaraId:u.groupId)===g.id);
              const totalContrib=C0.filter(c=>members.map(m=>m.id).includes(c.userId)&&c.supervisorOk).reduce((s,c)=>s+c.amount,0);
              return (
                <div key={g.id} className="gc">
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                    <div>
                      <div className="gc-n">{g.name}</div>
                      <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>👑 {leader?.name||"—"} · {members.length} membre(s)</div>
                      {g.description&&<div style={{fontSize:11,color:"var(--sub)",marginTop:2}}>{g.description}</div>}
                    </div>
                    <span className={`chip ${g.type==="daara"?"cg":"ca"}`}>{g.type}</span>
                  </div>
                  <div className="gc-avs">
                    {members.slice(0,7).map(m=>(
                      <div key={m.id} className="gc-av" title={m.name}><Av init={m.avatar} color={RC[m.role]} size={28}/></div>
                    ))}
                    {members.length>7&&<div style={{fontSize:10,color:"var(--muted)",marginLeft:10,alignSelf:"center"}}>+{members.length-7}</div>}
                    {members.length===0&&<span style={{fontSize:11,color:"var(--muted)"}}>Aucun membre</span>}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {tab==="settings"&&(
          <>
            <div className="card cp2" style={{marginBottom:10}}>
              <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",marginBottom:8,textTransform:"uppercase",letterSpacing:1}}>Notifications</div>
              {[
                ["newContrib","Nouvelle contribution soumise"],
                ["validation","Validation d'une contribution"],
                ["newEvent","Création d'un événement"],
                ["dailyVal","Validation journalière"],
              ].map(([k,lbl])=>(
                <div key={k} className="si">
                  <span className="si-l">{lbl}</span>
                  <Toggle on={notifSettings[k]} onToggle={()=>setNotifSettings({...notifSettings,[k]:!notifSettings[k]})}/>
                </div>
              ))}
            </div>
            <div className="card cp2" style={{marginBottom:10}}>
              <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",marginBottom:8,textTransform:"uppercase",letterSpacing:1}}>Mon Compte</div>
              <div className="si"><span className="si-l">Email</span><span className="si-v">{user.email}</span></div>
              <div className="si"><span className="si-l">Téléphone</span><span className="si-v">{user.phone}</span></div>
              <div className="si"><span className="si-l">Rôle</span><span className="si-v">{user.role}</span></div>
              <div className="si"><span className="si-l">Statut</span><span className="si-v" style={{color:"var(--green)"}}>✅ Actif</span></div>
            </div>
            <div className="card cp2" style={{marginBottom:10}}>
              <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",marginBottom:8,textTransform:"uppercase",letterSpacing:1}}>Plateforme</div>
              {[
                ["Nom","Cofeel Minanul Baxil Xadim"],["Version","2.0.0"],
                ["Devise","XOF (FCFA)"],["Moyens","Wave · Orange Money · Espèces · Virement"],
                ["Données","Stockage local (session)"],
              ].map(([k,v])=>(
                <div key={k} className="si"><span className="si-l">{k}</span><span className="si-v" style={{textAlign:"right",maxWidth:180,overflow:"hidden",textOverflow:"ellipsis"}}>{v}</span></div>
              ))}
            </div>
          </>
        )}
        <div style={{height:16}}/>
      </div>

      {showAddMember&&(
        <Sheet title="Ajouter un Membre" onClose={()=>setShowAddMember(false)}>
          <AddMemberForm users={users} groups={groups} onAdd={(data)=>{
            const initials=data.name.split(" ").map(n=>n[0]).join("").toUpperCase().slice(0,2);
            const newUser={...data,id:uid(),avatar:initials,groupId:+data.groupId||null,daaraId:+data.daaraId||null,active:true};
            setUsers([...users,newUser]);
            addNotif({icon:"👤",title:"Nouveau Membre",body:`${data.name} a été ajouté à la plateforme Cofeel Minanul Baxil Xadim.`,target:"all"});
            setShowAddMember(false);
          }}/>
        </Sheet>
      )}
      {showAddGroup&&(
        <Sheet title="Créer Groupe / Daara" onClose={()=>setShowAddGroup(false)}>
          <AddGroupForm users={users} onAdd={(data)=>{
            setGroups([...groups,{...data,id:uid(),leaderId:+data.leaderId||null,createdAt:today()}]);
            setShowAddGroup(false);
          }}/>
        </Sheet>
      )}
      {showProfile&&(
        <Sheet title="Modifier mon Profil" onClose={()=>setShowProfile(false)}>
          <EditProfileForm user={user} onSave={()=>setShowProfile(false)}/>
        </Sheet>
      )}
    </div>
  );
}

function AddMemberForm({users,groups,onAdd}){
  const [f,setF]=useState({name:"",email:"",phone:"",role:ROLES.TALOUBE,groupId:"",daaraId:""});
  const s=(k,v)=>setF({...f,[k]:v});
  return (
    <>
      <div className="fg"><label className="fl">Nom Complet *</label><input className="fi" value={f.name} onChange={e=>s("name",e.target.value)} placeholder="Prénom Nom"/></div>
      <div className="fg"><label className="fl">Email *</label><input type="email" className="fi" value={f.email} onChange={e=>s("email",e.target.value)}/></div>
      <div className="fg"><label className="fl">Téléphone</label><input type="tel" className="fi" value={f.phone} onChange={e=>s("phone",e.target.value)} placeholder="77 XXX XXXX"/></div>
      <div className="fg"><label className="fl">Rôle</label>
        <select className="fi" value={f.role} onChange={e=>s("role",e.target.value)}>
          {Object.values(ROLES).map(r=><option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="frow">
        <div className="fg"><label className="fl">Groupe</label>
          <select className="fi" value={f.groupId} onChange={e=>s("groupId",e.target.value)}>
            <option value="">— Aucun —</option>
            {groups.filter(g=>g.type==="groupe").map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div className="fg"><label className="fl">Daara</label>
          <select className="fi" value={f.daaraId} onChange={e=>s("daaraId",e.target.value)}>
            <option value="">— Aucun —</option>
            {groups.filter(g=>g.type==="daara").map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
      </div>
      <button className="btn bg" onClick={()=>{if(!f.name||!f.email){alert("Nom et email requis");return;}onAdd(f);}}>Ajouter le Membre</button>
    </>
  );
}

function AddGroupForm({users,onAdd}){
  const [f,setF]=useState({name:"",type:"groupe",description:"",leaderId:""});
  const s=(k,v)=>setF({...f,[k]:v});
  return (
    <>
      <div className="fg"><label className="fl">Nom *</label><input className="fi" value={f.name} onChange={e=>s("name",e.target.value)} placeholder="Ex: Groupe Al-Fath"/></div>
      <div className="fg"><label className="fl">Type</label>
        <select className="fi" value={f.type} onChange={e=>s("type",e.target.value)}>
          <option value="groupe">Groupe</option><option value="daara">Daara</option>
        </select>
      </div>
      <div className="fg"><label className="fl">Description</label><textarea className="fi" rows={2} value={f.description} onChange={e=>s("description",e.target.value)}/></div>
      <div className="fg"><label className="fl">Leader</label>
        <select className="fi" value={f.leaderId} onChange={e=>s("leaderId",e.target.value)}>
          <option value="">— Choisir —</option>
          {users.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>
      <button className="btn bg" onClick={()=>{if(!f.name){alert("Nom requis");return;}onAdd(f);}}>Créer</button>
    </>
  );
}

function EditProfileForm({user,onSave}){
  const [f,setF]=useState({name:user.name,email:user.email,phone:user.phone,pwd:""});
  return (
    <>
      <div className="al al-i">Les modifications s'appliquent à cette session uniquement.</div>
      <div className="fg"><label className="fl">Nom Complet</label><input className="fi" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></div>
      <div className="fg"><label className="fl">Email</label><input type="email" className="fi" value={f.email} onChange={e=>setF({...f,email:e.target.value})}/></div>
      <div className="fg"><label className="fl">Téléphone</label><input type="tel" className="fi" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></div>
      <div className="fg"><label className="fl">Nouveau Mot de Passe</label><input type="password" className="fi" value={f.pwd} onChange={e=>setF({...f,pwd:e.target.value})} placeholder="••••••••"/></div>
      <button className="btn bg" onClick={onSave}>Enregistrer</button>
    </>
  );
}

// ══════════════════════════════════════════════════════════════════
// APP ROOT
// ══════════════════════════════════════════════════════════════════
export default function App(){
  useStyles();
  const [user,setUser]=useState(null);
  const [page,setPage]=useState("home");
  const [users,setUsers]=useState(U0);
  const [groups,setGroups]=useState(G0);
  const [events,setEvents]=useState(EV0);
  const [contributions,setContributions]=useState(C0);
  const [personalObjs,setPersonalObjs]=useState(PO0);
  const [notifications,setNotifications]=useState(N0);
  const [sheet,setSheet]=useState(null);

  const addNotif=useCallback((n)=>{
    setNotifications(prev=>[{...n,id:uid(),date:new Date().toISOString(),read:false},...prev]);
  },[]);

  // Sheet handlers
  const handleContribute=(data)=>{
    const ev=sheet.event;
    const c={...data,id:uid(),userId:user.id,eventId:ev.id,collectorOk:false,supervisorOk:false,status:"pending_collector",createdAt:new Date().toISOString()};
    setContributions(prev=>[...prev,c]);
    addNotif({icon:"💰",title:"Contribution Soumise",body:`${user.name} a soumis ${fmt(data.amount)} via ${data.method}. Veuillez valider.`,target:ev.managerId});
    addNotif({icon:"⏳",title:"À Valider",body:`Nouvelle contribution de ${fmt(data.amount)} de ${user.name} à vérifier.`,target:ev.collectorId});
    addNotif({icon:"👁️",title:"Contribution en cours",body:`${user.name} a soumis ${fmt(data.amount)} — attente validation collecteur.`,target:ev.supervisorId});
    setSheet(null);
  };

  const handleDailyValidate=(date,total)=>{
    const ev=sheet.event;
    setEvents(prev=>prev.map(e=>e.id===ev.id?{...e,totalCollected:(e.totalCollected||0)+total,dailyValidations:{...e.dailyValidations,[date]:{total,validatedBy:user.id,validatedAt:new Date().toISOString()}}}:e));
    addNotif({icon:"📅",title:"Journée Validée",body:`Journée du ${date} validée pour "${ev.title}". Total: ${fmt(total)}`,target:"all"});
    setSheet(null);
  };

  const handleSaveObjectives=(objs)=>{
    setEvents(prev=>prev.map(e=>e.id===sheet.event.id?{...e,objectives:objs}:e));
    setSheet(null);
  };

  if(!user){
    return (
      <div className="outer">
        <div className="phone">
          <div className="notch"><div className="np"><div className="np-c"/><div className="np-s"/></div></div>
          <div className="pscreen"><Login users={users} onLogin={(id)=>{setUser(users.find(u=>u.id===id));setPage("home");}}/></div>
          <div className="hbar"><div className="hpill"/></div>
        </div>
      </div>
    );
  }

  const admin=isAdmin(user);
  const unreadN=notifications.filter(n=>!n.read&&(n.target==="all"||n.target===user.id)).length;
  const pendingV=contributions.filter(c=>{
    if(c.supervisorOk||c.status==="rejected")return false;
    const ev=events.find(e=>e.id===c.eventId);
    if(!ev)return false;
    if(admin)return true;
    if(canCollect(user,ev)&&!c.collectorOk)return true;
    if(canSupervise(user,ev)&&c.collectorOk&&!c.supervisorOk)return true;
    return false;
  }).length;

  const PAGES={home:"Accueil",events:"Événements",mycontribs:"Mes Contributions",validate:"Validation",objectifs:"Objectifs & Réalisations",reports:"Rapports",more:"Menu"};
  const NAV=[
    {id:"home",ic:"🏠",lb:"Accueil"},
    {id:"events",ic:"🎯",lb:"Évènements"},
    {id:"validate",ic:"✅",lb:"Valider",badge:pendingV},
    {id:"objectifs",ic:"📊",lb:"Objectifs"},
    {id:"more",ic:"☰",lb:"Plus",badge:unreadN},
  ];

  const sp={user,events,setEvents,contributions,setContributions,users,setUsers,groups,setGroups,notifications,setNotifications,personalObjs,setPersonalObjs,addNotif,setSheet};

  return (
    <div className="outer">
      <div className="phone">
        <div className="notch"><div className="np"><div className="np-c"/><div className="np-s"/></div></div>
        <div className="pscreen">
          {/* TOPBAR */}
          <div className="tb">
            {page==="home"
              ? <div className="tb-logo"><div className="tb-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <text x="2" y="17" fontFamily="Playfair Display,serif" fontWeight="700" fontSize="16" fill="#06080F">C</text>
                    <path d="M17 7.5c-.8-1.2-2.2-1.5-3.2-.5L13 7.8l-.8-.8c-1-.9-2.4-.7-3.2.5-.7 1.1-.4 2.5.6 3.4L13 14l3.4-3.1c1-.9 1.3-2.3.6-3.4z" fill="#EF4444"/>
                  </svg>
                </div><span className="tb-name">Cofeel</span></div>
              : <span className="tb-title">{PAGES[page]}</span>
            }
            <div className="tbr">
              <div className="upill" onClick={()=>setPage("more")}>
                <Av init={user.avatar} color={RC[user.role]} size={26}/>
                <span className="upill-n">{user.name.split(" ")[0]}</span>
              </div>
              <div className="ib" style={{position:"relative"}} onClick={()=>setPage("more")}>
                🔔{unreadN>0&&<div className="nd"/>}
              </div>
              <div className="ib" onClick={()=>setUser(null)} title="Déconnexion">🚪</div>
            </div>
          </div>

          {/* PAGES */}
          {page==="home"      &&<Home        {...sp}/>}
          {page==="events"    &&<Events      {...sp}/>}
          {page==="mycontribs"&&<MyContribs {...sp}/>}
          {page==="validate"  &&<Validate    {...sp}/>}
          {page==="objectifs" &&<Objectifs   {...sp}/>}
          {page==="reports"   &&<Reports     {...sp}/>}
          {page==="more"      &&<More        {...sp}/>}

          {/* SHEETS */}
          {sheet?.type==="contribute"&&<ContributeSheet event={sheet.event} user={user} personalObjs={personalObjs} onClose={()=>setSheet(null)} onSubmit={handleContribute}/>}
          {sheet?.type==="daily"&&<DailySheet event={sheet.event} contributions={contributions} users={users} onClose={()=>setSheet(null)} onValidate={handleDailyValidate}/>}
          {sheet?.type==="objectives"&&<ObjectivesSheet event={sheet.event} onClose={()=>setSheet(null)} onSave={handleSaveObjectives}/>}
          {sheet?.type==="personal_obj"&&<PersonalObjSheet user={user} events={events} personalObjs={personalObjs} setPersonalObjs={setPersonalObjs} onClose={()=>setSheet(null)}/>}

          {/* BOTTOM NAV */}
          <div className="bnav">
            {NAV.map(n=>(
              <div key={n.id} className={`bni${page===n.id?" on":""}`} onClick={()=>setPage(n.id)}>
                {n.badge>0&&<div className="nbadge">{n.badge}</div>}
                <div className="bni-ic">{n.ic}</div>
                <div className="bni-lb" style={{color:page===n.id?"var(--gold)":"var(--muted)"}}>{n.lb}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="hbar"><div className="hpill"/></div>
      </div>
    </div>
  );
}
