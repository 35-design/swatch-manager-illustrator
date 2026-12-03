/* Minimal CSInterface subset for the Swatch Manager prototype. */
(function (global) {
  function CSInterface() {}
  CSInterface.prototype.evalScript = function (script, callback) {
    window.__adobe_cep__.evalScript(script, callback || function () {});
  };
  global.CSInterface = CSInterface;
}(window));
