# Twine Macro LeChat - Camera Upload

Macro SugarCube per scattare foto e caricarle su WordPress tramite REST API.

## Installazione

1. Copia il file `lechat-camera.js` nella cartella delle macro del tuo progetto Twine (di solito `macros/`)
2. Includi il file nel tuo progetto SugarCube:
   ```html
   <script src="macros/lechat-camera.js"></script>
   ```

## Configurazione WordPress

Prima di usare la macro, devi configurare i placeholder nel file `lechat-camera.js`:

```javascript
const WORDPRESS_CONFIG = {
    restUrl: 'https://tuosito.it/wp-json/wp/v2/media',
    authToken: 'IL_TUO_BEARER_TOKEN',
    postId: 'ID_DEL_POST' // Opzionale
};
```

### Come ottenere il token di autorizzazione:

1. Installa il plugin **JWT Authentication for WP REST API** su WordPress
2. Ottieni il token tramite: `https://tuosito.it/wp-json/jwt-auth/v1/token`
3. Usa il token restituito come `authToken`

### Alternative per l'autenticazione:
- **Application Passwords** (WordPress 5.6+): Crea una password applicazione e usa Basic Auth
- **OAuth**: Configura OAuth 1.0a con un plugin come "WP OAuth Server"

## Uso

### Macro principale
```
<<lechatCamera "Titolo Foto" "Commento o didascalia">>
```

**Parametri:**
- `titolo` (opzionale): Titolo dell'immagine su WordPress
- `commento` (opzionale): Didascalia/descrizione dell'immagine

**Esempi:**
```
// Con entrambi i parametri
<<lechatCamera "Paesaggio" "Foto scattata durante l'avventura">>

// Solo titolo
<<lechatCamera "Ritratto">>

// Senza parametri (usa valori predefiniti)
<<lechatCamera>>
```

### Macro ausiliarie

```
// Verifica lo stato della fotocamera
Stato: <<lechatCameraStatus>>

// Ferma manualmente la fotocamera
<<lechatCameraStop>>
```

## Funzionalità

- ✅ Accesso alla fotocamera del dispositivo
- ✅ Anteprima in tempo reale
- ✅ Scatto foto con un click
- ✅ **Fotocamera spenta IMMEDIATAMENTE dopo lo scatto** (come richiesto)
- ✅ Upload automatico a WordPress
- ✅ Gestione errori e messaggi di stato
- ✅ Supporto per titolo e commento
- ✅ Adattamento responsive

## Requisiti

- **HTTPS**: Il sito deve essere servito tramite HTTPS (o localhost in sviluppo)
- **Browser moderno**: Supporto per `navigator.mediaDevices.getUserMedia`
- **WordPress**: REST API abilitata e token di autenticazione configurato

## Personalizzazione

Puoi modificare:
- Le dimensioni dell'immagine in `video` constraints
- La qualità JPEG in `canvas.toBlob()` (attualmente 0.9 = 90%)
- Lo stile CSS nel file JavaScript
- I parametri aggiuntivi per l'upload WordPress

## Eventi JavaScript

La macro espone due funzioni globali per gestire eventi:

```javascript
// Chiamato dopo upload successo
window.lechatCameraSuccess = function(response, title, comment) {
    console.log('Upload completato:', response);
};

// Chiamato in caso di errore
window.lechatCameraError = function(xhr, status, error) {
    console.error('Errore upload:', error);
};
```

## Note di sicurezza

- Il token di autenticazione è visibile nel codice sorgente - usa token con permessi limitati
- Considera l'uso di HTTPS per proteggere la trasmissione dei dati
- Non memorizzare il token nel repository pubblico

## Esempio completo

```html
<!-- Nel tuo passaggio Twine -->
Scatta una foto del tuo progresso:

<<lechatCamera "Progresso Avventura" "Foto scattata al livello 3">>

<<if _result>>
    [[Continua]]
<</if>>
```
