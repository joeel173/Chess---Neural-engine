# Entrenamiento local

## Para entrenar y continuar mañana

En Arena → Learn elige un punto de partida. La opción de pesos nuevos usa la semilla elegida. Una generación existente conserva su red y crea un descendiente. Por defecto se usa una red de características, 10 partidas y el perfil Balanced. Para probar continuidad, deja terminar la primera tanda, comprueba los contadores y selecciona Archive → Continue training. Para volver a los mismos pesos en otra instalación, exporta e importa el checkpoint desde Archive.

Eco utiliza un trabajador, Balanced hasta tres y Performance hasta seis. Manual permite elegir dentro del límite calculado dejando margen al sistema. La actualización del tablero en directo se limita aproximadamente a diez imágenes por segundo y procede de una partida muestreada. Pause espera a los trabajos en curso. Stop interrumpe el lote actual. Al cerrar, la última generación ya escrita queda recuperable. El estado intermedio de un ajuste y los momentos de Adam no se recuperan.

La pantalla Training original entrena exclusivamente el modelo v1 con ocho pesos. Se valida cada 128 partidas completadas y al final del objetivo. Si no supera su filtro, guarda el candidato salvo que el duelo directo sin truncados muestre deterioro con p ≤ 0,025. El modelo v1 mantiene su promoción histórica distinta de Arena.

## Cómo se generan las muestras

- Los actores reciben una copia de los pesos y una configuración. Devuelven jugadas, resultados y ejemplos. El gestor ordena los ejemplos por índice antes de entrenar. Lotes de hasta 100 partidas evitan acumular una sesión completa en RAM. La red permanece congelada durante cada lote.
- Hay enfrentamientos contra el evaluador clásico, el campeón, el original, hasta tres generaciones recientes o una copia congelada. Una de cada cinco parejas se destina a validación frente al clásico con otra familia de apertura. Existen inicios específicos de final. Con probabilidad 0,10 se muestrea entre las tres primeras candidatas salvo que la primera tenga valor de mate.
- El máximo de Learn son 192 medias jugadas tras la apertura. Una partida truncada conserva el resultado desconocido y aporta objetivos intermedios sin recompensa de victoria ni de tablas. En evaluación competitiva se excluye su pareja.
- El archivo de experiencias de Arena conserva los bloques más recientes hasta 100.000 posiciones. Se muestrean hasta 256 por bloque entre los últimos 16, con reemplazo. Se deduplica por tablero, turno, derechos y captura al paso dando prioridad a la validación. Se toman hasta 2.500 posiciones por fase y 1.500 de validación. La memoria guarda FEN, jugada, fase, origen, versión, evaluación para blancas y objetivo. Los topes por fase no garantizan proporciones iguales.
- El indicador Raw games/s mide la generación durante los lotes. Total games/s divide las partidas entre el tiempo de la sesión hasta la última actualización, incluido ajuste, validación de pérdida y escritura del checkpoint. Las pausas repercuten en el tiempo de pared. Un duelo de promoción es una ejecución aparte.

## Qué aprende

Se parte de una evaluación base B en centipeones. Incluye material, peones pasados, aislados, conectados y doblados, actividad y coordinación, pareja de alfiles, torres en columnas abiertas o séptima, seguridad, ataques y actividad del rey interpolada por fase.

La red de características procesa 64 entradas normalizadas y 32 unidades tanh. La espacial procesa 12 × 64 indicadores, turno y cuatro derechos de enroque. Ambas usan la misma red para las vistas original y reflejada con intercambio de colores. Hay sesgos ocultos y salida sin sesgo. Los tamaños son 2.112 y 24.800 parámetros. En la primera versión quedan algunos índices reservados a cero. Las dos ramas se entrenan por retropropagación. La representación espacial todavía carece de acumuladores incrementales NNUE.

Sea A la salida tanh de la rama blanca y D la reflejada. La predicción continua para aprender es `v = tanh((B + 100(A − D)) / 400)`. La búsqueda redondea la corrección a centipeones. La corrección máxima absoluta es 200. Al invertir las perspectivas cambia el signo. La optimización minimiza la media de `0,5(v − objetivo)²`.

Para una evaluación de búsqueda blanca `s_t = tanh(cp_t/400)`, se recorre el episodio hacia atrás. La semilla final es el resultado z, con valores 1, 0 o −1. Si se desconoce, se usa la última búsqueda. Se calcula `G_t = 0,997(0,25 s_(t+1) + 0,75 G_(t+1))`. En el último paso ambos términos usan la semilla. Con resultado se usa `0,35 s_t + 0,45 G_t + 0,20 z`. Sin resultado se usa `0,55 s_t + 0,45 G_t`. Es un objetivo mixto de retorno temporal y búsqueda con parámetros experimentales. Falta comparar los coeficientes mediante ensayos independientes.

AdamW usa lotes de 32, β de 0,9 y 0,999, decaimiento de 0,0001, recorte de norma a 1 y tasa de 0,002 dividida por la raíz de 1 + 0,4 × época. Tras dos generaciones recientes sin pasos retenidos se inicia en 0,0005. Arena intenta hasta cinco épocas y se detiene tras dos sin mejora. El mejor punto de validación dentro de la tanda puede ser la red inicial. Una pérdida menor en conjuntos distintos no clasifica campeones.

## Revisión y diagnóstico

Tactics → Review replay toma hasta 12 posiciones de entrenamiento. El referente clásico necesita completar profundidad tres dentro de 24.000 nodos. Señala diferencias de al menos 150 centipeones o cambios grandes en líneas de mate. Se almacenan hasta cien casos con FEN, movimiento jugado y alternativa. Recheck alternatives mide la coincidencia del modelo seleccionado con la alternativa bajo igual configuración. Son hipótesis de revisión, susceptibles de incluir exploración voluntaria. No es una medida de errores certificados por un tercero.

## Profesor o rival UCI opcional por terminal

En el equipo no se encontró Stockfish. El modo normal no lo necesita. El adaptador solo se invoca por terminal y requiere un ejecutable UCI local de confianza que el usuario haya obtenido legítimamente. No se distribuye ningún binario, red ni corpus externo. Consulta los permisos de cada distribución antes de redistribuirla. Se probó el diálogo con un simulador de protocolo sin capacidad de juego. Falta un ensayo con un motor externo real.

```powershell
$env:CHESS_UCI = 'C:\ruta\al\motor-uci.exe'
$env:CHESS_TASK = 'supervised'
$env:CHESS_GAMES = '10'
$env:CHESS_NODES = '3000'
$env:CHESS_SEED = '9101'
node.exe node_modules/vitest/vitest.mjs run --config experiments/config.ts experiments/teacher.test.ts
Remove-Item Env:CHESS_UCI
```

La ruta del ejemplo es un marcador. Usa `hybrid` para combinar el objetivo del profesor al 70 % y el retorno propio al 30 %. En ambos modos se etiqueta una posición de cada seis con hasta tres variantes, se normalizan signo y mate y se escribe un candidato importable en Modelos. El JSON de experiencias queda en experiments. Con `opponent` se enfrentan por parejas el ejecutable y Research-731, o el archivo absoluto indicado en CHESS_MODEL. Ambos reciben el mismo tope nominal de nodos. El coste por nodo y la fuerza de búsqueda pueden diferir. El rival usa un hilo y 32 MiB de tabla si admite esas opciones. Las partidas se guardan en JSON con PGN. El proceso de escritorio nunca ejecuta el binario externo.
