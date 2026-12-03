var SwatchManager = (function () {
  function parseColor(raw) { return eval('(' + raw + ')'); }
  function makeColor(color, doc) {
    if (color.cmyk && doc.documentColorSpace === DocumentColorSpace.CMYK) {
      var cmyk = new CMYKColor();
      cmyk.cyan = color.cmyk[0]; cmyk.magenta = color.cmyk[1]; cmyk.yellow = color.cmyk[2]; cmyk.black = color.cmyk[3];
      return cmyk;
    }
    var hex = color.hex.replace('#', ''), rgb = new RGBColor();
    rgb.red = parseInt(hex.substring(0,2),16); rgb.green = parseInt(hex.substring(2,4),16); rgb.blue = parseInt(hex.substring(4,6),16);
    return rgb;
  }
  function existingSwatch(doc, name) {
    for (var i = 0; i < doc.swatches.length; i++) if (doc.swatches[i].name === name) return doc.swatches[i];
    return null;
  }
  function getColor(doc, color) {
    var existing = existingSwatch(doc, color.name);
    if (existing) {
      var expected = color.type === 'gradient' ? 'GradientColor' : color.type === 'spot' ? 'SpotColor' : null;
      if ((expected && existing.color.typename !== expected) || (!expected && (existing.color.typename === 'GradientColor' || existing.color.typename === 'SpotColor'))) throw new Error('Un campione con questo nome e un tipo diverso esiste già nel documento.');
      return existing.color;
    }
    if (color.type === 'gradient') {
      if (!color.stops || color.stops.length < 2) throw new Error('Servono almeno due colori per la sfumatura.');
      var gradient = doc.gradients.add();
      gradient.name = color.name;
      gradient.type = color.gradientType === 'radial' ? GradientType.RADIAL : GradientType.LINEAR;
      while (gradient.gradientStops.length < color.stops.length) gradient.gradientStops.add();
      for (var g = 0; g < color.stops.length; g++) {
        gradient.gradientStops[g].rampPoint = color.stops[g].position;
        gradient.gradientStops[g].midPoint = 50;
        gradient.gradientStops[g].color = makeColor(color.stops[g],doc);
      }
      var gradientColor = new GradientColor();
      gradientColor.gradient = gradient;
      var gradientSwatch = doc.swatches.add();
      gradientSwatch.name = color.name;
      gradientSwatch.color = gradientColor;
      return gradientColor;
    }
    if (color.type === 'spot') {
      var spot = doc.spots.add();
      spot.name = color.name; spot.colorType = ColorModel.SPOT; spot.color = makeColor(color,doc);
      var spotColor = new SpotColor(); spotColor.spot = spot; spotColor.tint = 100;
      return spotColor;
    }
    var result = makeColor(color,doc), swatch = doc.swatches.add();
    swatch.name = color.name; swatch.color = result;
    return result;
  }
  function ensureDocument() {
    if (!app.documents.length) throw new Error('Apri prima un documento Illustrator.');
    return app.activeDocument;
  }
  function addToDocument(raw) {
    try { var doc = ensureDocument(), color = parseColor(raw); getColor(doc,color); return 'Campione pronto: ' + color.name; }
    catch (error) { return 'Errore: ' + error.message; }
  }
  function apply(raw, stroke) {
    try {
      var doc = ensureDocument();
      if (!doc.selection.length) throw new Error('Seleziona almeno un oggetto.');
      var color = parseColor(raw), value = getColor(doc,color);
      for (var i = 0; i < doc.selection.length; i++) {
        var item = doc.selection[i];
        if (stroke) { item.strokeColor = value; if (item.typename === 'PathItem') item.stroked = true; }
        else { item.fillColor = value; if (item.typename === 'PathItem') item.filled = true; }
      }
      return (stroke ? 'Contorno applicato: ' : 'Riempimento applicato: ') + color.name;
    } catch (error) { return 'Errore: ' + error.message; }
  }
  return {addToDocument:addToDocument, applyFill:function (raw) { return apply(raw,false); }, applyStroke:function (raw) { return apply(raw,true); }};
}());
