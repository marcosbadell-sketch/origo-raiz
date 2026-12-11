import type { ExerciseExecutionGuide } from './types'

/**
 * Guías técnicas paso a paso para los 20 ejercicios de `src/data/catalog/baseEquipmentFlow.ts`:
 * - Sección 4.6: Bloque de Equipamiento Ancestral (n.º 31–44)
 * - Sección 4.7: Ampliación Bebé (DNS), Locomoción Animal y Elasticidad sin Equipo (n.º 45–50)
 */
export const BASE_EQUIPMENT_FLOW_EXECUTION_GUIDES: readonly ExerciseExecutionGuide[] =
  [
    {
      exercise_id: 'equip-heavy-sled-push',
      starting_position:
        'Sitúate detrás del trineo con los pies escalonados en salida atlética y las punteras apuntando al frente. Sujeta con firmeza los mástiles verticales (brazos extendidos o codos flexionados cerca de las costillas según el ángulo), inclina el cuerpo en línea recta unos 45° hacia el trineo con la cadera alineada, la columna neutra y el abdomen firme, y dirige la mirada al suelo un metro por delante del carro.',
      step_summaries: [
        'Inclina el cuerpo a 45 grados',
        'Carga el metatarso y el abdomen',
        'Empuja el suelo hacia atrás',
        'Completa la triple extensión',
        'Encadena zancadas potentes',
        'Frena antes de trabar el paso',
      ],
      execution_steps: [
        'Presiona con fuerza los mástiles hacia adelante fijando las escápulas contra las costillas para formar una viga rígida desde las manos hasta los talones.',
        'Eleva ligeramente los talones cargando el peso sobre los metatarsos y activa el abdomen para impedir que la cadera se balancee o se hunda.',
        'Inicia la marcha empujando el suelo con decisión hacia atrás con el pie atrasado, como si quisieras despegar la superficie bajo tus zapatillas.',
        'Completa en cada zancada la extensión limpia de tobillo, rodilla y cadera mientras llevas la rodilla contraria hacia adelante sin levantar el pecho.',
        'Mantén una cadencia potente, fluida y lineal conservando los brazos bloqueados en su ángulo inicial y la cabeza alineada con la espalda.',
        'Al notar que la velocidad de avance empieza a decaer o que el trineo te frena, detén el empuje de forma controlada y recupera el aliento de pie.',
      ],
      breathing_and_tempo:
        'Realiza exhalaciones cortas y firmes sincronizadas cada dos zancadas manteniendo presión abdominal continua. Ritmo potente y fluido, sin pasos apresurados ni arrastres lentos.',
      target_sensation:
        'Empuje muscular limpio y casi puramente concéntrico en glúteos, cuádriceps y gemelos, con el tronco rígido transmitiendo la fuerza al trineo y cero impacto en rodillas.',
      common_mistakes: [
        {
          error:
            'Encorvar la espalda o ponerse demasiado vertical mirando hacia arriba al empujar.',
          correction:
            'Mantén una diagonal continua de unos 45° desde el tobillo hasta la coronilla fijando la vista en el suelo delante del carro.',
        },
        {
          error:
            'Dar pasitos cortos y nerviosos sin terminar de empujar el suelo hacia atrás.',
          correction:
            'Alarga ligeramente cada zancada extendiendo por completo la pierna trasera antes de cambiar de apoyo.',
        },
        {
          error:
            'Encoger los hombros hacia las orejas o dejar que los codos oscilen al avanzar.',
          correction:
            'Empuja las manos contra los mástiles bajando las escápulas para crear una transmisión sólida de fuerza.',
        },
      ],
      stop_signal:
        'Corta el empuje en el instante en que la velocidad de desplazamiento caiga de forma visible, la zancada empiece a trabarse o necesites balancear la lumbar para mover el carro.',
    },
    {
      exercise_id: 'equip-backward-sled-drag',
      starting_position:
        'Colócate de pie frente al trineo mirando hacia él y sujeta con firmeza las correas con ambas manos junto a los costados de la cadera (o ajusta un arnés de cintura bien tenso). Separa los pies al ancho de tus caderas, yergue el pecho con columna larga y pelvis neutra, inclina ligeramente todo el cuerpo en bloque hacia atrás para tensar las correas y fija la mirada al frente sobre el trineo.',
      step_summaries: [
        'Tensa correas con pecho erguido',
        'Da un paso atrás en metatarso',
        'Rueda del metatarso al talón',
        'Extiende la rodilla por completo',
        'Mantén el ritmo sin encorvarte',
        'Frena suavemente al terminar',
      ],
      execution_steps: [
        'Da medio paso atrás hasta eliminar cualquier holgura en las correas, activando escápulas y abdomen para sostener la tracción con el torso erguido.',
        'Lleva un pie hacia atrás en una zancada corta y controlada, apoyando primero la almohadilla del metatarso con la rodilla ligeramente flexionada.',
        'Rueda progresivamente desde la punta del pie hasta apoyar por completo el talón mientras trasladas tu peso hacia atrás con fluidez.',
        'Empuja el suelo hacia adelante extendiendo la rodilla por completo hasta notar la activación firme del cuádriceps justo por encima de la rótula.',
        'Encadena los pasos hacia atrás de forma rítmica y constante conservando los brazos estirados (si usas correas manuales) y la espalda alta abierta.',
        'Al completar el recorrido o el tiempo asignado, frena suavemente plantando ambos pies firmes antes de soltar la tensión de las correas.',
      ],
      breathing_and_tempo:
        'Respiración nasal rítmica y profunda (inhala durante 2–3 pasos y exhala en los siguientes 2–3 pasos). Cadencia constante, fluida y deliberada, sin tirones bruscos.',
      target_sensation:
        'Bombeo cálido y agradable alrededor de rodillas, cuádriceps y espinillas sin dolor articular, manteniendo una postura erguida y pisada silenciosa.',
      common_mistakes: [
        {
          error:
            'Doblar los brazos tirando del trineo con los bíceps en lugar de arrastrar con las piernas.',
          correction:
            'Deja los brazos largos y tensos como cables firmes y genera todo el desplazamiento extendiendo las piernas.',
        },
        {
          error:
            'Dar zancadas demasiado largas apoyando de golpe el talón sin completar la extensión.',
          correction:
            'Acorta el paso, apoya primero la punta del pie y extiende por completo la rodilla al final de cada apoyo.',
        },
        {
          error:
            'Encorvar la espalda alta y dejar que los hombros caigan hacia adelante por el peso.',
          correction:
            'Abre el pecho, junta suavemente las escápulas atrás e inclínate en bloque desde los tobillos.',
        },
      ],
      stop_signal:
        'Detén la marcha cuando ya no logres extender por completo la rodilla en cada paso, aparezca encorvamiento de hombros o notes molestia punzante en rótula o tobillo.',
    },
    {
      exercise_id: 'equip-hand-over-hand-rope-pull',
      starting_position:
        'Ata una cuerda gruesa al trineo o carga deslizable y colócate frente a ella con los pies algo más anchos que tus hombros y las rodillas flexionadas en media sentadilla atlética. Lleva la cadera ligeramente atrás manteniendo la columna larga y neutra, sujeta la cuerda tensa frente a ti con agarre firme de ambas manos y fija la mirada en el trineo.',
      step_summaries: [
        'Afianza la base atlética',
        'Alarga un brazo hacia adelante',
        'Tracciona llevando mano a cadera',
        'Acompaña con rotación de torso',
        'Encadena mano sobre mano',
        'Corta al caer el ritmo de tirón',
      ],
      execution_steps: [
        'Hinca toda la planta de los pies contra el suelo y activa el abdomen para anclar tu centro de gravedad antes de iniciar el primer tirón.',
        'Extiende el brazo derecho lejos hacia adelante sobre la cuerda rotando sutilmente la caja torácica sin redondear la espalda baja.',
        'Cierra el agarre con fuerza y tracciona con explosividad llevando la mano derecha hacia tu cadera derecha mientras empujas el suelo con las piernas.',
        'Mientras tiras atrás con el brazo derecho, alarga simultáneamente el brazo izquierdo por delante para atrapar un tramo nuevo de cuerda sin perder tensión.',
        'Encadena tirones continuos mano sobre mano con un vaivén atlético controlado de cadera y torso, manteniendo siempre el pecho abierto y el cuello largo.',
        'Detén el arrastre en cuanto el trineo llegue a tus pies o notes que la velocidad de cada tirón decae y el gesto se vuelve lento.',
      ],
      breathing_and_tempo:
        'Exhalación breve y enérgica en cada tirón potente alternando con inhalaciones rápidas por la nariz. Ritmo vivo, agresivo y continuo sin pausas muertas entre manos.',
      target_sensation:
        'Conexión directa desde el empuje de los pies y la rotación de la cadera hasta los dorsales y antebrazos, sintiendo la cuerda deslizarse rápida y tensa.',
      common_mistakes: [
        {
          error:
            'Tirar únicamente doblando los brazos con el tronco rígido y las piernas pasivas.',
          correction:
            'Empuja el suelo con los pies y acompaña cada brazo atrás con una rotación sutil de la espalda alta.',
        },
        {
          error:
            'Redondear la zona lumbar y dejar que el peso del trineo te desequilibre hacia adelante.',
          correction:
            'Mantén la cadera baja atrás y el esternón proyectado al frente durante todo el recorrido.',
        },
        {
          error:
            'Hacer tirones cortos sin estirar el brazo al ir a buscar cuerda nueva.',
          correction:
            'Extiende bien cada brazo hacia adelante antes de cerrar el puño para aprovechar toda la palanca.',
        },
      ],
      stop_signal:
        'Corta el bloque en el instante en que la velocidad de arrastre caiga de forma clara, el ritmo mano sobre mano se entrecorte o el agarre empiece a resbalar.',
    },
    {
      exercise_id: 'equip-rope-climb',
      starting_position:
        'Colócate de pie justo debajo de la cuerda suspendida con los pies paralelos al ancho de caderas, la pelvis neutra y el tronco erguido. Alcanza la cuerda lo más alto posible con ambas manos una sobre otra en agarre cerrado, baja las escápulas activando dorsales y abdomen, y dirige la mirada hacia arriba siguiendo la trayectoria de la cuerda.',
      step_summaries: [
        'Alcanza alto y cuélgate firme',
        'Sube las rodillas hacia el pecho',
        'Bloquea la cuerda con los pies',
        'Ponte de pie sobre la pinza',
        'Adelanta las manos arriba',
        'Desciende mano sobre mano',
        'Aterriza suave con control',
      ],
      execution_steps: [
        'Flexiona ligeramente los brazos y despégate del suelo sosteniendo tu peso con agarre firme, hombros encajados y abdomen compacto.',
        'Eleva ambas rodillas lo más alto posible hacia el pecho manteniendo la cuerda colgada pegada a la cara interna de una pierna.',
        'Envuelve la cuerda alrededor del empeine de un pie y písala firmemente desde arriba con el borde externo del otro pie (pinza J o S) hasta asegurar un anclaje sólido.',
        'Extiende piernas y cadera con decisión poniéndote de pie sobre la pinza de tus pies mientras tu pecho sube sin sobrecargar los brazos.',
        'Con tu peso apoyado sobre los pies, adelanta una mano y luego la otra por encima de tu cabeza asegurando un agarre alto antes de soltar la pinza.',
        'Al llegar a la altura objetivo o a tu límite técnico, afloja levemente la pinza para guiar la cuerda entre los pies y desciende siempre mano sobre mano sin soltar el control.',
        'Mantén la tensión de brazos y núcleo hasta apoyar suavemente ambos pies en el suelo, evitando saltar desde arriba o deslizarte rozando la piel.',
      ],
      breathing_and_tempo:
        'Exhala al agrupar rodillas y al ponerte de pie sobre la pinza; inhala al reajustar las manos arriba y conserva respiración calmada en la bajada. Ritmo deliberado y técnico, sin prisas.',
      target_sensation:
        'Sensación de ascender impulsado principalmente por piernas y cadera sobre una pinza segura, con agarre sólido y cintura escapular conectada.',
      common_mistakes: [
        {
          error:
            'Intentar trepar solo a fuerza de brazos dejando las piernas colgando sin bloquear la cuerda.',
          correction:
            'Sube bien las rodillas y asegura primero la pinza con ambos pies antes de estirar las piernas y avanzar las manos.',
        },
        {
          error:
            'Deslizarse hacia abajo dejando correr la cuerda entre las palmas y quemándose la piel.',
          correction:
            'Desciende siempre invirtiendo el patrón, alternando mano bajo mano mientras regulas la fricción con los pies.',
        },
        {
          error:
            'Encoger los hombros hacia el cuello o mirar al suelo perdiendo estabilidad al subir.',
          correction:
            'Mantén la mirada hacia tus manos y empuja las escápulas abajo en cada tracción.',
        },
      ],
      stop_signal:
        'Inicia el descenso controlado en cuanto la pinza de pies pierda firmeza, el agarre comience a abrirse o notes que no podrías bajar mano sobre mano con total control.',
    },
    {
      exercise_id: 'equip-primal-rope-waves',
      starting_position:
        'Sitúate frente al punto de anclaje dejando una ligera holgura en ambos cabos de la cuerda. Separa los pies algo más que tus caderas en media sentadilla atlética con rodillas suaves, cadera ligeramente atrás y columna neutra. Sujeta cada extremo en agarre firme de martillo (pulgares hacia arriba), encaja los hombros atrás y fija la mirada en el anclaje.',
      step_summaries: [
        'Adopta base atlética estable',
        'Inicia la onda desde la cadera',
        'Bate cabos con ritmo continuo',
        'Envía la onda hasta el anclaje',
        'Estabiliza el core sin rigidez',
        'Corta al acortarse las ondas',
      ],
      execution_steps: [
        'Afianza toda la planta de los pies en el suelo y activa el abdomen para crear una plataforma estable que absorba la reacción de la cuerda.',
        'Inicia el impulso desde un pequeño vaivén elástico de cadera y tronco que se transfiere hacia los hombros y los antebrazos.',
        'Bate ambos cabos en ondas alternas rápidas (o simultáneas potentes) moviendo las manos con amplitud desde la altura de los muslos hasta el pecho.',
        'Proyecta la energía hacia adelante buscando que cada cresta de la onda viaje limpia, amplia y veloz hasta golpear el punto de anclaje.',
        'Mantén las muñecas firmes, los hombros lejos de las orejas y el tronco estable evitando balancearte sin control de lado a lado.',
        'Detén el bloque de inmediato al percibir que la onda se apaga a mitad de camino o cae la velocidad de batida, recuperando el aliento erguido.',
      ],
      breathing_and_tempo:
        'Exhalaciones rítmicas, cortas y enérgicas sincronizadas con el compás de las ondas, sin aguantar nunca el aire. Ritmo vivo, explosivo y continuo.',
      target_sensation:
        'Potencia fluida transmitida desde piernas y núcleo hacia hombros y agarre, observando ondas uniformes y vivas viajar hasta el anclaje con cero impacto en rodillas.',
      common_mistakes: [
        {
          error:
            'Mover solo los brazos con el cuerpo vertical y las rodillas bloqueadas sobrecargando hombros.',
          correction:
            'Flexiona ligeramente rodillas y cadera para generar un pulso rítmico que nazca desde el centro del cuerpo.',
        },
        {
          error:
            'Colocarse demasiado lejos dejando la cuerda tensa e impidiendo que se formen ondas.',
          correction:
            'Da medio paso hacia el anclaje para crear una ligera holgura que permita dibujar ondas amplias.',
        },
        {
          error:
            'Encoger los hombros hacia el cuello y redondear la espalda al aparecer fatiga.',
          correction:
            'Mantén el pecho abierto y las escápulas abajo; si pierdes la postura o la amplitud de onda, corta el bloque.',
        },
      ],
      stop_signal:
        'Detén el esfuerzo en cuanto las ondas dejen de llegar con amplitud hasta el anclaje, caiga la velocidad de tus brazos o aparezca tensión rígida en cuello y trapecios.',
    },
    {
      exercise_id: 'equip-ring-inverted-rows',
      starting_position:
        'Ajusta las anillas a la altura aproximada de tu cadera y colócate debajo sujetándolas con los brazos completamente extendidos y las palmas mirando hacia dentro o hacia tus pies. Estira las piernas al frente apoyando los talones con los pies juntos, alinea tobillos, cadera y columna neutra en una tabla invertida firme, activa glúteos y abdomen y dirige la mirada hacia el punto medio entre las anillas.',
      step_summaries: [
        'Alinea el cuerpo en tabla firme',
        'Activa escápulas antes de tirar',
        'Lleva anillas a las costillas',
        'Pausa arriba juntando escápulas',
        'Baja lento sin caer la cadera',
        'Corta antes de perder la línea',
      ],
      execution_steps: [
        'Antes de doblar los codos, aprieta glúteos y abdomen para dejar el cuerpo completamente recto como una tabla sin que la pelvis cuelgue hacia el suelo.',
        'Inicia la tracción juntando y bajando suavemente las escápulas hacia los bolsillos traseros para alejar los hombros de las orejas.',
        'Tira de tu cuerpo hacia arriba dirigiendo las anillas hacia los costados de tus costillas bajas mientras dejas que las muñecas roten de forma natural hacia agarre neutro o supino.',
        'Sostén un instante arriba con el pecho alto cerca de las manos, los codos ligeramente detrás del tronco y el cuello neutro sin proyectar la barbilla.',
        'Desciende de forma controlada hasta extender por completo los codos manteniendo la cadera alta y las escápulas activas al final del recorrido.',
        'Encadena repeticiones limpias y detén el bloque en cuanto necesites dar un golpe de cadera o las anillas ya no lleguen con limpieza a las costillas.',
      ],
      breathing_and_tempo:
        'Exhala con firmeza durante la tracción hacia las anillas e inhala mientras desciendes controlando tu peso. Subida enérgica de 1 segundo, pausa breve arriba y bajada de 2 segundos.',
      target_sensation:
        'Trabajo sólido de espalda alta, dorsales y parte posterior de hombros con muñecas y codos completamente cómodos y el tronco rígido en bloque.',
      common_mistakes: [
        {
          error:
            'Dejar que la cadera se hunda hacia el suelo o dar un golpe de pelvis para sacar la subida.',
          correction:
            'Mantén glúteos y abdomen contraídos todo el tiempo; si necesitas impulso, camina un paso atrás para suavizar el ángulo.',
        },
        {
          error:
            'Abrir demasiado los codos hacia el cuello encogiendo los hombros en la parte alta.',
          correction:
            'Dirige las anillas hacia las costillas bajas manteniendo los codos a unos 45° respecto al torso.',
        },
        {
          error:
            'Dejarse caer rápido abajo perdiendo tensión escapular antes de la siguiente repetición.',
          correction:
            'Controla el descenso en 2 segundos continuos hasta estirar los brazos sin desconectar el tronco.',
        },
      ],
      stop_signal:
        'Detén la serie única en cuanto la cadera empiece a hundirse, necesites tirón para subir o las anillas dejen de acercarse limpiamente hasta tus costillas.',
    },
    {
      exercise_id: 'equip-ring-support-turnout',
      starting_position:
        'Ajusta las anillas a una altura que te permita suspenderte sin tocar el suelo. Agárralas con firmeza por encima, súbete hasta extender por completo ambos codos con las anillas pegadas a los costados de la cadera, junta los pies con las piernas largas en posición hollow suave, alarga la columna con el cuello despejado y fija la mirada al frente.',
      step_summaries: [
        'Extiende codos y pega anillas',
        'Empuja hombros lejos de orejas',
        'Gira las palmas hacia adelante',
        'Compacta abdomen y piernas',
        'Sostén respirando con calma',
        'Desciende antes del colapso',
      ],
      execution_steps: [
        'Bloquea suavemente los codos en extensión completa manteniendo las anillas pegadas cerca de tus muslos para evitar que se abran hacia los lados.',
        'Empuja con fuerza hacia abajo contra las anillas deprimiendo las escápulas al máximo para crecer y alejar los hombros de las orejas.',
        'Rota progresivamente las anillas hacia afuera (giro externo) hasta que las palmas y el pliegue de los codos miren hacia adelante dentro de tu nivel de control.',
        'Activa glúteos, abdomen y muslos manteniendo los pies juntos y ligeramente adelantados para unificar todo el cuerpo en un bloque firme.',
        'Sostén el soporte inmóvil domando las microvibraciones de las correas mediante respiración serena y empuje constante hacia abajo.',
        'Desciende con suavidad flexionando las piernas hasta apoyar los pies en el suelo en cuanto aparezca fatiga técnica, sin dejarte caer de golpe.',
      ],
      breathing_and_tempo:
        'Respiración nasal controlada y constante bajo tensión (inhalaciones de 2–3 segundos y exhalaciones firmes manteniendo el abdomen activo). Isometría continua buscando máxima quietud.',
      target_sensation:
        'Sensación de «crecer» empujando hacia el techo sobre unas anillas sólidas, con tríceps, pecho, dorsales y núcleo profundos conectados sin dolor en codos.',
      common_mistakes: [
        {
          error:
            'Hundir el cuello entre los hombros dejando que las escápulas suban hacia las orejas.',
          correction:
            'Empuja activamente las anillas hacia el suelo alargando la coronilla hacia el techo en cada segundo.',
        },
        {
          error:
            'Separar las anillas hacia afuera y flexionar los codos por falta de estabilidad.',
          correction:
            'Pega los brazos a los costados y reduce el ángulo de giro externo hasta dominar los codos totalmente extendidos.',
        },
        {
          error:
            'Arquear la zona lumbar echando los pies hacia atrás durante la sujeción.',
          correction:
            'Recoge suavemente las costillas y adelanta unos centímetros las puntas de los pies apretando glúteos.',
        },
      ],
      stop_signal:
        'Desciende con control en cuanto los hombros empiecen a encogerse, los codos se doblen, aparezca temblor incontrolable o notes tirón agudo en bíceps o codo.',
    },
    {
      exercise_id: 'equip-ring-skin-the-cat',
      starting_position:
        'Ajusta las anillas a una altura en la que puedas colgarte con los brazos extendidos (o con los pies rozando el suelo para regular carga al aprender). Sujeta las anillas con agarre firme rodeándolas con los pulgares, cuélgate con piernas largas y pies juntos, pelvis neutra, columna elongada y mirada relajada al frente.',
      step_summaries: [
        'Cuélgate con agarre seguro',
        'Agrupa rodillas hacia el pecho',
        'Rota cadera entre los brazos',
        'Baja lento al colgado alemán',
        'Respira en tu rango cómodo',
        'Recoge piernas para volver',
        'Aterriza suave y controlado',
      ],
      execution_steps: [
        'Activa suavemente los dorsales y el abdomen desde el colgado inicial manteniendo los brazos casi extendidos y las anillas estables.',
        'Agrupa las rodillas bien pegadas al pecho elevando la pelvis hacia arriba y enrollando la espalda de forma controlada.',
        'Continúa girando la cadera hacia atrás pasando las piernas agrupadas por el espacio entre tus brazos y las correas con total lentitud.',
        'Una vez invertido, deja descender gradualmente las piernas hacia el suelo detrás de ti entrando en el colgado alemán solo hasta el punto donde tus hombros se sientan cómodos y elásticos.',
        'Sostén esa apertura 2 a 3 segundos dejando que las anillas roten de forma natural mientras respiras largo sin forzar la cápsula articular.',
        'Invierte la trayectoria con calma: agrupa de nuevo las rodillas al pecho, activa el abdomen y gira hacia adelante pasando otra vez entre los brazos.',
        'Desenrolla el cuerpo con suavidad hasta regresar al colgado vertical inicial sin dejarte caer de golpe y apoya los pies antes de repetir si mantienes fluidez.',
      ],
      breathing_and_tempo:
        'Exhala suave al agrupar e invertirte; realiza una inhalación y exhalación completas en el colgado alemán y exhala al recoger de regreso. Ritmo muy lento y fluido: 8–12 segundos por ciclo completo.',
      target_sensation:
        'Estiramiento profundo, progresivo y liberador en pectorales, parte anterior de hombros y bíceps, acompañado de control abdominal en toda la inversión.',
      common_mistakes: [
        {
          error:
            'Dejarse caer rápido hacia el colgado alemán aprovechando la inercia y sobrecargando hombros.',
          correction:
            'Mantén las rodillas bien agrupadas y frena cada centímetro del descenso con abdomen y dorsales.',
        },
        {
          error:
            'Bajar más allá de tu movilidad actual generando pellizco agudo o rigidez en los hombros.',
          correction:
            'Limita el recorrido deteniéndote a mitad de giro o apoya las puntas de los pies en el suelo para dosificar tu peso.',
        },
        {
          error:
            'Contener el aire durante la inversión aumentando la tensión en cuello y mandíbula.',
          correction:
            'Suelta el aire despacio al girar y comprueba que puedes respirar con naturalidad en el punto más abierto.',
        },
      ],
      stop_signal:
        'Detén el giro o apoya los pies de inmediato si pierdes fluidez respiratoria, sientes tirón brusco en el hombro anterior o ya no puedes regresar despacio sin impulso.',
    },
    {
      exercise_id: 'equip-clubbell-shield-mill',
      starting_position:
        'Colócate de pie con los pies al ancho de tus hombros, rodillas ligeramente desbloqueadas, pelvis neutra y columna erguida. Sujeta una maza (clubbell) frente al esternón en posición de guardia con una mano (o con ambas al aprender), el codo pegado a las costillas, la muñeca completamente recta, la maza vertical hacia el techo y la mirada al frente.',
      step_summaries: [
        'Fija la maza en posición guardia',
        'Inclina la maza hacia el hombro',
        'Traza un halo tras la cabeza',
        'Acompaña con rotación torácica',
        'Vuelve al frente o haz péndulo',
        'Mantén la muñeca siempre neutra',
        'Cambia de mano a mitad de bloque',
      ],
      execution_steps: [
        'Activa el abdomen y afirma los pies contra el suelo manteniendo el codo anclado junto a las costillas antes de iniciar el giro.',
        'Lleva la punta de la maza hacia el costado del hombro abriendo ligeramente el codo y rotando la caja torácica de forma acompasada.',
        'Pasa la maza por detrás de la cabeza trazando un halo ajustado y fluido mientras la punta cae suavemente detrás de la espalda por tracción centrífuga.',
        'Dirige el codo hacia adelante y abajo acompañando con una rotación sutil del torso para devolver la maza al frente sin arquear la zona lumbar.',
        'Recibe la maza de nuevo en la guardia frente al esternón (o deja que baje en un péndulo frontal enlazado si realizas el Molino completo) amortiguando con el abdomen.',
        'Conserva la muñeca alineada con el antebrazo, el agarre firme sin crispación y el brazo libre activo equilibrando el giro en 3D.',
        'Al completar la mitad del tiempo o de las vueltas previstas, frena la maza en la guardia, pásala a la mano contraria y repite de forma simétrica.',
      ],
      breathing_and_tempo:
        'Inhala al abrir y trazar el halo detrás de la cabeza; exhala suave y firme al devolver la maza al frente o acelerar el péndulo. Ritmo continuo, circular y cadencioso, nunca brusco.',
      target_sensation:
        'Tracción centrífuga suave que lubrica y descomprime el hombro, rotación espiral fluida de costillas y núcleo y control sólido del antebrazo.',
      common_mistakes: [
        {
          error:
            'Arquear la zona lumbar hacia atrás cuando la maza pasa detrás de la cabeza.',
          correction:
            'Mantén las costillas recogidas, el abdomen conectado y glúteos firmes dejando que gire la espalda alta.',
        },
        {
          error:
            'Doblar o quebrar la muñeca dejando que el peso de la maza tire del tendón.',
          correction:
            'Conserva la muñeca recta en prolongación del antebrazo y utiliza un peso que puedas guiar con fluidez.',
        },
        {
          error:
            'Abrir demasiado el codo alejando la maza del cuerpo y perdiendo el centro de gravedad.',
          correction:
            'Mantén el halo cercano a la cabeza y vuelve siempre a recoger el codo pegado a las costillas.',
        },
      ],
      stop_signal:
        'Reduce el ritmo o frena en la posición de guardia si la respiración deja de fluir, la muñeca comienza a ceder o notas que la maza arrastra tu tronco fuera de eje.',
    },
    {
      exercise_id: 'equip-odd-object-shouldering',
      starting_position:
        'Coloca un saco de arena, mochila cargada o piedra centrada justo entre tus pies, separados algo más que tus hombros con las puntas ligeramente abiertas. Desciende flexionando caderas y rodillas con la columna completamente neutra y el pecho erguido, rodea firmemente la base del objeto con ambos brazos y fija la mirada al frente en diagonal hacia el suelo.',
      step_summaries: [
        'Abraza el objeto desde el suelo',
        'Súbelo primero al regazo',
        'Reajusta abrazo y columna neutra',
        'Extiende cadera con explosividad',
        'Recibe la carga sobre el hombro',
        'Estabiliza erguido un segundo',
        'Baja con control y cambia lado',
      ],
      execution_steps: [
        'Hinca toda la planta de los pies, hunde las manos debajo del objeto irregular y ténsalo contra tus espinillas activando dorsales y abdomen.',
        'Empuja el suelo con las piernas para despegar la carga y apoyarla primero sobre tus muslos en posición de sentadilla profunda (fase de regazo).',
        'Reajusta rápidamente tus brazos rodeando bien el objeto pegado al abdomen y endereza el pecho asegurando una columna firme y neutra.',
        'Extiende caderas, rodillas y tobillos con potencia explosiva subiendo el objeto pegado al tronco mientras guías su trayectoria hacia tu hombro derecho.',
        'Amortigua la recepción apoyando con solidez la carga sobre el hombro derecho con la mano derecha estabilizándola y el brazo contrario libre en equilibrio.',
        'Ponte completamente erguido y sostén un segundo arriba con el abdomen firme resistiendo la inclinación lateral provocada por el peso asimétrico.',
        'Desciende el objeto con control guiándolo por delante del tronco hasta el suelo sin redondear la espalda y alterna la siguiente subida hacia el hombro izquierdo.',
      ],
      breathing_and_tempo:
        'Inhala profundo al abrazar en el regazo creando presión abdominal; exhala con potencia al extender la cadera hacia el hombro y respira al estabilizar arriba. Subida explosiva y descenso controlado.',
      target_sensation:
        'Potencia nacida desde glúteos y cadena posterior que eleva el objeto pegado al cuerpo casi sin tirar de brazos, seguida de estabilidad asimétrica firme en el núcleo.',
      common_mistakes: [
        {
          error:
            'Tirar del objeto desde el suelo con la espalda baja redondeada y las piernas casi estiradas.',
          correction:
            'Baja la cadera, pega el objeto a tus piernas y utiliza siempre la parada intermedia sobre los muslos.',
        },
        {
          error:
            'Alejar la carga del cuerpo durante la subida intentando levantarla solo con los brazos.',
          correction:
            'Mantén el objeto rozando el abdomen y deja que la extensión explosiva de cadera lo impulse al hombro.',
        },
        {
          error:
            'Inclinarse hacia el costado o arquear la lumbar al recibir el peso sobre el hombro.',
          correction:
            'Aprieta glúteos y oblicuos del lado contrario para quedar completamente vertical antes de bajar.',
        },
      ],
      stop_signal:
        'Termina el bloque al primer signo de redondeo lumbar, falta de potencia para subir la carga pegada al tronco o pérdida de equilibrio al estabilizar en el hombro.',
    },
    {
      exercise_id: 'equip-bear-hug-carry',
      starting_position:
        'Levanta el saco o carga irregular con columna neutra hasta apoyarlo alto contra el esternón y la parte superior del abdomen. Rodéalo completamente con ambos brazos entrelazando las manos o sujetando una muñeca con la otra, coloca los pies al ancho de caderas con pelvis neutra y columna erguida, encaja los hombros atrás y dirige la mirada al horizonte.',
      step_summaries: [
        'Abraza alto contra el pecho',
        'Endereza torso sin irte atrás',
        'Respira bajo compresión externa',
        'Camina con pasos firmes cortos',
        'Mantén cadera y hombros planos',
        'Deposita la carga con control',
      ],
      execution_steps: [
        'Comprime el objeto firmemente contra tu caja torácica cerrando los antebrazos a su alrededor para que forme un solo bloque con tu torso.',
        'Alinea las costillas directamente sobre la pelvis alargando la coronilla hacia el techo, evitando inclinarte hacia atrás sobre la zona lumbar.',
        'Establece respiraciones nasales cortas pero profundas hacia el abdomen y los costados para sostener una faja abdominal firme bajo el peso.',
        'Inicia la marcha con pasos firmes, cortos y equilibrados apoyando toda la planta con suavidad sin balancear el cuerpo de lado a lado.',
        'Mantén una cadencia constante vigilando que la carga no se deslice hacia la cintura y que los hombros no caigan hacia adelante.',
        'Al completar el recorrido o antes de perder la verticalidad, detén la marcha, flexiona caderas y rodillas con espalda neutra y deposita la carga despacio en el suelo.',
      ],
      breathing_and_tempo:
        'Respiración nasal rítmica y corta pero profunda (2 pasos inhalando y 2 pasos exhalando) sin bloquear jamás el diafragma. Paso firme, controlado y constante, nunca apresurado.',
      target_sensation:
        'Activación intensa y estable de espalda alta, núcleo y cadera resistiendo la carga frontal, manteniendo respiración controlada pese a la compresión en el pecho.',
      common_mistakes: [
        {
          error:
            'Echar la espalda hacia atrás sacando el abdomen para apoyar el peso sobre la zona lumbar.',
          correction:
            'Abraza el objeto más alto contra el pecho, activa glúteos y conserva el tronco estrictamente vertical.',
        },
        {
          error:
            'Contener la respiración durante toda la marcha generando fatiga rápida o tensión cervical.',
          correction:
            'Dosifica respiraciones nasales breves y continuas expandiendo el diafragma contra el objeto.',
        },
        {
          error:
            'Dejar que el objeto resbale hacia los muslos y caminar encorvado con zancadas torpes.',
          correction:
            'Reajusta el abrazo bien alto antes de arrancar o detén la marcha en cuanto los brazos empiecen a ceder.',
        },
      ],
      stop_signal:
        'Deposita la carga con técnica limpia en cuanto empieces a inclinarte hacia atrás, los hombros se desplomen hacia adelante o ya no puedas sostener una respiración controlada.',
    },
    {
      exercise_id: 'equip-staff-pass-windmill',
      starting_position:
        'Colócate de pie con los pies algo más anchos que tus caderas, rodillas suaves y pelvis neutra. Sujeta el palo largo de madera frente a los muslos con las palmas mirando hacia tu cuerpo y un agarre amplio (cuanto más rígidos estén tus hombros, más abiertas las manos). Alarga la columna desde el sacro hasta la coronilla, relaja los hombros abajo y dirige la mirada al frente.',
      step_summaries: [
        'Sujeta amplio con columna larga',
        'Pasa el palo atrás sin doblar',
        'Regresa al frente respirando',
        'Abre un brazo arriba en espiral',
        'Acompaña con rodilla contraria',
        'Fluye simétrico a ambos lados',
      ],
      execution_steps: [
        'Manteniendo los codos extendidos y las costillas recogidas, inhala mientras elevas el palo despacio por delante de ti hasta pasar por encima de la cabeza.',
        'Exhala continuando el arco hacia atrás hasta rozar la espalda baja con el palo, manteniendo ambos brazos largos sin encoger hombros ni doblar un codo antes que el otro.',
        'Inhala para devolver el palo con suavidad por encima de la cabeza hasta la parte frontal de los muslos sintiendo la apertura progresiva del pecho.',
        'Tras 2 o 3 pases simétricos, enlaza la espiral: eleva el brazo derecho arriba y deja bajar el izquierdo rodeando tu cuerpo mientras rotas la caja torácica.',
        'Acompaña cada giro espiral flexionando suavemente la rodilla contraria y trasladando el peso entre ambos pies para conectar hombros, columna y cadera en un solo flujo.',
        'Alterna ambos sentidos de la espiral con suavidad y amplitud continua hasta completar el tiempo, manteniendo movimientos redondos y libres de tirones.',
      ],
      breathing_and_tempo:
        'Inhala al elevar el palo y abrir el pecho; exhala largo al completar el pase atrás o al girar en espiral. Tempo lento, elástico y fluido: 4–5 segundos por pase o vuelta.',
      target_sensation:
        'Apertura progresiva y suave de hombros, pectoral y columna torácica, sintiendo que las articulaciones se lubrican sin chasquidos bruscos ni pellizcos.',
      common_mistakes: [
        {
          error:
            'Usar un agarre demasiado estrecho que obliga a doblar los codos o dar un tirón al pasar atrás.',
          correction:
            'Desliza las manos más hacia los extremos del palo hasta pasar suavemente con ambos codos estirados.',
        },
        {
          error:
            'Sacar las costillas y arquear la zona lumbar para compensar rigidez en los hombros.',
          correction:
            'Mantén el abdomen ligeramente activo y glúteos firmes durante todo el arco sobre la cabeza.',
        },
        {
          error:
            'Mover el palo demasiado deprisa desconectando la cadera y la respiración.',
          correction:
            'Ralentiza cada vuelta y acompasa el movimiento con una inhalación y exhalación completas.',
        },
      ],
      stop_signal:
        'Amplía el agarre o detén el ejercicio si la respiración se entrecorta, necesitas forzar con un golpe para pasar el palo o aparece pellizco en la parte alta del hombro.',
    },
    {
      exercise_id: 'equip-parallettes-neutral-push',
      starting_position:
        'Coloca las paralelas bajas separadas al ancho de tus hombros sobre una superficie firme. Agárralas con fuerza dejando las palmas enfrentadas (agarre neutro) y las muñecas completamente rectas en línea con los antebrazos. Extiende las piernas atrás en plancha alta con pies juntos, cadera alineada, glúteos y abdomen firmes, columna neutra y mirada al espacio justo delante de las manos.',
      step_summaries: [
        'Fija muñecas neutras en plancha',
        'Desciende profundo entre barras',
        'Sostén control en el fondo',
        'Empuja fuerte y abre escápulas',
        'Explora soporte elevado opcional',
        'Corta antes de doblar muñecas',
      ],
      execution_steps: [
        'Comprueba que tus muñecas no se doblen hacia atrás ni hacia los lados y presiona las barras hacia abajo estabilizando los hombros lejos de las orejas.',
        'Flexiona los codos dirigiéndolos hacia atrás a unos 45° del torso y desciende con control llevando el pecho por debajo del nivel de las paralelas hasta tu rango cómodo.',
        'Marca una pausa limpia de un segundo en el punto más bajo sin dejar que los hombros se desplomen hacia adelante ni que la cadera se hunda.',
        'Empuja con decisión contra las barras extendiendo los codos por completo y finalizando con un ligero empuje escapular hacia el techo (protracción controlada).',
        'Si realizas la transición avanzada de soporte, tras extender arriba desliza las piernas entre las barras hacia adelante hasta sostenerte elevado un instante y regresa atrás con control.',
        'Encadena repeticiones de alta calidad manteniendo el bloque corporal rígido y detén el bloque antes de perder recorrido o estabilidad de tronco.',
      ],
      breathing_and_tempo:
        'Inhala durante la bajada profunda entre las barras y exhala con firmeza al empujar hacia arriba o pasar al soporte. Bajada lenta de 2–3 segundos, pausa de 1 segundo abajo y subida sólida.',
      target_sensation:
        'Empuje profundo y estable de pecho, hombros, tríceps y núcleo con las muñecas completamente cómodas y libres de compresión en el dorso de la mano.',
      common_mistakes: [
        {
          error:
            'Quebrar la muñeca dejando caer la palma hacia atrás sobre la barra por agarre blando.',
          correction:
            'Aprieta las paralelas con toda la mano orientando los nudillos hacia el suelo para mantener el antebrazo recto.',
        },
        {
          error:
            'Hundir la pelvis o bajar la cabeza antes que el pecho al aprovechar el recorrido extra.',
          correction:
            'Mantén glúteos y abdomen firmes en bloque y frena la bajada donde tus hombros sigan estables y cómodos.',
        },
        {
          error:
            'Abrir los codos a 90° en cruz forzando la parte anterior de la cápsula del hombro.',
          correction:
            'Mantén los codos cerca de las costillas (unos 45°) apuntando en diagonal hacia atrás.',
        },
      ],
      stop_signal:
        'Detén el bloque en cuanto la cadera se hunda al empujar, las muñecas pierdan la línea neutra o notes molestia punzante en la cara anterior del hombro.',
    },
    {
      exercise_id: 'equip-hill-predator-sprint',
      starting_position:
        'Sitúate al pie de una cuesta despejada de inclinación moderada-alta (o un tramo firme de escaleras exteriores) con un pie adelantado y el otro atrás en salida atlética sobre los metatarsos. Eleva ligeramente la cadera con rodillas flexionadas, inclina la columna neutra paralelamente a la pendiente, flexiona los brazos a 90° en posición de braceo y fija la mirada unos metros cuesta arriba.',
      step_summaries: [
        'Inclínate hacia la pendiente',
        'Arranca con empuje del metatarso',
        'Impulsa braceo potente y corto',
        'Ataca rápido y silencioso',
        'Corta antes de perder chispa',
        'Baja caminando para recuperar',
      ],
      execution_steps: [
        'Activa el abdomen y crea tensión elástica en tobillos y glúteos antes de despegar, manteniendo todo el cuerpo alineado con la inclinación del terreno.',
        'Arranca con un empuje agresivo del metatarso hacia atrás contra la cuesta (o el escalón), proyectando con fuerza la cadera hacia adelante y arriba.',
        'Coordina un braceo enérgico llevando las manos de la barbilla a la cadera con los codos a 90° para multiplicar la frecuencia y potencia de tus piernas.',
        'Eleva las rodillas con agilidad aterrizando siempre sobre la parte delantera del pie con contactos breves, reactivos y silenciosos sin hundir el talón.',
        'Mantén el cuello relajado y el torso firme en diagonal durante toda la aceleración, evitando tensar la mandíbula o encoger los hombros.',
        'Corta el sprint de inmediato antes de sentir pesadez o caída de velocidad, desacelera progresivamente y desciende caminando muy despacio para recuperar el pulso.',
      ],
      breathing_and_tempo:
        'Respiración enérgica y libre al ritmo de la carrera durante el sprint (sin apneas rígidas), seguida de respiraciones nasales profundas al bajar caminando. Ráfaga breve a máxima calidad propulsiva.',
      target_sensation:
        'Propulsión potente y limpia de glúteos, cadena posterior y tobillos con zancada ágil y apenas impacto de frenado sobre rodillas e isquiotibiales.',
      common_mistakes: [
        {
          error:
            'Correr demasiado erguido o echar la cabeza atrás frenando el avance contra la cuesta.',
          correction:
            'Mantén la inclinación hacia la pendiente desde los tobillos mirando unos metros por delante sobre el terreno.',
        },
        {
          error:
            'Alargar la subida hasta arrastrar las piernas pesadas con técnica degradada.',
          correction:
            'Corta el sprint en cuanto disminuya tu frescura o velocidad punta: la calidad explosiva manda sobre la distancia.',
        },
        {
          error:
            'Bajar corriendo rápido la pendiente o las escaleras golpeando articulaciones fatigadas.',
          correction:
            'Regresa siempre caminando despacio y con control para proteger rodillas y bajar pulsaciones.',
        },
      ],
      stop_signal:
        'Corta la aceleración en el instante exacto en que decaiga tu velocidad punta, la pisada se vuelva pesada y ruidosa o notes tirantez en gemelo o isquiotibial.',
    },
    {
      exercise_id: 'primal-lateral-ape-walk',
      starting_position:
        'Adopta una sentadilla profunda con los pies algo más anchos que tus caderas, las puntas ligeramente abiertas y ambos talones apoyados (o cargando suavemente los metatarsos si aún desarrollas tobillo). Mantén la cadera baja, el pecho proyectado al frente con columna larga, los brazos relajados entre las rodillas listos para apoyarse y la mirada hacia el lado de avance.',
      step_summaries: [
        'Asienta la sentadilla profunda',
        'Inclina peso y apoya manos',
        'Transfiere carga a hombros',
        'Balancea pies en silencio',
        'Recepciona suave en sentadilla',
        'Vuelve hacia el lado contrario',
      ],
      execution_steps: [
        'Desde el fondo de la sentadilla, gira ligeramente el pecho y la mirada hacia tu derecha visualizando el espacio donde apoyarás las manos.',
        'Inclina el peso hacia la derecha apoyando primero la mano derecha y luego la izquierda (palmas abiertas o puños firmes) en el suelo a un costado con los brazos casi estirados.',
        'Empuja el suelo con ambas manos estabilizando los hombros y trasladando con calma tu centro de gravedad sobre los brazos.',
        'Despega ambos pies del suelo y balancéalos juntos lateralmente hacia la derecha trazando un pequeño arco bajo y controlado.',
        'Aterriza de forma completamente silenciosa primero con la punta y luego con el talón, recuperando al instante tu sentadilla profunda con el pecho abierto.',
        'Enlaza 3 a 5 desplazamientos fluidos hacia la derecha y regresa exactamente igual hacia la izquierda para equilibrar hombros y caderas.',
      ],
      breathing_and_tempo:
        'Inhala al asentarte en la sentadilla y apoyar las manos; exhala suave durante el traslado aéreo lateral y la recepción silenciosa. Ritmo fluido, grácil y continuo sin golpes bruscos.',
      target_sensation:
        'Sensación de ligereza y coordinación al repartir tu peso entre manos y pies, con apertura profunda de caderas y hombros sólidos en cada apoyo.',
      common_mistakes: [
        {
          error:
            'Dar saltos ruidosos cayendo de golpe sobre los pies y sobrecargando rodillas o tobillos.',
          correction:
            'Transfiere bien el peso sobre las manos antes de despegar los pies para aterrizar suave y silencioso.',
        },
        {
          error:
            'Doblar los codos y colapsar los hombros hacia las orejas al recibir el peso en las manos.',
          correction:
            'Mantén los brazos largos empujando el suelo para crear estabilidad en la cintura escapular.',
        },
        {
          error:
            'Subir demasiado la cadera perdiendo la profundidad de la sentadilla en cada paso.',
          correction:
            'Conserva la pelvis baja y vuelve a abrir el pecho al frente tras cada aterrizaje.',
        },
      ],
      stop_signal:
        'Reduce la amplitud del desplazamiento o detén el flujo cuando los aterrizajes empiecen a sonar bruscos, se corte la respiración fluida o aparezca molestia en muñecas o rodillas.',
    },
    {
      exercise_id: 'dns-naked-turkish-getup',
      starting_position:
        'Túmbate boca arriba sobre una superficie firme con pelvis y columna neutras. Extiende el brazo derecho totalmente vertical hacia el techo (puño firme o palma abierta), flexiona la pierna derecha plantando todo el pie en el suelo y extiende el brazo y la pierna izquierdos abiertos a unos 45°. Fija la mirada de forma constante en tu mano derecha elevada.',
      step_summaries: [
        'Rueda al codo izquierdo firme',
        'Sube a la mano y abre pecho',
        'Eleva la cadera en puente',
        'Desliza la pierna a rodilla',
        'Endereza tronco y ponte de pie',
        'Invierte cada paso hasta tumbar',
        'Repite simétrico al otro lado',
      ],
      execution_steps: [
        'Sin apartar la vista de tu mano derecha vertical, empuja el suelo con el pie derecho y rueda en bloque hacia el antebrazo y codo izquierdo abriendo el pecho sin encoger el hombro.',
        'Empuja el suelo con la mano izquierda hasta extender por completo ese brazo, manteniendo la columna larga y ambos hombros apilados en vertical.',
        'Afirma el pie derecho y la mano izquierda contra el suelo para elevar la cadera en un puente limpio creando espacio amplio debajo de tu cuerpo.',
        'Desliza la pierna izquierda estirada hacia atrás pasando por debajo de la cadera hasta apoyar suavemente la rodilla izquierda alineada con tu mano izquierda y tu pie derecho.',
        'Despega la mano izquierda del suelo enderezando el torso en posición de caballero, lleva la mirada al frente manteniendo el brazo derecho vertical y ponte de pie empujando con la pierna delantera.',
        'Invierte la secuencia despacio en orden exacto: zancada atrás a rodilla, vuelve la mirada a la mano elevada, apoya la mano izquierda, saca la pierna al frente, baja la cadera, baja al codo y túmbate controlando cada paso.',
        'Al completar una o dos subidas y bajadas impecables con el lado derecho, cambia al brazo y pierna izquierdos y ejecuta la secuencia completa de forma simétrica.',
      ],
      breathing_and_tempo:
        'Exhala suave en cada transición exigente (al rodar al codo, elevar el puente y ponerte de pie) e inhala pausado estabilizando cada estación. Ritmo lento y meditativo: 25–35 segundos por ciclo completo.',
      target_sensation:
        'Integración fluida de ojo, hombro estable, abdomen profundo y cadera en cada estación, sintiendo control total del cuerpo en todos los planos del espacio.',
      common_mistakes: [
        {
          error:
            'Incorporarse de frente como un abdominal clásico en lugar de rodar hacia el costado del codo.',
          correction:
            'Empuja el suelo con el pie flexionado y rueda en diagonal hacia el codo contrario manteniendo el pecho abierto.',
        },
        {
          error:
            'Hundir el hombro de apoyo hacia la oreja o dejar caer el brazo vertical hacia adelante.',
          correction:
            'Empuja el suelo activamente con la mano apoyada y apunta el puño superior siempre recto hacia el techo.',
        },
        {
          error:
            'Correr por las transiciones saltándose paradas y golpeando la rodilla contra el suelo.',
          correction:
            'Marca una pausa breve y estable en cada posición y apoya la rodilla despacio con control muscular.',
        },
      ],
      stop_signal:
        'Frena el ritmo o cierra el bloque si necesitas dar impulso brusco para subir, pierdes la respiración fluida o aparece inestabilidad en hombro o rodilla.',
    },
    {
      exercise_id: 'dns-shin-box-flow',
      starting_position:
        'Siéntate en el suelo con la columna erguida y las piernas flexionadas formando ángulos de 90° en ambas rodillas: la pierna derecha delante apoyada por su cara externa (rotación externa) y la izquierda atrás apoyada por su cara interna (rotación interna). Asienta la pelvis equilibrada, sitúa las manos frente al pecho sin apoyar (o con apoyo leve atrás al principio) y dirige la mirada al frente.',
      step_summaries: [
        'Coloca ambas piernas a 90/90',
        'Alarga el pecho y fija talones',
        'Rota rodillas hacia el centro',
        'Asienta el 90/90 al otro lado',
        'Elévate extendiendo caderas',
        'Siéntate lento y cambia lado',
      ],
      execution_steps: [
        'Afianza ambos talones en el suelo manteniendo la columna larga y el pecho abierto, sintiendo la cadera asentada dentro de tu movilidad actual.',
        'Inicia la transición abriendo primero la rodilla atrasada hacia el techo mientras pivotas suavemente sobre ambos talones manteniendo el tronco erguido.',
        'Acompaña con la otra pierna pasando de forma fluida por el centro hasta dejar caer suavemente ambas rodillas hacia el lado contrario formando el 90/90 invertido.',
        'Una vez apoyadas las espinillas en el nuevo lado, activa glúteos y abdomen para elevarte con suavidad hasta quedar de rodillas con la cadera totalmente extendida al frente.',
        'Sostén un instante arriba abriendo la cara anterior de ambas caderas sin arquear la espalda baja, manteniendo las costillas alineadas sobre la pelvis.',
        'Flexiona despacio las caderas llevando los glúteos atrás hasta sentarte de nuevo sin desplomarte sobre el suelo y enlaza el giro de regreso hacia el lado inicial.',
      ],
      breathing_and_tempo:
        'Inhala al abrir las rodillas y cambiar de lado; exhala suave al elevarte sobre las rodillas extendiendo glúteos e inhala al descender sentado. Ritmo pausado y fluido: 5–6 segundos por transición.',
      target_sensation:
        'Lubricación profunda y movilidad activa en rotación interna y externa de ambas caderas, acompañada de extensión limpia de glúteos sin molestia en rodillas.',
      common_mistakes: [
        {
          error:
            'Dejarse caer de golpe sobre la cadera al volver a sentarse desde la posición elevada.',
          correction:
            'Frena los últimos centímetros llevando los glúteos atrás con control y usa apoyo suave de manos si hace falta.',
        },
        {
          error:
            'Encorvar la espalda baja y deslizar los talones por el suelo al pivotar de lado a lado.',
          correction:
            'Mantén ambos talones anclados en el mismo punto y proyecta el esternón alto durante todo el cambio.',
        },
        {
          error:
            'Forzar la rotación notando tensión en la cara interna de la rodilla en vez de mover la cadera.',
          correction:
            'Cierra ligeramente el ángulo de la rodilla o apoya las manos detrás para descargar la articulación.',
        },
      ],
      stop_signal:
        'Reduce el rango, apóyate suavemente en las manos o detén el flujo si la respiración pierde calma, surge calambre persistente en cadera o notas molestia en alguna rodilla.',
    },
    {
      exercise_id: 'primal-low-lizard-crawl',
      starting_position:
        'Colócate en plancha baja rozando el suelo con el pecho y el abdomen sin llegar a apoyarlos. Adelanta el pie derecho bien abierto junto a la mano derecha (rodilla hacia afuera), extiende el brazo izquierdo largo por delante de tu cabeza con la palma firme y deja la pierna izquierda estirada atrás apoyada sobre el borde interno del pie. Mantén la pelvis muy baja, la columna larga y neutra, y la mirada al frente hacia tu mano adelantada.',
      step_summaries: [
        'Colócate en plancha reptil baja',
        'Ancla mano adelantada y pie',
        'Tracciona deslizándote raso',
        'Recoge rodilla contraria fuera',
        'Alarga brazo libre y alterna',
        'Corta si cede la línea baja',
      ],
      execution_steps: [
        'Empuja suavemente el suelo con la mano retrasada (codo pegado a las costillas) y tensa el abdomen para sostener tu torso a pocos centímetros del suelo.',
        'Ancla la palma izquierda adelantada y el pie derecho abierto para generar tracción hacia adelante sin elevar la cadera hacia el techo.',
        'Desliza todo el cuerpo hacia adelante a ras de suelo mientras rotas sutilmente la caja torácica acompañando el avance reptil.',
        'Al avanzar, extiende la pierna derecha atrás mientras recoges la rodilla izquierda muy abierta hacia el exterior acercando el pie izquierdo a tu mano izquierda.',
        'Simultáneamente alarga el brazo derecho hacia adelante apoyando la palma firme al frente para preparar el siguiente paso contralateral.',
        'Encadena pasos lentos, bajos y controlados respirando de forma continua y detén la marcha al instante si el pecho cae o la cadera sube por fatiga.',
      ],
      breathing_and_tempo:
        'Respiración nasal firme y controlada sincronizando una exhalación suave con cada paso contralateral. Tempo lento, sigiloso y continuo: 2–3 segundos por cada avance reptil.',
      target_sensation:
        'Tensión integrada y potente de pectoral, hombros, tríceps, oblicuos y apertura profunda de cadera manteniendo todo el cuerpo suspendido a ras del suelo.',
      common_mistakes: [
        {
          error:
            'Elevar demasiado la cadera convirtiendo el patrón en un gateo alto y fácil.',
          correction:
            'Conserva pelvis y pecho paralelos a pocos centímetros del suelo; si pierdes esa altura, pasa a la Marcha del Leopardo.',
        },
        {
          error:
            'Hundir la zona lumbar dejando caer el vientre contra el suelo por fatiga del núcleo.',
          correction:
            'Activa firmemente abdomen y glúteos y detén el desplazamiento al primer signo de hundimiento.',
        },
        {
          error:
            'Abrir en exceso el codo del brazo retrasado sobrecargando hombro y muñeca.',
          correction:
            'Mantén el codo de empuje cercano a las costillas y reparte la presión por toda la palma y los dedos.',
        },
      ],
      stop_signal:
        'Detén la marcha de inmediato cuando no logres mantener el cuerpo bajo con columna neutra, la zona lumbar empiece a hundirse o aparezca sobrecarga en muñecas u hombros.',
    },
    {
      exercise_id: 'elastic-directional-pogos',
      starting_position:
        'Colócate de pie completamente erguido sobre una superficie firme y despejada con los pies paralelos al ancho de tus caderas. Mantén las rodillas casi extendidas con una microflexión mínima elástica, la pelvis neutra, la columna larga y relajada, los brazos sueltos a los costados sin rigidez y la mirada fija en un punto estable al frente.',
      step_summaries: [
        'Erguido con tobillos firmes',
        'Inicia micro-saltos en metatarso',
        'Rebota sin apoyar los talones',
        'Dibuja una cruz o cuadrado',
        'Mantén contactos silenciosos',
        'Para fresco antes de pesadez',
      ],
      execution_steps: [
        'Eleva ligeramente los talones cargando las almohadillas de los metatarsos y preactiva ambos tobillos como muelles tensos y elásticos.',
        'Inicia micro-saltos verticales muy rápidos y bajos despegando pocos centímetros del suelo, impulsando principalmente desde pies y tobillos con mínima flexión de rodillas.',
        'Mantén ambos talones flotando sin tocar jamás el suelo en el rebote y busca contactos brevísimos y silenciosos.',
        'Una vez fijado el ritmo elástico, desplázate con pequeños saltos dibujando una cruz o un cuadrado (adelante, atrás, izquierda y derecha) manteniendo el torso vertical sobre los pies.',
        'Conserva hombros, cuello y mandíbula completamente relajados dejando que la fascia plantar y el tendón de Aquiles absorban y devuelvan la energía.',
        'Corta el bloque todavía completamente fresco y ligero, descendiendo con suavidad sobre toda la planta y soltando las piernas.',
      ],
      breathing_and_tempo:
        'Respiración nasal ligera, libre y rítmica sin aguantar nunca el aire. Cadencia viva y reactiva (unos 2–3 contactos elásticos por segundo) en un bloque breve de alta frescura.',
      target_sensation:
        'Sensación nítida de «muelle» ligero y vivo en pies, tobillos y gemelos con aterrizajes casi mudos y torso flotando vertical sin impactos duros.',
      common_mistakes: [
        {
          error:
            'Doblar demasiado las rodillas y hundirse en cada aterrizaje perdiendo la respuesta elástica.',
          correction:
            'Mantén los tobillos firmes y reactivos acortando al máximo el tiempo que el pie pasa tocando el suelo.',
        },
        {
          error:
            'Dejar que los talones golpeen el suelo en cada salto generando impacto seco y ruidoso.',
          correction:
            'Rebota únicamente sobre la almohadilla de los metatarsos buscando contactos suaves y casi silenciosos.',
        },
        {
          error:
            'Prolongar los saltos cuando los gemelos empiezan a arder o a sentirse pesados y lentos.',
          correction:
            'Detén el bloque de inmediato: el estímulo elástico pierde su eficacia en cuanto aparece fatiga.',
        },
      ],
      stop_signal:
        'Corta el bloque todavía fresco en cuanto el rebote pierda ligereza, el contacto con el suelo se vuelva lento o ruidoso, o notes la mínima pesadez en gemelos o tobillos.',
    },
    {
      exercise_id: 'primal-assisted-one-arm-hang',
      starting_position:
        'Colócate bajo una barra o rama firme y sujétala por encima de la cabeza con la mano derecha en agarre prono completo rodeando la barra con el pulgar. Coloca la mano izquierda sobre la barra apoyando solo dos dedos (o sujetando una cinta colgada) para dosificar asistencia mínima. Cuélgate con el brazo derecho totalmente extendido, piernas largas juntas, pelvis y columna neutras y mirada al frente.',
      step_summaries: [
        'Sujeta firme con mano principal',
        'Dosifica ayuda con dos dedos',
        'Estabiliza el hombro activo',
        'Respira alargando el costado',
        'Baja suave antes de fatigarte',
        'Repite simétrico al otro lado',
      ],
      execution_steps: [
        'Transfiere progresivamente la mayor parte de tu peso corporal al brazo derecho asegurando un agarre cerrado, firme y cómodo antes de despegar los pies.',
        'Regula con precisión la ayuda de la mano izquierda (apoyando solo uno o dos dedos o agarrando una cinta a menor altura) para cargar con intensidad el lado derecho bajo control total.',
        'Mantén el hombro derecho ligeramente activo y estable dentro de su cápsula, evitando que se hunda de golpe hacia la oreja o que el tronco gire sin control.',
        'Activa suavemente el abdomen para alinear pelvis y costillas mientras dejas que la gravedad alargue todo el dorsal ancho, el costado y el brazo derecho.',
        'Sostén el cuelgue respirando largo y sereno hasta cumplir el tiempo o notar el primer aviso de fatiga en agarre u hombro, y apoya los pies suavemente sin soltarte de golpe.',
        'Sacude brevemente manos y hombros durante unos segundos y repite exactamente el mismo proceso cargando ahora el brazo izquierdo con asistencia mínima de la mano derecha.',
      ],
      breathing_and_tempo:
        'Respiración nasal lenta, profunda y continua (inhalaciones de 3 segundos y exhalaciones de 4 segundos) expandiendo el costado cargado. Isometría serena y estable sin balanceos.',
      target_sensation:
        'Apertura profunda y sólida a lo largo del dorsal ancho, el costado y la cápsula del hombro, acompañada de agarre intenso y controlado sin pinchazo articular.',
      common_mistakes: [
        {
          error:
            'Soltar el peso de golpe sobre un solo hombro dejando la cápsula completamente pasiva e inestable.',
          correction:
            'Carga el peso de forma progresiva y mantén una activación sutil de la escápula protegiendo la articulación.',
        },
        {
          error:
            'Rotar el torso bruscamente como un péndulo intentando aguantar más tiempo del debido.',
          correction:
            'Conecta ligeramente abdomen y glúteos para frenar el giro y baja los pies mientras el cuelgue siga estable.',
        },
        {
          error:
            'Cargar demasiado peso en la mano auxiliar convirtiéndolo en un cuelgue normal a dos manos.',
          correction:
            'Reduce el apoyo auxiliar a uno o dos dedos o baja la mano por una cinta sintiendo que el brazo principal asume la carga real.',
        },
      ],
      stop_signal:
        'Apoya los pies con suavidad en cuanto los dedos de la mano principal empiecen a abrirse, el hombro pierda estabilidad activa o notes molestia aguda en codo u hombro.',
    },
  ] as const
