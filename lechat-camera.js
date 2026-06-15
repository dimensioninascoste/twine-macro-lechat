/**
 * SugarCube Macro: lechatCamera
 * Scatta una foto e invia a WordPress via REST API
 * 
 * Uso: <<lechatCamera "titolo" "commento">>
 * 
 * Parametri:
 *   - titolo: Titolo dell'immagine (opzionale)
 *   - commento: Commento/didascalia (opzionale)
 * 
 * Placeholder da sostituire:
 *   - WORDPRESS_REST_URL: URL endpoint REST WordPress (es. https://tuosito.it/wp-json/wp/v2/media)
 *   - WORDPRESS_AUTH_TOKEN: Token di autorizzazione Bearer
 *   - WORDPRESS_POST_ID: ID del post/pagina dove allegare l'immagine (opzionale)
 */

// Configurazione WordPress - SOSTITUIRE CON I TUOI VALORI
const WORDPRESS_CONFIG = {
    restUrl: 'WORDPRESS_REST_URL', // Es: https://tuosito.it/wp-json/wp/v2/media
    authToken: 'WORDPRESS_AUTH_TOKEN', // Token Bearer per autenticazione
    postId: 'WORDPRESS_POST_ID' // ID del post dove allegare (opzionale, commentare se non serve)
};

// Variabili globali per gestire lo stato della fotocamera
let cameraStream = null;
let videoElement = null;
let canvasElement = null;

// Funzione principale della macro
Macro.add('lechatCamera', {
    handler: function() {
        // Parsing parametri
        const title = this.args[0] || 'Foto da Twine';
        const comment = this.args[1] || '';
        
        // Crea l'interfaccia UI
        this.createCameraUI(title, comment);
    },
    
    createCameraUI: function(title, comment) {
        const output = this.output;
        
        // Pulisce l'output
        output.empty();
        
        // Crea il container principale
        const container = jQuery('<div>')
            .addClass('lechat-camera-container')
            .css({
                'text-align': 'center',
                'margin': '20px 0',
                'padding': '20px',
                'border': '2px solid #ccc',
                'border-radius': '8px',
                'background': '#f9f9f9'
            });
        
        // Titolo
        jQuery('<h3>')
            .text('Scatta una foto')
            .css('margin-top', '0')
            .appendTo(container);
        
        // Area video per l'anteprima
        videoElement = jQuery('<video>')
            .attr('autoplay', true)
            .attr('playsinline', true)
            .css({
                'width': '100%',
                'max-width': '640px',
                'border': '1px solid #999',
                'border-radius': '4px',
                'background': '#000'
            })
            .appendTo(container);
        
        // Canvas per catturare l'immagine
        canvasElement = jQuery('<canvas>')
            .css('display', 'none')
            .appendTo(container);
        
        // Pulsanti
        const buttonContainer = jQuery('<div>')
            .css({'margin': '15px 0'})
            .appendTo(container);
        
        const captureBtn = jQuery('<button>')
            .text('📸 Scatta Foto')
            .css({
                'padding': '10px 20px',
                'margin': '0 10px',
                'background': '#4CAF50',
                'color': 'white',
                'border': 'none',
                'border-radius': '4px',
                'cursor': 'pointer',
                'font-size': '16px'
            })
            .on('click', () => this.captureAndUpload(title, comment))
            .appendTo(buttonContainer);
        
        const closeBtn = jQuery('<button>')
            .text('❌ Chiudi')
            .css({
                'padding': '10px 20px',
                'margin': '0 10px',
                'background': '#f44336',
                'color': 'white',
                'border': 'none',
                'border-radius': '4px',
                'cursor': 'pointer',
                'font-size': '16px'
            })
            .on('click', () => this.stopCamera())
            .appendTo(buttonContainer);
        
        // Status message
        const statusDiv = jQuery('<div>')
            .addClass('lechat-camera-status')
            .css({
                'margin-top': '15px',
                'padding': '10px',
                'min-height': '24px',
                'color': '#666'
            })
            .text('Attivazione fotocamera...')
            .appendTo(container);
        
        // Aggiungi al DOM
        output.append(container);
        
        // Avvia la fotocamera
        this.startCamera(statusDiv);
    },
    
    startCamera: function(statusDiv) {
        // Verifica se la fotocamera è già attiva
        if (cameraStream) {
            statusDiv.text('Fotocamera già attiva');
            return;
        }
        
        // Verifica supporto API
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            statusDiv.text('Errore: API fotocamera non supportata');
            return;
        }
        
        // Richiesta accesso fotocamera
        navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'environment', // Preferisce la fotocamera posteriore
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        })
        .then(stream => {
            cameraStream = stream;
            videoElement[0].srcObject = stream;
            statusDiv.text('Fotocamera attiva - Pronta per scattare');
            
            // Imposta le dimensioni del canvas
            videoElement.on('loadedmetadata', () => {
                canvasElement[0].width = videoElement[0].videoWidth;
                canvasElement[0].height = videoElement[0].videoHeight;
            });
        })
        .catch(error => {
            console.error('Errore accesso fotocamera:', error);
            let errorMsg = 'Errore accesso fotocamera';
            
            if (error.name === 'NotAllowedError') {
                errorMsg = 'Accesso negato: autorizza l\'accesso alla fotocamera';
            } else if (error.name === 'NotFoundError') {
                errorMsg = 'Nessuna fotocamera trovata';
            } else if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
                errorMsg = 'HTTPS richiesto per accedere alla fotocamera';
            }
            
            statusDiv.text(errorMsg).css('color', 'red');
        });
    },
    
    stopCamera: function() {
        if (cameraStream) {
            // Ferma tutti i track della fotocamera
            cameraStream.getTracks().forEach(track => {
                track.stop();
            });
            
            // Svuota il srcObject del video
            if (videoElement && videoElement[0]) {
                videoElement[0].srcObject = null;
            }
            
            cameraStream = null;
            
            // Aggiorna lo status
            jQuery('.lechat-camera-status').text('Fotocamera spenta').css('color', '#666');
        }
    },
    
    captureAndUpload: function(title, comment) {
        const statusDiv = jQuery('.lechat-camera-status');
        
        if (!cameraStream) {
            statusDiv.text('Errore: Fotocamera non attiva').css('color', 'red');
            return;
        }
        
        try {
            // Disegna il frame corrente del video sul canvas
            const video = videoElement[0];
            const canvas = canvasElement[0];
            const ctx = canvas.getContext('2d');
            
            // Imposta le dimensioni del canvas al video
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            // Disegna l'immagine
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // SPEGNIMO SUBITO LA FOTOCAMERA DOPO LO SCATTO
            this.stopCamera();
            
            // Mostra anteprima
            statusDiv.text('Elaborazione immagine...').css('color', '#2196F3');
            
            // Converti canvas in blob
            canvas.toBlob(blob => {
                this.uploadToWordPress(blob, title, comment, statusDiv);
            }, 'image/jpeg', 0.9); // Qualità 90%
            
        } catch (error) {
            console.error('Errore durante la cattura:', error);
            statusDiv.text('Errore durante la cattura: ' + error.message).css('color', 'red');
            this.stopCamera();
        }
    },
    
    uploadToWordPress: function(blob, title, comment, statusDiv) {
        statusDiv.text('Caricamento su WordPress...').css('color', '#2196F3');
        
        // Crea FormData per l'upload
        const formData = new FormData();
        formData.append('file', blob, title + '.jpg');
        formData.append('title', title);
        formData.append('alt_text', comment);
        formData.append('caption', comment);
        formData.append('description', comment);
        
        // Se c'è un post ID, allega l'immagine al post
        if (WORDPRESS_CONFIG.postId) {
            formData.append('post', WORDPRESS_CONFIG.postId);
        }
        
        // Upload via REST API WordPress
        jQuery.ajax({
            url: WORDPRESS_CONFIG.restUrl,
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + WORDPRESS_CONFIG.authToken,
                'Content-Disposition': 'attachment; filename="' + encodeURIComponent(title) + '.jpg"'
            },
            data: formData,
            processData: false,
            contentType: false,
            timeout: 30000,
            
            success: (response) => {
                statusDiv.text('✅ Foto caricata con successo!').css('color', '#4CAF50');
                console.log('Risposta WordPress:', response);
                
                // Mostra il link all'immagine
                if (response.source_url) {
                    const link = jQuery('<div>')
                        .css({'margin-top': '10px'})
                        .append(jQuery('<a>')
                            .attr('href', response.source_url)
                            .attr('target', '_blank')
                            .text('Visualizza immagine su WordPress'));
                    statusDiv.parent().append(link);
                }
                
                // Trigger evento per SugarCube
                if (typeof window.lechatCameraSuccess === 'function') {
                    window.lechatCameraSuccess(response, title, comment);
                }
            },
            
            error: (xhr, status, error) => {
                console.error('Errore upload:', xhr.responseText);
                let errorMsg = 'Errore caricamento: ' + error;
                
                if (xhr.status === 401) {
                    errorMsg = 'Errore autenticazione: token non valido';
                } else if (xhr.status === 403) {
                    errorMsg = 'Accesso negato: verifica permessi token';
                } else if (xhr.status === 0) {
                    errorMsg = 'Errore di connessione: verifica URL endpoint';
                }
                
                statusDiv.text('❌ ' + errorMsg).css('color', 'red');
                
                // Trigger evento errore
                if (typeof window.lechatCameraError === 'function') {
                    window.lechatCameraError(xhr, status, error);
                }
            }
        });
    }
});

// Macro aggiuntiva per verificare lo stato della fotocamera
Macro.add('lechatCameraStatus', {
    handler: function() {
        const status = cameraStream ? 'ATTIVA' : 'SPENTA';
        this.output.append(status);
    }
});

// Macro per fermare la fotocamera manualmente
Macro.add('lechatCameraStop', {
    handler: function() {
        if (typeof this.parent !== 'undefined' && this.parent.stopCamera) {
            this.parent.stopCamera();
        }
        this.output.append('Fotocamera fermata');
    }
});

// CSS aggiuntivo per la macro
jQuery(() => {
    const style = document.createElement('style');
    style.textContent = `
        .lechat-camera-container {
            max-width: 800px;
            margin: 20px auto;
        }
        .lechat-camera-container video {
            max-height: 480px;
        }
        @media (max-width: 768px) {
            .lechat-camera-container video {
                max-height: 320px;
            }
        }
    `;
    document.head.appendChild(style);
});

// Messaggio di avviso se non HTTPS (solo in sviluppo)
if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    console.warn('⚠️ Attenzione: Per accedere alla fotocamera è necessario HTTPS o localhost');
}
