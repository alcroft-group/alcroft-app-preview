/* Tiny template runner for the Alcroft preview app: {{holes}}, <sc-for>, <sc-if>, onClick. */
(function () {
  function get(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, scope);
  }
  var WHOLE = /^\s*\{\{([^}]+)\}\}\s*$/;
  function interp(str, scope) {
    return str.replace(/\{\{([^}]+)\}\}/g, function (_, p) { var v = get(scope, p); return v == null ? '' : String(v); });
  }
  function build(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.tagName.toLowerCase();
    if (tag === 'sc-for') {
      var list = get(scope, node.getAttribute('list').match(WHOLE)[1]) || [];
      var as = node.getAttribute('as');
      list.forEach(function (item, i) {
        var s = Object.create(scope); s[as] = item; s.$index = i;
        node.childNodes.forEach(function (c) { build(c, s, out); });
      });
      return;
    }
    if (tag === 'sc-if') {
      if (get(scope, node.getAttribute('value').match(WHOLE)[1])) node.childNodes.forEach(function (c) { build(c, scope, out); });
      return;
    }
    var el = node.namespaceURI === 'http://www.w3.org/2000/svg'
      ? document.createElementNS(node.namespaceURI, node.tagName) : document.createElement(node.tagName);
    Array.prototype.forEach.call(node.attributes, function (a) {
      var m = a.value.match(WHOLE);
      if (/^on/i.test(a.name) && m) {
        var fn = get(scope, m[1]);
        if (typeof fn === 'function') el.addEventListener(a.name.slice(2).toLowerCase(), fn);
        return;
      }
      el.setAttribute(a.name, interp(a.value, scope));
    });
    node.childNodes.forEach(function (c) { build(c, scope, el); });
    out.appendChild(el);
  }
  window.DCLogic = function (props) { this.props = props || {}; this.state = {}; };
  window.DCLogic.prototype.setState = function (p) { Object.assign(this.state, p); this._render(); };
  window.mountApp = function (Comp) {
    var tpl = document.getElementById('tpl');
    var root = document.getElementById('root');
    var src = document.createElement('div');
    src.innerHTML = tpl.innerHTML;
    var c = new Comp({});
    c._render = function () {
      var scrollers = root.querySelectorAll('.scroll'), tops = [];
      scrollers.forEach(function (s) { tops.push(s.scrollTop); });
      var frag = document.createDocumentFragment();
      var vals = c.renderVals();
      src.childNodes.forEach(function (n) { build(n, vals, frag); });
      root.replaceChildren(frag);
      root.querySelectorAll('.scroll').forEach(function (s, i) { if (tops[i]) s.scrollTop = tops[i]; });
    };
    c._render();
  };
})();
