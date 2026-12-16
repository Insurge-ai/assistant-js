// Who is signed in: the lab's own roles, the way its server would decide them.
// Each role opens only its part of the menu and may do only some things. This
// is the lab's code and knows nothing of Insurge: telling the assistant is yours to add.
// Switching is a sign-out and a sign-in. A test can start as one with ?as=desk.
(function () {
  var MENU = {
    "/home": "New Registration", "/patients": "Patient List", "/tests": "Test Master",
    "/doctors": "Doctors", "/lab": "Lab Details"
  };
  var ROLES = {
    owner: {
      title: "Owner", person: "Priya Shah", home: "/home",
      opens: ["/home", "/patients", "/tests", "/doctors", "/lab"],
      may: ["find_tests", "find_report", "fill_registration", "add_test", "change_test_price", "add_doctor", "change_lab_details", "lab-setup"]
    },
    desk: {
      title: "Front desk", person: "Asha Rao", home: "/home",
      opens: ["/home", "/patients", "/doctors"],
      may: ["find_tests", "find_report", "fill_registration", "add_doctor"]
    },
    tech: {
      title: "Technician", person: "Ravi Kumar", home: "/patients",
      opens: ["/patients", "/tests"],
      may: ["find_tests", "find_report"],
      readOnly: ["/tests"]
    }
  };
  var KEY = "citylab:as";
  var asked = new URLSearchParams(location.search).get("as");
  if (asked && ROLES[asked]) try { localStorage.setItem(KEY, asked); } catch (_) {}
  var key = "owner";
  try { key = ROLES[localStorage.getItem(KEY)] ? localStorage.getItem(KEY) : "owner"; } catch (_) {}
  var role = ROLES[key];

  window.labRole = {
    key: key, title: role.title, person: role.person, home: role.home,
    /** The menu items this role has, by name. */
    modules: role.opens.map(function (p) { return MENU[p]; }),
    opens: function (path) { return role.opens.indexOf(path) >= 0; },
    may: function (name) { return role.may.indexOf(name) >= 0; },
    readOnly: function (path) { return (role.readOnly || []).indexOf(path) >= 0; },
    screen: function (path) { return MENU[path] || ""; },
    /** Signed out, then in as another: whatever was on screen is gone. */
    signInAs: function (next) {
      try { localStorage.setItem(KEY, next); } catch (_) {}
      if (typeof window.labSignOut === "function") window.labSignOut();
      // A fresh page, without ?as= (it would win again) and on the new role's first screen.
      history.replaceState(null, "", location.pathname + "#" + ROLES[next].home);
      location.reload();
    }
  };

  // The header's "Signed in as", and a menu with only what this role opens.
  function draw() {
    var header = document.querySelector("header");
    var box = document.createElement("label"); box.className = "as";
    box.appendChild(document.createTextNode("Signed in as "));
    var pick = document.createElement("select"); pick.setAttribute("aria-label", "Signed in as");
    Object.keys(ROLES).forEach(function (k) {
      var o = document.createElement("option"); o.value = k; o.textContent = ROLES[k].title; o.title = ROLES[k].person;
      o.selected = k === key; pick.appendChild(o);
    });
    pick.addEventListener("change", function () { window.labRole.signInAs(pick.value); });
    box.appendChild(pick);
    header.insertBefore(box, document.getElementById("askOpen"));
    document.querySelectorAll("nav a").forEach(function (a) {
      if (!window.labRole.opens(a.getAttribute("href").slice(1))) a.remove();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", draw); else draw();
})();
