// The lab's own app: five screens, saved in this browser only.
(function () {
  var store = {
    // A copy of the sample data, so a save never changes the sample itself (labReset() brings it back).
    get: function (k, d) { var copy = d === undefined ? d : JSON.parse(JSON.stringify(d)); try { return JSON.parse(localStorage.getItem("citylab:" + k)) || copy; } catch (_) { return copy; } },
    set: function (k, v) { try { localStorage.setItem("citylab:" + k, JSON.stringify(v)); } catch (_) {} }
  };
  var TESTS = [
    { name: "Complete Blood Count", sample: "Blood", price: "350" },
    { name: "Lipid Profile", sample: "Blood", price: "700" },
    { name: "Urine Routine", sample: "Urine", price: "150" }
  ];
  var PATIENTS = [
    { name: "Asha Verma", id: "CL-1042", when: "Today", status: "Billed", report: "sample collected, in processing" },
    { name: "Kabir Khan", id: "CL-1041", when: "Today", status: "Report ready", report: "report ready, not yet sent" },
    { name: "Meena Das", id: "CL-1039", when: "Yesterday", status: "Sent", report: "sent on WhatsApp yesterday" }
  ];
  var main = document.getElementById("main");
  function $(id) { return document.getElementById(id); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML.replace(/"/g, "&quot;"); }
  function toast(text, bad) {
    var t = document.createElement("div"); t.className = bad ? "toast bad" : "toast"; t.setAttribute("role", "status"); t.textContent = text;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500);
  }
  function field(id, label, type, hint) {
    return '<div><label for="' + id + '">' + label + '</label><input type="' + (type || "text") + '" id="' + id + '" placeholder="' + (hint || "") + '"></div>';
  }
  function select(id, label, options) {
    return '<div><label for="' + id + '">' + label + '</label><select id="' + id + '">' + options.map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("") + "</select></div>";
  }
  function dialog(id, title, body, save) {
    return '<dialog id="' + id + '" aria-labelledby="' + id + 'T"><h2 id="' + id + 'T">' + title + '</h2><div class="grid">' + body +
      '</div><div class="row end"><button type="button" class="btn plain" data-close="' + id + '">Cancel</button><button type="button" class="btn" id="' + id + 'Save">' + save + "</button></div></dialog>";
  }
  function price(v) { return "&#8377;" + Number(v).toLocaleString("en-IN"); }

  var pages = {
    "/home": function () {
      main.innerHTML = '<h1>New Registration</h1><form class="panel" autocomplete="off"><div class="grid">' +
        field("phone", "Phone Number", "tel", "+91") + field("first", "First Name") + field("last", "Last Name") + field("age", "Age") +
        select("gender", "Gender", ["Female", "Male", "Other"]) +
        select("doctor", "Referring Doctor", store.get("doctors", ["Self", "Dr Rao", "Dr Iyer"])) +
        '</div><div style="margin-top:18px"><label>Send report by</label><label class="chk"><input type="checkbox" checked> WhatsApp</label><label class="chk"><input type="checkbox"> Email</label><label class="chk"><input type="checkbox"> Print</label></div>' +
        '<div class="row end"><button type="button" class="btn" id="bill">Go to Billing</button></div></form>';
      $("bill").addEventListener("click", function () {
        if (!$("first").value.trim()) { toast("Error: a patient needs a name.", true); return; }
        toast("Sample app: a real lab would make the bill here.");
      });
    },
    "/patients": function () {
      main.innerHTML = '<h1>Patient List</h1><div class="panel"><input type="search" id="psearch" aria-label="Search patients" placeholder="Search patients by name or ID" style="max-width:340px;margin-bottom:12px">' +
        '<table><thead><tr><th>Patient</th><th>ID</th><th>Registered</th><th>Status</th><th></th></tr></thead><tbody id="rows"></tbody></table></div>' +
        '<dialog id="track" aria-labelledby="trackT"><h2 id="trackT">Report Tracking</h2><p id="trackText"></p><div class="row end"><button type="button" class="btn plain" data-close="track">Close</button></div></dialog>';
      function draw(q) {
        $("rows").innerHTML = PATIENTS.filter(function (p) { return (p.name + p.id).toLowerCase().indexOf(q.toLowerCase()) >= 0; }).map(function (p) {
          return "<tr><td>" + p.name + "</td><td>" + p.id + "</td><td>" + p.when + "</td><td>" + p.status + '</td><td><button type="button" class="more" aria-label="Actions for ' + p.name + '" data-i="' + PATIENTS.indexOf(p) + '">&#8942;</button></td></tr>';
        }).join("");
      }
      draw("");
      $("psearch").addEventListener("input", function (e) { draw(e.target.value); });
      $("rows").addEventListener("click", function (e) {
        var b = e.target.closest(".more"); if (!b) return;
        closeMenu();
        var m = document.createElement("div"); m.className = "menu"; m.setAttribute("role", "menu");
        m.innerHTML = '<button type="button" role="menuitem">Report Tracking</button><button type="button" role="menuitem">Edit Details</button>';
        var r = b.getBoundingClientRect(); m.style.left = (r.left - 130 + scrollX) + "px"; m.style.top = (r.bottom + 4 + scrollY) + "px";
        document.body.appendChild(m);
        m.firstChild.addEventListener("click", function () {
          closeMenu(); var p = PATIENTS[+b.dataset.i];
          $("trackText").textContent = p.name + ": " + p.report + "."; $("track").show();
        });
      });
    },
    "/tests": function () {
      var tests = store.get("tests", TESTS), at = -1;
      main.innerHTML = '<div class="row between"><h1 style="margin:0">Test Master</h1><button type="button" class="btn" id="add">Add Test</button></div>' +
        '<div class="panel"><table><thead><tr><th>Test</th><th>Sample</th><th class="num">Price</th><th></th></tr></thead><tbody>' +
        tests.map(function (t, i) { return "<tr><td>" + esc(t.name) + "</td><td>" + esc(t.sample) + '</td><td class="num">' + price(t.price) + '</td><td class="num"><button type="button" class="btn plain" data-edit="' + i + '" aria-label="Edit ' + esc(t.name) + '">Edit</button></td></tr>'; }).join("") +
        "</tbody></table></div>" +
        dialog("test", "Add Test", field("tname", "Test Name") + select("tsample", "Sample Type", ["Blood", "Urine", "Swab"]) + field("tprice", "Price in rupees"), "Save Test");
      function open(i) {
        at = i; var t = tests[i] || { name: "", sample: "Blood", price: "" };
        $("testT").textContent = i < 0 ? "Add Test" : "Edit Test";
        $("tname").value = t.name; $("tsample").value = t.sample; $("tprice").value = t.price; $("test").show();
      }
      $("add").addEventListener("click", function () { open(-1); });
      main.querySelectorAll("[data-edit]").forEach(function (b) { b.addEventListener("click", function () { open(+b.dataset.edit); }); });
      // A technician reads the price list and changes nothing on it.
      if (role.readOnly("/tests")) { $("add").remove(); main.querySelectorAll("[data-edit]").forEach(function (b) { b.remove(); }); }
      $("testSave").addEventListener("click", function () {
        var t = { name: $("tname").value.trim(), sample: $("tsample").value, price: $("tprice").value.trim() };
        if (!t.name || !/^\d+$/.test(t.price)) { toast("Error: a test needs a name and a price in rupees.", true); return; }
        if (at < 0) tests.push(t); else tests[at] = t;
        store.set("tests", tests); route(); toast(at < 0 ? "Test added" : "Test saved");
      });
    },
    "/doctors": function () {
      var docs = store.get("doctors", ["Self", "Dr Rao", "Dr Iyer"]);
      main.innerHTML = '<div class="row between"><h1 style="margin:0">Doctors</h1><button type="button" class="btn" id="addDoc">Add Doctor</button></div>' +
        '<div class="panel"><table><thead><tr><th>Referring doctor</th></tr></thead><tbody>' + docs.map(function (d) { return "<tr><td>" + esc(d) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
        dialog("doc", "Add Doctor", field("dname", "Doctor Name"), "Save Doctor");
      $("addDoc").addEventListener("click", function () { $("doc").show(); });
      $("docSave").addEventListener("click", function () {
        var name = $("dname").value.trim(); if (!name) { toast("Error: the doctor needs a name.", true); return; }
        docs.push(name); store.set("doctors", docs); route(); toast("Doctor added");
      });
    },
    "/lab": function () {
      var lab = store.get("lab", { lname: "City Lab", lcity: "Pune", lphone: "" });
      main.innerHTML = '<h1>Lab Details</h1><div class="panel"><div class="grid">' + field("lname", "Lab Name") + field("lcity", "City") + field("lphone", "Lab Phone", "tel") +
        '</div><p class="muted" style="margin:14px 0 0">These print at the top of every report.</p><div class="row end"><button type="button" class="btn" id="saveLab">Save Details</button></div></div>';
      ["lname", "lcity", "lphone"].forEach(function (id) { $(id).value = lab[id] || ""; });
      $("saveLab").addEventListener("click", function () {
        var out = {}; ["lname", "lcity", "lphone"].forEach(function (id) { out[id] = $(id).value.trim(); });
        if (!out.lname) { toast("Error: the lab needs a name.", true); return; }
        store.set("lab", out); toast("Lab details saved");
      });
    }
  };
  function closeMenu() { var old = document.querySelector(".menu"); if (old) old.remove(); }
  // Who is signed in (roles.js). Without it, the owner: everything opens.
  var role = window.labRole || { home: "/home", opens: function () { return true; }, may: function () { return true; }, readOnly: function () { return false; } };
  function route() {
    var path = (location.hash || "#/home").slice(1).split("?")[0];
    if (!pages[path] || !role.opens(path)) path = role.home;
    if (location.hash !== "#" + path) history.replaceState(null, "", "#" + path);
    closeMenu();
    document.querySelectorAll("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + path); });
    pages[path]();
  }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("[data-close]"); if (b) $(b.dataset.close).close();
  });
  window.addEventListener("hashchange", route);
  if (!location.hash) history.replaceState(null, "", "#" + role.home);
  route();
  // What your own code may do here, for the assistant's actions. Each save takes a moment
  // and can be refused, the way a server's would.
  function saved(key, value, page, text, need) {
    // The server's own check: a role without the right is turned away, whoever asks.
    if (need && !role.may(need)) return Promise.reject(new Error("Your role can't do that here. The lab's owner can."));
    return new Promise(function (done) {
      setTimeout(function () {
        store.set(key, value);
        if (location.hash === "#" + page) route(); else location.hash = "#" + page;
        toast(text); done();
      }, 600);
    });
  }
  function details() { var l = store.get("lab", { lname: "City Lab", lcity: "Pune", lphone: "" }); return { name: l.lname, city: l.lcity, phone: l.lphone }; }
  window.lab = {
    tests: function () { return store.get("tests", TESTS); },
    patients: function () { return PATIENTS; },
    doctors: function () { return store.get("doctors", ["Self", "Dr Rao", "Dr Iyer"]); },
    details: details,
    addTest: function (t) {
      var row = { name: t.name.trim(), sample: t.sample, price: String(t.price) };
      return saved("tests", lab.tests().concat([row]), "/tests", "Test added", "add_test").then(function () { return { added: row.name, tests: lab.tests().length }; });
    },
    setPrice: function (name, price) {
      var list = lab.tests().map(function (t) { return t.name === name ? { name: t.name, sample: t.sample, price: String(price) } : t; });
      return saved("tests", list, "/tests", "Price changed", "change_test_price").then(function () { return { test: name, price: price }; });
    },
    addDoctor: function (name) {
      return saved("doctors", lab.doctors().concat([name.trim()]), "/doctors", "Doctor added", "add_doctor").then(function () { return { added: name.trim() }; });
    },
    setDetails: function (d) {
      var now = details();
      var next = { lname: d.name || now.name, lcity: d.city || now.city, lphone: d.phone || now.phone };
      return saved("lab", next, "/lab", "Lab details saved", "change_lab_details").then(details);
    },
    fillRegistration: function (p) {
      if (location.hash !== "#/home") { location.hash = "#/home"; pages["/home"](); }
      return new Promise(function (done) {
        setTimeout(function () {
          var left = [];
          ["phone", "first", "last", "age", "gender", "doctor"].forEach(function (id) {
            if (p[id] === undefined || p[id] === null) { left.push(id); return; }
            $(id).value = p[id]; $(id).dispatchEvent(new Event("input", { bubbles: true }));
          });
          done({ filled: true, still_empty: left });
        }, 250);
      });
    }
  };
  // Back to the sample data.
  window.labReset = function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("citylab:") === 0) localStorage.removeItem(k); }); route(); };
})();
