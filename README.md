# Firulis

Agenda móvil privada inspirada en los flujos de registro de Apple Salud y los objetivos de Fitness. Horarios en Europe/Madrid. Pasos manuales. Las tomas se repiten los días seleccionados, con inicio y fin opcional. Para cambios de pauta, finaliza la anterior y crea otra para conservar el histórico.

## Instalación

Desde la raíz del proyecto crea .env con permisos 600 y dos variables. Usa INVITE con una cadena aleatoria de 32 bytes, y CONTACT con mailto: seguido del correo real del administrador para VAPID. Ejecuta docker compose up -d --build. Publica el puerto local 3147 mediante proxy HTTPS dedicado, sin caché ni registro de cuerpos. Si el proxy corre en Docker usa una red privada compartida hacia firulis:3000. No expongas directamente el puerto. Conserva el volumen firulis_data, que contiene datos de salud en SQLite y claves VAPID. Protege el disco y las copias con cifrado, restringe permisos y usa una copia SQLite consistente. Prueba la restauración.

La invitación es reutilizable. Rótala después del alta recreando el contenedor sin eliminar el volumen. Las sesiones duran 90 días. Cerrar sesión desactiva los avisos de esa sesión.

## iPhone

En iOS 16.4+ abre Safari, Compartir, Añadir a pantalla de inicio. Abre desde el icono, crea tu cuenta y activa la campana. Comprueba el aviso de prueba. En cada entrada de Rutina selecciona Aviso y verifica la recepción con pantalla bloqueada. Requiere salida HTTPS a Web Push. El servidor comprueba horarios cada 20 segundos y omite tomas ya registradas. Sin recuperación de avisos perdidos. Usa una alarma de respaldo. Firulis no recomienda pautas ni verifica dosis.

## Puntos

Cada día de ejercicio o clase suma dos puntos. Skincare, alcanzar la meta de pasos y registrar medicación pautada suman uno cada uno al día. El nivel se recalcula cada diez puntos sobre los últimos 28 días, con las metas vigentes. No dupliques dosis.

## Web Push

El servidor programa la próxima toma, revisa los cambios al guardar y comprueba la agenda como máximo cada 30 minutos en reposo. Agrupa los avisos simultáneos por sesión y omite las tomas registradas. El mensaje cifrado muestra nombre, cantidad y hora en la pantalla bloqueada según los ajustes de iOS y caduca a los cinco minutos. No hay reintentos ante errores temporales. Reactiva los avisos al renovar la sesión. Las suscripciones y las claves privadas deben permanecer fuera de Git.

## Licencia

MIT. Consulta LICENSE.
