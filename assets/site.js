const menu=document.querySelector('#menu'),nav=document.querySelector('#navigation');
if(menu&&nav){menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}))}
const form=document.querySelector('#form');
if(form){
 const city=document.querySelector('#city'),plan=document.querySelector('#plan'),result=document.querySelector('#result'),params=new URLSearchParams(location.search),contactPreference=document.querySelector('#preference'),phone=document.querySelector('#phone'),submit=form.querySelector('button[type=submit]');
 for(const [field,key] of [[city,'city'],[plan,'plan']]){const value=params.get(key);if([...field.options].some(o=>o.value===value))field.value=value}
 const updatePhone=()=>{phone.required=contactPreference.value==='Phone'};contactPreference.addEventListener('change',updatePhone);updatePhone();
 let sending=false;
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(sending||!form.reportValidity())return;sending=true;submit.disabled=true;submit.textContent='Sending…';result.hidden=true;
  try{
   const response=await fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});
   if(!response.ok)throw new Error('Request failed');
   window.AlertPROAnalytics?.lead(plan.value,document.querySelector('#intent').value);
   result.textContent='Thank you. Your request has been received. An MHB representative will contact you to confirm the details.';result.hidden=false;submit.textContent='Request received';form.querySelectorAll('input,select,textarea,button').forEach(field=>field.disabled=true);
  }catch{
   result.textContent='We couldn’t send your request. Please try again or call 289 277 3306.';result.hidden=false;submit.disabled=false;submit.textContent='Send my quote request';sending=false;
  }
 });
}
const picker=document.querySelector('#system-picker');
if(picker)picker.addEventListener('submit',event=>{event.preventDefault();const needs=new FormData(picker).get('needs');location.href=`contact.html?${new URLSearchParams({plan:needs})}`});
const calc=document.querySelector('#cost-form');
if(calc){const currency=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});calc.addEventListener('submit',event=>{event.preventDefault();const plan=Number(document.querySelector('#cost-plan').value),month=Number(document.querySelector('#period').value),other=Number(document.querySelector('#other-monthly').value),upfront=Number(document.querySelector('#other-upfront').value),ap=199+month*plan,comp=upfront+month*other,result=document.querySelector('#cost-result');result.replaceChildren();const title=document.createElement('h3');title.textContent=`${month}-month estimate`;result.append(title);const summary=document.createElement('div');summary.className='cost-summary';for(const [name,value] of [['AlertPRO',ap],['Your other option',comp]]){const row=document.createElement('div'),lbl=document.createElement('span'),amount=document.createElement('strong');lbl.textContent=name;amount.textContent=currency.format(value);row.append(lbl,amount);summary.append(row)}result.append(summary);const link=document.createElement('a');link.className='button primary';link.textContent='Request a personalized quote';link.href='contact.html';result.append(link);result.hidden=false})}
