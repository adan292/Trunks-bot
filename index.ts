import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  makeInMemoryStore,
  WASocket
} from '@whiskeysockets/baileys'
import qrcode from 'qrcode-terminal'
import * as dotenv from 'dotenv'
dotenv.config()

const BOT_NAME = process.env.BOT_NAME || 'Trunks-bot'
const OWNER = process.env.OWNER_NAME || 'Trunks'
const SESSION_FOLDER = './session' // esta carpeta se ignora en .gitignore

const store = makeInMemoryStore({})

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_FOLDER)

  const sock: WASocket = makeWASocket({
    auth: state,
    printQRInTerminal: false, // mostramos QR manualmente
    logger: { level: 'info' },
  })

  // Guardar credenciales cuando se actualicen
  sock.ev.on('creds.update', saveCreds)

  // Mantener el store actualizado
  store.bind(sock.ev)

  // Conexión y QR
  sock.ev.on('connection.update', (update: any) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      console.log('\n[QR] Escanea este código con tu WhatsApp para conectar:')
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'open') {
      console.log(`[${BOT_NAME}] Conectado correctamente. ¡Kamehameha!`)
    }

    if (connection === 'close') {
      const reason = (lastDisconnect?.error?.output?.statusCode) ?? null
      console.log(`[${BOT_NAME}] Conexión cerrada. Razón:`, lastDisconnect?.error || reason)
      // Intentar reconectar salvo que haya sido un logout
      if (reason !== DisconnectReason.loggedOut) {
        console.log(`[${BOT_NAME}] Intentando reconectar...`)
        startBot().catch((e) => console.error('[reconnect error]', e))
      } else {
        console.log('[INFO] Sesión desconectada (logged out). Borra la carpeta session/ y reescanea el QR.')
      }
    }
  })

  // Manejo de mensajes entrantes
  sock.ev.on('messages.upsert', async (m: any) => {
    try {
      if (m.type !== 'notify') return
      const msg = m.messages[0]
      if (!msg.message) return
      if (msg.key && msg.key.remoteJid === 'status@broadcast') return
      if (msg.key.fromMe) return // ignorar mensajes enviados por el propio bot

      // Extraer texto del mensaje (varias formas)
      let text = ''
      const message = msg.message
      if (message.conversation) text = message.conversation
      else if (message.extendedTextMessage?.text) text = message.extendedTextMessage.text
      else if (message.imageMessage?.caption) text = message.imageMessage.caption
      else if (message.videoMessage?.caption) text = message.videoMessage.caption

      const from = msg.key.remoteJid
      const sender = msg.key.participant ?? msg.key.remoteJid // en grupos, participant; si no, remoteJid

      if (!text) return

      const trimmed = text.trim()

      // Comando .menu
      if (trimmed === '.menu') {
        const menuText = buildTrunksMenu(sender)
        await sock.sendMessage(from, { text: menuText, mentions: [sender] })
        return
      }

      // Comando .ping -> mide latencia básica
      if (trimmed === '.ping') {
        try {
          const start = Date.now()
          // Enviamos un mensaje temporal para medir RTT (round-trip)
          await sock.sendMessage(from, { text: '🏓 Ping...', mentions: [sender] })
          const latency = Date.now() - start
          await sock.sendMessage(from, { text: `🏓 Pong! Latencia aproximada: ${latency}ms`, mentions: [sender] })
        } catch (e) {
          console.error('[ping error]', e)
        }
        return
      }

      // Respuesta por defecto a menciones directas (opcional, ligero)
      if (trimmed.toLowerCase().includes(BOT_NAME.toLowerCase()) || trimmed.toLowerCase().includes('trunks-bot')) {
        const reply = `¡Heh! ${OWNER} me invocó desde el futuro. Si quieres el menú escribe * .menu *`
        await sock.sendMessage(from, { text: reply, mentions: [sender] })
      }
    } catch (err) {
      console.error('[message handler error]', err)
    }
  })

  // Bienvenida automática en grupos con mención
  sock.ev.on('group-participants.update', async (update: any) => {
    try {
      const groupId: string = update.id
      const participants: string[] = update.participants || []
      // acciones: 'add', 'remove', 'promote', 'demote'
      if (update.action === 'add') {
        for (const p of participants) {
          const welcome = buildTrunksWelcome(p, groupId)
          await sock.sendMessage(groupId, { text: welcome, mentions: [p] })
        }
      }
      // (Opcional) despedida al salir
      if (update.action === 'remove') {
        for (const p of participants) {
          const bye = `¡Hasta luego, viajero! Que tus batallas sean épicas. — ${BOT_NAME}`
          await sock.sendMessage(groupId, { text: bye, mentions: [p] })
        }
      }
    } catch (err) {
      console.error('[group-participants.update error]', err)
    }
  })
}

// Genera un mensaje de menú con estilo DBZ/Trunks
function buildTrunksMenu(userJid: string) {
  const userTag = formatMention(userJid)
  return [
    `⚔️ ${userTag} — Bienvenido/a al menú de ${process.env.BOT_NAME || 'Trunks-bot'} ⚔️`,
    '',
    'Soy Trunks, viajero del tiempo y tu asistente de batalla. Aquí están los comandos básicos:',
    '',
    '• .menu - Muestra este menú',
    '• .ping - Mide la latencia del bot',
    '• (próximos comandos) - añadir comandos personalizados aquí',
    '',
    'Nota: Estoy hecho para proteger este grupo de amenazas temporales... y para un poco de estilo DBZ 💥',
    '',
    `Si necesitas ayuda, menciona a ${process.env.OWNER_NAME || 'Trunks'}. ¡Fuerza del futuro!`
  ].join('\n')
}

// Mensaje de bienvenida con mención y estilo Trunks
function buildTrunksWelcome(participantJid: string, groupId?: string) {
  const mention = formatMention(participantJid)
  const groupPart = groupId ? `en este grupo` : ''
  return [
    `🌌 ¡Un nuevo guerrero aparece!`,
    '',
    `Bienvenido ${mention} ${groupPart}. Yo soy ${process.env.BOT_NAME || 'Trunks-bot'}, custodio temporal.`,
    '',
    'Prepárate: entrenamientos, estrategias y alguna que otra historia del futuro te aguardan.',
    '',
    'Escribe * .menu * para ver lo que puedo hacer. ¡No olvides presentarte! ⚔️'
  ].join('\n')
}

// formatea un mention @user (texto que debe incluir el identificador sin '@s.whatsapp.net')
function formatMention(jid: string) {
  // jid suele ser '123456789@s.whatsapp.net'
  const id = jid.split('@')[0]
  return `@${id}`
}

// Iniciar el bot
startBot().catch((err) => {
  console.error('[startup error]', err)
  process.exit(1)
})
