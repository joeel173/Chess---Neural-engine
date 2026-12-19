# Entrenamiento protegido

## Modelo activo y candidato

Play y Benchmark usan el campeón protegido. El autojuego ajusta un candidato independiente. Al migrar un perfil antiguo se conservan las estadísticas y sus pesos como candidato. El campeón arranca con los valores originales, cuya puntuación contra sí mismo es del 50 %. El perfil anterior se ha respaldado en Backups.

Cada 128 partidas finalizadas y al terminar un objetivo se evalúa el candidato en 72 partidas. Se prueban las 20 aperturas del benchmark original, otras 8 aperturas y un duelo contra el campeón. Se intercambian colores en cada apertura. Se rechazan partidas sin resultado al llegar a 200 medias jugadas.

Para promocionar, el candidato debe mantener o aumentar las puntuaciones de referencia y de las otras aperturas, alcanzar más del 50 % contra el campeón y obtener p ≤ 0,1 en la prueba de signo de pares. Si falla, Play conserva el campeón y el candidato reinicia desde él. El historial de validaciones está en Model Manager.

Esta protección se limita a estas posiciones y a una búsqueda de una jugada. No garantiza que toda posición o partida futura mejore. Repetir pruebas sobre aperturas fijas también puede introducir sesgos. Importar o restablecer un modelo es una acción explícita que puede sustituir el campeón.

## Método revisado

Se alternan finales y posiciones desde el tablero inicial con variaciones legales de apertura generadas mediante semilla. El candidato juega contra el modelo inicial o el campeón, alternando colores. Se combinan objetivos temporales de predicción de la posición siguiente, resultado final con descuento y una pequeña referencia a la evaluación inicial. Se reduce la tasa predeterminada a 0,05, con límite efectivo de 0,08 y un cambio máximo de 0,01 por peso y partida. La capa oculta permanece fija y se entrenan ocho parámetros.

Las partidas descartadas no ajustan los pesos. El límite predeterminado para perfiles nuevos es 224 medias jugadas. Los perfiles existentes conservan el suyo. Los gráficos muestran la evolución del candidato, aunque los pesos de Play sigan iguales.

## Rendimiento

MAX agrupa trabajo en bloques de unos 20 ms, limita los mensajes de interfaz y usa una caché acotada de 24000 posiciones. El módulo fastMoves utiliza las operaciones reversibles del generador legal de chess.js 1.4, versión fijada en el proyecto, y evita construir la notación y las posiciones completas para cada candidata. Las pruebas comparan movimientos, puntuaciones, enroque, promoción, captura al paso y resultados contra la ruta anterior. Este adaptador debe revisarse al cambiar chess.js.

La validación tiene un coste adicional y puede pausar la producción de partidas mientras se evalúa al candidato. Los contadores de tiempo incluyen ese trabajo. No se garantiza que una sesión completa sea más rápida que antes, aunque la generación de movimientos sea más eficiente.

## Comprobaciones

Las pruebas de protección verifican rechazo, promoción controlada, conservación del campeón, persistencia y compatibilidad del perfil anterior. scripts/check-protected.mjs verifica una tanda de entrenamiento, pausa durante la validación, reanudación, rechazo y recuperación tras recargar con un perfil de prueba aislado.
