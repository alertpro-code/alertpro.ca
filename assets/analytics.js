/* AlertPRO public-site analytics. GA4 loads on page load (owner decision, Dec 2026: no cookie-consent gate). */
(() => {
  'use strict';
  const id = 'G-R57GSQ7X7H';
  const liveHost = /^(www\.)?alertpro\.ca$/i.test(location.hostname);
  const consent = {analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  let enabled = false;
  const page = location.origin + location.pathname;
  let referrer = '';
  try { const ref = new URL(document.referrer); referrer = ref.origin; } catch (_) {}
  const start = () => {
    if (enabled || !liveHost) return;
    if (document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${id}"]`)) { enabled = true; return; }
    enabled = true;
    window[`ga-disable-${id}`] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    window.gtag('consent','default',consent);
    window.gtag('js',new Date());
    window.gtag('config',id,{send_page_view:false,page_location:page,page_referrer:referrer,allow_google_signals:false,allow_ad_personalization_signals:false,ads_data_redaction:true});
    window.gtag('event','page_view',{page_location:page,page_referrer:referrer});
    const script = document.createElement('script');
    script.async = true; script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(script);
  };
  const getSource = () => {
    const host = referrer && referrer !== location.origin ? new URL(referrer).hostname : '';
    const medium = new URLSearchParams(location.search).get('utm_medium') || '';
    const aiSource = /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai)$/i.test(host);
    const channel = /^(cpc|ppc|paidsearch|paid_search)$/i.test(medium) ? 'paid_search'
      : aiSource ? 'ai_referral'
      : /^(organic|maps|referral|email|social)$/i.test(medium) ? medium.toLowerCase()
      : /(^|[.])(google|bing|yahoo)[.]/i.test(host) ? 'organic_search'
      : host ? 'referral' : 'direct_or_unknown';
    const source = {channel, detail: [channel, location.pathname, host].filter(Boolean).join(' | ')};
    try {
      const key = 'alertpro-lead-source';
      const previous = JSON.parse(sessionStorage.getItem(key));
      if (previous && !host && !medium) return previous;
      sessionStorage.setItem(key, JSON.stringify(source));
    } catch (_) { /* Use current-page attribution if storage is unavailable. */ }
    return source;
  };
  window.AlertPROAnalytics = {
    source: getSource(),
    event(name, params = {}) {
      if (!enabled) return;
      try { window.gtag('event',name,{...params,page_location:page,page_referrer:referrer,transport_type:'beacon'}); } catch (_) { /* Analytics must never interrupt the customer journey. */ }
    }
  };
  const planNames = {'Essentials':'essentials','Home Guard':'home_guard','Total Protection':'total_protection','Switching from another alarm company':'switching','Commercial assessment':'commercial','Not sure yet':'not_sure'};
  const intentNames = {'Send me a quote':'quote','I\'m ready to order':'order','I have a question':'question'};
  window.AlertPROAnalytics.lead = (plan, intent, source = 'contact') => {
    window.AlertPROAnalytics.event('generate_lead',{package_type:planNames[plan] || 'not_specified',inquiry_type:intentNames[intent] || 'quote',lead_source:source});
  };
  start();
  const init = () => {
    document.addEventListener('click',event=>{
      const link=event.target.closest('a[href]'); if(!link) return;
      if(link.getAttribute('href').startsWith('tel:')) window.AlertPROAnalytics.event('phone_click',{lead_source:window.AlertPROAnalytics.source.channel,link_location:link.closest('.mobile-cta')?'mobile_bar':link.closest('header')?'header':link.closest('footer')?'footer':'page_content'});
      else if(link.getAttribute('href').startsWith('mailto:')) window.AlertPROAnalytics.event('email_click');
      else {
        try {
          const url = new URL(link.href);
          if (url.hostname === 'g.page' && url.pathname.endsWith('/review')) window.AlertPROAnalytics.event('review_link_click');
          const plan = planNames[url.searchParams.get('plan')];
          if(url.origin===location.origin && url.pathname.endsWith('/contact.html') && plan) window.AlertPROAnalytics.event('select_package',{package_type:plan});
        } catch (_) {}
      }
    });
    const select=document.querySelector('#plan');if(select) select.addEventListener('change',()=>{const plan=planNames[select.value];if(plan)window.AlertPROAnalytics.event('select_package',{package_type:plan});});
    const picker=document.querySelector('#system-picker');if(picker)picker.addEventListener('submit',()=>{const plan=planNames[new FormData(picker).get('plan') || new FormData(picker).get('needs')];if(plan)window.AlertPROAnalytics.event('select_package',{package_type:plan});});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
