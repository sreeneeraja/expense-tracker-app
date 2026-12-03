
"use strict";

const $ = selector => document.querySelector(selector);
const categories = [
  "Food & Dining","Shopping","Transportation","Bills & Utilities",
  "Rent","Healthcare","Education","Entertainment","Travel",
  "Groceries","Personal Care","Other","Salary","Freelance","Investment"
];
const icons = {
  "Food & Dining":"🍽️","Shopping":"🛍️","Transportation":"🚕",
  "Bills & Utilities":"💡","Rent":"🏠","Healthcare":"💊",
  "Education":"📚","Entertainment":"🎬","Travel":"✈️",
  "Groceries":"🛒","Personal Care":"🧴","Salary":"💼",
  "Freelance":"💻","Investment":"📈","Other":"✦"
};
const palette = ["#7969e8","#38bca7","#efa951","#e77888","#5797dc","#a37bd1","#70ad98","#dc8a61"];

const today = () => new Date().toISOString().slice(0,10);
const month = () => today().slice(0,7);
const demoData = () => ({
  transactions:[
    {id:"1",title:"Monthly salary",amount:65000,type:"income",category:"Salary",date:month()+"-01",payment:"Bank Transfer",notes:"",recurring:true},
    {id:"2",title:"House rent",amount:15000,type:"expense",category:"Rent",date:month()+"-03",payment:"UPI",notes:"",recurring:true},
    {id:"3",title:"Groceries",amount:2450,type:"expense",category:"Groceries",date:month()+"-06",payment:"UPI",notes:"",recurring:false},
    {id:"4",title:"Internet bill",amount:999,type:"expense",category:"Bills & Utilities",date:month()+"-08",payment:"Debit Card",notes:"",recurring:true},
    {id:"5",title:"Freelance income",amount:8500,type:"income",category:"Freelance",date:month()+"-10",payment:"Bank Transfer",notes:"",recurring:false},
    {id:"6",title:"Dinner",amount:1250,type:"expense",category:"Food & Dining",date:month()+"-12",payment:"UPI",notes:"",recurring:false}
  ],
  budget:30000,goal:{name:"Emergency fund",target:100000,saved:18000},
  name:"Neeraja",currency:"INR",theme:"light",accent:"violet"
});

let data;
try {
  data = JSON.parse(localStorage.getItem("spendsmart-data")) || demoData();
} catch {
  data = demoData();
}
let transactionType = "expense";
let toastTimer;

function save() {
  try {
    localStorage.setItem("spendsmart-data",JSON.stringify(data));
  } catch {
    notify("Unable to save data in this browser.");
  }
}
function notify(message) {
  const toast=$("#toast");
  toast.textContent=message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove("show"),2400);
}
function money(value) {
  return new Intl.NumberFormat("en-IN",{
    style:"currency",currency:data.currency||"INR",
    maximumFractionDigits:2
  }).format(Number(value)||0);
}
function transactions() {
  return Array.isArray(data.transactions)?data.transactions:[];
}
function sum(type,period=null) {
  return transactions().filter(t=>t.type===type&&(!period||t.date.startsWith(period)))
    .reduce((total,t)=>total+Number(t.amount),0);
}
function safeText(value) {
  return String(value??"").replace(/[&<>"']/g,char=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
}
function applyTheme() {
  document.body.classList.toggle("dark",data.theme==="dark");
  document.body.dataset.accent=data.accent||"violet";
  $("#themeBtn").textContent=data.theme==="dark"?"☀":"☾";
}
function setPage(name) {
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===name));
  document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
  $("#pageTitle").textContent=name[0].toUpperCase()+name.slice(1);
  $("#sidebar").classList.remove("open");
  if(name==="analytics") renderAnalytics();
}
document.querySelectorAll(".nav").forEach(button=>
  button.addEventListener("click",()=>setPage(button.dataset.page))
);
document.querySelectorAll("[data-open]").forEach(button=>
  button.addEventListener("click",()=>setPage(button.dataset.open))
);
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));

function fillCategories(select,selected) {
  select.replaceChildren();
  categories.forEach(category=>{
    const option=document.createElement("option");
    option.value=category;
    option.textContent=category;
    select.append(option);
  });
  if(selected)select.value=selected;
}
fillCategories($("#txCategory"));
categories.forEach(category=>{
  const option=document.createElement("option");
  option.value=category;
  option.textContent=category;
  $("#filterCategory").append(option);
});

function renderSummary() {
  const income=sum("income",month());
  const expense=sum("expense",month());
  const budget=Number(data.budget)||0;
  const remaining=budget-expense;

  $("#balance").textContent=money(sum("income")-sum("expense"));
  $("#income").textContent=money(sum("income"));
  $("#expenses").textContent=money(sum("expense"));
  $("#remaining").textContent=money(remaining);
  $("#savings").textContent=money(income-expense);
  $("#budgetHint").textContent=budget?
    `${Math.max(0,100-expense/budget*100).toFixed(0)}% remaining`:"Set a budget";

  const percent=budget?Math.min(100,expense/budget*100):0;
  $("#budgetPercent").textContent=Math.round(percent)+"%";
  $("#budgetCircle").style.background=
    `conic-gradient(var(--accent) ${percent}%,var(--line) ${percent}%)`;
  $("#spentText").textContent=money(expense);
  $("#budgetText").textContent=money(budget);
  $("#budgetMessage").textContent=!budget?"Set a budget to track your spending.":
    expense>budget?"You have exceeded your budget.":
    percent>=80?"Warning: you have used 80% of your budget.":"You're on track. Keep it up!";
}

function makeRow(t,withActions=false) {
  const tr=document.createElement("tr");
  const cells=[
    `${icons[t.category]||"✦"} ${safeText(t.title)}`,
    safeText(t.category),
    new Date(t.date+"T00:00:00").toLocaleDateString(),
    safeText(t.payment),
    `<span class="amount-${t.type}">${t.type==="income"?"+":"−"}${money(t.amount)}</span>`,
    withActions?`<div class="row-actions"><button data-edit="${safeText(t.id)}">Edit</button><button data-delete="${safeText(t.id)}">Delete</button></div>`:""
  ];
  cells.forEach((content,index)=>{
    const td=document.createElement("td");
    td.innerHTML=content;
    tr.append(td);
  });
  return tr;
}

function renderTransactions() {
  const recent=[...transactions()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const recentBody=$("#recentRows");
  recentBody.replaceChildren();
  recent.forEach(t=>recentBody.append(makeRow(t)));
  $("#recentEmpty").hidden=recent.length>0;

  const query=$("#search").value.toLowerCase();
  const type=$("#filterType").value;
  const category=$("#filterCategory").value;
  const sort=$("#sort").value;
  let list=transactions().filter(t=>
    (type==="all"||t.type===type)&&
    (category==="all"||t.category===category)&&
    [t.title,t.category,t.payment,t.notes].join(" ").toLowerCase().includes(query)
  );
  list.sort((a,b)=>sort==="old"?a.date.localeCompare(b.date):
    sort==="high"?b.amount-a.amount:
    sort==="low"?a.amount-b.amount:b.date.localeCompare(a.date));

  const body=$("#allRows");
  body.replaceChildren();
  list.forEach(t=>body.append(makeRow(t,true)));
  $("#allEmpty").hidden=list.length>0;
  $("#count").textContent=`${list.length} transaction${list.length===1?"":"s"}`;
}
["search","filterType","filterCategory","sort"].forEach(id=>
  $("#"+id).addEventListener(id==="search"?"input":"change",renderTransactions)
);

function drawBars(canvasId,labels,series) {
  const canvas=$("#"+canvasId);
  if(!canvas)return;
  const ctx=canvas.getContext("2d");
  const width=canvas.clientWidth||400;
  const height=canvas.clientHeight||230;
  const ratio=window.devicePixelRatio||1;
  canvas.width=width*ratio;
  canvas.height=height*ratio;
  ctx.scale(ratio,ratio);
  ctx.clearRect(0,0,width,height);

  const style=getComputedStyle(document.body);
  const muted=style.getPropertyValue("--muted");
  const line=style.getPropertyValue("--line");
  const pad={left:38,right:12,top:15,bottom:30};
  const chartW=width-pad.left-pad.right;
  const chartH=height-pad.top-pad.bottom;
  const max=Math.max(1,...series.flatMap(s=>s.values))*1.2;

  ctx.font="10px sans-serif";
  ctx.fillStyle=muted;
  ctx.strokeStyle=line;
  for(let i=0;i<=4;i++){
    const y=pad.top+chartH*i/4;
    ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(width-pad.right,y);ctx.stroke();
    ctx.fillText(String(Math.round(max*(1-i/4))),2,y+3);
  }

  const group=chartW/Math.max(labels.length,1);
  const barWidth=Math.min(24,group*.25);
  series.forEach((s,index)=>{
    ctx.fillStyle=s.color;
    s.values.forEach((value,i)=>{
      const barH=value/max*chartH;
      const x=pad.left+i*group+group/2+
        (index-(series.length-1)/2)*(barWidth+4)-barWidth/2;
      ctx.beginPath();
      ctx.roundRect(x,pad.top+chartH-barH,barWidth,barH,4);
      ctx.fill();
    });
  });
  ctx.fillStyle=muted;ctx.textAlign="center";
  labels.forEach((label,i)=>ctx.fillText(label,pad.left+i*group+group/2,height-8));
  ctx.textAlign="left";
}

function drawDonut() {
  const canvas=$("#categoryChart");
  const ctx=canvas.getContext("2d");
  const w=canvas.clientWidth||400,h=canvas.clientHeight||250;
  const ratio=devicePixelRatio||1;
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);
  ctx.clearRect(0,0,w,h);

  const totals={};
  transactions().filter(t=>t.type==="expense"&&t.date.startsWith(month()))
    .forEach(t=>totals[t.category]=(totals[t.category]||0)+t.amount);
  const entries=Object.entries(totals).sort((a,b)=>b[1]-a[1]);
  const total=entries.reduce((s,e)=>s+e[1],0);
  const cx=w/2,cy=h/2,r=Math.min(w*.3,h*.42);
  let angle=-Math.PI/2;

  entries.forEach((entry,i)=>{
    const sweep=total?entry[1]/total*Math.PI*2:0;
    ctx.beginPath();ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,angle,angle+sweep);
    ctx.closePath();ctx.fillStyle=palette[i%palette.length];ctx.fill();
    angle+=sweep;
  });
  ctx.globalCompositeOperation="destination-out";
  ctx.beginPath();ctx.arc(cx,cy,r*.62,0,Math.PI*2);ctx.fill();
  ctx.globalCompositeOperation="source-over";
  ctx.textAlign="center";ctx.fillStyle=getComputedStyle(document.body).getPropertyValue("--ink");
  ctx.font="bold 15px sans-serif";ctx.fillText(money(total),cx,cy+4);

  const legend=$("#categoryLegend");legend.replaceChildren();
  entries.forEach((entry,i)=>{
    const item=document.createElement("span");
    item.textContent=`● ${entry[0]}: ${money(entry[1])}`;
    item.style.color=palette[i%palette.length];
    legend.append(item);
  });
  if(!entries.length){
    ctx.fillStyle="#888";ctx.font="12px sans-serif";
    ctx.fillText("No expense data yet",cx,cy);
  }
}

function renderBudget() {
  const spent=sum("expense",month());
  const budget=Number(data.budget)||0;
  $("#budgetInput").value=budget||"";
  const percent=budget?Math.min(100,spent/budget*100):0;
  $("#budgetProgress").style.width=percent+"%";
  $("#budgetStatus").textContent=budget?
    `${money(spent)} spent out of ${money(budget)}. ${money(Math.max(0,budget-spent))} remaining.`:
    "Set a monthly budget to begin tracking.";

  const goal=data.goal||{name:"",target:0,saved:0};
  $("#goalName").value=goal.name||"";
  $("#goalTarget").value=goal.target||"";
  $("#goalSaved").value=goal.saved||"";
  const goalPercent=goal.target?Math.min(100,goal.saved/goal.target*100):0;
  $("#goalStatus").textContent=goal.target?
    `${goal.name}: ${Math.round(goalPercent)}% complete · ${money(goal.saved)} of ${money(goal.target)}`:
    "Create a savings goal to track your progress.";

  const box=$("#categoryBudgets");box.replaceChildren();
  const expenses={};
  transactions().filter(t=>t.type==="expense"&&t.date.startsWith(month()))
    .forEach(t=>expenses[t.category]=(expenses[t.category]||0)+t.amount);
  Object.entries(expenses).sort((a,b)=>b[1]-a[1]).forEach(([name,value],i)=>{
    const row=document.createElement("div");row.className="category-row";
    const head=document.createElement("div");
    const left=document.createElement("span");left.textContent=`${icons[name]||"✦"} ${name}`;
    const right=document.createElement("span");right.textContent=money(value);
    head.append(left,right);
    const track=document.createElement("div");track.className="progress-track";
    const fill=document.createElement("div");fill.id="budgetProgress";
    fill.style.width=Math.min(100,value/Math.max(1,spent)*100)+"%";
    fill.style.background=palette[i%palette.length];
    track.append(fill);row.append(head,track);box.append(row);
  });
}

function renderAnalytics() {
  const income=sum("income",month()),expense=sum("expense",month());
  drawBars("flowChart",["Income","Expenses"],[
    {values:[income,0],color:"#7969e8"},
    {values:[0,expense],color:"#38bca7"}
  ]);
  drawDonut();

  const labels=[],values=[];
  for(let i=5;i>=0;i--){
    const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);
    const key=d.toISOString().slice(0,7);
    labels.push(d.toLocaleDateString(undefined,{month:"short"}));
    values.push(sum("expense",key));
  }
  drawBars("trendChart",labels,[{values,color:"#38bca7"}]);

  const expenses=transactions().filter(t=>t.type==="expense"&&t.date.startsWith(month()));
  const largest=[...expenses].sort((a,b)=>b.amount-a.amount)[0];
  $("#averageExpense").textContent=money(expense/Math.max(1,new Date().getDate()));
  $("#largestExpense").textContent=largest?`${money(largest.amount)} · ${largest.title}`:money(0);
}

function render() {
  applyTheme();
  $("#welcomeName").textContent=data.name||"there";
  $("#sideName").textContent=data.name||"My Account";
  $("#avatar").textContent=(data.name||"N").charAt(0).toUpperCase();
  $("#nameInput").value=data.name||"";
  $("#currency").value=data.currency||"INR";
  $("#accent").value=data.accent||"violet";
  renderSummary();
  renderTransactions();
  renderBudget();
  renderAnalytics();
}

function openModal(transaction=null) {
  $("#transactionForm").reset();
  $("#editId").value=transaction?.id||"";
  $("#modalTitle").textContent=transaction?"Edit transaction":"Add transaction";
  transactionType=transaction?.type||"expense";
  document.querySelectorAll(".type-switch button").forEach(button=>
    button.classList.toggle("selected",button.dataset.type===transactionType)
  );
  fillCategories($("#txCategory"),transaction?.category||
    (transactionType==="income"?"Salary":"Food & Dining"));
  $("#txTitle").value=transaction?.title||"";
  $("#txAmount").value=transaction?.amount??"";
  $("#txDate").value=transaction?.date||today();
  $("#txPayment").value=transaction?.payment||"UPI";
  $("#txNotes").value=transaction?.notes||"";
  $("#txRecurring").checked=!!transaction?.recurring;
  $("#modal").hidden=false;
  $("#txTitle").focus();
}
function closeModal(){$("#modal").hidden=true;}

document.querySelectorAll(".type-switch button").forEach(button=>{
  button.addEventListener("click",()=>{
    transactionType=button.dataset.type;
    document.querySelectorAll(".type-switch button").forEach(b=>
      b.classList.toggle("selected",b===button)
    );
    fillCategories($("#txCategory"),transactionType==="income"?"Salary":"Food & Dining");
  });
});

$("#addBtn").addEventListener("click",()=>openModal());
$("#addBtn2").addEventListener("click",()=>openModal());
$("#closeModal").addEventListener("click",closeModal);
$("#cancelModal").addEventListener("click",closeModal);
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});

$("#transactionForm").addEventListener("submit",e=>{
  e.preventDefault();
  const title=$("#txTitle").value.trim();
  const amount=Number($("#txAmount").value);
  const date=$("#txDate").value;
  if(!title||!Number.isFinite(amount)||amount<=0||!date){
    notify("Please enter a title, valid amount and date.");return;
  }
  const id=$("#editId").value;
  const tx={
    id:id||crypto.randomUUID(),
    title,amount,type:transactionType,category:$("#txCategory").value,
    date,payment:$("#txPayment").value,notes:$("#txNotes").value.trim(),
    recurring:$("#txRecurring").checked
  };
  if(id)data.transactions=transactions().map(t=>t.id===id?tx:t);
  else data.transactions.push(tx);
  save();closeModal();render();
  notify(id?"Transaction updated.":"Transaction added.");
});

document.addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit]");
  const del=e.target.closest("[data-delete]");
  if(edit){
    const tx=transactions().find(t=>t.id===edit.dataset.edit);
    if(tx)openModal(tx);
  }
  if(del&&confirm("Delete this transaction?")){
    data.transactions=transactions().filter(t=>t.id!==del.dataset.delete);
    save();render();notify("Transaction deleted.");
  }
});

$("#saveBudget").addEventListener("click",()=>{
  const amount=Number($("#budgetInput").value);
  if(!Number.isFinite(amount)||amount<0){notify("Enter a valid budget.");return;}
  data.budget=amount;save();render();notify("Budget updated.");
});
$("#saveGoal").addEventListener("click",()=>{
  const name=$("#goalName").value.trim();
  const target=Number($("#goalTarget").value);
  const saved=Number($("#goalSaved").value);
  if(!name||!Number.isFinite(target)||target<=0||!Number.isFinite(saved)||saved<0){
    notify("Enter a goal name and valid amounts.");return;
  }
  data.goal={name,target,saved};save();renderBudget();notify("Savings goal saved.");
});
$("#saveName").addEventListener("click",()=>{
  data.name=$("#nameInput").value.trim()||"there";
  save();render();notify("Profile updated.");
});
$("#currency").addEventListener("change",e=>{
  data.currency=e.target.value;save();render();notify("Currency updated.");
});
$("#accent").addEventListener("change",e=>{
  data.accent=e.target.value;save();render();
});
function toggleTheme(){
  data.theme=data.theme==="dark"?"light":"dark";
  save();render();
}
$("#themeBtn").addEventListener("click",toggleTheme);
$("#toggleTheme").addEventListener("click",toggleTheme);

$("#csvBtn").addEventListener("click",()=>{
  const fields=["title","type","amount","category","date","payment","notes","recurring"];
  const rows=[fields.join(","),...transactions().map(t=>
    fields.map(f=>'"'+String(t[f]??"").replace(/"/g,'""')+'"').join(",")
  )];
  download(new Blob(["\ufeff"+rows.join("\r\n")],{type:"text/csv;charset=utf-8"}),
    "spendsmart-transactions.csv");
  notify("CSV exported.");
});
function download(blob,filename){
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;link.download=filename;link.click();
  URL.revokeObjectURL(url);
}
$("#backup").addEventListener("click",()=>{
  download(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),
    "spendsmart-backup.json");
});
$("#restore").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    const restored=JSON.parse(await file.text());
    if(!restored||!Array.isArray(restored.transactions)||
       !Number.isFinite(Number(restored.budget)))throw new Error("Invalid");
    data={...demoData(),...restored};save();render();notify("Backup restored.");
  }catch{notify("Invalid backup file.");}
  e.target.value="";
});
$("#demo").addEventListener("click",()=>{
  if(!confirm("Replace your data with the demo data?"))return;
  data=demoData();save();render();notify("Demo data restored.");
});
$("#clear").addEventListener("click",()=>{
  if(!confirm("Delete all your transactions and financial data?"))return;
  data={...demoData(),transactions:[],budget:0,goal:{name:"",target:0,saved:0}};
  save();render();notify("All data cleared.");
});

function updateClock(){
  const now=new Date();
  $("#clock").textContent=now.toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit"});
  $("#today").textContent=now.toLocaleDateString(undefined,{
    weekday:"long",day:"numeric",month:"long",year:"numeric"
  }).toUpperCase();
}
window.addEventListener("resize",renderAnalytics);
render();
updateClock();
setInterval(updateClock,30000);
