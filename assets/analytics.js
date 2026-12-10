/* AlertPRO public-site analytics. No Google requests until analytics is accepted. */
(() => {
  'use strict';
  const id = 'G-R57GSQ7X7H';
  const preferenceKey = 'alertpro.analytics.choice.v1';
  const disableKey = `ga-disable-${id}`;
  const liveHost = /^(www\.)?alertpro\.ca$/i.test(location.hostname);
  const denied = {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  const granted = {...denied,analytics_storage:'granted'};
  let enabled = false;
  let choice = null;
  try { choice = localStorage.getItem(preferenceKey); } catch (_) {}
  const save = value => { choice = value; try { localStorage.setItem(preferenceKey,value); } catch (_) {} };
  const page = location.origin + location.pathname;
  let referrer = '';
  try { const ref = new URL(document.referrer); referrer = ref.origin; } catch (_) {}
  const start = () => {
    if (enabled || !liveHost || navigator.globalPrivacyControl === true) return;
    enabled = true;
    window[disableKey] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('consent','default',denied);
    window.gtag('consent','update',granted);
    window.gtag('js',new Date());
    window.gtag('config',id,{send_page_view:false,page_location:page,page_referrer:referrer,allow_google_signals:false,allow_ad_personalization_signals:false,ads_data_redaction:true});
    window.gtag('event','page_view',{page_location:page,page_referrer:referrer});
    const script = document.createElement('script');
    script.async = true; script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(script);
  };
  window.AlertPROAnalytics = {
    event(name, params = {}) {
      if (!enabled || choice !== 'accepted' || navigator.globalPrivacyControl === true) return;
      try { window.gtag('event',name,{...params,page_location:page,page_referrer:referrer,transport_type:'beacon'}); } catch (_) { /* Analytics must never interrupt the customer journey. */ }
    }
  };
  const planNames = {'Essentials':'essentials','Home Guard':'home_guard','Total Protection':'total_protection','Existing system assessment':'existing_system','Commercial assessment':'commercial','Not sure yet':'not_sure'};
  const intentNames = {'Send me a quote':'quote','I\'m ready to order':'order','I have a question':'question'};
  window.AlertPROAnalytics.lead = (plan, intent, source = 'contact') => {
    window.AlertPROAnalytics.event('generate_lead',{package_type:planNames[plan] || 'not_specified',inquiry_type:intentNames[intent] || 'quote',lead_source:source});
  };
  const stop = () => {
    window[disableKey] = true;
    if (enabled) {
      enabled = false;
      window.gtag('consent','update',denied);
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.split('=')[0].trim();
        if (/^_ga(?:_|$)/.test(name)) {
          document.cookie = `${name}=; Max-Age=0; path=/`;
          document.cookie = `${name}=; Max-Age=0; path=/; domain=.alertpro.ca`;
        }
      }
      location.reload();
    }
  };
  if (choice === 'accepted') start();
  const init = () => {
    if (!liveHost) return;
    const css = document.createElement('style');
    css.textContent = '.ap-privacy{position:fixed;z-index:9999;bottom:12px;left:12px;right:12px;max-width:740px;margin:auto;padding:14px 17px;background:#fff;color:#173247;border:1px solid #dbe3e5;border-radius:6px;box-shadow:0 4px 24px #17324733;font:14px/1.4 Arial,sans-serif;display:flex;gap:14px;align-items:center;flex-wrap:wrap}.ap-privacy[hidden]{display:none}.ap-privacy p{flex:1 1 280px;margin:0}.ap-privacy a{text-decoration:underline}.ap-privacy button,.ap-privacy-link{font:inherit;cursor:pointer;border:1px solid #176780;background:#fff;color:#176780;padding:8px 12px;border-radius:4px}.ap-privacy button:first-of-type{background:#176780;color:#fff}.ap-privacy-link{margin:9px 0;font-size:12px}.ap-privacy-actions{display:flex;gap:8px;flex-wrap:wrap}';
    document.head.appendChild(css);
    const banner = document.createElement('div'); banner.className = 'ap-privacy'; banner.setAttribute('role','region'); banner.setAttribute('aria-label','Cookie preferences');
    css.textContent += '.ap-privacy{padding:10px 13px;gap:8px}.ap-privacy-actions{gap:8px}.ap-privacy button{min-height:40px}.ap-privacy button:first-of-type{background:#fff;color:#176780}@media(max-width:740px){.ap-privacy{bottom:8px;left:8px;right:8px;font-size:13px}.mobile-cta~.ap-privacy{bottom:72px}.ap-privacy-actions{width:100%}.ap-privacy-actions button{flex:1}}';
    banner.innerHTML = '<p>We use optional cookies to measure site usage (Google Analytics). <a href="privacy.html">Privacy policy</a></p><div class="ap-privacy-actions"><button type="button">Accept cookies</button><button type="button">Decline optional cookies</button></div>';
    const [accept, decline] = banner.querySelectorAll('button');
    accept.addEventListener('click',()=>{save('accepted');start();banner.hidden=true;});
    decline.addEventListener('click',()=>{save('declined');banner.hidden=true;stop();});
    banner.hidden = choice === 'accepted' || choice === 'declined' || navigator.globalPrivacyControl === true;
    document.body.appendChild(banner);
    const settings = document.createElement('button');settings.type='button';settings.className='ap-privacy-link';settings.textContent='Analytics preferences';
    settings.addEventListener('click',()=>{banner.hidden=false;accept.focus();});
    const footer=document.querySelector('footer'); if(footer) footer.appendChild(settings); else document.body.appendChild(settings);
    document.addEventListener('click',event=>{
      const link=event.target.closest('a[href]'); if(!link) return;
      if(link.getAttribute('href').startsWith('tel:')) window.AlertPROAnalytics.event('phone_click',{link_location:link.closest('.mobile-cta')?'mobile_bar':link.closest('header')?'header':link.closest('footer')?'footer':'page_content'});
      else if(link.getAttribute('href').startsWith('mailto:')) window.AlertPROAnalytics.event('email_click');
      else {
        try {
          const url = new URL(link.href); const plan = planNames[url.searchParams.get('plan')];
          if(url.origin===location.origin && url.pathname.endsWith('/contact.html') && plan) window.AlertPROAnalytics.event('select_package',{package_type:plan});
        } catch (_) {}
      }
    });
    const select=document.querySelector('#plan');if(select) select.addEventListener('change',()=>{const plan=planNames[select.value];if(plan)window.AlertPROAnalytics.event('select_package',{package_type:plan});});
    const picker=document.querySelector('#system-picker');if(picker)picker.addEventListener('submit',()=>{const plan=planNames[new FormData(picker).get('plan') || new FormData(picker).get('needs')];if(plan)window.AlertPROAnalytics.event('select_package',{package_type:plan});});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
