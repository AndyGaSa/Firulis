# Gajito a gajito

Agenda móvil privada inspirada en los flujos de registro de Apple Salud y los objetivos de Fitness. Horarios en Europe/Madrid. Pasos manuales o sincronizados mediante Atajos. Las tomas se repiten los días seleccionados, con inicio y fin opcional. Para cambios de pauta, finaliza la anterior y crea otra para conservar el histórico.

## Instalación

Desde la raíz del proyecto crea .env con permisos 600. Configura CONTACT con mailto: seguido del correo real del administrador para VAPID. Ejecuta docker compose up -d --build. Publica el puerto local 3147 mediante proxy HTTPS dedicado, sin caché ni registro de cuerpos. Si el proxy corre en Docker usa una red privada compartida hacia firulis:3000. No expongas directamente el puerto. Conserva el volumen firulis_data, que contiene datos de salud en SQLite y claves VAPID. Protege el disco y las copias con cifrado, restringe permisos y usa una copia SQLite consistente. Prueba la restauración.

El registro está abierto. Cada usuario tiene su propia agenda. Elimina la antigua variable INVITE al actualizar. Conserva el mismo volumen de datos. Las sesiones duran 90 días. Cerrar sesión desactiva los avisos de esa sesión.

## iPhone

En iOS 16.4+ abre Safari, Compartir, Añadir a pantalla de inicio. Abre desde el icono, crea tu cuenta y activa la campana. Comprueba el aviso de prueba. En cada entrada de Rutina selecciona Aviso y verifica la recepción con pantalla bloqueada. Requiere salida HTTPS a Web Push. El servidor programa la próxima toma y omite las ya registradas. Sin recuperación de avisos perdidos. Usa una alarma de respaldo. Gajito a gajito no recomienda pautas ni verifica dosis. La PWA recibe la revisión publicada por un canal de eventos mientras está en primer plano, comprueba al volver a abrirse y comprueba la versión cada 30 segundos si el canal de eventos no está abierto. Desde Cuenta también se puede solicitar una actualización manual. Si hay una actualización, espera a que se cierre o guarde cualquier formulario y recarga conservando la pantalla seleccionada. No necesita reinstalarse. Las versiones anteriores a esta función requieren una reapertura inicial.

## Puntos

Cada día de ejercicio o clase suma dos puntos. Skincare, alcanzar la meta de pasos y registrar medicación pautada suman uno cada uno al día. El nivel se recalcula sobre los últimos 28 días: subir del nivel 1 cuesta 2 puntos; después 4, 6, 6, 8 y otros 10 por nivel a partir del 6. Las compras y el nivel máximo histórico se conservan. No dupliques dosis.

## Web Push

El servidor programa la próxima toma, revisa los cambios al guardar y comprueba la agenda como máximo cada 30 minutos en reposo. Agrupa los avisos simultáneos por sesión y omite las tomas registradas. El mensaje cifrado muestra nombre, cantidad y hora en la pantalla bloqueada según los ajustes de iOS y caduca a los cinco minutos. No hay reintentos ante errores temporales. Reactiva los avisos al renovar la sesión. Las suscripciones y las claves privadas deben permanecer fuera de Git.

## Licencia

MIT. Consulta LICENSE.

## Inicio de sesión con Google

Crea un cliente OAuth de tipo aplicación web en Google Cloud. Añade el origen HTTPS exacto de la aplicación a los orígenes JavaScript autorizados, sin ruta ni barra final. Configura la audiencia externa y publica la pantalla de consentimiento para uso general. En pruebas, añade las cuentas de prueba.

Configura GOOGLE_CLIENT_ID en el entorno del contenedor y recréalo. Usa solo el ID público del cliente. El flujo de Google Identity Services abre una ventana y devuelve el ID token a una función JavaScript. No requiere secreto de cliente ni URI de redirección. Si omites la variable, queda habilitado el acceso local. El servidor valida el token para ese cliente y requiere correo verificado. El identificador de Google crea una cuenta separada. Si ya tenías una agenda con contraseña, usa ese método para recuperarla.

## Despliegue automático

El receptor del webhook se gestiona fuera del contenedor de la aplicación. Configura en GitHub un evento push en JSON con HTTPS y secreto. El receptor debe validar X-Hub-Signature-256 sobre el cuerpo original antes de procesarlo, comprobar repositorio, evento y refs/heads/main, ignorar eliminaciones y duplicados y serializar despliegues. Comprueba que after sigue siendo el HEAD remoto de main. Nunca ejecutes texto del evento como comando.

Prueba el commit con Node 24, npm ci y npm test en un entorno aislado. Construye la imagen desde ese commit. Pasa el SHA completo como APP_REVISION, conserva el volumen de SQLite, la configuración privada y la red del proxy. GET /healthz responde con ok y revision. Verifica ambos tras desplegar y vuelve a la imagen anterior si falla la comprobación. El secreto del webhook pertenece únicamente al receptor.

## Frontend de producción

Docker compila el frontend con Vite, prepara Brotli y gzip y ejecuta la suite contra el resultado antes de crear la imagen final. El servidor usa Node 24. Las dependencias de desarrollo se quedan en la etapa de compilación. El webhook debe seguir enviando el SHA en `APP_REVISION` para activar la caché inmutable por versión.

Para probar localmente con una base de datos de prueba y `CONTACT` configurado, ejecuta `npm ci`, `npm run build`, `FIRULIS_VITE=1 npm test` y `npm run start:vite`. El comando `npm start` sirve el código fuente sin compilar durante el desarrollo. Vuelve a compilar después de modificar el frontend.

## Desarrollo con Bun

Probado con Bun 1.5.0. Instala las dependencias con `bun install --frozen-lockfile`. Oxlint y Oxfmt están fijados como dependencias de desarrollo.

| Comando | Función |
| --- | --- |
| `bun test` | Ejecuta la suite con SQLite en memoria y servidores locales. |
| `bun run lint` | Comprueba referencias, sintaxis y avisos. Analiza juntos los scripts clásicos en el orden de index.html. |
| `bun run fmt` | Aplica el formato a JavaScript y CSS. |
| `bun run fmt:check` | Comprueba el formato sin escribir archivos. |
| `bun run check` | Ejecuta lint, comprueba el formato y corre la suite con Bun. |

Antes de publicar, ejecuta también `npm ci && npm test` con Node 24, como hace el webhook. Producción usa Node 24 y `node:sqlite`. La imagen excluye herramientas de desarrollo. Al cambiar dependencias, actualiza y verifica tanto `package-lock.json` como `bun.lock` con instalaciones limpias.

## Gajito a gajito 2.0

Hoy muestra el horóscopo debajo del nivel de Mimo, antes de las tomas por horario. En el calendario de Hoy, el punto verde indica que se registraron todas las tomas previstas y el ámbar que se registraron algunas. En Actividad, los puntos indican días de ejercicio. Toca una barra de pasos para editar esa fecha. El registro semanal distingue entre cero pasos y un día sin datos.

En Pelo, «Comparar fotos» aparece cuando hay fotos de dos meses distintos. La comparación usa las fotos de la cuenta sin enviarlas a proveedores externos. La versión 2.0 conserva los datos y las compras existentes y no requiere migrar SQLite. El despliegue debe incluir public/views.js.


Las cuentas nuevas empiezan con las metas vacías. Puedes definir pasos diarios, días de ejercicio a la semana y longitud deseada del pelo. Toca la tarjeta de pasos para registrar el día o cambiar la meta. Desde Cuenta puedes editar tus objetivos, repetir el recorrido y consultar las instrucciones de instalación. El lápiz superior permite editar cualquier registro desde las cuatro pestañas. Toca el contenido de una tarjeta para editarla; los botones de registro son independientes. La hora real de una toma se puede corregir sin cambiar su pauta ni sus avisos.

El limón crece al alcanzar los niveles 3 y 6. Cada máximo nuevo concede 10 monedas para artículos virtuales. Al perder nivel se entristece y un cuidado de hoy lo anima. El inventario y la etapa alcanzada se conservan. Todas las cuentas, nuevas y antiguas, reciben 11 monedas iniciales adicionales y pueden elegir gratis un fondo que aún no posean. El saldo se reconstruye de forma determinista; el fondo de regalo queda registrado en el inventario y solo se concede una vez. No se modifican las compras anteriores.

En Pelo se puede guardar una foto al mes, con o sin longitud. La gráfica de evolución muestra las medidas mensuales reales, incluyendo los meses sin medición como huecos temporales, y permite tocar cada punto para consultar sus centímetros. El navegador genera una copia JPEG de hasta 1080 píxeles en el lado mayor. Las fotos se guardan en la misma base SQLite, separadas por cuenta. Borrar una foto del registro activo no elimina copias de seguridad antiguas. Protege y limita la retención de los backups. Los datos se almacenan sin cifrado de aplicación.


## Marca y cambio de dominio

Nombre visible: **Gajito a gajito**. Nombre corto PWA: **Gajito**. Mantén el repositorio, servicio Docker, volumen `firulis_data`, base `/data/firulis.db`, cookie `firulis`, claves VAPID y webhook actuales. Cambiar estos identificadores puede romper las cuentas o el despliegue. Añade el nuevo dominio HTTPS (por ejemplo `gajito.andygarcia.dev`) al mismo proxy y contenedor. Conserva el antiguo dominio como alias operativo, especialmente POST /sync/steps y las sesiones/PWA ya instaladas. No redirijas los POST. Añade el nuevo origen exacto en Google OAuth, si está activado. El nuevo origen requiere volver a iniciar sesión y volver a activar avisos; usa la misma cuenta. Para que el nombre del icono existente cambie en iOS puede ser necesario reinstalar la PWA.

## Horóscopo

Consulta gratuita diaria a CosmyDay (https://cosmyday.com/api-docs), los doce signos en una respuesta. Se traduce una frase breve de cada uno al español por MyMemory (https://mymemory.translated.net/doc/spec.php), sin claves ni datos personales, y se rechazan lecturas de origen duplicadas. Cachea los titulares por día de Madrid en SQLite, reintenta solo los faltantes cada quince minutos, valida la fecha y no inventa titulares si no hay contenido fresco. Atribución pública visible en /horoscopo y en el pie de la pantalla de acceso y del dashboard cuando muestra una lectura. Las cuentas nuevas pueden introducir su fecha de nacimiento opcional al configurar sus metas; la fecha se usa solo en el navegador para calcular el signo y no se envía ni conserva. No se envían nombres, fechas de nacimiento, credenciales ni datos de Salud. La consulta al proveedor no depende del dominio público; conserva la variable de origen existente por compatibilidad. El contenido es lúdico, no consejo médico.


Toca la tarjeta compacta del horóscopo, debajo del nivel de Mimo, para consultar el detalle del mismo día y signo. El servidor obtiene esa lectura de CosmyDay y traduce secciones breves bajo demanda con MyMemory; guarda las traducciones públicas en SQLite por fecha y signo, no por usuario. El presupuesto diario compartido es de 4.200 bytes de texto enviado a MyMemory. Se reservan los últimos 1.500 bytes para Tauro hasta que sus cinco secciones estén listas; las traducciones detalladas usan frases breves completas para reducir consumo. Si falla la traducción, el modal identifica el fragmento original en inglés. No inventa datos ni muestra lecturas de otra fecha. La atribución visible se conserva en el pie y en el modal.


El servidor también prepara automáticamente las cinco secciones públicas de Tauro al arrancar y cada quince minutos hasta que estén listas para el día de Madrid. La fecha se verifica contra la fuente, se conserva la caché SQLite y se respeta el mismo presupuesto de traducción. El dashboard precarga también la lectura de Tauro en memoria después de recibir el titular; abrir el modal la muestra de inmediato si ya está disponible. Los demás signos se cargan bajo demanda. GET /api/horoscope/prefetch-status permite comprobar la preparación sin acceder a cuentas.
