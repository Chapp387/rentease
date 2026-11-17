/**
 * public/js/app.js — the only client-side script in RentEase.
 * Everything works without it; it only improves a few things:
 *   1. Mobile navigation drawer (without JS the menu opens via the #nav link).
 *   2. Print buttons on invoices and receipts.
 *   3. "Use" buttons that fill in the demo credentials on the login page.
 *   4. Closing open menus (user menu, delete confirmations) with Escape or an outside click.
 */
(function () {
  'use strict';
  var body = document.body;

  /* 1. Mobile navigation drawer */
  var menuBtn = document.querySelector('[data-nav-open]');
  var nav = document.getElementById('nav');
  function setNav(open) {
    body.classList.toggle('nav-open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(open));
    if (open && nav) {
      var first = nav.querySelector('a[aria-current="page"]') || nav.querySelector('a');
      if (first) first.focus();
    } else if (menuBtn) {
      menuBtn.focus();
    }
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function (e) { e.preventDefault(); setNav(true); });
    document.querySelectorAll('[data-nav-close]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); setNav(false); });
    });
  }

  /* 2. Print buttons */
  document.querySelectorAll('[data-print]').forEach(function (btn) {
    btn.hidden = false;
    btn.addEventListener('click', function () { window.print(); });
  });

  /* 3. Demo credentials: fill the login form */
  document.querySelectorAll('[data-fill-email]').forEach(function (btn) {
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var form = document.querySelector('[data-login-form]');
      if (!form) return;
      form.elements.email.value = btn.getAttribute('data-fill-email');
      form.elements.password.value = btn.getAttribute('data-fill-password');
      form.querySelector('button[type="submit"]').focus();
    });
  });

  /* 4. Escape / outside click closes menus */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (body.classList.contains('nav-open')) setNav(false);
    document.querySelectorAll('details[open]').forEach(function (d) {
      d.open = false;
      var s = d.querySelector('summary');
      if (s) s.focus();
    });
  });
  document.addEventListener('click', function (e) {
    document.querySelectorAll('details.user-menu[open], details.confirm[open]').forEach(function (d) {
      if (!d.contains(e.target)) d.open = false;
    });
  });
})();
