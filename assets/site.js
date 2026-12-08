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
   result.textContent='Thank you. Your request has been received. A representative from AlertPRO or MHB Security will contact you to confirm the details.';result.hidden=false;submit.textContent='Request received';form.querySelectorAll('input,select,textarea,button').forEach(field=>field.disabled=true);
  }catch{
   result.textContent='We couldn’t send your request. Please try again or call 289 277 3306.';result.hidden=false;submit.disabled=false;submit.textContent='Send my quote request';sending=false;
  }
 });
}
const picker=document.querySelector('#system-picker');
if(picker)picker.addEventListener('submit',event=>{event.preventDefault();const needs=new FormData(picker).get('needs');location.href=`contact.html?${new URLSearchParams({plan:needs})}`});
const calc=document.querySelector('#cost-form');
if(calc){
 const currency=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'}),plans={45:'Essentials',55:'Home Guard',62:'Total Protection'};
 const result=document.querySelector('#cost-result');
 const add=(tag,copy,parent=result)=>{const el=document.createElement(tag);el.textContent=copy;parent.append(el);return el};
 calc.addEventListener('input',()=>{result.hidden=true});
 calc.addEventListener('submit',event=>{
  event.preventDefault();if(!calc.reportValidity())return;
  const plan=Number(document.querySelector('#cost-plan').value),months=Number(document.querySelector('#period').value),other=Number(document.querySelector('#other-monthly').value),upfront=Number(document.querySelector('#other-upfront').value),ap=199+months*plan,comp=upfront+months*other,difference=Math.round((ap-comp)*100)/100;
  result.replaceChildren();add('h3',`${months}-month estimated cost`);
  const summary=document.createElement('div');summary.className='cost-summary';
  for(const [name,value] of [['AlertPRO',ap],['Your other option',comp]]){const row=document.createElement('div');add('span',name,row);add('strong',currency.format(value),row);summary.append(row)}result.append(summary);
  const comparison=difference>0?`AlertPRO is ${currency.format(difference)} more in total — the equivalent of ${currency.format(difference/months)} per month over this period.`:difference<0?`AlertPRO is ${currency.format(-difference)} less in total — the equivalent of ${currency.format(-difference/months)} per month over this period.`:'Both estimates are the same. Compare what each includes.';
  add('p',comparison).style.fontWeight='600';
  add('h3',`What your ${plans[plan]} plan includes`);
  const features=['Qolsys IQ Panel 4 and standard alarm equipment included','24/7 professional monitoring and smartphone control','Professional installation and activation ($199 standard one-time charge)'];
  if(plan>=55)features.push('One HD camera');if(plan===62)features.push('One supported automation device');
  const list=document.createElement('ul');features.forEach(feature=>add('li',feature,list));result.append(list);
  add('p','Compare the equipment, monitoring, installation, promotional rates and agreement terms in both written quotes. A lower price alone does not tell you whether the coverage is equivalent.');
  const link=add('a','Review my quote with AlertPRO');link.className='button primary';link.href=`contact.html?${new URLSearchParams({plan:plans[plan]})}`;result.hidden=false;
 });
}
