# Trunks-bot

Un bot de WhatsApp con temática de Trunks (Dragon Ball Z) hecho en TypeScript usando Baileys.

Características:
- Conexión con QR (muestra el QR en terminal).
- Comando `.menu` que muestra un menú con estilo DBZ/Trunks.
- Bienvenida automática en grupos con mención al nuevo participante.
- Guardado de credenciales en `session/` (esta carpeta está en .gitignore).

Requisitos
- Node.js 18+ recomendado
- npm o yarn

Instalación
1. Clona o copia este repositorio en tu máquina.
2. Instala dependencias:
   ```bash
   npm install
   # o
   # yarn
   ```
3. Copia el archivo de ejemplo y completa las variables:
   ```bash
   cp .env.example .env
   # editar .env y ajustar BOT_NAME, OWNER_NAME si quieres
   ```
4. Ejecuta en modo desarrollo (recomendado para pruebas):
   ```bash
   npm run dev
   ```
   Verás un QR en la terminal; escanéalo con tu WhatsApp para conectar el bot.

5. Para producción:
   ```bash
   npm run build
   npm start
   ```

Notas importantes
- La carpeta `session/` se crea automáticamente y guarda las credenciales; está listada en `.gitignore` — NO la subas al control de versiones.
- No subas tu `.env`. Usa `.env.example` como plantilla.
- Puedes personalizar el mensaje de bienvenida y el menú en `index.ts`.

Extensiones sugeridas
- Añadir comandos adicionales (ej. .help, .ping, comandos de administración).
- Manejo avanzado de permisos en grupos.
- Persistencia (base de datos) para configuración por grupo.

Licencia
MIT
