(function (root) {
  'use strict';
  function name(value) {
    var result = String(value || '').trim();
    if (!result) throw new Error('Inserisci un nome.');
    return result;
  }
  function same(a, b) { return a.trim().toLowerCase() === b.trim().toLowerCase(); }
  function copy(data) { return JSON.parse(JSON.stringify(data)); }
  function id(prefix, existing) {
    var base = prefix + '-' + Date.now(), value = base, n = 1;
    while (existing.indexOf(value) !== -1) value = base + '-' + n++;
    return value;
  }
  function addCollection(data, input) {
    var next = copy(data), title = name(input);
    if (next.collections.some(function (c) { return same(c.name, title); })) throw new Error('Esiste già una raccolta con questo nome.');
    next.collections.push({id:id('raccolta', next.collections.map(function (c) { return c.id; })), name:title, colors:[]});
    return next;
  }
  function addColor(data, input) {
    var next = copy(data), title = name(input.name);
    var collection = next.collections.filter(function (c) { return c.id === input.collection; })[0];
    if (!collection) throw new Error('Scegli una raccolta.');
    var all = [].concat.apply([], next.collections.map(function (c) { return c.colors; }));
    if (all.some(function (c) { return same(c.name, title); })) throw new Error('Esiste già un colore con questo nome. Usa un nome diverso.');
    var hex = String(input.hex || '').trim().toUpperCase();
    if (hex.charAt(0) !== '#') hex = '#' + hex;
    if (!/^#[0-9A-F]{6}$/.test(hex)) throw new Error('Inserisci un HEX di 6 cifre, ad esempio #496A58.');
    if (input.type !== 'spot' && input.type !== 'process') throw new Error('Scegli il tipo di colore.');
    var color = {id:id('colore',all.map(function (c) { return c.id; })), name:title, type:input.type, hex:hex, note:String(input.note || '').trim()};
    var cmyk = input.cmyk || ['', '', '', ''];
    if (cmyk.length !== 4) throw new Error('Servono quattro valori CMYK.');
    if (cmyk.some(function (v) { return String(v).trim() !== ''; })) {
      color.cmyk = cmyk.map(function (v) {
        var text = String(v).trim().replace(',', '.'), value = Number(text);
        if (!text || !isFinite(value) || value < 0 || value > 100) throw new Error('Compila tutti i valori CMYK con numeri tra 0 e 100.');
        return value;
      });
    }
    collection.colors.push(color);
    return next;
  }
  function addGradient(data, input) {
    if (input.gradientType !== 'linear' && input.gradientType !== 'radial') throw new Error('Scegli una sfumatura lineare o radiale.');
    if (!Array.isArray(input.stops) || input.stops.length < 2) throw new Error('Servono almeno due colori.');
    var stops = input.stops.map(function (stop) {
      var hex = String(stop.hex || '').trim().toUpperCase();
      if (hex.charAt(0) !== '#') hex = '#' + hex;
      if (!/^#[0-9A-F]{6}$/.test(hex)) throw new Error('Ogni colore della sfumatura deve avere un HEX valido.');
      var position = Number(stop.position);
      if (String(stop.position).trim() === '' || !isFinite(position) || position < 0 || position > 100) throw new Error('Le posizioni devono essere tra 0 e 100.');
      return {hex:hex, position:position};
    }).sort(function (a,b) { return a.position - b.position; });
    var next = addColor(data, {collection:input.collection, name:input.name, type:'process', hex:stops[0].hex, note:input.note});
    var colors = next.collections.filter(function (c) { return c.id === input.collection; })[0].colors;
    var gradient = colors[colors.length - 1];
    gradient.type = 'gradient';
    gradient.gradientType = input.gradientType;
    gradient.stops = stops;
    return next;
  }
  function removeCollection(data, collectionId) {
    var next = copy(data);
    var index = next.collections.map(function (c) { return c.id; }).indexOf(collectionId);
    if (index === -1) throw new Error('Raccolta non trovata. Ricarica i colori e riprova.');
    next.collections.splice(index, 1);
    return next;
  }
  function removeColor(data, collectionId, colorId) {
    var next = copy(data);
    var collection = next.collections.filter(function (c) { return c.id === collectionId; })[0];
    if (!collection) throw new Error('Raccolta non trovata. Ricarica i colori e riprova.');
    var index = collection.colors.map(function (c) { return c.id; }).indexOf(colorId);
    if (index === -1) throw new Error('Colore non trovato. Ricarica i colori e riprova.');
    collection.colors.splice(index, 1);
    return next;
  }
  function renameCollection(data, collectionId, input) {
    var next = copy(data), title = name(input);
    var collection = next.collections.filter(function (c) { return c.id === collectionId; })[0];
    if (!collection) throw new Error('Raccolta non trovata. Ricarica i colori e riprova.');
    if (next.collections.some(function (c) { return c.id !== collectionId && same(c.name, title); })) throw new Error('Esiste già una raccolta con questo nome.');
    collection.name = title;
    return next;
  }
  function updateColor(data, collectionId, colorId, input) {
    var source = data.collections.filter(function (c) { return c.id === collectionId; })[0];
    if (!source) throw new Error('Raccolta non trovata.');
    var index = source.colors.map(function (c) { return c.id; }).indexOf(colorId);
    if (index === -1) throw new Error('Colore non trovato.');
    var without = removeColor(data, collectionId, colorId);
    var next = input.type === 'gradient' ? addGradient(without,input) : addColor(without,input);
    var target = next.collections.filter(function (c) { return c.id === input.collection; })[0];
    var updated = target.colors.pop();
    updated.id = colorId;
    if (input.collection === collectionId) target.colors.splice(index,0,updated);
    else target.colors.push(updated);
    return next;
  }
  function save(fs, path, next, previous) {
    var current = fs.readFileSync(path, 'utf8');
    if (JSON.stringify(JSON.parse(current)) !== JSON.stringify(previous)) throw new Error('I dati sono cambiati. Premi Annulla, ricarica i colori con ↻ e riprova.');
    var temp = path + '.tmp';
    try {
      fs.writeFileSync(temp, JSON.stringify(next, null, 2) + '\n', 'utf8');
      fs.writeFileSync(path + '.bak', current, 'utf8');
      fs.renameSync(temp, path);
    } catch (error) {
      try { if (fs.existsSync(temp)) fs.unlinkSync(temp); } catch (ignored) {}
      throw error;
    }
  }
  var api = {addCollection:addCollection, addColor:addColor, addGradient:addGradient, removeCollection:removeCollection, removeColor:removeColor, renameCollection:renameCollection, updateColor:updateColor, save:save};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SwatchData = api;
}(typeof window !== 'undefined' ? window : global));
