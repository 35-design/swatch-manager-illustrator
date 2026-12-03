/* global CSInterface, SwatchData */
(function () {
  'use strict';
  var cs = new CSInterface();
  var database = null;
  var selectedColor = null;
  var selectedKey = null;
  var lastColorButton = null;
  var searchInput = document.getElementById('searchInput');
  var collections = document.getElementById('collections');
  var details = document.getElementById('details');
  var status = document.getElementById('status');
  function setStatus(message) { status.textContent = message; }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[char];
    });
  }
  function closeDetails(restoreFocus) {
    selectedColor = null;
    selectedKey = null;
    details.hidden = true;
    updateSelection();
    if (restoreFocus && lastColorButton && document.contains(lastColorButton)) lastColorButton.focus();
  }
  function updateSelection() {
    Array.prototype.forEach.call(collections.querySelectorAll('.swatch-card'), function (button) {
      var selected = button.getAttribute('data-key') === selectedKey;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-expanded', String(selected));
    });
  }
  function renderCollections() {
    var query = searchInput.value.trim().toLowerCase();
    collections.innerHTML = database.collections.map(function (collection, ci) {
      var collectionMatches = collection.name.toLowerCase().indexOf(query) !== -1;
      var colors = collection.colors.map(function (color, i) { return {color:color, index:i}; }).filter(function (item) {
        return !query || collectionMatches || (item.color.name + ' ' + (item.color.note || '') + ' ' + item.color.hex).toLowerCase().indexOf(query) !== -1;
      });
      if (!colors.length && (collection.colors.length || (query && !collectionMatches))) return '';
      return '<section class="collection"><div class="collection-heading"><h2 id="collection-' + ci + '">' + escapeHtml(collection.name) + '</h2><span class="collection-count">' + colors.length + ' colori</span><button type="button" class="rename-collection" data-rename-collection="' + escapeHtml(collection.id) + '" aria-label="Rinomina raccolta ' + escapeHtml(collection.name) + '" title="Rinomina raccolta">✎</button><button type="button" class="delete-collection" data-delete-collection="' + escapeHtml(collection.id) + '" aria-label="Elimina raccolta ' + escapeHtml(collection.name) + '" title="Elimina raccolta">Elimina</button></div>' +
        '<div class="palette" tabindex="0" role="group" aria-labelledby="collection-' + ci + '">' + colors.map(function (item) {
          var color = item.color;
          var hex = swatchBackground(color);
          return '<button class="swatch-card" data-key="' + ci + ':' + item.index + '" data-collection="' + ci + '" data-color="' + item.index + '" style="--swatch:' + hex + '" title="' + escapeHtml(color.name + ' · ' + color.hex) + '" aria-label="' + escapeHtml(color.name) + '" aria-controls="details" aria-expanded="false"></button>';
        }).join('') + '</div>' + (!collection.colors.length ? '<p class="palette-empty">Raccolta vuota · Usa Aggiungi colore</p>' : '') + '</section>';
    }).join('') || '<div class="empty-message">Nessun colore trovato</div>';
    updateSelection();
  }
  function swatchBackground(color) {
    if (color.type !== 'gradient') return /^#[0-9a-f]{6}$/i.test(color.hex) ? color.hex : '#777777';
    var stops = color.stops.map(function (stop) {
      var hex = /^#[0-9a-f]{6}$/i.test(stop.hex) ? stop.hex : '#777777';
      return hex + ' ' + Math.max(0, Math.min(100, Number(stop.position) || 0)) + '%';
    }).join(',');
    return (color.gradientType === 'radial' ? 'radial-gradient(circle,' : 'linear-gradient(90deg,') + stops + ')';
  }
  function renderDetails() {
    var c = selectedColor;
    var rgb = [1,3,5].map(function (offset) { return parseInt(c.hex.substr(offset,2),16); });
    details.innerHTML = '<button class="close-details" aria-label="Chiudi dettaglio" title="Chiudi">×</button>' +
      '<div class="detail-head"><div class="detail-color"></div><div><h2 class="detail-name" id="detailTitle">' + escapeHtml(c.name) + '</h2><div class="detail-type">' + (c.type === 'gradient' ? (c.gradientType === 'radial' ? 'Sfumatura radiale' : 'Sfumatura lineare') : c.type === 'spot' ? 'Tinta piatta' : 'Colore di processo') + '</div></div></div>' +
      '<dl class="values"><dt>HEX</dt><dd>' + escapeHtml(c.hex) + '</dd><dt>RGB</dt><dd>' + rgb.join(' / ') + '</dd>' +
      (c.cmyk ? '<dt>CMYK</dt><dd>' + escapeHtml(c.cmyk.join(' / ')) + '</dd>' : '') + '</dl>' +
      '<p class="note">' + escapeHtml(c.note || '') + '</p><div class="actions"><button class="action primary" data-action="addToDocument">Aggiungi al documento</button><button class="action" data-action="applyFill">Applica riempimento</button><button class="action" data-action="applyStroke">Applica contorno</button><button type="button" class="action edit-color" data-edit-color="true">Modifica</button><button type="button" class="action delete-color" data-delete-color="true">Elimina campione</button></div>';
    details.querySelector('.detail-color').style.background = swatchBackground(c);
    if (c.type === 'gradient') details.querySelector('.values').innerHTML = c.stops.map(function (stop) { return '<dt>' + Number(stop.position) + '%</dt><dd>' + escapeHtml(stop.hex) + '</dd>'; }).join('');
    details.hidden = false;
  }
  collections.addEventListener('click', function (event) {
    var renameButton = event.target.closest('[data-rename-collection]');
    if (renameButton) { openEditor('collection', {collectionId:renameButton.getAttribute('data-rename-collection')}); return; }
    var deleteButton = event.target.closest('[data-delete-collection]');
    if (deleteButton) { requestDelete(deleteButton.getAttribute('data-delete-collection'), null); return; }
    var button = event.target.closest('.swatch-card');
    if (!button) return;
    if (selectedKey === button.getAttribute('data-key')) { closeDetails(false); return; }
    selectedKey = button.getAttribute('data-key');
    selectedColor = database.collections[Number(button.getAttribute('data-collection'))].colors[Number(button.getAttribute('data-color'))];
    lastColorButton = button;
    updateSelection();
    renderDetails();
  });
  // Native horizontal gestures stay horizontal. Shift + wheel also works with a standard mouse.
  collections.addEventListener('wheel', function (event) {
    var palette = event.target.closest('.palette');
    if (!palette || !event.shiftKey || event.deltaX !== 0 || !event.deltaY) return;
    if (palette.scrollWidth <= palette.clientWidth) return;
    palette.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? palette.clientWidth : 1);
    event.preventDefault();
  }, {passive:false});
  details.addEventListener('click', function (event) {
    if (event.target.closest('.close-details')) { closeDetails(true); return; }
    if (event.target.closest('[data-edit-color]') && selectedColor && selectedKey) {
      var source = database.collections[Number(selectedKey.split(':')[0])];
      openEditor(selectedColor.type === 'gradient' ? 'gradient' : 'color', {collectionId:source.id, colorId:selectedColor.id});
      return;
    }
    if (event.target.closest('[data-delete-color]') && selectedColor && selectedKey) {
      var collection = database.collections[Number(selectedKey.split(':')[0])];
      requestDelete(collection.id, selectedColor.id);
      return;
    }
    var button = event.target.closest('[data-action]');
    if (!button || !selectedColor) return;
    var payload = JSON.stringify(selectedColor).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    setStatus('Esecuzione…');
    var hostPath = decodeURIComponent(window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/'))) + '/host.jsx';
    cs.evalScript('$.evalFile(new File(' + JSON.stringify(hostPath) + '));' + "SwatchManager." + button.getAttribute('data-action') + "('" + payload + "')", function (result) {
      setStatus(result || 'Operazione completata');
    });
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !document.getElementById('editor').open && !document.getElementById('deleteDialog').open) closeDetails(true); });
  function loadDatabase() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'colors.json?t=' + Date.now(), true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      try {
        if (xhr.status !== 200 && xhr.status !== 0) throw new Error('Caricamento non riuscito');
        var next = JSON.parse(xhr.responseText);
        if (!Array.isArray(next.collections)) throw new Error('Raccolte mancanti');
        next.collections.forEach(function (c) { if (typeof c.name !== 'string' || !Array.isArray(c.colors)) throw new Error('Raccolta non valida'); });
        database = next;
        closeDetails(false);
        renderCollections();
        document.getElementById('newCollectionButton').disabled = false;
        document.getElementById('newColorButton').disabled = !database.collections.length;
        document.getElementById('newGradientButton').disabled = !database.collections.length;
        setStatus('Pronto');
      } catch (error) { setStatus('Errore nei dati colore: ' + error.message); }
    };
    xhr.send();
  }
  var editor = document.getElementById('editor');
  var editorFields = document.getElementById('editorFields');
  var editorError = document.getElementById('editorError');
  var editorMode = 'collection';
  var editorTarget = null;
  function collectionField() {
    return '<label for="editCollection">Raccolta</label><select id="editCollection" required>' + database.collections.map(function (c) {
      return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>';
    }).join('') + '</select>';
  }
  function stopField(hex, position) {
    return '<div class="gradient-stop"><label>HEX<input class="stop-hex" required value="' + escapeHtml(hex) + '" placeholder="#496A58" pattern="#?[0-9a-fA-F]{6}"></label><label>Posizione %<input class="stop-position" required type="number" min="0" max="100" step="any" value="' + escapeHtml(position) + '"></label><button class="remove-stop" type="button" aria-label="Rimuovi colore della sfumatura">×</button></div>';
  }
  function openEditor(mode, target) {
    if (!database) return;
    var originalCollection = target && database.collections.filter(function (c) { return c.id === target.collectionId; })[0];
    var originalColor = originalCollection && target.colorId && originalCollection.colors.filter(function (c) { return c.id === target.colorId; })[0];
    if (target && (!originalCollection || (target.colorId && !originalColor))) { setStatus('Elemento non trovato. Ricarica i colori.'); return; }
    editorTarget = target || null;
    editorMode = mode;
    closeDetails(false);
    editorError.textContent = '';
    document.getElementById('editorTitle').textContent = mode === 'collection' ? 'Nuova raccolta' : mode === 'gradient' ? 'Aggiungi sfumatura' : 'Aggiungi colore';
    editorFields.innerHTML = (mode !== 'collection' ? collectionField() : '') + '<label for="editName">Nome</label><input id="editName" required maxlength="120" placeholder="' + (mode === 'collection' ? 'Es. Colori primavera' : 'Nome univoco del campione') + '">' +
      (mode === 'collection' ? '' : mode === 'gradient' ?
        '<label for="editGradientType">Tipo</label><select id="editGradientType"><option value="linear">Lineare</option><option value="radial">Radiale</option></select><p class="note">Inserisci almeno due colori HEX e la loro posizione nella sfumatura.</p><div id="gradientStops">' + stopField('#496A58',0) + stopField('#E8DEC6',100) + '</div><button id="addStopButton" type="button">+ Colore nella sfumatura</button>' :
        '<label for="editType">Tipo</label><select id="editType"><option value="spot">Tinta piatta</option><option value="process">Colore di processo</option></select><label for="editHex">HEX per l’anteprima</label><input id="editHex" required placeholder="#496A58" pattern="#?[0-9a-fA-F]{6}"><p class="note">CMYK facoltativo: compila tutti e quattro i valori oppure lasciali vuoti.</p><div class="cmyk-fields">' + ['C','M','Y','K'].map(function (channel) { return '<label>' + channel + '<input id="edit' + channel + '" type="number" min="0" max="100" step="any" placeholder="0–100"></label>'; }).join('') + '</div>') +
      (mode === 'collection' ? '' : '<label for="editNote">Nota (facoltativa)</label><textarea id="editNote"></textarea>');
    if (editorTarget) {
      document.getElementById('editorTitle').textContent = mode === 'collection' ? 'Rinomina raccolta' : mode === 'gradient' ? 'Modifica sfumatura' : 'Modifica colore';
      document.getElementById('editName').value = originalColor ? originalColor.name : originalCollection.name;
      if (originalColor) {
        document.getElementById('editCollection').value = originalCollection.id;
        document.getElementById('editNote').value = originalColor.note || '';
        if (mode === 'gradient') {
          document.getElementById('editGradientType').value = originalColor.gradientType;
          document.getElementById('gradientStops').innerHTML = originalColor.stops.map(function (stop) { return stopField(stop.hex, stop.position); }).join('');
        } else {
          document.getElementById('editType').value = originalColor.type;
          document.getElementById('editHex').value = originalColor.hex;
          ['C','M','Y','K'].forEach(function (channel, i) { document.getElementById('edit' + channel).value = originalColor.cmyk ? originalColor.cmyk[i] : ''; });
        }
      }
    }
    editor.showModal();
    document.getElementById('editName').focus();
  }
  function saveDatabase(next) {
    var nodeRequire = window.cep_node && window.cep_node.require ? window.cep_node.require : window.require;
    if (!nodeRequire) throw new Error('Salvataggio locale non disponibile. Riavvia Illustrator e riprova.');
    var fs = nodeRequire('fs');
    var dir = decodeURIComponent(window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/')));
    SwatchData.save(fs, dir + '/colors.json', next, database);
    database = next;
    searchInput.value = '';
    renderCollections();
    document.getElementById('newColorButton').disabled = !database.collections.length;
    document.getElementById('newGradientButton').disabled = !database.collections.length;
  }
  document.getElementById('newCollectionButton').addEventListener('click', function () { openEditor('collection'); });
  document.getElementById('newColorButton').addEventListener('click', function () { openEditor('color'); });
  document.getElementById('newGradientButton').addEventListener('click', function () { openEditor('gradient'); });
  document.getElementById('cancelEditorButton').addEventListener('click', function () { editor.close(); });
  editorFields.addEventListener('click', function (event) {
    if (event.target.id === 'addStopButton') document.getElementById('gradientStops').insertAdjacentHTML('beforeend', stopField('#FFFFFF',50));
    if (event.target.closest('.remove-stop')) {
      if (editorFields.querySelectorAll('.gradient-stop').length > 2) event.target.closest('.gradient-stop').remove();
      else editorError.textContent = 'Servono almeno due colori per una sfumatura.';
    }
  });
  document.getElementById('editorForm').addEventListener('submit', function (event) {
    event.preventDefault();
    editorError.textContent = '';
    try {
      var title = document.getElementById('editName').value;
      var next;
      if (editorMode === 'collection') next = editorTarget ? SwatchData.renameCollection(database, editorTarget.collectionId, title) : SwatchData.addCollection(database, title);
      else {
        var input = {name:title, collection:document.getElementById('editCollection').value, note:document.getElementById('editNote').value};
        if (editorMode === 'gradient') {
          input.gradientType = document.getElementById('editGradientType').value;
          input.stops = Array.prototype.map.call(editorFields.querySelectorAll('.gradient-stop'), function (row) { return {hex:row.querySelector('.stop-hex').value, position:row.querySelector('.stop-position').value}; });
          input.type = 'gradient';
          next = editorTarget ? SwatchData.updateColor(database, editorTarget.collectionId, editorTarget.colorId, input) : SwatchData.addGradient(database, input);
        } else {
          input.hex = document.getElementById('editHex').value;
          input.type = document.getElementById('editType').value;
          input.cmyk = ['C','M','Y','K'].map(function (c) { return document.getElementById('edit' + c).value; });
          next = editorTarget ? SwatchData.updateColor(database, editorTarget.collectionId, editorTarget.colorId, input) : SwatchData.addColor(database, input);
        }
      }
      saveDatabase(next);
      closeDetails(false);
      editor.close();
      setStatus((editorMode === 'collection' ? 'Raccolta salvata: ' : editorMode === 'gradient' ? 'Sfumatura salvata: ' : 'Colore salvato: ') + title.trim());
      if (!editorTarget) collections.scrollTop = collections.scrollHeight;
    } catch (error) { editorError.textContent = 'Salvataggio non riuscito: ' + error.message; }
  });

  var deleteDialog = document.getElementById('deleteDialog');
  var pendingDeletion = null;
  function requestDelete(collectionId, colorId) {
    var collection = database.collections.filter(function (c) { return c.id === collectionId; })[0];
    if (!collection) return;
    var color = colorId === null ? null : collection.colors.filter(function (c) { return c.id === colorId; })[0];
    if (colorId !== null && !color) return;
    pendingDeletion = {collectionId:collectionId, colorId:colorId};
    document.getElementById('deleteMessage').textContent = color
      ? 'Eliminare il campione “' + color.name + '” dalla raccolta “' + collection.name + '”?'
      : 'Eliminare la raccolta “' + collection.name + '” e tutti i suoi ' + collection.colors.length + ' campioni?';
    document.getElementById('deleteError').textContent = '';
    deleteDialog.showModal();
    document.getElementById('cancelDeleteButton').focus();
  }
  document.getElementById('cancelDeleteButton').addEventListener('click', function () { pendingDeletion = null; deleteDialog.close(); });
  deleteDialog.addEventListener('cancel', function () { pendingDeletion = null; });
  document.getElementById('confirmDeleteButton').addEventListener('click', function () {
    if (!pendingDeletion) return;
    try {
      var deletingCollection = pendingDeletion.colorId === null;
      var next = deletingCollection
        ? SwatchData.removeCollection(database, pendingDeletion.collectionId)
        : SwatchData.removeColor(database, pendingDeletion.collectionId, pendingDeletion.colorId);
      saveDatabase(next);
      closeDetails(false);
      pendingDeletion = null;
      deleteDialog.close();
      setStatus(deletingCollection ? 'Raccolta eliminata' : 'Campione eliminato');
      searchInput.focus();
    } catch (error) { document.getElementById('deleteError').textContent = 'Eliminazione non riuscita: ' + error.message; }
  });

  searchInput.addEventListener('input', function () { if (!database) return; closeDetails(false); renderCollections(); });
  document.getElementById('refreshButton').addEventListener('click', loadDatabase);
  document.getElementById('reloadPanelButton').addEventListener('click', function () { window.location.reload(true); });
  loadDatabase();
}());
