# Hoja de ruta

## Primera prioridad

Explicar la regresión a 1.200 y 6.000 nodos antes de aumentar la red o entrenar más tiempo. Mantener congeladas las generaciones de esta entrega. Usar aperturas nuevas de validación para desarrollar y reservar otra familia para la auditoría final.

1. Preparar un factorial con la misma base, inicialización, aperturas, colores y límite. Alternar solo quietud y profundidad. Añadir recuentos de raíces parciales, profundidad completada por jugador, valor de las recapturas y finalización por repetición o límite. Asegurar oportunidades de completar profundidad dos.
2. Generar etiquetas con la configuración que se pretende usar en Play. Separar ejemplos tácticos inestables de posiciones tranquilas. Comparar TD, búsqueda, resultado y combinación actual. Medir error por fase, magnitud de corrección y tasa de inversión del signo. Probar escalas del residual predefinidas y varias semillas de entrenamiento.
3. Elegir un candidato en validación. Prerregistrar al menos 200 partidas y presupuesto relevante para Play, además de un control táctico de regresión. Mantener el criterio de promoción ya fijado. Confirmar con familias nuevas y rival independiente. Investigar los cortes sin puntuarlos como tablas.
4. Si hay motor externo local autorizado, verificar UCI real con nodos, mate y ambas perspectivas. Comparar autojuego con datos supervisados e híbridos a igualdad de muestras. Medir fuerza relativa únicamente con incertidumbre justificable.

## Estado por fase

| Fase | Entregado | Siguiente comprobación |
| --- | --- | --- |
| Referencia | Auditoría, respaldo y prueba corregida | Conservar manifests por versión e identificar cambios de runtime. |
| Búsqueda | Negamax, ordenación, tabla, mate, quietud y PV | Medir PVS primero, aspiración después. Introducir SEE y reducciones de una en una con suite de regresión. Probar zugzwang antes de considerar null move. |
| Rendimiento | Tablero reversible, máscaras, Zobrist y perfiles de CPU | Medir tiempo por característica, generación legal con productos equivalentes, acumuladores y opción Rust/WASM. |
| Red | Dos redes residuales con ajuste completo y validación | Más características de bloqueos, mayorías, casillas débiles, amenazas y finales. Acumuladores por casilla, vectorización y cuantización con mediciones. |
| Aprendizaje | Retornos temporales, rivales mixtos, finales y memoria acotada | Currículo que progrese por rendimiento, memoria priorizada, ampliación a un millón, selección de mejor modelo en un conjunto común y reanudación exacta del optimizador. |
| Evaluación | Pares, IC, contraste, promoción, rollback, tácticas y revisión | Validar con un rival independiente real. Ampliar motivos y verificar las claves con otra referencia. Validación prospectiva de promociones y rechazos reales. |
| Interfaz | Arena, señales agrupadas, inspección y árbol animado | Muestras de búsqueda mientras se calcula, distribución de gradientes, trayectoria comparativa por generación y mejor control de sesiones largas. |
| Estabilidad | Paquete portátil, pruebas aisladas y recuperación | Cargas prolongadas, caída durante escritura, migraciones futuras, varias ventanas, perfil grande, instalador y comparación numérica de runtimes. |

Los 1.000 juegos del experimento se generaron a profundidad uno. La ejecución Deep de 1.000 duelos completos con búsqueda profunda, la carrera de varias horas y la fuerza Elo continúan sin medir.
