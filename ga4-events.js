/* 남택스컨설팅 허브 — GA4 클릭·전환 이벤트 (2026-12-18)
   두 허브(namtnc.com · namtaxfc.com) 모든 페이지에 공통으로 넣는 클릭 리스너 하나.
   - CTA 클릭      : hub_cta_click { cta_type, cta_label, page_path, site, link_url? }
   - 상담 폼 이동  : hub_cta_click(form_link) + generate_lead { lead_source, ... }
   - 상담 폼 제출  : 각 페이지의 폼 스크립트가 성공 시 window.ntxTrackLead(source, label) 호출
                     → generate_lead + hub_cta_click(form_submit) */
(function () {
  'use strict';
  var h = location.hostname || '';
  var SITE = h.indexOf('namtaxfc') === 0 ? 'namtaxfc'
    : h.indexOf('namtnc') === 0 ? 'namtnc'
    : (function () {
        var s = document.querySelector('script[src*="googletagmanager.com/gtag/js?id="]');
        var m = s && /[?&]id=([A-Za-z0-9-]+)/.exec(s.getAttribute('src') || '');
        if (!m) return 'hub';
        if (m[1] === 'G-Z1Z1EBNR6R') return 'namtaxfc';
        if (m[1] === 'G-HMN0XFM5XF') return 'namtnc';
        return 'hub';
      })();
  var PAGE = location.pathname || '/';

  function track(name, params) {
    if (typeof window.gtag !== 'function') return;
    try { window.gtag('event', name, params); } catch (e) {}
  }
  function trim(s, n) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 80);
  }
  function textOf(el) {
    return trim(el && (el.getAttribute('aria-label') || el.innerText || el.textContent), 80);
  }
  function sendLead(source, label) {
    track('generate_lead', {
      lead_source: source || (SITE + '_lead'),
      lead_label: trim(label, 80),
      page_path: PAGE,
      site: SITE
    });
  }
  window.ntxTrack = track;
  window.ntxTrackLead = function (source, label) {
    var lb = trim(label || '상담 신청서 제출', 80);
    sendLead(source, lb);
    track('hub_cta_click', {
      cta_type: 'form_submit', cta_label: lb, page_path: PAGE, site: SITE
    });
  };

  function classify(a, raw) {
    var href = raw.toLowerCase();
    if (!href || href.indexOf('javascript:') === 0) return null;
    if (href.indexOf('tel:') === 0) return { type: 'phone' };
    if (/pf\.kakao\.com|open\.kakao\.com|talk\.naver\.com/.test(href)) return { type: 'kakao' };
    if (/forms\.gle|docs\.google\.com\/forms|formresponse/.test(href)) return { type: 'form_link', lead: SITE + '_form_link' };
    if (href.indexOf('mailto:') === 0) return { type: a.id === 'mailFallback' ? 'form_fallback_mail' : 'email' };
    if (href.indexOf('blog.naver.com') > -1) return { type: 'blog' };
    if (href.indexOf('instagram.com') > -1) return { type: 'instagram' };
    if (href.indexOf('youtube.com') > -1 || href.indexOf('youtu.be') > -1) return { type: 'youtube' };
    if (/map\.naver\.com|map\.kakao\.com|place\.naver\.com/.test(href)) return { type: 'map' };
    var i = href.indexOf('#');
    var hash = i > -1 ? href.slice(i) : '';
    if (hash === '#vat' || hash === '#apply' || hash === '#contact') return { type: 'apply_section' };
    return null;
  }

  /* 캡처 단계: 페이지 스크립트가 stopPropagation 해도 놓치지 않는다. */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var a = t.closest('a[href]');
    if (a) {
      var raw = (a.getAttribute('href') || '').trim();
      var info = classify(a, raw);
      if (!info) return;
      var label = textOf(a);
      var params = { cta_type: info.type, cta_label: label, page_path: PAGE, site: SITE };
      if (raw.length <= 200) params.link_url = raw;
      track('hub_cta_click', params);
      if (info.lead) sendLead(info.lead, label);
      return;
    }

    var b = t.closest('button');
    if (!b) return;
    var btype = '', blabel = '';
    if (b.hasAttribute('data-cta-mode')) {
      btype = 'apply_section';
      blabel = textOf(b) || (b.getAttribute('data-cta-mode') === 'hq' ? '본사 상담 신청' : '예비 점주 상담 신청');
    } else if (b.classList && b.classList.contains('track-item') && b.hasAttribute('data-interest')) {
      btype = 'apply_section';
      blabel = b.getAttribute('data-label') || textOf(b);
    } else if (b.id === 'resCta') {
      btype = 'apply_section';
      blabel = '자가진단 결과로 상담 신청';
    }
    if (!btype) return;
    track('hub_cta_click', { cta_type: btype, cta_label: trim(blabel, 80), page_path: PAGE, site: SITE });
  }, true);
})();
