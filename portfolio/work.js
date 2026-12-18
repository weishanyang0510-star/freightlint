"use strict";
const el = id=>document.getElementById(id);
const money = value=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0}).format(value);
const fmt=(v,unit)=>unit==="£"?money(v):v+(unit==="%"?"%":"");
const specs=[
 ["units","Packages",1,36,1,""],
 ["slotsB","Pre-assembled packages per trip",1,6,1,""],
 ["downtime","Weather downtime",0,60,1,"%"],
 ["premium","Extra pre-fit cost per package",0,35000,500,"£"],
 ["rate","Daily vessel hire",20000,100000,1000,"£"],
 ["distance","One-way distance (nm)",10,200,5,""],
 ["speed","Vessel speed (knots)",5,20,1,""],
 ["slotsA","Loose sets per trip",1,8,1,""],
 ["hoursA","Offshore hours per set in A",1,30,1,""],
 ["hoursB","Offshore hours per set in B",1,30,1,""],
 ["load","Loading hours per trip",1,24,1,""],
 ["mobilisation","Fixed vessel fees",0,250000,1000,"£"],
 ["handling","Handling per package",0,10000,250,"£"]
];
const presets={base:baseInputs,tight:{...baseInputs,slotsB:2},rough:{...baseInputs,downtime:40}};
const buttons=[...document.querySelectorAll("[data-preset]")];
specs.forEach(([id,name,min,max,step],i)=>{
 const group=document.createElement("div");
 group.className="field";
 group.innerHTML='<div><label for="'+id+'">'+name+'</label><output for="'+id+'" id="o-'+id+'"></output></div><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'">';
 el(i<5?"inputs":"other").appendChild(group);
 el(id).addEventListener("input",update);
});
function loadPreset(name){
 for(const [id] of specs)el(id).value=presets[name][id];
 update();
}
buttons.forEach(b=>b.addEventListener("click",()=>loadPreset(b.dataset.preset)));
el("reset").onclick=()=>loadPreset("base");
function bar(opt,caption,big){
 const row='<div class="barlabel"><b>'+caption+'</b><b>'+money(opt.cost)+'</b></div>';
 return row+'<div class="bar" aria-hidden="true">'+opt.parts.map((p,i)=>'<span title="'+["Fixed fees","Shore work","Sailing and loading","Offshore work","Weather delay"][i]+' · '+money(p)+'" style="width:'+p/big*100+'%"></span>').join("")+'</div><p class="sub">'+opt.trips+(opt.trips===1?' trip':' trips')+' &nbsp; / &nbsp; '+opt.days.toFixed(2)+' hire days &nbsp; / &nbsp; '+money(opt.unitCost)+' per package</p>';
}
const tr=(title,one,two)=>'<tr><th scope="row">'+title+'</th><td>'+one+'</td><td>'+two+'</td></tr>';
function update(){
 const x={};
 for(const [id,,min,max,,unit] of specs){
  const input=el(id),v=x[id]=+input.value;
  el("o-"+id).textContent=fmt(v,unit);
  input.setAttribute("aria-valuetext",fmt(v,unit));
  input.style.setProperty("--pos",100*(v-min)/(max-min)+"%");
 }
 const {a,b,delta,maxPremium,maxRate}=compare(x);
 el("runname").textContent="Custom assumptions";
 for(const btn of buttons){
  const active=specs.every(([k])=>presets[btn.dataset.preset][k]===x[k]);
  btn.setAttribute("aria-pressed",String(active));
  if(active)el("runname").textContent=btn.textContent;
 }
 const tie=Math.abs(delta)<0.005;
 el("outcome").textContent=tie?"Both options cost the same":(delta>0?"Quay pre-assembly":"Offshore assembly")+" costs "+money(Math.abs(delta))+" less";
 el("mobileResult").textContent=el("outcome").textContent;
 const hire=a.hire-b.hire;
 el("explain").textContent="Pre-assembly "+(Math.abs(hire)<0.005?"leaves hire costs unchanged":(hire>0?"cuts vessel hire by ":"increases vessel hire by ")+money(Math.abs(hire)))+" and adds "+money(b.prep-a.prep)+" in shore costs.";
 const big=Math.max(a.cost,b.cost);
 el("bars").innerHTML=bar(a,"A · Offshore assembly",big)+bar(b,"B · Quay pre-assembly",big);
 const price=maxPremium<0?"B would need a shore discount of "+money(-maxPremium)+" per package to break even.":"B breaks even at an extra "+money(maxPremium)+" per package on shore.";
 el("limits").textContent=price+(maxRate>=0?" At the current shore cost, B’s break-even vessel rate is "+money(maxRate)+" per day if A’s rate stays fixed.":" Even free vessel hire would leave B more expensive at this shore cost.");
 el("breakdown").innerHTML=[
  ["Return trips","trips"],["Sailing days","sailing"],["Loading days","port"],["Offshore work days","work"],["Standby days","wait"],["Total hire days","days"]
 ].map(([title,key])=>tr(title,...[a,b].map(o=>key==="trips"?o.trips:o[key].toFixed(2)))).join("")+["Fixed fees","Shore work","Sailing & loading","Offshore work","Weather delay"].map((p,i)=>tr(p,money(a.parts[i]),money(b.parts[i]))).join("")+tr("Total",money(a.cost),money(b.cost))+tr("Per package",money(a.unitCost),money(b.unitCost));
 el("weather").innerHTML=[...new Set([0,10,25,40,55,x.downtime])].sort((v,w)=>v-w).map(d=>{
  const m=compare({...x,downtime:d}).delta;
  return tr(d+"%"+(d===x.downtime?" <small>Current</small>":""),Math.abs(m)<0.005?"Equal":m>0?"Quay":"Offshore",money(Math.abs(m)));
 }).join("");
}
loadPreset("base");
let ready=false;
el("confirm").onclick=()=>{
 ready=!ready;
 el("kit").textContent=ready?"45 kg":"Unconfirmed";
 el("kg").textContent=ready?"225 kg":"Pending";
 el("stage").textContent=ready?"Ready for review":"Hold for clarification";
 el("handoff").textContent=ready?"The draft now contains both cargo lines and a complete weight. A reviewer still needs to approve the order before dispatch.":"The dispatcher needs the weight of the mounting kits. Keep the draft open and leave the total blank.";
 el("confirm").textContent=ready?"Reset order":"Confirm kits weigh 45 kg";
};
const testData=[
 "order_id,split_id,origin,destination,pieces,weight_kg,volume_cbm,etd,eta",
 "TEST-07,A,Zone One,Zone Two,2,150,3,2027-01-04,2027-01-11",
 "TEST-07,A,Zone One,Zone Two,1,,2,2027-01-04,2027-01-11",
 "TEST-08,,Zone Two,Zone Three,3,85,4,2027-01-12,2027-01-10"
].join("\n");
function check(){
 const list=el("issues");list.replaceChildren();
 const d=FreightLint.validateCSV(el("csv").value);
 el("report").textContent=d.issues.length?d.errors+(d.errors===1?" error":" errors")+" · "+d.warnings+(d.warnings===1?" warning":" warnings"):"No issues found by these checks";
 for(const item of d.issues.slice(0,6)){
  const li=document.createElement("li");
  const label=document.createElement("b");
  label.textContent=(item.row?"Line "+item.row:"File")+(item.field?" / "+item.field:"");
  li.append(label,document.createTextNode("  "+item.message));list.appendChild(li);
 }
 if(d.issues.length>6)el("report").textContent+=" · Showing the first six";
}
function sample(correct){
 el("csv").value=correct?testData.replace("A,Zone One,Zone Two,1,,","B,Zone One,Zone Two,1,65,").replace("2027-01-10","2027-01-18"):testData;
 check();
}
el("restore").onclick=()=>sample(false);
el("clean").onclick=()=>sample(true);
el("run").onclick=check;
el("csv").oninput=()=>{el("report").textContent="Data changed. Run checks to refresh the results.";el("issues").replaceChildren()};
sample(false);
