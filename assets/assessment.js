(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const key = 'alertpro-assessment-offer';
  // The code is a portable reference for the representative, not a payment token.
  // A check character catches typos. No personal data or answers are encoded.
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const check = value => alphabet[[...value].reduce((sum, c) => (sum * 17 + alphabet.indexOf(c)) % 32, 0)];
  const normalize = value => {
    const code = String(value || '').toUpperCase().replace(/[-\s]/g, '');
    const body = code.slice(3, 10);
    if (!/^APH[2-9A-HJ-NP-Z]{8}$/.test(code) || code[10] !== check(body)) return '';
    return 'APH-' + code.slice(3, 7) + '-' + code.slice(7);
  };
  function savedOffer() {
    try { return normalize(localStorage.getItem(key)); } catch { return ''; }
  }
  function makeOffer() {
    const body = Array.from(crypto.getRandomValues(new Uint8Array(7)), n => alphabet[n % 32]).join('');
    const code = normalize('APH' + body + check(body));
    try { localStorage.setItem(key, code); } catch { /* Copy, download and direct links still work. */ }
    return code;
  }

  const survey = el('assessment-form');
  if (survey) {
    const questions = [...survey.querySelectorAll('fieldset')];
    const feedback = el('assessment-feedback');
    const back = survey.querySelector('.back');
    const next = survey.querySelector('[type="submit"]');
    const bar = document.querySelector('#questions progress');
    let index = 0, started = false, code = '';
    const track = name => window.AlertPROAnalytics?.event(name);
    function showStep(n, focus = true) {
      index = n;
      questions.forEach((item, i) => { item.hidden = item.disabled = i !== n; });
      bar.value = n + 1;
      el('step').textContent = 'Question ' + (n + 1) + ' of ' + questions.length;
      back.hidden = n === 0;
      next.textContent = n === questions.length - 1 ? 'See my plan and code' : 'Next';
      if (focus) {
        questions[n].querySelector('legend').focus({preventScroll:true});
        el('questions').scrollIntoView({block:'nearest',behavior:'instant'});
      }
    }
    function showResult() {
      const answer = name => survey.querySelector('input[name="' + name + '"]:checked').value;
      const feature = answer('features');
      const plan = {
        video: ['Home Guard',50,'It also includes one HD indoor or outdoor camera.'],
        smart: ['Total Protection',60,'It also includes an HD camera and one supported smart home device.']
      }[feature] || ['Essentials',40,'You can add a camera or smart device later.'];
      const [name, price, detail] = plan;
      el('suggestion').textContent = name;
      el('plan-notes').open = !window.matchMedia('(max-width:740px)').matches;
      el('monthly').textContent = 'From $' + price + '/month for 5 years or $' + (price + 5) + '/month for 3 years, before HST.';
      el('included').textContent = 'Your plan includes 24/7 monitoring, a Qolsys IQ Panel 4, app control, two door/window sensors and one motion sensor. ' + detail;
      const tips = [
        {
          new: 'Ask your installer to walk you through arming the system and using the app.',
          move: 'AlertPRO installs a new system. Ask what to do with the old equipment before your appointment.',
          switch: 'Check your current contract end date and arrange installation before cancelling your existing monitoring.'
        }[answer('start')],
        {
          two: 'The two included contacts cover the openings you selected.',
          more: 'Ask for a price on extra contacts for each opening beyond the two included in your plan.',
          unknown: 'Walk through the layout with your representative to decide whether the two included contacts are enough.'
        }[answer('contacts')],
        {
          water: 'Ask for a separate quote for water leak or temperature sensors.',
          smoke: 'Ask for a separate quote for monitored smoke or carbon monoxide detectors.',
          both: 'Ask for a separate quote for water, temperature, smoke and carbon monoxide sensors.'
        }[answer('extra')]
      ];
      el('tips').replaceChildren(...tips.filter(Boolean).map(text => {
        const li = document.createElement('li');
        li.textContent = text;
        return li;
      }));
      if (!code) {
        code = savedOffer() || makeOffer();
        track('assessment_complete');
      }
      el('voucher-code').textContent = code;
      const query = new URLSearchParams({plan:name,code});
      el('quote-link').href = 'contact.html?' + query + '#form';
      document.querySelector('header .button').href = el('quote-link').href;
      el('order-link').href = 'contact.html?' + query + '&intent=install#form';
      const receipt = [
        'AlertPRO | Home security assessment', '', 'Offer code: ' + code,
        'Standard installation and activation: $0 (full $199 waiver).',
        'Valid with any 3- or 5-year home monitoring plan. Monitoring and HST apply.',
        'Optional equipment and non-standard work are quoted separately.', '',
        'Suggested plan: ' + name, 'Enter your code at https://alertpro.ca/contact.html or call 289 277 3306.',
        'https://alertpro.ca/terms.html#assessment'
      ].join('\n');
      el('save-offer').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(receipt);
      el('assessment-intro').hidden = el('questions').hidden = true;
      el('recommendation').hidden = el('waiver').hidden = false;
      if (feedback) feedback.hidden = false;
      el('suggestion').focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
    survey.addEventListener('change', () => {
      if (!started) { started = true; track('assessment_start'); }
    });
    survey.addEventListener('submit', event => {
      event.preventDefault();
      if (index + 1 < questions.length) showStep(index + 1);
      else showResult();
    });
    back.addEventListener('click', () => showStep(index - 1));
    el('revise').addEventListener('click', () => {
      el('assessment-intro').hidden = el('questions').hidden = false;
      el('recommendation').hidden = el('waiver').hidden = true;
      if (feedback) feedback.hidden = true;
      showStep(0);
    });
    el('copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code);
        el('copy').textContent = 'Copied';
      } catch {
        window.getSelection().selectAllChildren(el('voucher-code'));
        el('copy').textContent = 'Select and copy';
      }
    });
    showStep(0, false);
    survey.hidden = false;
  }

  const form = el('form');
  if (!form) return;
  const plan = el('plan'), promo = el('promo-code'), detail = el('offer-detail');
  const helper = el('code-help'), params = new URLSearchParams(location.search);
  if (params.get('intent') === 'install') {
    el('intent').value = "I'm ready to order";
    el('intent').dispatchEvent(new Event('change'));
  }
  let automatic = normalize(promo.value) || (!promo.value && savedOffer()) || '';
  function updateOffer() {
    const business = plan.value === 'Commercial assessment';
    if (automatic) promo.value = business ? '' : automatic;
    const valid = normalize(promo.value);
    const applied = !business && valid;
    const typo = /^APH[-\s]/i.test(promo.value.trim()) && !valid;
    detail.disabled = !applied;
    detail.value = applied ? 'Home assessment ' + valid + ' | Waive full $199 standard installation and activation on any 3- or 5-year home monitoring plan.' : '';
    el('regular-setup').hidden = business || !!applied;
    el('offer-status').textContent = applied ? 'Assessment code ' + valid + ' applied. Standard installation and activation are $0 on any 3- or 5-year home plan. Monthly monitoring, extras and HST still apply.' : '';
    helper.textContent = typo ? 'Please check your assessment code or remove it to continue.' :
      business && valid ? 'This assessment code is only for home plans. Choose a home plan or remove the code.' :
      applied ? 'Your $199 waiver will be included with your request.' : '';
    helper.hidden = !helper.textContent;
    promo.setCustomValidity(typo || (business && valid) ? helper.textContent : '');
  }
  promo.addEventListener('input', () => { automatic = ''; updateOffer(); });
  plan.addEventListener('change', updateOffer);
  function syncOffer() {
    if (detail.disabled && !promo.value && !promo.disabled) {
      automatic = savedOffer();
      updateOffer();
    }
  }
  window.addEventListener('storage', event => { if (event.key === key) syncOffer(); });
  window.addEventListener('pageshow', syncOffer);
  updateOffer();
})();
