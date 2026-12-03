# Swatch Manager per Adobe Illustrator

Pannello CEP personale per gestire raccolte di colori e sfumature in Adobe Illustrator su macOS. Questo repository contiene la versione del prototipo installata e sviluppata nel dicembre 2026.

## Funzioni

- Raccolte disposte verticalmente, con colori scorrevoli in orizzontale.
- Ricerca per nome del colore, raccolta, HEX e note.
- Creazione, rinomina ed eliminazione delle raccolte.
- Creazione, modifica ed eliminazione di colori e sfumature.
- Colori di processo e tinte piatte con anteprima HEX e valori CMYK facoltativi.
- Sfumature lineari e radiali con più colori e posizioni regolabili.
- Inserimento dei campioni nel documento e applicazione a riempimento o contorno.
- Salvataggio locale delle raccolte in `colors.json`, con copia precedente in `colors.json.bak` e controllo dei conflitti.
- Interfaccia compatta, larghezza minima configurata a 220 px.

## Ambiente

Prototipo sviluppato su Adobe Illustrator 2027, versione 31.0, macOS, con runtime CEP 12.1. Il manifest ammette Illustrator dalla versione 31.0 alla 32.0 esclusa. Le altre versioni non sono state verificate.

## Installazione di sviluppo

1. Chiudere Illustrator.
2. Copiare la cartella del repository, con `index.html` e la sottocartella `CSXS` direttamente al suo interno, in:

   ```text
   ~/Library/Application Support/Adobe/CEP/extensions/swatch-manager-illustrator/
   ```

3. Per consentire il caricamento del prototipo non firmato, eseguire in Terminale:

   ```bash
   defaults write com.adobe.CSXS.12 PlayerDebugMode 1
   ```

4. Se macOS ha aggiunto la quarantena alla cartella scaricata, rimuoverla dalla sola cartella del plugin:

   ```bash
   xattr -dr com.apple.quarantine "$HOME/Library/Application Support/Adobe/CEP/extensions/swatch-manager-illustrator"
   ```

5. Riaprire Illustrator e scegliere **Finestra → Estensioni → Swatch Manager**.

Installare una sola copia con questo identificativo di estensione. Se è già presente la cartella `swatch-manager-prototype`, aggiornare quella anziché creare una seconda installazione. Prima di sostituire i file, conservare il proprio `colors.json`: contiene le raccolte personali.

## Utilizzo

- **+ Raccolta**, **+ Colore**, **+ Sfumatura** aprono i moduli di inserimento.
- Scorrere verticalmente tra le raccolte e orizzontalmente sui colori. Con un mouse tradizionale, usare **Maiusc + rotella** per scorrere in orizzontale.
- Selezionare un campione per aprire i valori e i comandi. Un secondo clic sullo stesso campione, la × o Esc richiudono il dettaglio.
- **Modifica** apre un modulo con i valori del campione già compilati.
- La **matita** accanto al nome della raccolta permette di rinominarla.
- **Elimina campione** ed **Elimina** sulla raccolta richiedono conferma. La cancellazione riguarda il database del pannello, senza rimuovere i campioni dai documenti Illustrator.
- **↻**, in alto, rilegge le raccolte dal disco.
- **Ricarica pannello**, in basso, ricarica l’interfaccia dopo le modifiche al codice.

## Sviluppo

| File | Funzione |
| --- | --- |
| `index.html` | Struttura del pannello e finestre |
| `styles.css` | Grafica e adattamento alle dimensioni |
| `panel.js` | Interazioni, moduli e collegamento con Illustrator |
| `swatch-data.js` | Validazione, modifica e salvataggio dei dati |
| `colors.json` | Raccolte e campioni locali |
| `host.jsx` | Operazioni ExtendScript dentro Illustrator |
| `CSInterface.js` | Collegamento minimo con CEP |
| `CSXS/manifest.xml` | Compatibilità, runtime e dimensioni del pannello |

Le modifiche al manifest richiedono il riavvio di Illustrator. Il codice `host.jsx` viene riletto prima di ogni comando sui campioni.

## Limiti attuali

- HEX e CMYK vengono inseriti separatamente; non viene calcolata una conversione con profilo ICC. I valori CMYK vengono usati nei documenti CMYK quando presenti; negli altri casi viene usato l’HEX/RGB.
- Le sfumature usano colori HEX/RGB e posizioni percentuali; orientamento, opacità e sfumature a forma libera non sono gestiti dal modulo.
- I campioni dei documenti vengono ricercati per nome. La modifica di un colore nel pannello non aggiorna automaticamente un campione già presente nel documento; un campione esistente dello stesso nome viene riutilizzato.
- Riempimento e contorno sono pensati soprattutto per tracciati selezionati. Gruppi, testo e oggetti complessi richiedono ulteriori verifiche.
- Il progetto è un prototipo di sviluppo non firmato, senza pacchetto di distribuzione.

Il repository include le raccolte presenti al momento del caricamento. Le modifiche successive nel pannello vengono salvate nella cartella installata: non vengono sincronizzate automaticamente su GitHub.
