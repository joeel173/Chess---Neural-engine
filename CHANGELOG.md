# Cambios · Arena 1.0 · 19 de diciembre de 2026

- Se preservó una copia previa en Backups/Before-Arena-01. Los modelos y el perfil personal se mantuvieron separados de las pruebas.
- Se corrigió una prueba de referencia que podía comparar el original consigo mismo. El candidato v1 persiste tras decisiones inconclusas y la validación ya no depende de la velocidad de animación.
- Se añadió un núcleo de búsqueda con tablero reversible, profundidad progresiva, quietud y tabla. Play incorpora límites configurables, estadísticas y árbol de variantes.
- Se añadieron dos redes residuales, ajuste mediante AdamW, autojuego paralelo, inicio desde checkpoints y archivo IndexedDB con bloques de ejemplos.
- Arena reúne Match, Learn, Tactics y Archive. Admite pares de colores, tres tamaños de duelo, archivo de partidas, exportación JSON y PGN, informes y promoción protegida.
- Se incorporaron scripts reproducibles de volumen, rendimiento, comparación táctica, presupuesto, calibración y adaptador UCI local opcional.
- Se creó Modelos/Research-731.json. La regresión observada con búsqueda más profunda queda registrada. Ningún modelo de prueba fue promovido.
- Se verificaron el paquete de escritorio con perfil de prueba y la interfaz en cuatro resoluciones. Las capturas nuevas están en Screenshots/Arena.
