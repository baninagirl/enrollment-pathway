/* =====================================================================
   Kumon Hub — Announcements (phase166, Dec 14)
   A message from a superadmin or admin that pops up on the chosen people's Hub until they press "Got it".
   Everyone gets an "Announcements" link (with a count of unread ones) in the menu, which lists what was sent
   to them. Admins and superadmins can also write one, see who has read each one, and delete.
   Linked at the end of every page, after the page's own scripts. Needs phase166-announcements.sql.
   It reads the signed-in session the page saved and never signs in or out itself.
   ===================================================================== */
(function(){
  if(window.__hubAnn) return; window.__hubAnn = true;
  var URL = "https://bcnmsryahczapnxbpkve.supabase.co";
  var KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJjbm1zcnlhaGN6YXBueGJwa3ZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAyMDQ4NzksImV4cCI6MjEwNTc4MDg3OX0.VgCX3CR7YCJxR9-vwD8HlYcCx0MxlY7atgD_0h3F3to";
  var TOKEN_KEY = "sb-bcnmsryahczapnxbpkve-auth-token";
  var PAGES = [["", "No button"], ["today.html", "Open Today"], ["ptc.html", "Open PTC week"], ["payments.html", "Open Payments"],
    ["roster.html", "Open Student roster"], ["calendar.html", "Open Calendar"], ["todos.html", "Open To-dos"], ["absent.html", "Open Retention"],
    ["projection.html", "Open Projection"], ["ashr.html", "Open ASHR"]];

  var S = { client:null, token:null, me:null, profile:null, profiles:[], groups:[], mine:[], reads:new Set(), sent:[], sentReads:[],
    missing:false, popQueue:[], popOpen:false, panelOpen:false, tab:"mine", composing:false, openSent:null, busy:false, seenPop:new Set() };

  var esc = function(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); };
  var isAdmin = function(){ return !!S.profile && (S.profile.role === "admin" || S.profile.role === "superadmin"); };
  var personName = function(p){ if(!p) return "Someone"; if(p.teacher_name) return p.teacher_name; var n = String(p.email || "").split("@")[0].replace(/[^a-z]+/gi, " ").trim().split(" ")[0] || "Admin"; return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase(); };
  var initials = function(n){ return String(n || "?").replace(/^(Teacher|Miss|Sir|Ms\.?|Mr\.?)\s+/i, "").split(/\s+/).filter(Boolean).map(function(w){ return w[0]; }).slice(0, 2).join("").toUpperCase() || "?"; };
  var when = function(iso){ var d = new Date(iso); if(isNaN(d)) return ""; var same = d.toDateString() === new Date().toDateString();
    return same ? "Today, " + d.toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit" }) : d.toLocaleDateString("en-US", { month:"short", day:"numeric" }) + ", " + d.toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit" }); };

  /* ---------- session: reuse the page's saved sign-in (never refreshes or signs out itself) ---------- */
  function readToken(){
    try{ var raw = localStorage.getItem(TOKEN_KEY); if(!raw) return null; var t = JSON.parse(raw); var s = t && (t.access_token ? t : t.currentSession);
      if(!s || !s.access_token || !s.user) return null;
      if(s.expires_at && s.expires_at * 1000 < Date.now() + 15000) return null;   // about to expire: the page refreshes it, try again later
      return s; }catch(e){ return null; }
  }
  function ensureClient(){
    var s = readToken(); if(!s || !window.supabase) return false;
    if(!S.client || S.token !== s.access_token){
      S.token = s.access_token;
      S.client = window.supabase.createClient(URL, KEY, { auth:{ persistSession:false, autoRefreshToken:false, detectSessionInUrl:false, storageKey:"hub-ann-unused" },
        global:{ headers:{ Authorization:"Bearer " + s.access_token } } });
    }
    if(!S.me || S.me !== s.user.id){ S.me = s.user.id; S.profile = null; }
    return true;
  }
  function appShown(){ var a = document.getElementById("appRoot"); return !!a && !a.hidden; }

  /* ---------- data ---------- */
  async function loadAll(){
    if(S.busy || !appShown() || !ensureClient()) return;
    S.busy = true;
    try{
      if(!S.profile){
        var pr = await S.client.from("profiles").select("id,email,role,teacher_name,access_removed_at").order("teacher_name");
        if(pr.error) throw pr.error;
        S.profiles = pr.data || [];
        S.profile = S.profiles.find(function(p){ return p.id === S.me; }) || null;
        try{ var g = await S.client.from("settings").select("value").eq("id", "teacher_groups").maybeSingle();
          S.groups = g.data && g.data.value && Array.isArray(g.data.value.groups) ? g.data.value.groups.filter(function(x){ return x && x.key && Array.isArray(x.teachers); }) : []; }catch(e){ S.groups = []; }
      }
      var a = await S.client.from("announcements").select("*").contains("recipient_ids", [S.me]).is("deleted_at", null).order("created_at", { ascending:false }).limit(100);
      if(a.error){ if(/announcements|schema cache|does not exist/i.test(a.error.message || "")){ S.missing = true; renderNav(); return; } throw a.error; }
      S.missing = false;
      S.mine = a.data || [];
      var ids = S.mine.map(function(x){ return x.id; });
      var r = ids.length ? await S.client.from("announcement_reads").select("announcement_id").eq("user_id", S.me).in("announcement_id", ids) : { data:[] };
      if(r.error) throw r.error;
      S.reads = new Set((r.data || []).map(function(x){ return x.announcement_id; }));
      if(isAdmin()){
        var s = await S.client.from("announcements").select("*").is("deleted_at", null).order("created_at", { ascending:false }).limit(60);
        if(s.error) throw s.error;
        S.sent = s.data || [];
        var sids = S.sent.map(function(x){ return x.id; });
        // Read marks come 1,000 at a time (Dec 16), so read them in pages; 60 announcements x 20 people is more than that.
        var reads = [];
        for(var from = 0; sids.length; from += 1000){
          var sr = await S.client.from("announcement_reads").select("announcement_id,user_id,read_at").in("announcement_id", sids)
            .order("announcement_id").order("user_id").range(from, from + 999);
          if(sr.error) throw sr.error;
          reads = reads.concat(sr.data || []);
          if(!sr.data || sr.data.length < 1000) break;
        }
        S.sentReads = reads;
      }
      renderNav();
      queuePopups();
      // Dec 16: never redraw while an announcement is being written (that wiped what was typed).
      if(S.panelOpen && !S.composing) renderPanel();
    }catch(e){ console.warn("announcements", e); }
    finally{ S.busy = false; }
  }
  function unread(){ return S.mine.filter(function(x){ return !S.reads.has(x.id); }); }

  /* ---------- menu link ---------- */
  var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  // Dec 23: an "Overview" link (the center at a glance) at the top of the menu, for admins and superadmins.
  var CHART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>';
  function renderOverviewNav(){
    var box = document.querySelector(".rail-pages"); if(!box) return;
    var here = /overview\.html$/.test(location.pathname), ov = document.getElementById("navOverviewLink");
    if(!ov){
      ov = document.createElement("a"); ov.className = "navbtn" + (here ? " active" : ""); ov.id = "navOverviewLink"; ov.href = "overview.html"; ov.title = "Overview";
      ov.innerHTML = (box.querySelector(".navbtn svg") ? CHART : "") + "Overview";
    }
    ov.hidden = !(here || isAdmin());
    // On computers it goes first in the menu's Admin section; on phones (no Admin section) with the other pages.
    var grp = document.getElementById("navAdminGroup"), wide = !window.matchMedia || window.matchMedia("(min-width: 861px)").matches;
    if(grp && wide){
      var firstLink = grp.querySelector(".navbtn");
      if(ov.parentNode !== grp || (firstLink && firstLink !== ov)) grp.insertBefore(ov, firstLink || null);
      if(!ov.hidden) grp.hidden = false;
    }else if(ov.parentNode !== box) box.appendChild(ov);
  }
  // the Admin section is put together by each page a moment after it loads, so place the link again then
  setTimeout(renderOverviewNav, 900); setTimeout(renderOverviewNav, 2500);
  if(window.matchMedia){ var ovMq = window.matchMedia("(min-width: 861px)"); if(ovMq.addEventListener) ovMq.addEventListener("change", renderOverviewNav); }
  function renderNav(){
    renderOverviewNav();
    var link = document.getElementById("navAnnLink");
    if(!link){
      var box = document.querySelector(".rail-pages"); if(!box) return;
      link = document.createElement("a"); link.className = "navbtn"; link.id = "navAnnLink"; link.href = "#announcements"; link.title = "Announcements";
      link.innerHTML = (box.querySelector(".navbtn svg") ? BELL : "") + 'Announcements<span class="badge" id="navAnnBadge" hidden></span>';
      link.addEventListener("click", function(e){ e.preventDefault(); openPanel(); });
    }
    // Keep it right after To-dos (the page adds To-dos itself, sometimes after this link was first placed).
    var box2 = link.parentNode || document.querySelector(".rail-pages"), after = document.getElementById("navTodosLink");
    if(after && after.parentNode && after.nextSibling !== link) after.parentNode.insertBefore(link, after.nextSibling);
    else if(!link.parentNode && box2) box2.appendChild(link);
    link.hidden = S.missing && !isAdmin();
    var n = unread().length, b = document.getElementById("navAnnBadge");
    if(b){ b.hidden = !n; b.textContent = n; }
  }

  /* ---------- styles ---------- */
  function addStyles(){
    if(document.getElementById("hubAnnCss")) return;
    var st = document.createElement("style"); st.id = "hubAnnCss";
    st.textContent = [
      ".ha-scrim{ position:fixed; inset:0; z-index:9000; background:rgba(20,22,30,.32); display:flex; align-items:center; justify-content:center; padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(16px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px)); animation:haFade .18s ease; }",
      "@keyframes haFade{ from{ opacity:0 } to{ opacity:1 } } @keyframes haUp{ from{ transform:translateY(10px) scale(.98); opacity:0 } to{ transform:none; opacity:1 } }",
      "@media (prefers-reduced-motion: reduce){ .ha-scrim, .ha-card{ animation:none !important; } }",
      ".ha-card{ font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif; font-size:14px; line-height:1.5; text-align:left; width:min(460px,100%); max-height:calc(100vh - 32px); overflow:auto; background:var(--surface,#fff); color:var(--ink,#1D1D1F); border-radius:22px; box-shadow:var(--shadow-modal,0 30px 80px -20px rgba(20,22,30,.4)); animation:haUp .24s cubic-bezier(.2,.8,.2,1); }",
      ".ha-card.wide{ width:min(720px,100%); }",
      ".ha-bar{ height:5px; background:var(--accent,#3454D1); }",
      ".ha-in{ padding:22px 24px 20px; display:flex; flex-direction:column; gap:12px; }",
      ".ha-from{ display:flex; align-items:center; gap:10px; font-size:12.5px; color:var(--ink-muted,#5F6068); }",
      ".ha-av{ width:30px; height:30px; border-radius:50%; background:var(--accent,#3454D1); color:var(--accent-ink,#fff); display:grid; place-items:center; font-weight:700; font-size:12px; flex:0 0 auto; }",
      ".ha-av.sm{ width:26px; height:26px; font-size:11px; background:var(--surface-2,#F7F7FA); color:var(--ink-muted,#5F6068); border:1px solid var(--border,#E4E4EA); }",
      ".ha-card h3{ font-family:'Sora','Inter',sans-serif; font-size:19px; margin:0; text-wrap:balance; }",
      ".ha-body{ margin:0; white-space:pre-wrap; line-height:1.55; font-size:14px; }",
      ".ha-acts{ display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap; align-items:center; padding-top:4px; }",
      ".ha-btn{ border:1px solid var(--border,#E4E4EA); background:var(--surface,#fff); color:var(--ink,#1D1D1F); font:600 13px 'Inter',sans-serif; padding:8px 14px; border-radius:11px; cursor:pointer; }",
      ".ha-btn.primary{ background:var(--accent,#3454D1); color:var(--accent-ink,#fff); border-color:transparent; }",
      ".ha-btn.danger{ color:var(--bad,#D2453A); }",
      ".ha-btn[disabled]{ opacity:.55; cursor:default; }",
      ".ha-btn:focus-visible, .ha-chip:focus-visible, .ha-x:focus-visible, .ha-tab:focus-visible{ outline:2px solid var(--accent,#3454D1); outline-offset:2px; }",
      ".ha-grow{ flex:1; } .ha-faint{ color:var(--ink-faint,#9496A0); font-size:12px; } .ha-muted{ color:var(--ink-muted,#5F6068); }",
      ".ha-head{ display:flex; align-items:center; gap:10px; padding:18px 20px 12px; border-bottom:1px solid var(--border,#E4E4EA); flex-wrap:wrap; }",
      ".ha-head h3{ font-size:18px; }",
      ".ha-x{ border:0; background:transparent; font-size:18px; color:var(--ink-muted,#5F6068); cursor:pointer; width:32px; height:32px; border-radius:10px; }",
      ".ha-tabs{ display:inline-flex; background:var(--surface-2,#F7F7FA); border:1px solid var(--border,#E4E4EA); border-radius:11px; padding:2px; }",
      ".ha-tab{ border:0; background:transparent; font:600 12.5px 'Inter',sans-serif; color:var(--ink-muted,#5F6068); padding:6px 12px; border-radius:9px; cursor:pointer; }",
      ".ha-tab.on{ background:var(--surface,#fff); color:var(--ink,#1D1D1F); box-shadow:var(--shadow,0 1px 2px rgba(0,0,0,.06)); }",
      ".ha-list{ display:flex; flex-direction:column; }",
      ".ha-item{ padding:14px 20px; border-top:1px solid var(--border,#E4E4EA); display:flex; gap:12px; align-items:flex-start; }",
      ".ha-item:first-child{ border-top:0; }",
      ".ha-item.click{ cursor:pointer; } .ha-item.click:hover, .ha-item.on{ background:var(--surface-2,#F7F7FA); }",
      ".ha-item .t{ font-weight:600; } .ha-item .s{ font-size:12.5px; color:var(--ink-muted,#5F6068); }",
      ".ha-new{ width:8px; height:8px; border-radius:50%; background:var(--accent,#3454D1); margin-top:7px; flex:0 0 auto; }",
      ".ha-new.off{ background:transparent; }",
      ".ha-ring{ width:40px; height:40px; flex:0 0 auto; }",
      ".ha-empty{ padding:28px 20px; text-align:center; color:var(--ink-muted,#5F6068); }",
      ".ha-form{ padding:18px 20px 20px; display:flex; flex-direction:column; gap:14px; }",
      ".ha-f{ display:flex; flex-direction:column; gap:6px; font-weight:600; font-size:12.5px; color:var(--ink-muted,#5F6068); }",
      ".ha-input{ border:1px solid var(--border,#E4E4EA); border-radius:11px; padding:9px 12px; background:var(--surface,#fff); color:var(--ink,#1D1D1F); font:14px 'Inter',sans-serif; }",
      "textarea.ha-input{ min-height:110px; resize:vertical; line-height:1.5; }",
      ".ha-chips{ display:flex; flex-wrap:wrap; gap:6px; }",
      ".ha-chip{ border:1px solid var(--border,#E4E4EA); background:var(--surface-2,#F7F7FA); color:var(--ink-muted,#5F6068); border-radius:99px; padding:5px 11px; font:600 12.5px 'Inter',sans-serif; cursor:pointer; }",
      ".ha-chip.on{ background:var(--accent-soft,#EBEFFD); color:var(--accent-soft-ink,#2A41A8); border-color:transparent; }",
      ".ha-pick{ display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:2px 10px; max-height:200px; overflow:auto; padding:8px 10px; border:1px solid var(--border,#E4E4EA); border-radius:11px; font-weight:500; color:var(--ink,#1D1D1F); }",
      ".ha-pick label{ display:flex; align-items:center; gap:8px; padding:4px 0; font-size:13px; }",
      ".ha-who{ padding:4px 20px 18px; display:flex; flex-direction:column; gap:6px; }",
      ".ha-p{ display:flex; align-items:center; gap:10px; padding:5px 0; font-size:13.5px; }",
      ".ha-p .w{ margin-left:auto; font-size:12px; color:var(--ink-faint,#9496A0); }",
      ".ha-sec{ font-size:12px; font-weight:600; color:var(--ink-faint,#9496A0); margin-top:6px; }",
      ".ha-pill{ font:600 11.5px 'Inter',sans-serif; padding:3px 9px; border-radius:99px; }",
      ".ha-pill.good{ background:var(--good-soft,#E3F4EA); color:var(--good,#24935A); } .ha-pill.warn{ background:var(--warn-soft,#FBF0DF); color:var(--warn,#C47F14); }",
      ".ha-err{ color:var(--bad,#D2453A); font-size:13px; }"
    ].join("\n");
    document.head.appendChild(st);
  }
  function ring(n, of){
    var pct = of ? Math.min(1, n / of) : 0, C = 97.4, col = n >= of && of ? "var(--good,#24935A)" : "var(--accent,#3454D1)";
    return '<svg class="ha-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface-2,#F0F0F4)" stroke-width="4"/>' +
      (pct ? '<circle cx="18" cy="18" r="15.5" fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (pct * C).toFixed(1) + ' ' + C + '" transform="rotate(-90 18 18)"/>' : "") + '</svg>';
  }

  /* ---------- the pop-up ---------- */
  function queuePopups(){
    if(S.popOpen || S.panelOpen) return;
    S.popQueue = unread().slice().reverse();   // oldest first
    if(S.popQueue.length) showPopup(0);
  }
  function showPopup(i){
    var list = S.popQueue, x = list[i]; if(!x){ closePop(); return; }
    addStyles(); S.popOpen = true;
    var host = document.getElementById("haPop"); if(!host){ host = document.createElement("div"); host.id = "haPop"; document.body.appendChild(host); }
    host.innerHTML = '<div class="ha-scrim" role="dialog" aria-modal="true" aria-labelledby="haPopTitle"><div class="ha-card"><div class="ha-bar"></div><div class="ha-in">' +
      '<div class="ha-from"><span class="ha-av">' + esc(initials(x.created_by_name)) + '</span><span><b style="color:var(--ink,#1D1D1F)">' + esc(x.created_by_name || "The center") + '</b> · ' + esc(when(x.created_at)) + '</span><span class="ha-grow"></span>' +
      (list.length > 1 ? '<span class="ha-faint">' + (i + 1) + ' of ' + list.length + '</span>' : "") + '</div>' +
      '<h3 id="haPopTitle">' + esc(x.title) + '</h3>' + (x.body ? '<p class="ha-body">' + esc(x.body) + '</p>' : "") +
      '<div class="ha-acts">' + (x.link_page ? '<button type="button" class="ha-btn" data-ha="go">' + esc(x.link_label || "Open") + '</button>' : "") +
      '<button type="button" class="ha-btn primary" data-ha="got">Got it</button></div></div></div></div>';
    var got = host.querySelector('[data-ha="got"]'); if(got) got.focus();
    host.querySelector('[data-ha="got"]').onclick = async function(){ this.disabled = true; await markRead(x.id); showPopup(i + 1); };
    var go = host.querySelector('[data-ha="go"]');
    if(go) go.onclick = async function(){ this.disabled = true; await markRead(x.id); location.href = x.link_page; };
  }
  function closePop(){ S.popOpen = false; var host = document.getElementById("haPop"); if(host) host.innerHTML = ""; renderNav(); }
  async function markRead(id){
    if(!ensureClient()) return;
    S.reads.add(id); renderNav();
    var r = await S.client.from("announcement_reads").upsert({ announcement_id:id, user_id:S.me }, { onConflict:"announcement_id,user_id", ignoreDuplicates:true });
    if(r.error){ S.reads.delete(id); console.warn("announcement read", r.error); }
  }

  /* ---------- the Announcements panel ---------- */
  function openPanel(){ addStyles(); S.panelOpen = true; S.composing = false; S.openSent = null; if(!isAdmin()) S.tab = "mine"; renderPanel(); loadAll(); }
  function closePanel(){ if(S.composing) keepForm(); S.panelOpen = false; var host = document.getElementById("haPanel"); if(host) host.innerHTML = ""; queuePopups(); }
  function recipientsLabel(n){ return n === 1 ? "1 person" : n + " people"; }
  function renderPanel(){
    var host = document.getElementById("haPanel"); if(!host){ host = document.createElement("div"); host.id = "haPanel"; document.body.appendChild(host); }
    var head = '<div class="ha-head"><h3>Announcements</h3>' +
      (isAdmin() ? '<div class="ha-tabs"><button type="button" class="ha-tab' + (S.tab === "mine" ? " on" : "") + '" data-ha-tab="mine">For me</button><button type="button" class="ha-tab' + (S.tab === "sent" ? " on" : "") + '" data-ha-tab="sent">Sent</button></div>' : "") +
      '<span class="ha-grow"></span>' + (isAdmin() && !S.composing ? '<button type="button" class="ha-btn primary" data-ha="new">New announcement</button>' : "") +
      '<button type="button" class="ha-x" data-ha="close" aria-label="Close">✕</button></div>';
    var body;
    if(S.missing) body = '<div class="ha-empty">Announcements need phase166-announcements.sql to be run in Supabase first.</div>';
    else if(S.composing) body = composeHtml();
    else if(S.tab === "sent" && isAdmin()) body = sentHtml();
    else body = mineHtml();
    host.innerHTML = '<div class="ha-scrim" role="dialog" aria-modal="true" aria-label="Announcements"><div class="ha-card wide">' + head + body + '</div></div>';
    wirePanel(host);
  }
  function mineHtml(){
    if(!S.mine.length) return '<div class="ha-empty">Nothing yet. Announcements from the center show up here.</div>';
    return '<div class="ha-list">' + S.mine.map(function(x){
      var isNew = !S.reads.has(x.id);
      return '<div class="ha-item"><span class="ha-new' + (isNew ? "" : " off") + '" title="' + (isNew ? "Not read yet" : "Read") + '"></span><div style="flex:1; min-width:0;">' +
        '<div class="t">' + esc(x.title) + '</div><div class="s">' + esc(x.created_by_name || "The center") + ' · ' + esc(when(x.created_at)) + '</div>' +
        (x.body ? '<p class="ha-body" style="margin-top:6px;">' + esc(x.body) + '</p>' : "") +
        '<div class="ha-acts" style="justify-content:flex-start; padding-top:8px;">' + (x.link_page ? '<a class="ha-btn" href="' + esc(x.link_page) + '" data-ha-read="' + esc(x.id) + '" style="text-decoration:none;">' + esc(x.link_label || "Open") + '</a>' : "") +
        (isNew ? '<button type="button" class="ha-btn primary" data-ha-got="' + esc(x.id) + '">Got it</button>' : "") + '</div></div></div>';
    }).join("") + '</div>';
  }
  function readsOf(id){ return S.sentReads.filter(function(r){ return r.announcement_id === id; }); }
  function sentHtml(){
    if(!S.sent.length) return '<div class="ha-empty">Nothing sent yet. Press <b>New announcement</b> to write one.</div>';
    var list = '<div class="ha-list">' + S.sent.map(function(x){
      var of = (x.recipient_ids || []).length, n = readsOf(x.id).filter(function(r){ return (x.recipient_ids || []).indexOf(r.user_id) >= 0; }).length;
      return '<div class="ha-item click' + (S.openSent === x.id ? " on" : "") + '" data-ha-open="' + esc(x.id) + '" role="button" tabindex="0">' + ring(n, of) +
        '<div style="flex:1; min-width:0;"><div class="t">' + esc(x.title) + '</div><div class="s">' + esc(x.audience || recipientsLabel(of)) + ' · ' + esc(when(x.created_at)) + ' · ' + n + ' of ' + of + ' read</div></div></div>' +
        (S.openSent === x.id ? whoHtml(x) : "");
    }).join("") + '</div>';
    return list;
  }
  function whoHtml(x){
    var reads = readsOf(x.id), byId = {}; reads.forEach(function(r){ byId[r.user_id] = r; });
    var people = (x.recipient_ids || []).map(function(id){ var p = S.profiles.find(function(q){ return q.id === id; }); return { id:id, name:personName(p), read:byId[id] }; })
      .sort(function(a, b){ return a.name.localeCompare(b.name); });
    var not = people.filter(function(p){ return !p.read; }), yes = people.filter(function(p){ return p.read; }).sort(function(a, b){ return a.read.read_at < b.read.read_at ? -1 : 1; });
    var row = function(p){ return '<div class="ha-p"><span class="ha-av sm">' + esc(initials(p.name)) + '</span>' + esc(p.name) + (p.read ? '<span class="w">' + esc(when(p.read.read_at)) + '</span>' : "") + '</div>'; };
    return '<div class="ha-who">' +
      (x.body ? '<p class="ha-body ha-muted" style="margin:0 0 4px;">' + esc(x.body) + '</p>' : "") +
      '<div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">' + (not.length ? '<span class="ha-pill warn">' + not.length + ' haven’t read it</span>' : "") + '<span class="ha-pill good">' + yes.length + ' read</span><span class="ha-grow"></span>' +
      '<button type="button" class="ha-btn danger" data-ha-del="' + esc(x.id) + '">Delete</button></div>' +
      (not.length ? '<div class="ha-sec">Not read yet</div>' + not.map(row).join("") : "") +
      (yes.length ? '<div class="ha-sec">Read</div>' + yes.map(row).join("") : "") + '</div>';
  }

  /* ---------- writing one ---------- */
  var C = { title:"", body:"", to:"all", pick:new Set(), page:"" };
  function people(){ return S.profiles.filter(function(p){ return p.role && !p.access_removed_at && p.id !== S.me; }); }
  function recipientsFor(to){
    var list = people();
    if(to === "all") return list.map(function(p){ return p.id; });
    if(to === "admins") return list.filter(function(p){ return p.role === "admin" || p.role === "superadmin"; }).map(function(p){ return p.id; });
    if(to === "teachers") return list.filter(function(p){ return p.role === "teacher" || p.role === "trainer_teacher"; }).map(function(p){ return p.id; });
    if(to === "pick") return list.filter(function(p){ return C.pick.has(p.id); }).map(function(p){ return p.id; });
    var g = S.groups.find(function(x){ return "g:" + x.key === to; });
    return g ? list.filter(function(p){ return g.teachers.indexOf(p.teacher_name) >= 0; }).map(function(p){ return p.id; }) : [];
  }
  function audienceLabel(to, n){
    if(to === "all") return "Everyone"; if(to === "admins") return "Admins"; if(to === "teachers") return "All teachers";
    if(to === "pick") return recipientsLabel(n);
    var g = S.groups.find(function(x){ return "g:" + x.key === to; }); return g ? String(g.name || g.key) : recipientsLabel(n);
  }
  function composeHtml(){
    var chips = [["all", "Everyone"], ["teachers", "All teachers"]].concat(S.groups.map(function(g){ return ["g:" + g.key, String(g.name || g.key).replace(/\s*\(.*\)\s*$/, "")]; })).concat([["admins", "Admins"], ["pick", "Pick people…"]]);
    var n = recipientsFor(C.to).length;
    return '<form class="ha-form" id="haForm">' +
      '<label class="ha-f">Title<input class="ha-input" id="haTitle" maxlength="120" required value="' + esc(C.title) + '" placeholder="e.g. PTC week closes Friday"></label>' +
      '<label class="ha-f">Message<textarea class="ha-input" id="haBody" maxlength="2000" placeholder="What do you want them to know or do?">' + esc(C.body) + '</textarea></label>' +
      '<div class="ha-f">Send to<div class="ha-chips">' + chips.map(function(c){ return '<button type="button" class="ha-chip' + (C.to === c[0] ? " on" : "") + '" data-ha-to="' + esc(c[0]) + '">' + esc(c[1]) + '</button>'; }).join("") + '</div>' +
      (C.to === "pick" ? '<div class="ha-pick">' + people().slice().sort(function(a, b){ return personName(a).localeCompare(personName(b)); }).map(function(p){
        return '<label><input type="checkbox" data-ha-pick="' + esc(p.id) + '"' + (C.pick.has(p.id) ? " checked" : "") + '> ' + esc(personName(p)) + '</label>'; }).join("") + '</div>' : "") + '</div>' +
      '<label class="ha-f">Button (optional)<select class="ha-input" id="haPage">' + PAGES.map(function(p){ return '<option value="' + esc(p[0]) + '"' + (C.page === p[0] ? " selected" : "") + '>' + esc(p[1]) + '</option>'; }).join("") + '</select></label>' +
      '<div class="ha-faint">It pops up on their Hub the next time they open any page, and stays until they press Got it.</div>' +
      '<div id="haErr" class="ha-err" hidden></div>' +
      '<div class="ha-acts"><button type="button" class="ha-btn" data-ha="cancel">Cancel</button><button type="submit" class="ha-btn primary" id="haSend"' + (n ? "" : " disabled") + '>Send to ' + recipientsLabel(n) + '</button></div></form>';
  }
  async function send(){
    var ids = recipientsFor(C.to), btn = document.getElementById("haSend"), err = document.getElementById("haErr");
    C.title = (document.getElementById("haTitle").value || "").trim(); C.body = (document.getElementById("haBody").value || "").trim(); C.page = document.getElementById("haPage").value;
    if(!C.title){ err.hidden = false; err.textContent = "Add a title."; return; }
    if(!ids.length){ err.hidden = false; err.textContent = "Pick at least one person."; return; }
    if(!ensureClient()){ err.hidden = false; err.textContent = "You've been signed out. Refresh the page and try again."; return; }
    btn.disabled = true; btn.textContent = "Sending…";
    var page = PAGES.find(function(p){ return p[0] === C.page; });
    var row = { title:C.title, body:C.body || null, link_page:C.page || null, link_label:C.page && page ? page[1] : null,
      audience:audienceLabel(C.to, ids.length), recipient_ids:ids, created_by:S.me, created_by_name:personName(S.profile) };
    var r = await S.client.from("announcements").insert(row).select();
    if(r.error || !r.data || !r.data.length){ btn.disabled = false; btn.textContent = "Send to " + recipientsLabel(ids.length); err.hidden = false; err.textContent = "Couldn't send it" + (r.error ? ": " + r.error.message : " (the database didn't allow it)") + ". Nothing was sent."; return; }
    C = { title:"", body:"", to:"all", pick:new Set(), page:"" };
    S.composing = false; S.tab = "sent"; S.openSent = r.data[0].id;
    await loadAll(); renderPanel();
  }
  async function del(id){
    var x = S.sent.find(function(a){ return a.id === id; });
    if(!x || !confirm("Delete “" + x.title + "”?\n\nIt disappears for everyone, including people who haven't read it yet.")) return;
    if(!ensureClient()) return;
    var r = await S.client.from("announcements").update({ deleted_at:new Date().toISOString() }).eq("id", id).select("id");
    if(r.error || !r.data || !r.data.length){ alert("Couldn't delete it" + (r.error ? ": " + r.error.message : "") + "."); return; }
    S.openSent = null; await loadAll(); renderPanel();
  }
  function wirePanel(host){
    var scrim = host.querySelector(".ha-scrim");
    scrim.onclick = function(e){ if(e.target === scrim) closePanel(); };
    host.querySelectorAll("[data-ha]").forEach(function(b){ b.onclick = function(){ var a = b.getAttribute("data-ha");
      if(a === "close") closePanel(); else if(a === "new"){ S.composing = true; renderPanel(); var t = document.getElementById("haTitle"); if(t) t.focus(); } else if(a === "cancel"){ C = { title:"", body:"", to:"all", pick:new Set(), page:"" }; S.composing = false; renderPanel(); } }; });
    host.querySelectorAll("[data-ha-tab]").forEach(function(b){ b.onclick = function(){ if(S.composing) keepForm(); S.tab = b.getAttribute("data-ha-tab"); S.composing = false; renderPanel(); }; });
    host.querySelectorAll("[data-ha-open]").forEach(function(b){ var go = function(){ var id = b.getAttribute("data-ha-open"); S.openSent = S.openSent === id ? null : id; renderPanel(); };
      b.onclick = function(e){ if(e.target.closest("[data-ha-del]")) return; go(); }; b.onkeydown = function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); go(); } }; });
    host.querySelectorAll("[data-ha-del]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); del(b.getAttribute("data-ha-del")); }; });
    host.querySelectorAll("[data-ha-got]").forEach(function(b){ b.onclick = async function(){ b.disabled = true; await markRead(b.getAttribute("data-ha-got")); renderPanel(); }; });
    host.querySelectorAll("[data-ha-read]").forEach(function(a){ a.onclick = async function(e){ e.preventDefault(); await markRead(a.getAttribute("data-ha-read")); location.href = a.getAttribute("href"); }; });
    host.querySelectorAll("[data-ha-to]").forEach(function(b){ b.onclick = function(){ keepForm(); C.to = b.getAttribute("data-ha-to"); renderPanel(); }; });
    host.querySelectorAll("[data-ha-pick]").forEach(function(b){ b.onchange = function(){ var id = b.getAttribute("data-ha-pick"); if(b.checked) C.pick.add(id); else C.pick.delete(id);
      var n = recipientsFor(C.to).length, s = document.getElementById("haSend"); if(s){ s.disabled = !n; s.textContent = "Send to " + recipientsLabel(n); } }; });
    var f = document.getElementById("haForm"); if(f) f.onsubmit = function(e){ e.preventDefault(); send(); };
  }
  function keepForm(){ var t = document.getElementById("haTitle"), b = document.getElementById("haBody"), p = document.getElementById("haPage");
    if(t) C.title = t.value; if(b) C.body = b.value; if(p) C.page = p.value; }
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && S.panelOpen) closePanel(); });

  /* ---------- start: wait until the page has signed in, then check now and every 2 minutes ---------- */
  // The menu link shows straight away (Dec 14: it used to appear a second or two after the rest of the menu);
  // the messages themselves load as soon as the page has signed in.
  if(readToken()) renderNav();
  var tries = 0;
  var boot = setInterval(function(){
    tries++;
    if(readToken()) renderNav();
    if(appShown() && readToken()){ clearInterval(boot); renderNav(); loadAll(); setInterval(loadAll, 120000); if(location.hash === "#announcements") openPanel();
      setTimeout(renderNav, 1500); setTimeout(renderNav, 4000); }   // in case the page re-builds its menu after signing in
    else if(tries > 3000) clearInterval(boot);   // 10 minutes on the sign-in screen: stop checking
  }, 200);
  document.addEventListener("visibilitychange", function(){ if(!document.hidden) loadAll(); });
})();
