# Salas libres y por invitación en torneos online

## Objetivo
Permitir que quien crea una sala multijugador elija entre:
- **Por invitación:** se mantiene el acceso mediante código.
- **Libre:** aparece en una lista pública de salas disponibles y cualquier jugador puede unirse sin escribir código.

## Cambios
1. Añadir a las salas online un tipo de acceso (`libre` o `invitación`), conservando como invitación las salas existentes.
2. En la creación de sala, mostrar un selector claro para elegir el tipo de acceso.
3. Mostrar una lista de salas libres que sigan esperando jugadores, con anfitrión, club y botón **Unirse**.
4. Mantener debajo la entrada por código para las salas por invitación.
5. Actualizar automáticamente la lista de salas libres mientras el usuario está en la pantalla multijugador.
6. Mostrar en la sala creada si es libre o por invitación; el código seguirá disponible para compartir.
7. Añadir todos los textos en español e inglés.

## Detalles técnicos
- Nueva columna booleana `is_public` en `tournament_rooms`, con valor inicial `false` para no exponer salas anteriores.
- La consulta pública devolverá solo salas con `is_public = true` y `status = 'lobby'`, ordenadas desde la más reciente.
- La unión sin código enviará el identificador de la sala; el servidor comprobará que la sala sea libre y siga abierta antes de añadir al jugador.
- La unión mediante código seguirá funcionando para ambos tipos de sala.
- Se reutilizarán el límite actual de 16 jugadores, la identificación por dispositivo y la validación de nombres.
- Se actualizará la migración, los tipos locales de sala, las operaciones del servidor y la pantalla del torneo.

## Verificación
- Crear una sala libre y comprobar que aparece en otro navegador sin usar código.
- Crear una sala por invitación y comprobar que no aparece en la lista pública.
- Comprobar que ambas admiten unión por código.
- Comprobar que una sala iniciada deja de aparecer en la lista.
- Revisar la pantalla en móvil y en ambos idiomas.
