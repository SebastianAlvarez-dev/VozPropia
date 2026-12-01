# VozPropia — React y Vite

## Iniciar

Requiere Node.js. En esta carpeta ejecuta:

```powershell
npm install
npm run dev
```

Abre la dirección local que indique la terminal. Para detener el servidor usa Ctrl+C. Para comprobar la compilación ejecuta `npm run build`.

La interfaz y su lógica están organizadas en componentes React. Se requiere iniciar sesión para acceder al comunicador; las preferencias de la cuenta se guardan en Supabase. Los datos locales anteriores se conservan en el navegador; la importación desde Cuenta ya no está disponible. El almacenamiento es distinto entre `file://` y cada dirección y puerto HTTP, por lo que los datos de otro origen no se transfieren automáticamente. Utiliza solo datos ficticios: el almacenamiento no protege información personal o de salud.

## Estado del proyecto

- Inicio, cuenta y comunicador tienen rutas distintas. El menú de accesibilidad está disponible también en el inicio de sesión.
- El comunicador permite seleccionar frases con iconos, escribir y editar el mensaje, reproducirlo explícitamente y detener la voz. Permite guardar frases propias y preferencias de voz localmente o en la cuenta activa. Las voces dependen del dispositivo.
- En modo local el mensaje se conserva durante la sesión de la pestaña; en modo de cuenta se mantiene en memoria hasta cambiar de perfil o recargar. Las frases locales se comparten en el navegador; las de cuenta se restringen según los permisos.
- Los botones de ayuda no llaman ni envían avisos a servicios de emergencia. Los pictogramas del tablero son imágenes originales generadas para esta propuesta, no un banco validado; las frases personalizadas usan un icono genérico.
- Se puede editar y ordenar el vocabulario, ensayar con un modo de prueba, ajustar el intervalo de barrido y seleccionar opciones con un pulsador que envíe Espacio o Intro. El dictado depende del navegador, solicita permiso al usuario y podría enviar audio a un servicio externo. Estas funciones requieren pruebas con dispositivos y usuarios.
- El historial se guarda de forma explícita: con cuenta solo el titular puede gestionarlo y puede autorizar separadamente la lectura a una cuenta de apoyo; sin cuenta queda visible en el navegador compartido. El modo de prueba mantiene en memoria los cambios del tablero, voz, barrido, preferencias y accesibilidad; al salir se descartan y no se modifica el historial.
- Es posible crear categorías y botones, editarlos, usar imágenes PNG, JPEG o WebP propias de hasta 100 KB por imagen, organizarlos, revisar una vista previa, cancelar o confirmar su guardado. El tablero completo admite hasta 1 MB. Las imágenes se guardan como parte del tablero, localmente o en Supabase. En una cuenta compartida, la persona titular debe guardar el primer tablero antes de que la cuenta autorizada pueda editarlo. La confirmación de pantalla no verifica quién la pulsa físicamente.
- Las preferencias de comunicación permiten elegir la categoría inicial, la visibilidad de sugerencias y la presentación del tablero. Las categorías personales guardadas aparecen junto a las categorías iniciales y se pueden seleccionar como categoría de inicio. La opción Texto oculta las imágenes; Pictogramas y texto muestra ambas. Ningún ajuste se deduce de una discapacidad. El titular debe guardar primero sus preferencias para que el apoyo autorizado pueda modificarlas.
- El barrido permite guardar intervalo, sentido y orden de los grupos de botones. Las sugerencias locales usan reglas; opcionalmente se pueden solicitar propuestas de IA con confirmación explícita.
- Hay un prototipo experimental de mirada con cámara web y WebGazer. Se solicita acceso al iniciar, se calibra con ayuda en nueve puntos y la selección requiere pulsar el botón con Espacio, Intro o un pulsador compatible. La cámara se detiene al cerrar la sección, salir de la pestaña o cambiar de página. Los archivos del modelo se sirven desde el proyecto; el video se procesa localmente y no se guarda la calibración entre sesiones. En una prueba con cámara integrada se completó la calibración de nueve puntos. La precisión y la selección todavía requieren una comprobación concluyente con la persona usuaria y un pulsador físico.
- La aplicación usa autenticación y reglas de acceso para las cuentas, pero aún no está validada para datos personales o de salud. No se ha verificado el cumplimiento completo de WCAG ni realizado pruebas con personas usuarias.

Para verificar la lógica ejecuta `node --test src/*.test.js`. Para publicar con rutas como `/comunicador`, el servidor deberá devolver `index.html` para rutas de la aplicación.

### Dependencia del prototipo de mirada

El proyecto usa WebGazer 3.5.3 de Brown WebGazer Team, distribuido bajo GPL-3.0-or-later; los archivos de MediaPipe incluidos declaran Apache-2.0. Consulta la [licencia de WebGazer](https://github.com/brownhci/WebGazer/blob/master/LICENSE.md) antes de distribuir el proyecto. La biblioteca ya no tiene mantenimiento oficial garantizado. `vite.config.js` sirve el código y los modelos locales y ajusta la advertencia de origen seguro de WebGazer para reconocer `127.0.0.1` como origen local. La descarga de dependencias se realiza durante `npm install`; la cámara y el modelo se activan solo cuando se solicita desde el comunicador. El prototipo no está validado para uso clínico.

## Límites de la versión actual frente a F2

Esta es una versión en desarrollo y no una aplicación lista para uso clínico o con información sensible. El usuario del comunicador debe seleccionar explícitamente reproducir; no hay avisos automáticos de emergencia. El modo de prueba no guarda historial.

- RF-01, RF-02 y RF-04 a RF-06: es posible editar palabras, seleccionar mensajes rápidos y usar la voz; faltan pictogramas validados y pruebas con personas usuarias.
- RF-03: sugerencias locales y propuestas de IA opcionales con consentimiento; la integración real requiere clave y pruebas adicionales.
- RF-07 y RF-08: historial y autorización de apoyo implementados; el titular puede autorizar la lectura por separado; el apoyo no puede modificar el historial. Falta validar el flujo completo con cuentas reales en el navegador.
- RF-09 a RF-11 y RF-14 a RF-15: hay categorías y botones configurables con imágenes propias y preferencias de comunicación editables por el apoyo autorizado. El perfil personal y la información de discapacidad siguen siendo privados para su titular. La confirmación física de U1 no puede verificarse desde el sistema.
- RF-12, RF-16 y RF-19: el modo de prueba permite cambios temporales y un mensaje de voz de prueba; falta probar todos los métodos de acceso. El dictado se desactiva durante la práctica. Por decisión del usuario, la IA se puede usar con confirmación y envía texto a un servicio externo: esto no cumple la condición de RF-16 de no enviar mensajes de prueba y debe aclararse en la documentación académica.
- RF-13: ante un error al cargar la cuenta propia, se ofrece un cambio explícito a los datos locales del navegador. Son datos independientes y no se sincronizan automáticamente; falta validar este flujo sin conexión y cubrir otros fallos.
- RF-17 y RF-21: el tablero permite vista previa, guardado y cancelación; falta verificar con personas usuarias la confirmación de cambios de terceros.
- RF-18: barrido con tiempo, sentido y orden de grupos configurables, guardado y restauración; se verificó la activación con Espacio, falta probar con pulsador físico.
- RF-20: hay una página de ayuda con instrucciones básicas; falta validarla con personas usuarias.
- RF-22: hay un prototipo experimental de cámara y calibración; faltan pruebas completas con cámara real, personas usuarias y pulsador físico, así como medir la precisión.
- RF-23: dictado experimental sujeto al soporte y permisos del navegador; falta validación de voz residual con usuarios.

## Cuentas y preferencias en Supabase

La sección Cuenta permite registro, inicio de sesión, recuperación y cierre de sesión. Con una cuenta activa, el menú y el comunicador utilizan preferencias de esa cuenta. Las fichas anteriores siguen guardadas localmente y no son cuentas; la interfaz de importación se retiró de Cuenta.

Para activar Google o GitHub, configura el proveedor en Authentication > Sign In / Providers del panel de Supabase con las credenciales OAuth obtenidas de Google Cloud o GitHub. Registra como callback del proveedor la URL `https://<project-ref>.supabase.co/auth/v1/callback` y agrega las URL locales de retorno a Authentication > URL Configuration (por ejemplo, `http://127.0.0.1:5187/cuenta` y `http://localhost:5173/cuenta`). Consulta las guías oficiales de Supabase para [Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) y [GitHub](https://supabase.com/docs/guides/auth/social-sign-in/auth-github). Los secretos OAuth se guardan solo en Supabase, nunca en el código ni en variables Vite. Los botones informan si el proveedor aún no está configurado.

El correo de confirmación requiere que el proyecto pueda enviarlo. El servicio predeterminado de Supabase tiene límites y restringe destinatarios; para uso general se necesita configurar [SMTP propio](https://supabase.com/docs/guides/auth/auth-smtp). Un error por límite de correo no significa que la cuenta haya sido confirmada.

Los permisos de apoyo se conceden en Cuenta mediante el identificador de la cuenta de apoyo. Una cuenta autorizada selecciona el perfil compartido desde Cuenta para modificar ajustes y vocabulario. La autorización puede revocarse; la cuenta de apoyo no accede a datos del perfil personal; solo puede leer el historial si el titular autoriza ese permiso adicional. Al revocar el apoyo se revoca también la lectura. En modo de apoyo, la reproducción requiere pulsar el botón y la solicitud de IA requiere confirmación; el sistema no puede verificar quién maneja físicamente una sesión. Los perfiles descriptivos (familiar/profesional) no conceden permiso por sí solos.

Para trabajar en otra computadora, copia `.env.example` a `.env.local` y coloca la URL y la clave publicable del proyecto Supabase. Nunca incluyas claves secretas o de servicio en el frontend. El esquema está documentado en `supabase/vozpropia.sql`.

**Configuración necesaria de correo y URL:** en Supabase Auth hay que registrar la URL del servidor de desarrollo (por ejemplo `http://127.0.0.1:5187/cuenta`) como URL de redirección, y configurar la URL principal apropiada. El correo predeterminado de Supabase solo envía a direcciones autorizadas del equipo y tiene límites; para enviar confirmación y recuperación a otras personas se necesita configurar SMTP externo. No se ha verificado el envío real de esos correos. Usa siempre el mismo puerto/origen al probar enlaces y datos locales.

Los esquemas adicionales se encuentran en `supabase/historial.sql`, `supabase/tableros.sql` y `supabase/comunicacion.sql`. Se comprobó el aislamiento del historial y la concesión y revocación del tablero y las preferencias mediante pruebas SQL transaccionales con identidades ficticias. No se ha probado todavía el flujo completo desde dos cuentas reales en el navegador.

No se ha evaluado esta solución para información real de salud; continúa usando datos ficticios. Sin conexión, los cambios en cuentas no se guardan y deben reintentarse. El modo local no comparte datos con las cuentas y no proporciona privacidad ni permisos seguros.


## Sugerencias opcionales con IA

En una terminal ejecuta `npm run dev`. En otra terminal local configura `GROQ_API_KEY` como variable de entorno (sin compartirla ni guardarla en el código) y ejecuta `npm run ai`. Opcionalmente, `GROQ_MODEL` cambia el modelo; el valor predeterminado es `openai/gpt-oss-20b`. El servidor escucha solo en 127.0.0.1:8787 y Vite redirige las solicitudes locales. La integración se usa desde el servidor de desarrollo, no desde `vite preview`.

El botón pide confirmación antes de enviar únicamente el texto actual a Groq; las solicitudes están sujetas a la cuota y facturación configuradas y pueden tener costo. Las propuestas reemplazan el borrador para poder editarlas y nunca se reproducen automáticamente. Sin servidor, clave o conexión se conservan las sugerencias locales. No envíes información sensible.

La migración adicional es `supabase/permiso_historial.sql`. En la base configurada se comprobó mediante una transacción revertida con identidades ficticias la lectura autorizada, la denegación de inserción y borrado, y ambas revocaciones. Las pruebas automáticas de Groq usan respuestas simuladas; también se comprobó una solicitud real con texto ficticio desde el comunicador. La selección con pulsador físico y el lector de pantalla siguen sin validarse. Ejecuta `node --test src/*.test.js tests/*.test.js` para las pruebas existentes.

### Configurar la clave de Groq

Crea tu clave en https://console.groq.com/keys y consulta la cuota disponible del proyecto. No envíes la clave por mensajes ni la incluyas en archivos del frontend. En una ventana personal de PowerShell, ejecuta:

```powershell
cd D:\Descargas\VozPropia-React
$clave = Read-Host "Pega tu clave de Groq" -AsSecureString
$env:GROQ_API_KEY = [System.Net.NetworkCredential]::new("", $clave).Password
Remove-Variable clave
npm run ai
```

En otra ventana, inicia `npm run dev` desde la carpeta del proyecto y abre la dirección mostrada. La variable solo dura mientras esté abierta la primera ventana. Al cambiar de clave, reinicia el servidor de IA. No introduzcas datos reales o sensibles.

El perfil se guarda tras una confirmación; su tipo se puede cambiar una vez cada seis meses, con control en la base de datos. Los demás datos se pueden corregir en cualquier momento. Para nuevas autorizaciones de apoyo, ambas cuentas necesitan perfiles completos y la cuenta de apoyo debe declarar un perfil de cuidador o profesional; esa declaración no verifica identidad ni credenciales. El permiso de lectura del historial se concede y revoca por separado. El esquema de estas reglas está en `supabase/perfiles_apoyo.sql`.
