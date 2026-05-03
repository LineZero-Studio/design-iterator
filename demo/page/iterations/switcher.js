(function () {
  var iterations = [
    { id: "1", label: "Editorial" },
    { id: "2", label: "Operator" },
    { id: "3", label: "Studio" }
  ];

  function currentId() {
    var normalized = window.location.pathname.replace(/\\/g, "/");
    var match = normalized.match(/\/iterations\/(\d+)\//);
    return match ? match[1] : iterations[0].id;
  }

  var existing = document.getElementById("__design_iterator_switcher");
  if (existing) existing.remove();

  var activeId = currentId();
  var nav = document.createElement("nav");
  nav.id = "__design_iterator_switcher";
  nav.setAttribute("aria-label", "Design iteration switcher");
  nav.style.cssText = [
    "position:fixed",
    "right:18px",
    "top:18px",
    "z-index:2147483647",
    "display:flex",
    "gap:7px",
    "align-items:center",
    "max-width:calc(100vw - 36px)",
    "padding:8px",
    "border:1px solid rgba(255,255,255,.24)",
    "border-radius:999px",
    "background:rgba(8,10,16,.9)",
    "box-shadow:0 18px 52px rgba(0,0,0,.36)",
    "backdrop-filter:blur(16px)",
    "font:800 12px/1 system-ui,-apple-system,Segoe UI,sans-serif",
    "color:white",
    "overflow-x:auto"
  ].join(";");

  var label = document.createElement("span");
  label.textContent = "Page";
  label.style.cssText = "opacity:.72;padding:0 5px 0 4px;white-space:nowrap;letter-spacing:.08em;text-transform:uppercase;font-size:11px";
  nav.appendChild(label);

  iterations.forEach(function (iteration) {
    var link = document.createElement("a");
    var active = iteration.id === activeId;
    link.href = "../" + iteration.id + "/index.html";
    link.textContent = iteration.id + " " + iteration.label;
    link.style.cssText = [
      "display:grid",
      "place-items:center",
      "height:34px",
      "padding:0 12px",
      "border-radius:999px",
      "color:" + (active ? "#111827" : "#fff"),
      "background:" + (active ? "#c8ff4d" : "rgba(255,255,255,.13)"),
      "border:1px solid " + (active ? "#c8ff4d" : "rgba(255,255,255,.2)"),
      "text-decoration:none",
      "white-space:nowrap"
    ].join(";");
    nav.appendChild(link);
  });

  function mount() { document.body.appendChild(nav); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
