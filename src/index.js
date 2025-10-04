const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, delay } = require("baileys");
const QRcode = require("qrcode");

let lecturaQr = null;

async function conectarConWhatsapp() {

    //conectar con whatsapp
    const { state, saveCreds } = await useMultiFileAuthState("auth_info_baileys");

    const sock = makeWASocket({
        auth: state
    })

    sock.ev.on("creds.update", saveCreds)

    //conexion + qr
    sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (connection === 'close') {
            const puedeConectarse = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (puedeConectarse) {
                conectarConWhatsapp()
            }
        }
        else if (connection === 'open') {
            console.log("conexion abierta...");
        }

        if (qr) {
            lecturaQr = await QRcode.toDataURL(qr);
            console.log(await QRcode.toString(qr, { type: 'terminal', small: true }));
        }
    });

    //recibir y enviar mensajes
    //reciben mensajes salientes y entrantes
    sock.ev.on("messages.upsert", async (event) => {
        console.log(event);
        for (const m of event.messages) {
            console.log(m);

            const id = m.key.remoteJid;

            if (event.type != 'notify' || m.key.fromMe || id.includes("@g.us") || id.includes("@broadcast")) {
                return true;
            }

            const mensaje = m.message.conversation || m.message?.extendedTextMessage?.text;
            const nombre = m.pushName;

            //leer mensajes
            await sock.readMessages([m.key]);

            //escribiendo
            await delay(100);
            await sock.sendPresenceUpdate("recording", id);
            await delay(500);
            await sock.sendPresenceUpdate("composing", id);
            await delay(100);

            if (["Hola", "Menu", "MENU", "Menú", "menu"].includes(mensaje)) {
                await sock.sendMessage(id, { text: `Hola *${nombre}* en que te puedo ayudar😁😁😎 Selecciona una opcion \n 🪶A: mensaje de texto \n 🪶B: mensaje de texto 2 \n 🪶C: Mencion \n 🪶D: Ubicacion \n 🪶E: Encuesta \n 🪶F: Contacto \n 🪶G: Reacciones \n 🪶H: Links \n 🪶I: Imagenes \n 🪶J: Imagenes Caption \n 🪶K: Videos \n 🪶L: Documentos \n 🪶M: Audios` });

            } else if (["A", "a"].includes(mensaje)) {
                await sock.sendMessage(id, { text: 'soy A' })
            } else if (["B", "b"].includes(mensaje)) {
                await sock.sendMessage(id, { text: 'respondiendo a su mensaje' }, { quoted: m })
            } else if (["C", "c"].includes(mensaje)) {
                await sock.sendMessage(id, { text: 'Hola @76588737 este es un mensaje tipo mencion', mentions: ['59176588737@s.whastapp.net'] }, { quoted: m })
            } else if (["D", "d"].includes(mensaje)) {
                await sock.sendMessage(id, {
                    location: {
                        degreesLatitude: 24.121231,
                        degreesLongitude: 55.1121221,
                        address: 'Av. Ceja calle 4'
                    }
                });
            } else if (["E", "e"].includes(mensaje)) {
                await sock.sendMessage(id, {
                    poll: {
                        name: 'Mi encuesta Cual prefieres',
                        values: ['java', 'php'],
                        selectableCount: 1,
                        toAnnouncementGroup: false //or true
                    }
                })
            } else if (["F", "f"].includes(mensaje)) {
                const vscard = 'BEGIN:VCARD\n'
                'VERSION:3.0\n' +
                    'FN:Willy\n' +                     // Full name
                    'TEL;type=CELL;type=VOICE;waid=573001234567:+57 300 123 4567\n' + // Reemplaza con número real
                    'END:VCARD';

                await sock.sendMessage(id, {
                    contacts: {
                        displayName: 'willy',
                        contacts: [{ vscard }]
                    }
                })
            } else if (["G", "g"].includes(mensaje)) {
                await sock.sendMessage(id, {
                    react: {
                        text: '❤️',
                        key: m.key
                    }
                })
            } else if (["H", "h"].includes(mensaje)) {
                await sock.sendMessage(id, { text: 'https://facebook.com' })
            } else if (["I", "i"].includes(mensaje)) {
                await sock.sendMessage(id, {
                    image: {
                        url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSfquSHVDllQxcDOTqp-YQDvcByXJOJwQn4xg&s'
                    }
                })
            } else if (["J", "j"].includes(mensaje)) {
                await sock.sendMessage(id, {
                    image: {
                        url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSfquSHVDllQxcDOTqp-YQDvcByXJOJwQn4xg&s'
                    },
                    caption: 'participa este octubre'
                });
            } else if (["K", "k"].includes(mensaje)) {
                await sock.sendMessage(id, {
                    video: {
                        url: './media/video.mp4'
                    }
                })
            } else if (["L", "l"].includes(mensaje)) {
                await sock.sendMessage(id, { document: { url: './media/doc.pdf' } }, { quoted: m })
            } else {
                await sock.sendMessage(id, { text: 'Opcion invalida' })
            }
        }
    })
}

conectarConWhatsapp()