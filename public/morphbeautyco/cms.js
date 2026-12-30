/* Morph Beauty Co. website: saved edits + owner edit mode.
   Visitors: loads the owner's saved changes and applies them to the page.
   Owner: open /admin/ (or add ?edit to the address), log in with the Zoroliq email and password,
   click any outlined text, list, button or photo to change it, then press Save. */
(function () {
  'use strict';
  var SITE = 'morphbeautyco';
  var SB_URL = 'https://mpzxgrrutiwpajhdofqr.supabase.co';
  var SB_KEY = 'sb_publishable_Fiiv7Ul3mLe40qwgbN3hcg_acnh3tWm';
  var AUTH_STORE = 'sb-mpzxgrrutiwpajhdofqr-auth-token';
  var BUCKET = 'website-images';

  var editing = /[?&]edit\b/.test(location.search) || location.hash === '#edit';
  var saved = {};          // content as last loaded/saved
  var dirty = new Set();   // keys changed since then
  var sb = null;

  /* ---------- reading and writing page values ---------- */
  function typeOf(el) { return el.getAttribute('data-t') || 'text'; }

  function safeHref(h) {
    h = String(h || '').trim();
    if (/^(https?:\/\/|mailto:|tel:|#)/i.test(h)) return h;
    if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(h)) return 'https://' + h; // "instagram.com/x" -> https://
    return null;
  }

  function setRich(el, str) {
    el.textContent = '';
    String(str).split(/(\*[^*]+\*)/).forEach(function (part) {
      if (!part) return;
      if (/^\*[^*]+\*$/.test(part)) { var em = document.createElement('em'); em.textContent = part.slice(1, -1); el.appendChild(em); }
      else el.appendChild(document.createTextNode(part));
    });
  }
  function getRich(el) {
    var out = '';
    el.childNodes.forEach(function (n) {
      if (n.nodeType === 3) out += n.textContent;
      else if (n.nodeName === 'EM' || n.nodeName === 'I') out += '*' + n.textContent + '*';
      else out += n.textContent;
    });
    return out.replace(/\s+/g, ' ').trim();
  }
  function setItems(el, tag, arr) {
    el.textContent = '';
    (arr || []).forEach(function (t) {
      t = String(t).trim(); if (!t) return;
      var c = document.createElement(tag); c.textContent = t; el.appendChild(c);
    });
  }
  function getItems(el, tag) {
    return Array.prototype.map.call(el.querySelectorAll(tag), function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  }

  function getValue(el) {
    switch (typeOf(el)) {
      case 'rich': return getRich(el);
      case 'paras': return getItems(el, 'p');
      case 'list': return getItems(el, 'li');
      case 'link': return { text: el.textContent.replace(/\s+/g, ' ').trim(), href: el.getAttribute('href') };
      case 'img': return el.getAttribute('src');
      default: return el.textContent.replace(/\s+/g, ' ').trim();
    }
  }
  function setValue(el, v) {
    if (v == null) return;
    switch (typeOf(el)) {
      case 'rich': if (typeof v === 'string') setRich(el, v); break;
      case 'paras': if (Array.isArray(v)) setItems(el, 'p', v); break;
      case 'list': if (Array.isArray(v)) setItems(el, 'li', v); break;
      case 'link':
        if (v && typeof v === 'object') {
          if (typeof v.text === 'string' && v.text.trim()) el.textContent = v.text;
          var h = safeHref(v.href); if (h) el.setAttribute('href', h);
        }
        break;
      case 'img':
        if (typeof v === 'string' && /^(https:\/\/|img\/)/.test(v)) el.setAttribute('src', v);
        break;
      default: if (typeof v === 'string') el.textContent = v;
    }
  }

  function applyHidden(el, hide) {
    if (editing) el.classList.toggle('cms-hidden', !!hide);
    else el.hidden = !!hide;
  }

  function apply(content) {
    document.querySelectorAll('[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k');
      if (Object.prototype.hasOwnProperty.call(content, k)) setValue(el, content[k]);
    });
    document.querySelectorAll('[data-hide]').forEach(function (el) {
      applyHidden(el, content[el.getAttribute('data-hide')] === true);
    });
  }

  function reveal() { document.documentElement.classList.remove('cms-wait'); }

  function loadContent() {
    return fetch(SB_URL + '/rest/v1/website_content?site=eq.' + SITE + '&select=content', {
      headers: { apikey: SB_KEY }, cache: 'no-store'
    }).then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { saved = (rows[0] && rows[0].content) || {}; apply(saved); })
      .catch(function () { /* keep the built-in text */ });
  }

  /* ---------- visitor mode ---------- */
  if (!editing) {
    loadContent().then(function () {
      reveal();
      try { if (localStorage.getItem(AUTH_STORE)) showEditPill(); } catch (e) {}
    });
    setTimeout(reveal, 1500);
    return;
  }

  function showEditPill() {
    var a = document.createElement('a');
    a.href = location.pathname + '?edit';
    a.className = 'cms-pill';
    a.textContent = 'Edit website';
    injectStyles();
    document.body.appendChild(a);
  }

  /* ---------- edit mode ---------- */
  injectStyles();
  document.documentElement.classList.add('cms-editing');
  loadContent().then(reveal);
  setTimeout(reveal, 1500);

  var bar = el('div', 'cms-bar');
  bar.innerHTML =
    '<div class="cms-status">Loading the editor…</div>' +
    '<div class="cms-actions">' +
    '<button type="button" class="cms-btn cms-save" disabled>Save changes</button>' +
    '<button type="button" class="cms-btn cms-ghost cms-discard" disabled>Discard</button>' +
    '<button type="button" class="cms-btn cms-ghost cms-more">More</button>' +
    '</div>' +
    '<div class="cms-menu" hidden>' +
    '<button type="button" data-act="help">How to edit</button>' +
    '<button type="button" data-act="restore">Go back to my previous save</button>' +
    '<button type="button" data-act="view">View site without editing</button>' +
    '<button type="button" data-act="logout">Log out</button>' +
    '</div>';
  document.body.appendChild(bar);
  var statusEl = bar.querySelector('.cms-status');
  var saveBtn = bar.querySelector('.cms-save');
  var discardBtn = bar.querySelector('.cms-discard');
  var menu = bar.querySelector('.cms-menu');

  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function status(t) { statusEl.textContent = t; }
  function refreshBar() {
    var n = dirty.size;
    saveBtn.disabled = discardBtn.disabled = n === 0;
    status(n ? n + (n === 1 ? ' unsaved change' : ' unsaved changes') : 'Editing your website. Tap anything outlined to change it.');
  }
  function toast(t, bad) {
    var x = el('div', 'cms-toast' + (bad ? ' bad' : '')); x.textContent = t; document.body.appendChild(x);
    setTimeout(function () { x.remove(); }, bad ? 6000 : 3500);
  }

  bar.querySelector('.cms-more').addEventListener('click', function () { menu.hidden = !menu.hidden; });
  menu.addEventListener('click', function (e) {
    var act = e.target.getAttribute('data-act'); if (!act) return;
    menu.hidden = true;
    if (act === 'help') help();
    if (act === 'view') { if (!dirty.size || confirm('You have unsaved changes. Leave without saving?')) { dirty.clear(); location.href = location.pathname; } }
    if (act === 'logout') sb.auth.signOut().then(function () { dirty.clear(); location.href = location.pathname; });
    if (act === 'restore') restorePrevious();
  });
  discardBtn.addEventListener('click', function () {
    if (confirm('Throw away your unsaved changes?')) { dirty.clear(); location.reload(); }
  });
  saveBtn.addEventListener('click', save);
  window.addEventListener('beforeunload', function (e) { if (dirty.size) { e.preventDefault(); e.returnValue = ''; } });

  /* Don't follow links while editing (page anchors still scroll). */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.closest('.cms-bar,.cms-dialog')) return;
    var href = a.getAttribute('href');
    if (href.charAt(0) === '#' && !a.hasAttribute('data-k')) return;
    e.preventDefault();
  }, true);

  import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').then(function (mod) {
    sb = mod.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, storageKey: AUTH_STORE } });
    return sb.auth.getSession();
  }).then(function (r) {
    if (r.data.session) return checkEditor();
    login();
  }).catch(function () {
    status('The editor could not load. Check your internet connection and refresh.');
  });

  function checkEditor() {
    return sb.from('website_editors').select('site').eq('site', SITE).then(function (r) {
      if (r.error || !r.data || !r.data.length) {
        status('This account can’t edit this website.');
        toast('You’re logged in, but this account isn’t set up to edit this website. Contact support@zoroliq.com.', true);
        return;
      }
      startEditing();
    });
  }

  /* ---------- dialogs ---------- */
  function dialog(title, bodyHtml, okText) {
    return new Promise(function (resolve) {
      var d = el('dialog', 'cms-dialog');
      d.innerHTML = '<form method="dialog"><h2></h2><div class="cms-dbody">' + bodyHtml + '</div>' +
        '<div class="cms-dacts"><button type="button" class="cms-btn cms-ghost" value="cancel">Cancel</button>' +
        '<button type="submit" class="cms-btn" value="ok"></button></div></form>';
      d.querySelector('h2').textContent = title;
      d.querySelector('[value="ok"]').textContent = okText || 'Done';
      document.body.appendChild(d);
      var form = d.querySelector('form');
      d.querySelector('[value="cancel"]').addEventListener('click', function () { d.close('cancel'); });
      form.addEventListener('submit', function (e) { e.preventDefault(); d.close('ok'); });
      d.addEventListener('close', function () { var ok = d.returnValue === 'ok'; resolve(ok ? form : null); setTimeout(function () { d.remove(); }, 0); });
      d.showModal();
      var first = d.querySelector('input,textarea'); if (first) first.focus();
    });
  }
  function esc(s) { var t = document.createElement('div'); t.textContent = s == null ? '' : s; return t.innerHTML; }

  function login(msg) {
    status('Log in to edit your website.');
    dialog('Log in to edit your website',
      (msg ? '<p class="cms-err">' + esc(msg) + '</p>' : '') +
      '<p>Use the same email and password you use for Zoroliq.</p>' +
      '<label>Email<input name="email" type="email" autocomplete="username" required></label>' +
      '<label>Password<input name="password" type="password" autocomplete="current-password" required></label>' +
      '<p class="cms-small"><a href="https://app.zoroliq.com/forgot-password" target="_blank" rel="noopener">Forgot your password?</a></p>',
      'Log in'
    ).then(function (form) {
      if (!form) { location.href = location.pathname; return; }
      var email = form.email.value.trim(), password = form.password.value;
      status('Logging in…');
      sb.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
        if (r.error) { login(/invalid/i.test(r.error.message) ? 'That email or password didn’t match. Try again.' : r.error.message); return; }
        checkEditor();
      });
    });
  }

  function help() {
    dialog('How to edit your website',
      '<ul class="cms-help">' +
      '<li><b>Text:</b> tap any outlined words and type.</li>' +
      '<li><b>Paragraphs and lists:</b> tap them to open a box. Put each item on its own line.</li>' +
      '<li><b>Buttons and links:</b> tap to change the words and where they go.</li>' +
      '<li><b>Photos:</b> tap a photo to choose a new one from your phone or computer.</li>' +
      '<li><b>Hide or show:</b> use the small Hide button on an artist, menu or review.</li>' +
      '<li><b>Italic words:</b> in titles, put *stars* around a word to make it italic.</li>' +
      '<li>Nothing changes for visitors until you press <b>Save changes</b>.</li>' +
      '<li>Made a mistake after saving? Use More → Go back to my previous save.</li>' +
      '</ul>', 'Got it');
  }

  /* ---------- editing ---------- */
  var supportsPlain = (function () { var d = document.createElement('div'); try { d.contentEditable = 'plaintext-only'; } catch (e) { return false; } return d.contentEditable === 'plaintext-only'; })();

  function mark(k) { dirty.add(k); refreshBar(); }

  function startEditing() {
    refreshBar();
    document.querySelectorAll('[data-k]').forEach(function (node) {
      var k = node.getAttribute('data-k'), t = typeOf(node);
      node.classList.add('cms-edit');
      if (t === 'text') {
        node.contentEditable = supportsPlain ? 'plaintext-only' : 'true';
        node.spellcheck = true;
        node.addEventListener('input', function () { mark(k); });
        node.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); node.blur(); } });
        node.addEventListener('paste', function (e) {
          e.preventDefault();
          var txt = (e.clipboardData || window.clipboardData).getData('text').replace(/\s+/g, ' ');
          document.execCommand('insertText', false, txt);
        });
      } else if (t === 'img') {
        var holder = node.closest('.photo') || node.parentNode;
        holder.classList.add('cms-photo');
        holder.addEventListener('click', function () { pickPhoto(node, k); });
      } else {
        node.addEventListener('click', function (e) { e.preventDefault(); openEditor(node, k, t); });
      }
    });
    document.querySelectorAll('[data-hide]').forEach(function (box) {
      var hk = box.getAttribute('data-hide');
      var b = el('button', 'cms-hide');
      b.type = 'button';
      function label() { b.textContent = box.classList.contains('cms-hidden') ? 'Show ' + (box.getAttribute('data-label') || '') : 'Hide'; }
      label();
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        box.classList.toggle('cms-hidden'); label(); mark(hk);
      });
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      box.appendChild(b);
    });
    if (!localStorageSeen()) help();
  }
  function localStorageSeen() { try { if (localStorage.getItem('cms-help-seen')) return true; localStorage.setItem('cms-help-seen', '1'); } catch (e) {} return false; }

  function openEditor(node, k, t) {
    if (t === 'paras' || t === 'list') {
      var items = getValue(node);
      var hint = t === 'paras' ? 'One paragraph per line. Leave a blank line between paragraphs if you like.' : 'One item per line.';
      dialog(t === 'paras' ? 'Edit paragraphs' : 'Edit list',
        '<p class="cms-small">' + hint + '</p><textarea name="v" rows="' + Math.min(14, Math.max(5, items.length * (t === 'paras' ? 3 : 1) + 2)) + '"></textarea>'
      ).then(function (form) {
        if (!form) return;
        var lines = form.v.value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (!lines.length) { toast('This can’t be empty. Use Hide instead if you want it gone.', true); return; }
        setValue(node, lines); mark(k);
      });
      setTimeout(function () { var ta = document.querySelector('.cms-dialog textarea'); if (ta) ta.value = items.join(t === 'paras' ? '\n\n' : '\n'); }, 0);
    } else if (t === 'rich') {
      dialog('Edit title', '<p class="cms-small">Put *stars* around a word to make it italic.</p><input name="v" type="text">').then(function (form) {
        if (!form) return;
        var v = form.v.value.trim(); if (!v) return;
        setValue(node, v); mark(k);
      });
      setTimeout(function () { var i = document.querySelector('.cms-dialog input'); if (i) i.value = getRich(node); }, 0);
    } else if (t === 'link') {
      var cur = getValue(node);
      dialog('Edit button or link',
        '<label>Words people see<input name="text" type="text" required></label>' +
        '<label>Where it goes<input name="href" type="text" inputmode="url" required placeholder="https://… or tel:… or mailto:…"></label>' +
        '<p class="cms-small">Use a full web address (https://…), a phone number as tel:4031234567, or an email as mailto:name@email.com.</p>'
      ).then(function (form) {
        if (!form) return;
        var h = safeHref(form.href.value);
        if (!h) { toast('That link doesn’t look right. Start it with https://, tel: or mailto:', true); return; }
        setValue(node, { text: form.text.value.trim() || cur.text, href: h }); mark(k);
      });
      setTimeout(function () { var f = document.querySelector('.cms-dialog form'); if (f) { f.text.value = cur.text; f.href.value = cur.href; } }, 0);
    }
  }

  function pickPhoto(img, k) {
    var input = el('input'); input.type = 'file'; input.accept = 'image/*';
    input.addEventListener('change', function () {
      var file = input.files && input.files[0]; if (!file) return;
      status('Uploading your photo…');
      shrink(file).then(function (blob) {
        var path = SITE + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
        return sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        });
      }).then(function (url) {
        img.setAttribute('src', url); img.removeAttribute('loading'); mark(k);
        toast('Photo added. Press Save changes to publish it.');
      }).catch(function () {
        refreshBar();
        toast('That photo couldn’t be uploaded. Try a JPG or PNG under 8 MB.', true);
      });
    });
    input.click();
  }

  function shrink(file) {
    var MAX = 1800;
    var load = window.createImageBitmap ? createImageBitmap(file, { imageOrientation: 'from-image' }) :
      new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = URL.createObjectURL(file); });
    return load.then(function (bmp) {
      var w = bmp.width, h = bmp.height, s = Math.min(1, MAX / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('encode')); }, 'image/jpeg', 0.82); });
    });
  }

  function collect() {
    var next = Object.assign({}, saved);
    dirty.forEach(function (k) {
      var hideBox = document.querySelector('[data-hide="' + k + '"]');
      if (hideBox) { next[k] = hideBox.classList.contains('cms-hidden'); return; }
      var node = document.querySelector('[data-k="' + k + '"]');
      if (node) next[k] = getValue(node);
    });
    return next;
  }

  function save() {
    if (!dirty.size) return;
    var next = collect();
    saveBtn.disabled = true; status('Saving…');
    sb.from('website_content').update({ content: next }).eq('site', SITE).select('site').then(function (r) {
      if (r.error || !r.data || r.data.length !== 1) {
        refreshBar();
        if (r.error && /JWT|expired/i.test(r.error.message)) { login('You were logged out. Log in again, then press Save.'); return; }
        toast('Your changes didn’t save. Check your connection and try again.', true);
        return;
      }
      saved = next; dirty.clear(); refreshBar();
      toast('Saved. Your changes are live.');
    });
  }

  function restorePrevious() {
    sb.from('website_content_history').select('content,saved_at').eq('site', SITE).order('id', { ascending: false }).limit(1).then(function (r) {
      if (r.error || !r.data || !r.data.length) { toast('There’s no earlier save to go back to yet.', true); return; }
      var when = new Date(r.data[0].saved_at).toLocaleString();
      if (!confirm('Go back to the version from before your last save (' + when + ')? Your website will change right away.')) return;
      sb.from('website_content').update({ content: r.data[0].content }).eq('site', SITE).select('site').then(function (u) {
        if (u.error || !u.data || !u.data.length) { toast('That didn’t work. Try again.', true); return; }
        dirty.clear(); location.reload();
      });
    });
  }

  /* ---------- styles for the editor ---------- */
  function injectStyles() {
    if (document.getElementById('cms-css')) return;
    var css = document.createElement('style'); css.id = 'cms-css';
    css.textContent =
      '.cms-pill{position:fixed;right:16px;bottom:16px;z-index:60;background:#513D32;color:#F6F2EC;text-decoration:none;font:400 12px/1 Jost,sans-serif;letter-spacing:.2em;text-transform:uppercase;padding:14px 18px;box-shadow:0 6px 20px rgba(0,0,0,.18)}' +
      '.cms-editing body{padding-bottom:96px}' +
      '.cms-editing .cms-edit{outline:1px dashed rgba(81,61,50,.45);outline-offset:4px;cursor:text;border-radius:2px}' +
      '.cms-editing .cms-edit:hover,.cms-editing .cms-edit:focus{outline:1.5px solid #72785B}' +
      '.cms-editing .academy .cms-edit,.cms-editing .story .cms-edit,.cms-editing footer .cms-edit{outline-color:rgba(246,242,236,.55)}' +
      '.cms-editing [data-t=link].cms-edit,.cms-editing [data-t=list].cms-edit,.cms-editing [data-t=paras].cms-edit,.cms-editing [data-t=rich].cms-edit{cursor:pointer}' +
      '.cms-editing .cms-photo{cursor:pointer;position:relative}' +
      '.cms-editing .cms-photo::after{content:"Change photo";position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(36,35,33,.78);color:#F6F2EC;font:400 11px/1 Jost,sans-serif;letter-spacing:.2em;text-transform:uppercase;padding:10px 14px;white-space:nowrap;pointer-events:none}' +
      '.cms-editing .cms-hidden{opacity:.35;outline:2px dashed #A33}' +
      '.cms-hide{position:absolute;top:8px;right:8px;z-index:5;background:#F6F2EC;color:#242321;border:1px solid #513D32;font:400 11px/1 Jost,sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:8px 10px;cursor:pointer;opacity:1}' +
      '.cms-hidden .cms-hide{opacity:1}' +
      '.cms-bar{position:fixed;left:0;right:0;bottom:0;z-index:70;background:#242321;color:#F6F2EC;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;padding:12px max(16px,env(safe-area-inset-left)) calc(12px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-right));font:400 14px/1.4 Jost,sans-serif;box-shadow:0 -6px 24px rgba(0,0,0,.2)}' +
      '.cms-actions{display:flex;gap:8px;flex-wrap:wrap}' +
      '.cms-btn{background:#F6F2EC;color:#242321;border:1px solid #F6F2EC;padding:11px 16px;font:400 12px/1 Jost,sans-serif;letter-spacing:.16em;text-transform:uppercase;cursor:pointer}' +
      '.cms-btn:disabled{opacity:.4;cursor:default}' +
      '.cms-ghost{background:transparent;color:inherit;border-color:currentColor}' +
      '.cms-menu{position:absolute;right:16px;bottom:calc(100% + 8px);background:#FBF9F5;color:#242321;border:1px solid #DDD3C7;box-shadow:0 10px 30px rgba(0,0,0,.18);display:flex;flex-direction:column;min-width:240px}' +
      '.cms-menu button{background:none;border:0;border-bottom:1px solid #EDE4DB;text-align:left;padding:14px 16px;font:400 15px Jost,sans-serif;cursor:pointer;color:inherit}' +
      '.cms-menu button:hover{background:#EDE4DB}' +
      '.cms-dialog{border:0;padding:0;max-width:min(520px,calc(100vw - 24px));width:100%;background:#FBF9F5;color:#242321;box-shadow:0 20px 60px rgba(0,0,0,.3)}' +
      '.cms-dialog::backdrop{background:rgba(36,35,33,.5)}' +
      '.cms-dialog form{padding:24px;display:flex;flex-direction:column;gap:14px;font:300 16px/1.5 Jost,sans-serif}' +
      '.cms-dialog h2{font:400 24px/1.2 "Bodoni Moda",Georgia,serif;margin:0}' +
      '.cms-dialog label{display:flex;flex-direction:column;gap:6px;font-weight:400;font-size:14px}' +
      '.cms-dialog input,.cms-dialog textarea{font:300 16px/1.5 Jost,sans-serif;padding:10px 12px;border:1px solid #DDD3C7;background:#fff;color:#242321;width:100%;box-sizing:border-box}' +
      '.cms-dialog textarea{resize:vertical}' +
      '.cms-dacts{display:flex;justify-content:flex-end;gap:8px}' +
      '.cms-dialog .cms-btn{background:#513D32;color:#F6F2EC;border-color:#513D32}' +
      '.cms-dialog .cms-ghost{background:transparent;color:#513D32}' +
      '.cms-small{font-size:13px;color:#6B625B}' +
      '.cms-err{color:#A33;font-weight:400}' +
      '.cms-help{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px}' +
      '.cms-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:110px;z-index:80;background:#513D32;color:#F6F2EC;padding:12px 18px;font:400 14px Jost,sans-serif;max-width:calc(100vw - 32px);box-shadow:0 8px 24px rgba(0,0,0,.2)}' +
      '.cms-toast.bad{background:#7A2E2E}';
    document.head.appendChild(css);
  }
})();
