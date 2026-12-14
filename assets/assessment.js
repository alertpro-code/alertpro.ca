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

  // A single, phone-sized PDF with selectable text and real links. Keep all
  // assessment data in the browser. Only the code and suggested plan go in it.
  function waiverPDF(code, plan) {
    const pageHeight = 672;
    const ink = '0.094 0.184 0.286', accent = '0.071 0.404 0.486';
    const white = '1 1 1', aqua = '0.612 0.890 0.882', muted = '0.275 0.365 0.427';
    const planWidths = new Map([['Essentials',84], ['Home Guard',102], ['Total Protection',129]]);
    if (!planWidths.has(plan) || normalize(code) !== code || !code) throw new Error('Invalid waiver');
    const commands = [];
    const literal = s => '(' + s.replace(/[()\\]/g, '\\$&') + ')';
    function text(s, x, y, size, color = ink, font = 'Regular') {
      commands.push('BT /' + font + ' ' + size + ' Tf ' + color + ' rg ' +
        x + ' ' + (pageHeight - y) + ' Td ' + literal(s) + ' Tj ET');
    }
    function rect(x, y, width, height, color) {
      commands.push(color + ' rg ' + x + ' ' + (pageHeight - y - height) +
        ' ' + width + ' ' + height + ' re f');
    }

    // Reuse the site's logo. A text wordmark also works with images blocked.
    let jpeg = null;
    try {
      const image = document.querySelector('header .brand img');
      if (image?.naturalWidth) {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 125;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 600, 125);
        ctx.drawImage(image, 0, 0, 600, 125);
        const url = canvas.toDataURL('image/jpeg', 0.96);
        if (url.startsWith('data:image/jpeg;base64,')) {
          jpeg = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0));
        }
      }
    } catch { /* The waiver still works without a canvas. */ }
    if (jpeg) commands.push('q 136 0 0 28.33 24 625 cm /Logo Do Q');
    else text('AlertPRO', 24, 42, 26, ink, 'Bold');
    text('alertpro.ca', 304, 38, 14, accent, 'Bold');
    rect(0, 66, 400, 179, ink);
    text('HOME SECURITY  /  FEE WAIVER', 24, 98, 11, aqua, 'Bold');
    text('Save $199', 22, 159, 51, white, 'Bold');
    text('Standard installation and activation', 24, 195, 18, white, 'Bold');
    text('are included at no charge.', 24, 218, 18, white, 'Bold');
    // Outline shield and check mark.
    commands.push('q ' + aqua + ' RG 2.1 w 307 566 m 321 568 331 573 338 578 c ' +
      '345 573 356 568 369 566 c 369 547 l 369 522 355 508 338 499 c ' +
      '321 508 307 522 307 547 c h S 2.6 w 324 545 m 334 535 l 354 557 l S Q');
    rect(0, 245, 400, 90, '0.910 0.957 0.957');
    text('YOUR OFFER CODE', 24, 273, 11, accent, 'Bold');
    text(code, 23, 311, 29, ink, 'Bold');
    text('Suggested plan', 24, 373, 15, muted);
    text(plan, 376 - planWidths.get(plan), 373, 17, ink, 'Bold');
    rect(24, 390, 352, 1, '0.812 0.871 0.875');
    text('Choose any 3- or 5-year home monitoring plan.', 24, 418, 16);
    text('You can pick a different plan when you book.', 24, 440, 16);
    rect(24, 465, 352, 51, accent);
    text('Get a quote with my code', 97, 497, 17, white, 'Bold');
    text('Or call 289 277 3306 and mention your code.', 50, 545, 15, accent);
    rect(24, 570, 352, 1, '0.812 0.871 0.875');
    text('Monthly monitoring and applicable HST still apply.', 24, 596, 13.5, muted);
    text('Optional equipment and non-standard', 24, 615, 13.5, muted);
    text('work are quoted separately.', 24, 634, 13.5, muted);
    text('Offer terms', 303, 634, 13.5, accent, 'Bold');

    // PDF object offsets are byte positions. Blob.size counts both PDF syntax
    // and the original binary image data without converting the image to text.
    const parts = ['%PDF-1.4\n'], offsets = ['0000000000 65535 f '];
    function object(...body) {
      const id = offsets.length;
      offsets.push(String(new Blob(parts).size).padStart(10, '0') + ' 00000 n ');
      parts.push(id + ' 0 obj\n', ...body, '\nendobj\n');
      return id + ' 0 R';
    }
    function stream(data, attributes = '') {
      return object('<< ' + attributes + ' /Length ' + new Blob([data]).size +
        ' >>\nstream\n', data, '\nendstream');
    }
    function link(rectangle, uri) {
      return object('<< /Type /Annot /Subtype /Link /Rect [' + rectangle +
        '] /Border [0 0 0] /A << /S /URI /URI ' + literal(uri) + ' >> >>');
    }
    const regular = object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const bold = object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    const logo = jpeg ? '/XObject << /Logo ' + stream(jpeg,
      '/Type /XObject /Subtype /Image /Width 600 /Height 125 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode') + ' >>' : '';
    const content = stream(commands.join('\n'));
    const query = new URLSearchParams({plan, code});
    const annotations = [
      link('260 624 380 658', 'https://alertpro.ca/'),
      link('24 156 376 207', 'https://alertpro.ca/contact.html?' + query + '#form'),
      link('35 117 365 147', 'tel:+12892773306'),
      link('286 28 378 60', 'https://alertpro.ca/terms.html#assessment')
    ];
    const parent = (offsets.length + 1) + ' 0 R';
    const page = object('<< /Type /Page /Parent ' + parent + ' /MediaBox [0 0 400 672] ' +
      '/Resources << /Font << /Regular ' + regular + ' /Bold ' + bold + ' >> ' + logo +
      ' >> /Contents ' + content + ' /Annots [' + annotations.join(' ') + '] >>');
    const pages = object('<< /Type /Pages /Count 1 /Kids [' + page + '] >>');
    const root = object('<< /Type /Catalog /Pages ' + pages + ' /Lang (en-CA) >>');
    const info = object('<< /Title (Your $199 installation and activation waiver) /Author (AlertPRO) >>');
    const xref = new Blob(parts).size;
    parts.push('xref\n0 ' + offsets.length + '\n' + offsets.join('\n') + '\ntrailer\n<< /Size ' +
      offsets.length + ' /Root ' + root + ' /Info ' + info + ' >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, {type:'application/pdf'});
  }

  const survey = el('assessment-form');
  if (survey) {
    const download = el('save-offer');
    let fileURL;
    function prepareDownload(code, plan) {
      if (fileURL) URL.revokeObjectURL(fileURL);
      download.removeAttribute('href');
      download.download = 'AlertPRO-Installation-Waiver.pdf';
      try {
        fileURL = URL.createObjectURL(waiverPDF(code, plan));
        download.href = fileURL;
        download.textContent = 'Download my waiver (PDF)';
      } catch {
        download.textContent = 'PDF unavailable. Please copy your code above.';
      }
    }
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
          move: 'Your plan includes a new system. Ask what to do with the old equipment before your appointment.',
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
      prepareDownload(code, name);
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
