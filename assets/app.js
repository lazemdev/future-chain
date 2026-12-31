/* Future Chain — trial site behaviour. Plain JS, no framework, no network calls. */
(function () {
  'use strict';

  var NAMES = { sim: 'شريحة SIM', subscription: 'اشتراك', recharge: 'شحن رصيد' };
  var TERMS = { month: 'شهر', '3months': '٣ أشهر', year: 'سنة' };
  var fmt = function (n) { return n + ' ريال'; };
  var WA_PHONE = '966511090991';
  var waUrl = function (lines) { return 'https://wa.me/' + WA_PHONE + '?text=' + encodeURIComponent(lines.join('\n')); };

  /* ---------- order page ---------- */
  var form = document.getElementById('orderForm');
  if (form) {
    var amountPanel = document.getElementById('amountPanel');
    var termPanel = document.getElementById('termPanel');
    var addonPanel = document.getElementById('addonPanel');
    var addonTermField = document.getElementById('addonTermField');
    var addonBox = document.getElementById('addonBox');
    var addonTerm = document.getElementById('addonTerm');
    var out = {
      service: document.getElementById('sumService'),
      recharge: document.getElementById('sumRecharge'),
      addon: document.getElementById('sumAddon'),
      total: document.getElementById('sumTotal'),
      note: document.getElementById('sumNote')
    };
    var continueBtn = document.getElementById('continueBtn');

    function val(name) {
      var el = form.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : '';
    }

    function render() {
      var type = val('type') || 'sim';
      var carrier = val('carrier') || 'STC';
      var isRecharge = type === 'recharge';
      var isSub = type === 'subscription';
      var amount = isRecharge ? parseInt(val('amount') || '20', 10) : 0;
      var addon = type === 'sim' && addonBox.checked;

      amountPanel.hidden = !isRecharge;
      termPanel.hidden = !isSub;
      addonPanel.hidden = type !== 'sim';
      addonTermField.hidden = !addon;

      out.service.textContent = NAMES[type] + ' — ' + carrier;
      out.recharge.textContent = isRecharge ? fmt(amount) : '—';
      if (isSub) {
        out.addon.textContent = 'عند التواصل · ' + TERMS[val('term') || 'month'];
      } else if (addon) {
        out.addon.textContent = 'عند التواصل · ' + TERMS[addonTerm.value];
      } else {
        out.addon.textContent = '—';
      }

      if (isRecharge) {
        out.total.textContent = fmt(amount);
        out.note.textContent = 'الإجمالي هنا هو قيمة الرصيد نفسه. مفيش أي زيادة على الشحن.';
      } else {
        out.total.textContent = 'عند التواصل';
        out.note.textContent = 'سعر ' + NAMES[type] + (addon ? ' + الاشتراك' : '') + ' بيتحدد معاك على واتساب قبل الدفع.';
      }

      var q = 'checkout.html?type=' + encodeURIComponent(type) +
              '&carrier=' + encodeURIComponent(carrier) +
              (isRecharge ? '&amount=' + amount : '') +
              (isSub ? '&term=' + encodeURIComponent(val('term') || 'month') : '') +
              (addon ? '&addon=1&term=' + encodeURIComponent(addonTerm.value) : '');
      continueBtn.setAttribute('href', q);

      var waBtn = document.getElementById('waOrderBtn');
      if (waBtn) {
        var lines = ['مرحبًا Future Chain، عايز أطلب:', '• الخدمة: ' + NAMES[type] + ' — ' + carrier];
        if (isRecharge) { lines.push('• قيمة الشحن: ' + fmt(amount)); }
        if (isSub) { lines.push('• مدة الاشتراك: ' + TERMS[val('term') || 'month']); }
        if (addon) { lines.push('• اشتراك إضافي: ' + TERMS[addonTerm.value]); }
        lines.push('• الإجمالي: ' + (isRecharge ? fmt(amount) : 'عند التواصل'));
        lines.push('• ملاحظة: طلب من موقع Future Chain.');
        waBtn.setAttribute('href', waUrl(lines));
      }
    }

    form.addEventListener('change', render);
    form.addEventListener('input', render);
    render();
  }

  /* ---------- checkout page ---------- */
  var checkout = document.getElementById('checkoutForm');
  if (checkout) {
    var params = new URLSearchParams(location.search);
    var type = params.get('type') || 'sim';
    var carrier = params.get('carrier') || 'STC';
    var amount = params.get('amount');
    var addon = params.get('addon') === '1';
    var termKey = params.get('term') || 'month';
    var isRecharge = type === 'recharge';
    var isSub = type === 'subscription';

    var set = function (id, text) { var el = document.getElementById(id); if (el) el.textContent = text; };
    set('ckService', NAMES[type]);
    set('ckCarrier', carrier);
    set('ckRecharge', isRecharge ? fmt(parseInt(amount || '20', 10)) : '—');
    set('ckAddon', (isSub || addon) ? ('نعم · ' + TERMS[termKey]) : 'لا');
    var totalText = isRecharge ? fmt(parseInt(amount || '20', 10)) : 'عند التواصل';
    set('ckTotal', totalText);
    set('ckTotalCopy', totalText);
    set('ckNote', isRecharge
      ? 'الإجمالي هو قيمة الرصيد نفسه.'
      : 'سعر ' + NAMES[type] + (addon ? ' والاشتراك' : '') + ' بيتحدد معاك على واتساب قبل أي دفع.');

    var cardPanel = document.getElementById('cardPanel');
    var stcPanel = document.getElementById('stcPanel');
    var bankPanel = document.getElementById('bankPanel');
    var methodInputs = checkout.querySelectorAll('input[name="method"]');

    function method() {
      var el = checkout.querySelector('input[name="method"]:checked');
      return el ? el.value : 'card';
    }
    function renderMethod() {
      var m = method();
      cardPanel.hidden = m !== 'card';
      stcPanel.hidden = m !== 'stcpay';
      bankPanel.hidden = m !== 'bank';
    }
    Array.prototype.forEach.call(methodInputs, function (i) { i.addEventListener('change', renderMethod); });
    renderMethod();

    var cardNumber = document.getElementById('cardNumber');
    if (cardNumber) {
      cardNumber.addEventListener('input', function () {
        var digits = cardNumber.value.replace(/\D/g, '').slice(0, 16);
        cardNumber.value = digits.replace(/(.{4})/g, '$1 ').trim();
      });
    }
    var expiry = document.getElementById('cardExpiry');
    if (expiry) {
      expiry.addEventListener('input', function () {
        var d = expiry.value.replace(/\D/g, '').slice(0, 4);
        expiry.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
      });
    }
    var cvv = document.getElementById('cardCvv');
    if (cvv) {
      cvv.addEventListener('input', function () {
        cvv.value = cvv.value.replace(/\D/g, '').slice(0, 4);
      });
    }

    var errorBox = document.getElementById('ckError');
    function fail(msg) { errorBox.textContent = msg; errorBox.hidden = false; }

    checkout.addEventListener('submit', function (e) {
      e.preventDefault();
      errorBox.hidden = true;

      var name = (document.getElementById('ckName').value || '').trim();
      var phone = (document.getElementById('ckPhone').value || '').trim();
      if (name.length < 2) { return fail('اكتب الاسم الأول على الأقل.'); }
      if (!/^0\d{9}$/.test(phone.replace(/\s/g, ''))) { return fail('اكتب رقم جوال سعودي صحيح يبدأ بـ 05 (١٠ أرقام).'); }

      var brand = '';
      if (method() === 'card') {
        var num = (cardNumber.value || '').replace(/\s/g, '');
        var TEST = { '4242424242424242': 'Visa', '5555555555554444': 'Mastercard' };
        if (!TEST[num]) {
          return fail('الوضع تجريبي: استخدم واحد من أرقام التجربة المكتوبة تحت (4242 4242 4242 4242 أو 5555 5555 5555 4444). أي رقم كارت حقيقي مش مقبول ومش بيتحفظ.');
        }
        brand = TEST[num];
        var m = (expiry.value || '').match(/^(\d{2})\/(\d{2})$/);
        if (!m) { return fail('تاريخ الانتهاء بالشكل MM/YY — مثال 12/29.'); }
        var mm = parseInt(m[1], 10), yy = parseInt(m[2], 10);
        if (mm < 1 || mm > 12) { return fail('الشهر لازم يكون من 01 إلى 12.'); }
        if (new Date(2000 + yy, mm, 1) <= new Date()) { return fail('تاريخ البطاقة لازم يكون في المستقبل.'); }
        if (!/^\d{3}$/.test(cvv.value || '')) { return fail('CVC لازم ٣ أرقام بالظبط.'); }
      }

      /* Trial only: nothing is sent, nothing is stored. Clear the card fields right away. */
      ['cardNumber', 'cardExpiry', 'cardCvv', 'cardName'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = '';
      });

      checkout.hidden = true;
      var done = document.getElementById('ckDone');
      done.hidden = false;
      document.getElementById('doneName').textContent = name;
      document.getElementById('doneMethod').textContent =
        method() === 'card' ? ('بطاقة تجريبية — ' + brand) : method() === 'stcpay' ? 'STC Pay' : 'تحويل بنكي';
      var orderNo = 'FC-' + Date.now().toString(36).toUpperCase().slice(-6);
      document.getElementById('doneOrder').textContent = orderNo;

      var waBtn = document.getElementById('waSendBtn');
      if (waBtn) {
        var methodLabel = method() === 'card' ? ('بطاقة تجريبية — ' + brand) : method() === 'stcpay' ? 'STC Pay' : 'تحويل بنكي';
        var lines = ['مرحبًا Future Chain، عايز أطلب:', '• الخدمة: ' + NAMES[type] + ' — ' + carrier];
        if (isRecharge) { lines.push('• قيمة الشحن: ' + fmt(parseInt(amount || '20', 10))); }
        if (isSub || addon) { lines.push('• الاشتراك: ' + TERMS[termKey]); }
        lines.push('• الإجمالي: ' + totalText);
        lines.push('• رقم الطلب: ' + orderNo);
        lines.push('• الاسم: ' + name);
        lines.push('• الجوال: ' + phone);
        lines.push('• طريقة الدفع: ' + methodLabel);
        waBtn.setAttribute('href', waUrl(lines));
      }
      window.scrollTo(0, 0);
    });
  }
})();
