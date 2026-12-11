import type { ExerciseExecutionGuide } from './types'

/**
 * Guías técnicas paso a paso para los 25 ejercicios de
 * `src/data/catalog/expansionSafetyAndEquipment.ts` (Expansión Autónoma PRD v1.4 — Sección 4.10,
 * ejercicios 89 a 113: sustitutos inteligentes de seguridad, equipamiento y equivalentes globales).
 */
export const EXPANSION_SAFETY_EQUIPMENT_EXECUTION_GUIDES: readonly ExerciseExecutionGuide[] =
  [
    {
      exercise_id: 'exp-dns-dead-bug-press',
      starting_position:
        'Túmbate boca arriba sobre una esterilla con la cabeza apoyada, la nuca larga y la mirada al techo. Flexiona caderas y rodillas exactamente a 90° dejando las tibias paralelas al suelo y eleva ambos brazos rectos hacia arriba justo sobre los hombros, con las costillas bajas recogidas y la zona lumbar asentada en apoyo neutro sin aplastarla en exceso.',
      step_summaries: [
        'Activa presión abdominal 360°',
        'Alarga brazo y pierna opuestos',
        'Frena antes del arqueo lumbar',
        'Regresa al eje controlando el aire',
        'Alterna la diagonal contraria',
      ],
      execution_steps: [
        'Inhala por la nariz hacia la parte baja de las costillas y crea una presión abdominal uniforme en 360° como un cilindro firme sin tensar el cuello ni encoger los hombros.',
        'Al exhalar despacio, alarga al mismo tiempo el brazo derecho hacia atrás por encima de la cabeza y la pierna izquierda hacia adelante casi paralela al suelo.',
        'Detén la extensión justo un palmo antes de sentir que las costillas se abren o que la espalda baja se despega de la esterilla, manteniendo totalmente inmóviles el brazo izquierdo y la pierna derecha.',
        'Inhala con control recogiendo brazo derecho y pierna izquierda hasta recuperar los 90° exactos de cadera y rodilla sobre el centro.',
        'Exhala de nuevo y repite la extensión cruzada con el brazo izquierdo atrás y la pierna derecha adelante, alternando lados con ritmo idéntico.',
      ],
      breathing_and_tempo:
        'Exhala largo y continuo durante toda la extensión contralateral (3 segundos), pausa 1 segundo en el punto más largo e inhala al volver al centro (2 segundos).',
      target_sensation:
        'Faja abdominal profunda firme y templada alrededor de todo el torso mientras hombros y caderas se mueven libres, con cuello relajado y cero tirón en la zona lumbar.',
      common_mistakes: [
        {
          error: 'Bajar la pierna hasta casi tocar el suelo dejando que la espalda baja se arquee.',
          correction:
            'Recorta el ángulo y extiende la pierna más alta hacia la diagonal hasta que tu abdomen controle por completo la pelvis.',
        },
        {
          error: 'Mover a la vez la rodilla que debería quedarse fija, robando estabilidad al tronco.',
          correction:
            'Imagina que la rodilla quieta sostiene una bandeja en equilibrio y mantenla clavada a 90° en todo momento.',
        },
        {
          error: 'Apretar la mandíbula o levantar la barbilla hacia atrás al bajar el brazo.',
          correction:
            'Alarga la nuca en el suelo, deja los hombros lejos de las orejas y frena el brazo en cuanto notes rigidez cervical.',
        },
      ],
      stop_signal:
        'Corta el bloque en el instante en que la zona lumbar se despegue de la esterilla, las costillas se abran al extender o necesites bloquear el aire para sujetar la pierna.',
    },
    {
      exercise_id: 'exp-dns-bird-dog-reach',
      starting_position:
        'Colócate en cuadrupedia sobre una esterilla con las manos firmes bajo los hombros (o apoya puños neutros o antebrazos si tus muñecas prefieren menos ángulo) y las rodillas justo debajo de las caderas. Apoya las puntas de los pies atrás, alarga la columna en línea neutra de coronilla a sacro y fija la mirada entre las manos.',
      step_summaries: [
        'Empuja el suelo y centra la pelvis',
        'Desliza y alarga diagonal opuesta',
        'Sostén 2 s en línea horizontal',
        'Recoge sin balancear el torso',
        'Cambia al par contrario limpio',
      ],
      execution_steps: [
        'Empuja suavemente el suelo con las manos para estabilizar las escápulas y conecta el abdomen evitando hundir la lumbar o redondear la espalda.',
        'Al exhalar, desliza y extiende el brazo derecho hacia adelante con el pulgar hacia el techo y la pierna izquierda hacia atrás empujando con el talón, buscando longitud horizontal y no altura.',
        'Sostén 2 segundos arriba con la pelvis nivelada, el glúteo izquierdo activo y el hombro izquierdo empujando con firmeza el suelo.',
        'Inhala recogiendo despacio mano derecha y rodilla izquierda hasta tocar suavemente el suelo sin desplazar la cadera hacia el lado contrario.',
        'Restablece el apoyo simétrico y repite la extensión cruzada con el brazo izquierdo y la pierna derecha, alternando lados sin prisa.',
      ],
      breathing_and_tempo:
        'Exhala durante el alargamiento (2 segundos), mantén una respiración corta controlada durante los 2 segundos de pausa e inhala al volver en 2 segundos.',
      target_sensation:
        'Línea de tensión continua desde la punta de los dedos hasta el talón trasero, con glúteo firme, abdomen estable y la espalda plana como si llevases un vaso de agua sobre el sacro.',
      common_mistakes: [
        {
          error: 'Subir la pierna trasera por encima de la línea de la cadera arqueando la espalda baja.',
          correction:
            'Empuja el talón hacia la pared de atrás en horizontal y aprieta el glúteo sin levantar el pie más alto que el tronco.',
        },
        {
          error: 'Abrir la cadera hacia el techo o volcar todo el peso hacia la rodilla de apoyo.',
          correction:
            'Mantén las dos crestas ilíacas mirando paralelas al suelo y frena la extensión si notas rotación lateral.',
        },
        {
          error: 'Dejar caer la cabeza o mirar hacia adelante tensando las cervicales.',
          correction:
            'Conserva la mirada hacia la esterilla justo por delante de tus manos manteniendo la nuca alineada con la espalda.',
        },
      ],
      stop_signal:
        'Detén el bloque cuando la pelvis se incline hacia un lado, aparezca arqueo en la zona lumbar al estirar la pierna o el hombro de apoyo empiece a hundirse.',
    },
    {
      exercise_id: 'exp-forearm-plank-wave',
      starting_position:
        'Colócate en plancha sobre los antebrazos con los codos justo debajo de los hombros y las manos abiertas o en puño suave sin cargar las muñecas. Separa los pies algo más que el ancho de tus caderas apoyando firmes los metatarsos, activa glúteos y abdomen en bloque recto y dirige la mirada al suelo entre tus antebrazos.',
      step_summaries: [
        'Ancla codos y escápulas activas',
        'Transfiere peso sin girar pelvis',
        'Alarga un brazo tocando adelante',
        'Vuelve al apoyo firme del codo',
        'Alterna el alcance con control',
      ],
      execution_steps: [
        'Empuja el suelo con ambos antebrazos separando suavemente las escápulas, activa glúteos y tensa el abdomen para fijar una línea recta de talones a cabeza.',
        'Desplaza ligeramente el peso corporal hacia el antebrazo izquierdo sin dejar que la cadera derecha se abra ni se hunda hacia el suelo.',
        'Exhala despegando el antebrazo derecho y extiéndelo largo hacia adelante hasta tocar suavemente un punto lejano en la esterilla.',
        'Inhala trayendo de vuelta el antebrazo derecho exactamente debajo del hombro y recupera la presión simétrica de ambos lados.',
        'Repite el alcance con el antebrazo izquierdo manteniendo la pelvis inmóvil y encadena alternando ambos brazos con el mismo ritmo pausado.',
      ],
      breathing_and_tempo:
        'Exhala al extender el brazo hacia adelante (2 segundos), toca suave sin golpear e inhala al recolocar el antebrazo (2 segundos); ritmo lento sin prisas.',
      target_sensation:
        'Trabajo intenso de abdomen profundo, oblicuos y serrato alrededor de los omóplatos sujetando la postura, con las muñecas completamente libres de presión.',
      common_mistakes: [
        {
          error: 'Girar la cadera hacia arriba cada vez que despegas un antebrazo del suelo.',
          correction:
            'Abre un poco más los pies para ensanchar tu base y aprieta el glúteo del lado que alcanza antes de despegar el brazo.',
        },
        {
          error: 'Hundir la espalda baja o dejar que los hombros se junten entre las escápulas.',
          correction:
            'Empuja fuerte el codo de apoyo contra el suelo y recoge ligeramente el pubis hacia el ombligo en todo momento.',
        },
        {
          error: 'Lanzar el brazo deprisa como un toque nervioso para escapar del equilibrio.',
          correction:
            'Alarga el brazo en cámara lenta y haz una pausa breve al tocar el punto lejano antes de regresar.',
        },
      ],
      stop_signal:
        'Finaliza el bloque en cuanto la pelvis comience a bascular de lado a lado, la espalda baja se hunda o el hombro de apoyo pierda empuje y estabilidad.',
    },
    {
      exercise_id: 'exp-forearm-side-reach',
      starting_position:
        'Túmbate de costado derecho apoyando el antebrazo derecho perpendicular al cuerpo justo debajo del hombro, con la palma abierta y la muñeca sin carga. Extiende las piernas apoyando el borde externo del pie derecho y el pie izquierdo apilado o ligeramente adelantado (o flexiona las rodillas para acortar palanca), alinea cabeza con columna y coloca el brazo izquierdo estirado hacia el techo.',
      step_summaries: [
        'Eleva la cadera en línea lateral',
        'Enhebra el brazo bajo el torso',
        'Rota pecho sin hundir la cadera',
        'Abre el brazo arriba en vertical',
        'Controla el descenso y cambia lado',
      ],
      execution_steps: [
        'Empuja el suelo con el antebrazo derecho y despega la cadera hasta formar una línea lateral firme desde el tobillo hasta el hombro, manteniendo el cuello largo.',
        'Al exhalar, lleva el brazo izquierdo hacia abajo pasando por debajo de tu torso y acompaña el gesto girando la caja torácica y la mirada hacia el espacio bajo tus costillas.',
        'Mantén la cadera alta y estable durante toda la torsión evitando que el glúteo caiga hacia la esterilla o que el hombro derecho se encorve hacia la oreja.',
        'Al inhalar, deshaz la rotación abriendo el brazo izquierdo arriba hacia el techo hasta apilar ambos hombros en vertical y mirar tu mano superior.',
        'Completa repeticiones fluidas durante la mitad del bloque, baja la cadera despacio al suelo y cambia al antebrazo izquierdo para repetir simétricamente.',
      ],
      breathing_and_tempo:
        'Exhala durante 3 segundos mientras rotas y pasas el brazo por debajo; inhala durante 2 segundos al abrir el pecho hacia el techo con control.',
      target_sensation:
        'Activación nítida en la cintura inferior, glúteo medio y zona lateral del hombro de apoyo combinada con movilidad limpia de la espalda alta.',
      common_mistakes: [
        {
          error: 'Dejar caer la cadera hacia el suelo cada vez que giras el brazo por debajo.',
          correction:
            'Empuja el costado inferior hacia arriba durante toda la rotación; si pesa demasiado, apoya las rodillas flexionadas.',
        },
        {
          error: 'Hundir el hombro de apoyo dejando que el cuello desaparezca hacia la oreja.',
          correction:
            'Presiona activamente el antebrazo contra la esterilla alejando el hombro derecho de tu cabeza.',
        },
        {
          error: 'Girar solo el brazo mientras el pecho queda rígido mirando al frente.',
          correction:
            'Sigue la mano con la mirada y permite que las costillas roten con suavidad alrededor de la columna.',
        },
      ],
      stop_signal:
        'Cambia de lado o detén el bloque si la cadera cae sin remedio, aparece molestia en la cara anterior del hombro de apoyo o pierdes el control de la rotación.',
    },
    {
      exercise_id: 'exp-supine-long-lever-bridge',
      starting_position:
        'Túmbate boca arriba sobre una esterilla con la cabeza relajada, mirada al techo y brazos estirados a los costados con las palmas hacia abajo. Adelanta ambos pies lejos de tus glúteos dejando las rodillas abiertas en ángulo amplio (unos 130–145°), apoya únicamente los talones firmes con las puntas levantadas y mantén las costillas bajas recogidas.',
      step_summaries: [
        'Clava talones y tracciona hacia ti',
        'Eleva pelvis en bloque con glúteos',
        'Sostén 3 s sin arquear la lumbar',
        'Baja vértebra a vértebra con freno',
        'Restablece tensión y repite limpio',
      ],
      execution_steps: [
        'Activa el abdomen cerrando las costillas y clava ambos talones en el suelo haciendo una ligera tracción isométrica hacia tus glúteos sin mover realmente los pies.',
        'Al exhalar, aprieta los glúteos y eleva la pelvis del suelo en una línea recta controlada desde las rodillas hasta los hombros, manteniendo los brazos relajados.',
        'Sostén 3 segundos arriba sosteniendo la tracción de los talones hacia ti y evitando empujar la barriga hacia el techo o arquear la espalda baja.',
        'Al inhalar, desciende despacio controlando el peso hasta posar suavemente el sacro sobre la esterilla sin dejarte caer de golpe.',
        'Reajusta la distancia de los talones si sientes calambre excesivo (acercándolos un par de centímetros) y encadena la siguiente subida con la misma tensión limpia.',
      ],
      breathing_and_tempo:
        'Exhala al subir la cadera (2 segundos), mantén respiración nasal corta durante los 3 segundos de isometría arriba e inhala al bajar controlado en 3 segundos.',
      target_sensation:
        'Tensión profunda, potente y simétrica en la parte trasera de los muslos (isquiotibiales) y en los glúteos, con rodillas cómodas, cuello suelto y espalda baja tranquila.',
      common_mistakes: [
        {
          error: 'Subir demasiado alto empujando las costillas al techo y cargando la espalda baja.',
          correction:
            'Detén la subida en cuanto caderas, costillas y rodillas formen una línea recta manteniendo una ligera retroversión pélvica.',
        },
        {
          error: 'Colocar los pies tan lejos que los talones resbalan o las rodillas quedan casi rectas.',
          correction:
            'Acerca un poco los talones hasta lograr tracción firme sin deslizar y sin tensión desagradable detrás de la rodilla.',
        },
        {
          error: 'Empujar con el cuello o tensar la parte alta de los hombros contra el suelo.',
          correction:
            'Deja la cabeza completamente pesada, relaja la mandíbula y concentra toda la fuerza en talones, isquiotibiales y glúteos.',
        },
      ],
      stop_signal:
        'Detén el bloque en cuanto notes que la tensión salta a la zona lumbar, aparezca aviso de calambre incontrolable en isquiotibiales o no puedas sostener los 3 segundos con la pelvis estable.',
    },
    {
      exercise_id: 'exp-leon-clean-burpee-flow',
      starting_position:
        'Colócate de pie completamente erguido con los pies al ancho de tus caderas, brazos relajados a los costados, abdomen ligeramente conectado y mirada al frente con espacio libre por delante y por detrás.',
      step_summaries: [
        'Flexiona cadera y planta las manos',
        'Lleva piernas atrás en plancha',
        'Baja pecho al suelo en bloque',
        'Empuja y recoge pies planos cerca',
        'Despega arriba limpio y silencioso',
        'Amortigua suave y enlaza fluido',
      ],
      execution_steps: [
        'Flexiona caderas y rodillas con la espalda firme para apoyar ambas palmas abiertas y sólidas en el suelo justo delante de tus pies.',
        'Lleva ambas piernas atrás a la vez (o en paso rápido controlado) aterrizando en una plancha alta firme sin dejar que la cadera se hunda.',
        'Flexiona los codos cerca del cuerpo descendiendo todo el tronco en un bloque recto hasta tocar suavemente el suelo con el pecho y los muslos sin golpear la zona lumbar.',
        'Empuja el suelo con firmeza bloqueando el abdomen y recoge ambos pies hacia adelante cerca de las manos aterrizando con toda la planta apoyada.',
        'Incorpórate con una extensión vertical potente proyectando los brazos arriba en un despegue limpio, compacto y silencioso.',
        'Aterriza suavemente amortiguando con tobillos y cadera para enlazar inmediatamente el siguiente ciclo manteniendo exactamente la misma velocidad y limpieza.',
      ],
      breathing_and_tempo:
        'Inhala al descender al suelo, exhala con energía al empujar y recoger los pies y vuelve a exhalar breve al despegar arriba; ritmo continuo, ágil y en bloque único.',
      target_sensation:
        'Sensación de unidad explosiva de cuerpo completo donde cada transición fluye sin golpes secos, con pecho y piernas empujando coordinados y el tronco firme.',
      common_mistakes: [
        {
          error: 'Dejarse caer en gusano golpeando la pelvis contra el suelo y arqueando la lumbar.',
          correction:
            'Aprieta glúteos y abdomen al bajar y subir del suelo para que pecho y cadera se muevan como una sola pieza.',
        },
        {
          error: 'Recoger los pies muy atrás apoyando solo las puntas y sobrecargando las rodillas.',
          correction:
            'Abre ligeramente los pies por fuera de tus manos para plantar los talones por completo antes de despegar.',
        },
        {
          error: 'Aterrizar pesado con las rodillas rígidas buscando rascar repeticiones agónicas.',
          correction:
            'Recibe cada salto flexionando suave tobillos y caderas; si pierdes ligereza o ritmo, cierra el bloque.',
        },
      ],
      stop_signal:
        'Corta el bloque de inmediato en cuanto caiga claramente la velocidad de recogida o despegue, el aterrizaje suene pesado o la postura en el suelo empiece a colapsar.',
    },
    {
      exercise_id: 'exp-leon-froggers-mobility',
      starting_position:
        'Arranca en plancha alta con las palmas bien abiertas justo debajo de los hombros, dedos firmes en el suelo, piernas extendidas al ancho de caderas, glúteos y abdomen activos, columna neutra y mirada ligeramente adelantada respecto a las manos.',
      step_summaries: [
        'Fija plancha alta con escápulas',
        'Impulsa pies por fuera de manos',
        'Asienta talones y abre el pecho',
        'Carga manos con abdomen firme',
        'Devuelve piernas a plancha sólida',
      ],
      execution_steps: [
        'Empuja activamente el suelo con las manos fijando los hombros sobre las muñecas y tensa el abdomen para cargar el cuerpo como un resorte.',
        'Impulsa ambos pies al mismo tiempo hacia adelante en un salto ágil aterrizando por fuera de tus manos con las puntas ligeramente abiertas.',
        'Asienta ambos talones completos en el suelo entrando en una sentadilla profunda activa, eleva ligeramente el pecho y separa las rodillas hacia afuera durante una breve fracción de segundo.',
        'Vuelve a cargar el peso firme sobre las palmas manteniendo los brazos estirados y las escápulas empujando el suelo.',
        'Proyecta ambas piernas atrás con control hasta recuperar la plancha alta recta sin hundir la cadera, y encadena el siguiente salto con la misma viveza.',
      ],
      breathing_and_tempo:
        'Exhala breve y enérgico al saltar hacia la sentadilla profunda; inhala al devolver los pies atrás a la plancha. Ritmo vivo, rítmico y fluido sin pausas muertas.',
      target_sensation:
        'Potencia elástica en caderas y abdomen combinada con apertura profunda en ingles y soporte escapular sólido sobre los brazos.',
      common_mistakes: [
        {
          error: 'Aterrizar de puntillas con la cadera muy alta y la espalda redondeada.',
          correction:
            'Lleva los pies un poco más abiertos por fuera de las manos para asentar los talones y bajar realmente la cadera.',
        },
        {
          error: 'Hundir la espalda baja de golpe cada vez que vuelves atrás a la plancha.',
          correction:
            'Frena la vuelta contrayendo glúteos y abdomen en el aire para aterrizar en una plancha firme y horizontal.',
        },
        {
          error: 'Doblar los codos o colapsar los hombros al recibir el peso del cuerpo.',
          correction:
            'Mantén los brazos bloqueados y empuja el suelo activamente con las escápulas durante todo el ciclo.',
        },
      ],
      stop_signal:
        'Detén el bloque en cuanto el salto hacia adelante se vuelva lento o pesado, los pies ya no alcancen el exterior de las manos o los talones dejen de asentarse con fluidez.',
    },
    {
      exercise_id: 'exp-leon-standups-flow',
      starting_position:
        'Túmbate boca arriba sobre una superficie cómoda o esterilla firme, con las piernas extendidas o ligeramente flexionadas y ambos brazos alargados por detrás de la cabeza en el suelo. Mantén el cuello suelto, la mirada arriba y las manos completamente libres de apoyos.',
      step_summaries: [
        'Lanza brazos al frente al rodar',
        'Rueda y recoge talones cerca',
        'Planta pies sin apoyar manos',
        'Extiéndete de pie en bloque limpio',
        'Baja en sentadilla y rueda atrás',
      ],
      execution_steps: [
        'Exhala proyectando con energía ambos brazos hacia adelante mientras despegas la cabeza y los hombros redondeando el tronco superior.',
        'Rueda hacia adelante sobre la columna recogiendo rápidamente ambos talones cerca de los glúteos para aprovechar la inercia del cuerpo.',
        'Planta toda la planta de ambos pies firme en el suelo al ancho de hombros (o ligeramente más abiertos), inclina el pecho hacia tus rodillas y carga el peso adelante sin tocar el suelo con las manos.',
        'Empuja el suelo con piernas y glúteos hasta incorporarte completamente erguido con caderas y rodillas extendidas y la mirada al frente.',
        'Inhala descendiendo en sentadilla profunda controlada hasta posar suavemente los glúteos en el suelo y rueda vértebra a vértebra atrás con los brazos arriba para iniciar la siguiente repetición.',
      ],
      breathing_and_tempo:
        'Exhala con decisión durante el rodamiento y el empuje hasta ponerte de pie; inhala en la bajada controlada a sentadilla y el rodamiento atrás. Cadencia fluida de 3–4 segundos por ciclo.',
      target_sensation:
        'Coordinación elástica entre abdomen, caderas y piernas que te levanta del suelo sin esfuerzo de brazos, manteniendo las muñecas totalmente descargadas.',
      common_mistakes: [
        {
          error: 'Dejar los pies demasiado lejos de los glúteos, quedando atascado atrás al rodar.',
          correction:
            'Recoge los talones bien cerca de la cadera al rodar y lanza los brazos largos al frente para trasladar tu centro de gravedad.',
        },
        {
          error: 'Dejarse caer a plomo sobre el coxis al volver hacia el suelo.',
          correction:
            'Baja primero hasta el fondo de tu sentadilla con control, redondea la espalda y amortigua el rodamiento vértebra a vértebra.',
        },
        {
          error: 'Apoyar una mano en el suelo por reflejo al perder impulso.',
          correction:
            'Separa ligeramente más los pies al plantarlos para facilitar la entrada en sentadilla y mantén ambos brazos apuntando al frente.',
        },
      ],
      stop_signal:
        'Termina el bloque en el instante en que necesites apoyar las manos para levantarte, te dejes caer con golpe al bajar o pierdas la fluidez del paso por la sentadilla.',
    },
    {
      exercise_id: 'exp-leon-spiderman-pushups',
      starting_position:
        'Colócate en plancha alta con las palmas firmes justo debajo de los hombros, dedos ligeramente abiertos, piernas largas juntas o al ancho de caderas, abdomen y glúteos activados en una sola línea y mirada unos centímetros por delante de tus manos.',
      step_summaries: [
        'Baja pecho con codos a 45°',
        'Lleva rodilla externa al codo',
        'Mantén cadera baja y nivelada',
        'Empuja arriba devolviendo el pie',
        'Alterna con la pierna opuesta',
      ],
      execution_steps: [
        'Inhala flexionando ambos codos hacia atrás a unos 45° respecto al torso mientras bajas el pecho en bloque hacia el suelo.',
        'Al mismo tiempo que desciendes, despega el pie derecho y lleva la rodilla derecha abierta por fuera hacia el codo derecho, manteniendo el pie paralelo al suelo sin rozarlo.',
        'Llega al punto más bajo del empuje con el pecho cerca del suelo, la cadera baja y nivelada y los oblicuos derechos apretados con control.',
        'Exhala empujando fuerte el suelo con ambas manos hasta extender por completo los brazos mientras devuelves el pie derecho atrás a la plancha alta.',
        'Repite de inmediato descendiendo mientras acercas la rodilla izquierda al codo izquierdo, alternando lados en cada repetición limpia.',
      ],
      breathing_and_tempo:
        'Inhala controlado al descender y acercar la rodilla (2 segundos); exhala firme al empujar arriba y devolver la pierna (1–2 segundos).',
      target_sensation:
        'Conexión simultánea de pecho, hombros, tríceps y oblicuos con una apertura activa y firme en la ingle sin tensión en la zona lumbar.',
      common_mistakes: [
        {
          error: 'Elevar la cadera hacia el techo o girar la pelvis para hacer sitio a la rodilla.',
          correction:
            'Mantén el cuerpo paralelo al suelo y abre la rodilla por el costado reduciendo el recorrido si la pelvis empieza a torcerse.',
        },
        {
          error: 'Abrir los codos en cruz a 90° cargando la parte delantera de los hombros.',
          correction:
            'Dirige los codos en diagonal hacia atrás a unos 45° como una flecha mientras bajas el pecho entre las manos.',
        },
        {
          error: 'Dejar caer la cabeza hacia el suelo antes de que baje el pecho.',
          correction:
            'Conserva la nuca larga mirando un punto fijo delante de tus dedos y baja el esternón al mismo ritmo que la cadera.',
        },
      ],
      stop_signal:
        'Corta el bloque en cuanto la zona lumbar se hunda al empujar, el pecho deje de bajar con control o la rodilla ya no pueda acercarse sin retorcer la cadera.',
    },
    {
      exercise_id: 'exp-leon-plank-switches',
      starting_position:
        'Arranca en plancha sobre antebrazos con los codos justo debajo de los hombros y los pies separados al ancho de los hombros para darte una base antirrotacional estable. Activa glúteos y abdomen formando una línea recta firme y mantén la mirada en el suelo entre tus manos.',
      step_summaries: [
        'Bloquea pelvis y abdomen en base',
        'Planta mano líder bajo el hombro',
        'Empuja a plancha alta firme',
        'Baja primero con el brazo líder',
        'Alterna brazo líder en cada ciclo',
      ],
      execution_steps: [
        'Presiona ambos antebrazos contra el suelo y tensa glúteos y abdomen para fijar la pelvis completamente paralela al suelo.',
        'Despega el antebrazo derecho y planta la palma derecha exactamente en el punto donde estaba el codo, justo debajo del hombro.',
        'Exhala empujando con el brazo derecho mientras plantas la mano izquierda para extender ambos codos y alcanzar una plancha alta sólida sin mover las caderas.',
        'Inhala descendiendo de nuevo al antebrazo derecho y después al izquierdo con control, sin dejarte caer de golpe sobre los codos.',
        'Inicia la siguiente subida liderando ahora con la mano izquierda y continúa alternando el brazo líder en cada ciclo completo.',
      ],
      breathing_and_tempo:
        'Exhala durante el empuje hasta plancha alta (2 segundos) e inhala durante el descenso controlado a antebrazos (2 segundos); cadencia constante y silenciosa.',
      target_sensation:
        'Estabilidad sólida en hombros, tríceps y faja abdominal evitando que el tronco oscile como un barco mientras cambias de altura.',
      common_mistakes: [
        {
          error: 'Balancear la cadera exageradamente de un lado a otro en cada subida.',
          correction:
            'Separa un poco más los pies, aprieta fuerte los glúteos y reduce la velocidad para que la pelvis permanezca nivelada.',
        },
        {
          error: 'Colocar las manos demasiado adelantadas respecto a los hombros al subir.',
          correction:
            'Planta cada palma exactamente en el lugar que ocupaba tu codo para empujar en línea vertical limpia.',
        },
        {
          error: 'Subir siempre con el mismo brazo dominante creando asimetría de fatiga.',
          correction:
            'Alterna deliberadamente derecha-izquierda y luego izquierda-derecha en cada repetición desde la primera.',
        },
      ],
      stop_signal:
        'Detén el bloque en el momento en que la pelvis comience a girar descontroladamente, los codos golpeen al bajar o pierdas la línea recta de la columna.',
    },
    {
      exercise_id: 'exp-elastic-broad-jumps',
      starting_position:
        'Ejecuta este bloque siempre en estado fresco al inicio del Evento Principal, en terreno despejado y antideslizante. Colócate de pie con los pies al ancho de tus caderas y paralelos, tronco erguido, brazos listos a los costados y mirada fija en un punto amplio por delante.',
      step_summaries: [
        'Carga cadera y brazos atrás',
        'Impulsa con triple extensión',
        'Proyecta brazos y vuela al frente',
        'Aterriza silencioso en cadera baja',
        'Frena estable y resetea fresco',
      ],
      execution_steps: [
        'Inicia una carga rápida pero controlada llevando las caderas atrás en media sentadilla ágil mientras lanzas ambos brazos detrás del torso sin encorvar la espalda.',
        'Exhala explotando hacia adelante con una triple extensión completa y sincronizada de tobillos, rodillas y caderas.',
        'Lanza con energía ambos brazos hacia adelante y arriba para acompañar la trayectoria horizontal y recoge ligeramente las rodillas durante el vuelo.',
        'Aterriza en absoluto silencio recibiendo el suelo desde el metatarso al talón y amortiguando en sentadilla atlética con las rodillas alineadas sobre las puntas de los pies.',
        'Frena 1 segundo completamente estable en la recepción, incorpórate erguido, da dos pasos tranquilos para recolocarte y lanza el siguiente salto solo si te sientes fresco.',
      ],
      breathing_and_tempo:
        'Inhala breve al cargar atrás, exhala explosivo en el despegue y recupera 2–3 segundos caminando entre saltos. Calidad máxima de cada despegue, nunca velocidad agónica.',
      target_sensation:
        'Sensación de disparo elástico desde glúteos, isquiotibiales y tobillos seguida de una recepción blanda, felina y sin ruido ni golpe articular.',
      common_mistakes: [
        {
          error: 'Aterrizar con ruido seco dejando que las rodillas se junten hacia adentro.',
          correction:
            'Empuja suavemente las rodillas hacia afuera en línea con los dedos de los pies y recibe el suelo amortiguando con la cadera atrás.',
        },
        {
          error: 'Encadenar saltos seguidos sin pausa perdiendo explosividad y control.',
          correction:
            'Aterriza, frena estable y tómate un instante para resetear cada despegue como una acción fresca independiente.',
        },
        {
          error: 'Saltar demasiado alto hacia arriba en vez de proyectarte hacia adelante.',
          correction:
            'Dirige el impulso del pecho y de los brazos en diagonal frontal buscando distancia limpia con aterrizaje equilibrado.',
        },
      ],
      stop_signal:
        'Corta el bloque al instante en el primer salto en que el aterrizaje suene pesado, pierdas claramente distancia o notes pesadez en tobillos, gemelos o rodillas.',
    },
    {
      exercise_id: 'exp-bar-hanging-leg-flow',
      starting_position:
        'Cuélgate de una barra firme con agarre prono (palmas al frente) al ancho de tus hombros, rodeando la barra con los pulgares. Extiende brazos y piernas por completo en vertical, activa suavemente las escápulas hacia abajo alejando hombros de orejas, junta piernas con pies en punta suave y fija la mirada al frente.',
      step_summaries: [
        'Ancla escápulas y frena balanceo',
        'Enrolla la pelvis hacia el pecho',
        'Eleva rodillas o piernas sin tirón',
        'Pausa breve arriba con control',
        'Desciende lento frenando inercia',
      ],
      execution_steps: [
        'Desde el cuelgue estable, activa dorsales y abdomen suavemente hacia abajo para eliminar cualquier balanceo antes de iniciar la subida.',
        'Al exhalar, inicia el movimiento enrollando el pubis hacia el pecho (retroversión pélvica) en lugar de balancear simplemente las piernas desde la cadera.',
        'Eleva ambas rodillas flexionadas hacia el pecho —o las piernas estiradas si conservas control total— manteniendo los brazos rectos y la cabeza neutra.',
        'Haz una pausa breve de 1 segundo en el punto más alto sintiendo el pliegue profundo del abdomen sin tirar de la espalda baja.',
        'Inhala descendiendo lentamente las piernas con freno muscular hasta la vertical completa, frena cualquier péndulo abajo y enlaza la siguiente subida.',
      ],
      breathing_and_tempo:
        'Exhala sostenido durante la elevación pélvica (2 segundos), pausa 1 segundo arriba e inhala en una bajada controlada de 3 segundos.',
      target_sensation:
        'Contracción intensa desde la zona baja del abdomen hasta el dorsal ancho, con el torso quieto y el agarre firme sin golpes ni balanceos.',
      common_mistakes: [
        {
          error: 'Columpiar el cuerpo hacia atrás para lanzar las piernas con inercia.',
          correction:
            'Frena por completo entre repeticiones, dobla un poco más las rodillas y sube más despacio priorizando enrollar la pelvis.',
        },
        {
          error: 'Elevar únicamente los muslos dejando la pelvis quieta y sobrecargando las ingles.',
          correction:
            'Lleva conscientemente el coxis hacia adelante y arriba al final de la subida para que trabaje el abdomen profundo.',
        },
        {
          error: 'Soltar los hombros pasivamente arriba y doblar los codos al subir.',
          correction:
            'Mantén los brazos largos y presiona la barra hacia abajo con los dorsales durante todo el recorrido.',
        },
      ],
      stop_signal:
        'Detén el bloque en cuanto aparezca balanceo descontrolado, los dedos empiecen a abrirse de la barra o notes tirón en la zona lumbar al descender las piernas.',
    },
    {
      exercise_id: 'exp-ring-neutral-pushup',
      starting_position:
        'Regula las anillas cerca del suelo (más altas para reducir dificultad) y sujétalas en agarre neutro (palmas mirándose entre sí) manteniendo las muñecas rectas alineadas con los antebrazos. Extiende las piernas atrás en plancha larga con pies juntos o al ancho de caderas, glúteos y abdomen firmes, correas sin rozar los hombros y mirada al suelo por delante de las manos.',
      step_summaries: [
        'Estabiliza plancha en anillas',
        'Desciende pecho entre las anillas',
        'Guía codos cerca a unos 45°',
        'Empuja arriba sin perder bloque',
        'Gira suave anillas afuera arriba',
      ],
      execution_steps: [
        'Extiende los brazos empujando las anillas hacia abajo para estabilizar los omóplatos y elimina cualquier temblor antes de bajar.',
        'Al inhalar, desciende lento llevando el pecho entre ambas anillas mientras mantienes el cuerpo totalmente recto desde talones a cabeza.',
        'Conduce los codos hacia atrás a unos 45° del torso evitando que las anillas se abran descontroladamente hacia los lados.',
        'Al exhalar, empuja con firmeza las anillas hacia abajo y ligeramente hacia el centro hasta extender los codos manteniendo el abdomen bloqueado.',
        'En el punto alto, gira suavemente las anillas unos grados hacia afuera manteniendo las muñecas rectas, consolida 1 segundo y enlaza la siguiente bajada.',
      ],
      breathing_and_tempo:
        'Inhala en descenso controlado de 3 segundos, pausa breve abajo sin rebotar y exhala en un empuje firme de 2 segundos.',
      target_sensation:
        'Fuerza profunda de pectoral, hombros y estabilizadores escapulares controlando la suspensión, con muñecas cómodas y núcleo rígido en bloque.',
      common_mistakes: [
        {
          error: 'Dejar que las anillas se abran hacia afuera en el fondo perdiendo el control del hombro.',
          correction:
            'Aprieta activamente las anillas hacia tu línea media y eleva un punto la altura de las correas si pierdes estabilidad.',
        },
        {
          error: 'Hundir la cadera o arquear la lumbar al empujar en las últimas repeticiones.',
          correction:
            'Mantén glúteos apretados y costillas cerradas durante todo el empuje; si la cadera cede, concluye el bloque.',
        },
        {
          error: 'Doblar las muñecas hacia atrás apoyando el peso en el borde de la anilla.',
          correction:
            'Aprieta el agarre con los nudillos firmes alineando el dorso de la mano con el antebrazo en todo momento.',
        },
      ],
      stop_signal:
        'Finaliza el bloque en cuanto las anillas empiecen a vibrar sin control, las escápulas pierdan estabilidad o la zona lumbar ceda al iniciar el empuje.',
    },
    {
      exercise_id: 'exp-ring-body-saw',
      starting_position:
        'Coloca las anillas a baja altura cerca del suelo. Apoya las manos en agarre neutro firme sobre las anillas (o introduce ambos empeines en las anillas apoyando tus antebrazos en el suelo) adoptando una plancha larga y rígida con glúteos apretados, abdomen bloqueado, escápulas activas y mirada al suelo entre tus apoyos.',
      step_summaries: [
        'Fija plancha rígida en suspensión',
        'Desliza el cuerpo atrás despacio',
        'Bloquea pelvis contra el arqueo',
        'Tracciona con dorsales al origen',
        'Reajusta núcleo y enlaza suave',
      ],
      execution_steps: [
        'Estabiliza la plancha apretando glúteos y abdomen con una ligera retroversión pélvica para proteger por completo la espalda baja.',
        'Al inhalar despacio, desplaza todo el cuerpo en línea recta hacia atrás abriendo gradualmente el ángulo de tus hombros mientras las anillas se adelantan respecto a la cabeza.',
        'Detén el recorrido en el punto exacto donde sientes máxima tensión abdominal frontal manteniendo la columna completamente plana y sin arquear la lumbar.',
        'Al exhalar, tira con los dorsales y el abdomen llevando el cuerpo de vuelta a la vertical inicial sobre los hombros sin perder firmeza en la pelvis.',
        'Pausa 1 segundo en el origen para confirmar alineación y respiración antes de iniciar el siguiente deslizamiento controlado.',
      ],
      breathing_and_tempo:
        'Inhala lento durante el deslizamiento hacia atrás (3 segundos), pausa 1 segundo en el máximo alcance y exhala firme al volver con los dorsales (2 segundos).',
      target_sensation:
        'Tensión abdominal frontal extraordinaria unida a la tracción firme de los dorsales y serratos, sin molestia ni compresión en la espalda baja.',
      common_mistakes: [
        {
          error: 'Extenderse demasiado atrás dejando que la barriga caiga y la lumbar se arquee.',
          correction:
            'Recorta el recorrido a la mitad y aprieta fuerte los glúteos; solo avanza unos centímetros más cuando tu abdomen domine el rango.',
        },
        {
          error: 'Subir el trasero hacia el techo en pirámide para escapar de la palanca.',
          correction:
            'Mantén una línea recta continua de tobillos a hombros desplazándote en horizontal, nunca elevando la cadera.',
        },
        {
          error: 'Acelerar el vaivén aprovechando el péndulo de las correas.',
          correction:
            'Frena 1 segundo en ambos extremos para anular cualquier rebote y trabajar exclusivamente con control muscular.',
        },
      ],
      stop_signal:
        'Detén el bloque de inmediato al primer indicio de carga en la espalda baja, si pierdes la retroversión pélvica o si los hombros ceden al abrir el ángulo.',
    },
    {
      exercise_id: 'exp-sled-harness-march',
      starting_position:
        'Ajusta el arnés de cintura o la correa del trineo de forma firme y simétrica alrededor de la pelvis mirando hacia adelante, con las cuerdas tensas sin holgura. Inclina todo el cuerpo en una diagonal larga desde los tobillos hacia adelante, deja los brazos libres a los costados preparados para bracear, columna neutra y mirada unos metros delante en el suelo.',
      step_summaries: [
        'Tensa correa en diagonal larga',
        'Clava pie delantero bajo cadera',
        'Empuja suelo atrás con glúteo',
        'Acompaña con braceo natural firme',
        'Sostén zancada potente y continua',
      ],
      execution_steps: [
        'Camina dos pasos suaves hasta tensar la correa del trineo y fija una inclinación recta de todo el cuerpo desde los talones hasta la coronilla sin doblarte por la cintura.',
        'Adelanta una rodilla con firmeza y planta el pie activo bajo tu centro de gravedad listo para empujar hacia atrás.',
        'Empuja el suelo con potencia desde toda la planta y el metatarso extendiendo por completo tobillo, rodilla y cadera mientras el glúteo impulsa el trineo.',
        'Coordina el braceo alterno natural y enérgico para equilibrar la rotación del tronco manteniendo los hombros sueltos y las manos libres de tensión.',
        'Encadena zancadas largas, completas y rítmicas sin rebotes verticales hasta completar el tramo o detectar pérdida clara de velocidad.',
      ],
      breathing_and_tempo:
        'Respiración rítmica y profunda acompasada a cada par de pasos, exhalando con fuerza en los empujes más densos; marcha continua y potente sin trotar ni dar saltitos.',
      target_sensation:
        'Propulsión sólida y constante de cuádriceps, glúteos, gemelos y abdomen inclinado en diagonal, con los hombros, codos y muñecas totalmente descargados.',
      common_mistakes: [
        {
          error: 'Doblarse desde la cintura mirando a los pies en vez de inclinar todo el cuerpo en línea.',
          correction:
            'Aprieta el abdomen, abre suavemente el pecho y mantén una línea recta desde el tobillo atrasado hasta la cabeza.',
        },
        {
          error: 'Dar pasitos muy cortos y precipitados patinando con las puntas.',
          correction:
            'Busca zancadas amplias y pesadas clavando el pie con firmeza para exprimir la extensión completa de la cadera en cada paso.',
        },
        {
          error: 'Cargar demasiado peso en el trineo convirtiendo la marcha en un atasco lento.',
          correction:
            'Reduce la carga para mantener una marcha fluida y potente donde nunca te quedes clavado en el sitio.',
        },
      ],
      stop_signal:
        'Corta el tramo en cuanto la velocidad de avance caiga visiblemente, las zancadas se acorten por fatiga o la postura empiece a encorvarse hacia adelante.',
    },
    {
      exercise_id: 'exp-seated-rope-pull',
      starting_position:
        'Siéntate directamente sobre el suelo frente a una cuerda anclada a una carga deslizable o banda elástica firme. Estira las piernas al frente ligeramente abiertas (o con microflexión de rodillas si notas tirantez), asienta bien los isquiones con la columna larga y erguida, agarra la cuerda tensa con ambas manos y dirige la mirada hacia el punto de anclaje.',
      step_summaries: [
        'Asienta isquiones y columna alta',
        'Alarga brazo rotando el tórax',
        'Tracciona codo atrás con dorsal',
        'Alterna mano sobre mano fluido',
        'Sostén tronco alto sin desplome',
      ],
      execution_steps: [
        'Tensa ligeramente la cuerda sujetándola a la altura del esternón, alarga la coronilla al techo y activa el abdomen para evitar encorvar la zona lumbar.',
        'Alarga el brazo derecho hacia adelante sobre la cuerda permitiendo una ligera rotación controlada de la caja torácica hacia el frente.',
        'Exhala cerrando fuerte el agarre derecho y tracciona llevando el codo derecho hacia atrás y cerca de las costillas mientras el pecho rota suave hacia ese lado.',
        'Antes de terminar el tirón derecho, alarga ya la mano izquierda hacia adelante para enlazar la tracción mano sobre mano de forma continua y sin tiempos muertos.',
        'Mantén la espalda alta, las piernas quietas y descargadas y conserva un ritmo ágil y constante durante todo el bloque.',
      ],
      breathing_and_tempo:
        'Respiración rítmica y fluida sincronizando una exhalación firme cada dos tirones; velocidad continua, enérgica y controlada sin tirones bruscos de espalda.',
      target_sensation:
        'Tracción espiral vigorosa en dorsales, espalda alta, antebrazos y oblicuos, con rodillas y tobillos completamente en descarga sobre el suelo.',
      common_mistakes: [
        {
          error: 'Echar todo el torso hacia atrás tumbándote para arrastrar la cuerda con el peso.',
          correction:
            'Ancla los isquiones en el suelo, conserva el tronco vertical y genera la tracción desde el dorsal y la rotación torácica.',
        },
        {
          error: 'Encorvar la espalda baja y subir los hombros hacia las orejas al tirar.',
          correction:
            'Flexiona ligeramente las rodillas si tiran los isquiotibiales para liberar la pelvis y tira dirigiendo el codo hacia tu cadera.',
        },
        {
          error: 'Tirar únicamente flexionando el bíceps con recorridos cortos y nerviosos.',
          correction:
            'Alarga el brazo por completo en cada alcance y acompaña el tirón llevando el omóplato atrás y abajo.',
        },
      ],
      stop_signal:
        'Detén el bloque en cuanto caiga claramente la velocidad del mano sobre mano, el agarre comience a deslizar sobre la cuerda o el tronco se desplome hacia atrás.',
    },
    {
      exercise_id: 'exp-clubbell-order-squat',
      starting_position:
        'Colócate de pie con los pies al ancho de tus hombros y las puntas abiertas unos 10–15°. Sujeta la maza verticalmente frente a tu esternón (posición de orden) con ambas manos una sobre otra en agarre neutro firme, los codos pegados a las costillas, las muñecas rectas y los hombros bajos. Alarga la columna y mira al frente.',
      step_summaries: [
        'Sujeta maza vertical al esternón',
        'Inhala y abre caderas hacia abajo',
        'Baja profundo con torso vertical',
        'Empuja suelo con toda la planta',
        'Extiende arriba manteniendo eje',
      ],
      execution_steps: [
        'Mantén la maza completamente vertical a unos centímetros del pecho, ancla los codos contra los costados y crea tensión abdominal antes de moverte.',
        'Al inhalar, inicia la sentadilla llevando las caderas atrás y abajo mientras empujas suavemente las rodillas hacia afuera en línea con los dedos de los pies.',
        'Desciende hasta tu sentadilla profunda más limpia conservando ambos talones clavados, el tronco erguido y la maza fija como un eje vertical sin inclinarse adelante.',
        'Haz una pausa breve controlada en el fondo sin perder tensión en abdomen ni espalda alta.',
        'Al exhalar, empuja el suelo con toda la planta extendiendo piernas y caderas con potencia limpia hasta la vertical completa y enlaza la siguiente bajada.',
      ],
      breathing_and_tempo:
        'Inhala profundo en el descenso (3 segundos), pausa breve de control abajo (1 segundo) y exhala firme al subir en 1–2 segundos.',
      target_sensation:
        'Contrapeso frontal estable que permite bajar muy vertical activando cuádriceps, glúteos, abdomen y espalda alta a la vez, con muñecas cómodas y neutras.',
      common_mistakes: [
        {
          error: 'Dejar que la cabeza de la maza caiga hacia adelante arrastrando los hombros.',
          correction:
            'Aprieta el agarre, pega los codos a las costillas y mantén el extremo superior de la maza apuntando siempre al techo.',
        },
        {
          error: 'Despegar los talones o dejar que las rodillas se hundan hacia adentro al subir.',
          correction:
            'Reparte el peso en trípode sobre todo el pie y empuja activamente el borde externo contra el suelo.',
        },
        {
          error: 'Desplomar el pecho sobre los muslos perdiendo la verticalidad en el fondo.',
          correction:
            'Usa el contrapeso de la maza para mantener el esternón alto y limita la profundidad justo antes de redondear la lumbar.',
        },
      ],
      stop_signal:
        'Detén el bloque en cuanto los codos se separen de las costillas, el torso empiece a inclinarse adelante al subir o los talones se despeguen del suelo.',
    },
    {
      exercise_id: 'exp-clubbell-pendulum-swing',
      starting_position:
        'Colócate de pie con los pies algo más anchos que tus caderas y las puntas ligeramente abiertas. Sujeta la maza con una o ambas manos delante de la pelvis manteniendo los brazos largos, los hombros encajados abajo y atrás, las rodillas suavemente desbloqueadas, la columna neutra y la mirada al horizonte.',
      step_summaries: [
        'Carga bisagra atrás entre piernas',
        'Explota cadera proyectando la maza',
        'Fija plancha vertical al pecho',
        'Guía caída absorbiendo con cadera',
        'Enlaza ritmo o cambia de mano',
      ],
      execution_steps: [
        'Inhala inclinando el torso mediante una bisagra limpia de cadera hacia atrás y guía la maza entre tus muslos manteniendo los antebrazos cerca de las ingles y la espalda recta.',
        'Exhala con fuerza extendiendo explosivamente las caderas y contrayendo glúteos y abdomen para proyectar la maza en un arco frontal flotante hasta la altura del pecho.',
        'En el punto alto del péndulo, mantén brazos largos, hombros encajados atrás y cuerpo firme como una plancha vertical sin inclinarte hacia atrás.',
        'Deja caer la maza guiándola con los dorsales y espera hasta que tus brazos se acerquen al cuerpo para volver a plegar la cadera atrás absorbiendo la inercia con isquiotibiales.',
        'Encadena oscilaciones fluidas y potentes; si trabajas a una mano, frena con control a mitad del bloque para cambiar a la mano contraria.',
      ],
      breathing_and_tempo:
        'Inhala breve al cargar la bisagra atrás y exhala seco y potente en cada extensión de cadera; ritmo balístico limpio impulsado siempre por las caderas.',
      target_sensation:
        'Latigazo potente y fluido de glúteos e isquiotibiales que hace flotar la maza sin esfuerzo de brazos, mientras el agarre y los dorsales guían el arco con precisión.',
      common_mistakes: [
        {
          error: 'Hacer una sentadilla doblando demasiado las rodillas en vez de bisagra de cadera.',
          correction:
            'Mantén las tibias casi verticales y empuja los glúteos hacia la pared trasera dejando que el torso se incline con la espalda plana.',
        },
        {
          error: 'Levantar la maza tirando con los hombros o arqueando la espalda baja arriba.',
          correction:
            'Usa los brazos solo como cuerdas tensas y frena arriba apretando glúteos y abdomen en vertical estricta.',
        },
        {
          error: 'Plegar la cadera demasiado pronto mientras la maza aún está alta.',
          correction:
            'Espera paciente erguido hasta el último instante en que los brazos rozan tu tronco antes de enviar la cadera atrás.',
        },
      ],
      stop_signal:
        'Corta el bloque en cuanto caiga claramente la velocidad del golpe de cadera, los brazos empiecen a tirar para subir la maza o notes fatiga en la zona lumbar.',
    },
    {
      exercise_id: 'exp-odd-bilateral-farmers-march',
      starting_position:
        'Coloca dos cargas cotidianas del mismo peso (garrafas, bolsas firmes o mochilas) a ambos lados de tus pies. Flexiona caderas y rodillas con espalda neutra, sujeta ambas asas con agarre firme centrado, encaja las escápulas abajo y atrás y levántate mediante una extensión limpia de piernas y caderas mirando al frente.',
      step_summaries: [
        'Levanta cargas con bisagra limpia',
        'Encaja escápulas y crece alto',
        'Avanza con pasos cortos y firmes',
        'Mantén cargas quietas sin vaivén',
        'Respira nasal con torso blindado',
        'Deposita cargas con bisagra final',
      ],
      execution_steps: [
        'Una vez de pie, reparte el peso por igual entre ambas manos dejando los brazos largos junto a los costados, ligeramente separados de los muslos.',
        'Encaja los hombros hacia atrás y abajo alejándolos de las orejas, alarga la coronilla al techo y tensa el abdomen como un cinturón natural.',
        'Inicia una marcha erguida y decidida con pasos cortos, rápidos y controlados aterrizando suave desde el talón a la planta completa.',
        'Evita que las cargas golpeen tus piernas o se balanceen hacia adelante y atrás controlando la estabilidad desde dorsales y caderas.',
        'Mantén una respiración nasal constante y abdominal sin dejar que el tronco se incline hacia delante ni que los hombros caigan.',
        'Al terminar el recorrido o antes de que ceda el agarre, detente firme y deposita ambas cargas en el suelo con la misma bisagra controlada con la que las levantaste.',
      ],
      breathing_and_tempo:
        'Respiración nasal rítmica y contenida sin soltar la presión del abdomen; paso vivo, corto y silencioso sin correr ni tambalearse.',
      target_sensation:
        'Fuerza sólida en antebrazos, trapecio medio, dorsales y faja abdominal manteniendo toda la columna alta y estable con cada pisada.',
      common_mistakes: [
        {
          error: 'Dejar caer los hombros hacia delante y encorvar la espalda alta bajo el peso.',
          correction:
            'Saca ligeramente el pecho, tira de los omóplatos hacia tus bolsillos traseros y aligera la carga si no puedes sostener la postura.',
        },
        {
          error: 'Dar zancadas demasiado largas que hacen oscilar las cargas y la pelvis.',
          correction:
            'Acorta los pasos manteniendo una línea estrecha y fluida como si caminaras sobre un bordillo ancho.',
        },
        {
          error: 'Soltar las cargas encorvando la espalda al terminar el bloque.',
          correction:
            'Guarda siempre reserva de agarre suficiente para flexionar caderas y rodillas y posar los objetos con total control.',
        },
      ],
      stop_signal:
        'Finaliza la marcha y posa las cargas de forma segura en cuanto los dedos empiecen a abrirse, los hombros se adelanten o pierdas la respiración nasal controlada.',
    },
    {
      exercise_id: 'exp-odd-zercher-squat',
      starting_position:
        'Aloja un saco, mochila pesada o tronco cómodo en el pliegue interno de ambos codos pegado con firmeza contra tu pecho y esternón. Entrelaza suavemente los dedos o junta los puños dejando las muñecas completamente neutras y relajadas. Coloca los pies al ancho de tus hombros con las puntas ligeramente abiertas, columna larga y mirada al frente.',
      step_summaries: [
        'Abraza carga firme en los codos',
        'Inhala y activa espalda y abdomen',
        'Baja en sentadilla con pecho alto',
        'Evita que la carga venza el torso',
        'Empuja suelo arriba y controla fin',
      ],
      execution_steps: [
        'Presiona la carga contra tu torso juntando los codos cerca del cuerpo y eleva ligeramente el esternón para que la espalda alta soporte el peso con solidez.',
        'Inhala profundo hacia el abdomen creando un bloque firme en el tronco antes de iniciar el descenso.',
        'Flexiona caderas y rodillas bajando en sentadilla profunda controlada, llevando las rodillas en dirección a los dedos de los pies y manteniendo toda la planta apoyada.',
        'En el fondo de la sentadilla, resiste activamente con la espalda alta y el abdomen la tendencia de la carga a redondear tus hombros hacia adelante.',
        'Exhala empujando el suelo con toda la planta hasta extender por completo caderas y rodillas; al terminar el bloque, posa la carga flexionando piernas con control.',
      ],
      breathing_and_tempo:
        'Inhala y presuriza el abdomen arriba, desciende en 3 segundos controlados, pausa breve en el fondo y exhala con fuerza al subir en 1–2 segundos.',
      target_sensation:
        'Trabajo integrado y potente de piernas, glúteos, abdomen y espalda alta abrazando el peso, con las muñecas totalmente libres de presión o extensión.',
      common_mistakes: [
        {
          error: 'Dejar que los codos caigan hacia el suelo redondeando la espalda alta.',
          correction:
            'Empuja los codos ligeramente hacia arriba y mantén la mirada al frente para conservar el pecho abierto durante toda la sentadilla.',
        },
        {
          error: 'Separar la carga del cuerpo alejándola de tu centro de gravedad.',
          correction:
            'Abraza el objeto pegado al esternón como si formara parte de tu caja torácica para proteger la zona lumbar.',
        },
        {
          error: 'Elevar las caderas mucho más rápido que el pecho al iniciar la subida.',
          correction:
            'Lidera el ascenso empujando el pecho y los codos hacia arriba al mismo ritmo que extiendes las rodillas.',
        },
      ],
      stop_signal:
        'Corta el bloque en cuanto la espalda alta comience a curvarse hacia adelante, los codos cedan hacia abajo o los talones se despeguen del suelo al bajar.',
    },
    {
      exercise_id: 'exp-staff-good-morning-spiral',
      starting_position:
        'Colócate de pie con los pies paralelos al ancho de tus caderas y rodillas suavemente desbloqueadas. Sitúa el palo de madera a lo largo de toda tu columna apoyado en tres puntos —nuca, espalda media entre omóplatos y sacro— sujetándolo detrás de la nuca con una mano y en el hueco lumbar con la otra (sin forzar las muñecas), mirada al frente siguiendo la línea de la cabeza.',
      step_summaries: [
        'Alinea palo en tres puntos clave',
        'Desbloquea rodillas e inhala largo',
        'Pliega cadera atrás sin soltar eje',
        'Siente tensión en isquiotibiales',
        'Exhala subiendo con glúteos firmes',
        'Cambia orden de manos a mitad',
      ],
      execution_steps: [
        'Confirma con el tacto del palo que nuca, espalda media y sacro permanecen apoyados al mismo tiempo, manteniendo el abdomen ligeramente activo y los hombros relajados.',
        'Inhala amplio abriendo las costillas y desbloquea suavemente las rodillas unos grados sin llegar a hacer una sentadilla.',
        'Lleva las caderas hacia atrás inclinando el torso hacia adelante como una bisagra limpia, dirigiendo la mirada gradualmente hacia el suelo para conservar el contacto de la nuca con el palo.',
        'Detén la inclinación en el punto exacto en que notas un estiramiento claro y elástico en los isquiotibiales sin perder ninguno de los tres puntos de apoyo del palo.',
        'Exhala activando glúteos e isquiotibiales para empujar la cadera hacia adelante y volver a la vertical larga sin hiperextender la espalda baja.',
        'A mitad del bloque, intercambia suavemente qué mano sujeta arriba y cuál abajo para equilibrar la apertura de ambos hombros y continúa con fluidez.',
      ],
      breathing_and_tempo:
        'Inhala pausado al plegar la cadera atrás (3 segundos), siente 1 segundo el estiramiento posterior y exhala fluido al regresar arriba (2–3 segundos).',
      target_sensation:
        'Estiramiento elástico y controlado a lo largo de isquiotibiales y glúteos mientras el palo confirma una columna larga, neutra y completamente protegida.',
      common_mistakes: [
        {
          error: 'Despegar el palo del sacro al bajar porque la espalda baja se redondea.',
          correction:
            'Frena la inclinación justo antes de perder el contacto del sacro y concéntrate en empujar los glúteos hacia atrás.',
        },
        {
          error: 'Mirar hacia adelante al espejo despegando la nuca y comprimiendo el cuello.',
          correction:
            'Deja que la mirada acompañe la inclinación del torso hacia el suelo manteniendo siempre la parte posterior de la cabeza apoyada en el palo.',
        },
        {
          error: 'Flexionar demasiado las rodillas convirtiendo la bisagra en una media sentadilla.',
          correction:
            'Fija las tibias casi verticales y mueve únicamente las caderas en horizontal hacia la pared trasera.',
        },
      ],
      stop_signal:
        'Reduce el recorrido o cierra el bloque si la respiración pierde calma y fluidez, se despega alguno de los tres puntos del palo o aparece tensión en la zona lumbar.',
    },
    {
      exercise_id: 'exp-parallettes-neutral-crawl',
      starting_position:
        'Coloca ambas paralelas bajas en paralelo separadas al ancho de tus hombros sobre suelo antideslizante. Agárralas en posición neutra manteniendo las muñecas completamente rectas alineadas con los antebrazos, coloca las rodillas bajo las caderas con las puntas de los pies activas, espalda plana como una mesa y mirada al suelo entre las barras.',
      step_summaries: [
        'Eleva rodillas 2 cm en mesa plana',
        'Empuja barras con hombros firmes',
        'Traslada peso adelante y atrás',
        'Desplaza lateral con micro-pasos',
        'Alinea muñecas y fija pelvis',
      ],
      execution_steps: [
        'Activa el abdomen y despega ambas rodillas apenas 2 centímetros del suelo manteniendo las tibias paralelas a la superficie y la columna completamente plana.',
        'Empuja activamente las paralelas hacia abajo separando ligeramente las escápulas y alinea las muñecas rectas sin dejarlas quebrarse hacia afuera.',
        'Desplaza el centro de gravedad despacio hacia adelante sobre las barras y hacia atrás hacia los talones sintiendo cómo se reparte la carga entre hombros, núcleo y cuádriceps.',
        'Añade micro-pasos alternos y controlados con los pies acompañando pequeños desplazamientos laterales de peso de una paralela a otra sin elevar la cadera.',
        'Regresa al centro, controla 1 segundo la postura estable y alterna la dirección de los balanceos y micro-pasos manteniendo la respiración serena.',
      ],
      breathing_and_tempo:
        'Respiración nasal fluida y continua sin apneas; ritmo lento, preciso y felino dedicando 2–3 segundos a cada transferencia de peso.',
      target_sensation:
        'Conexión total entre hombros estables, abdomen profundo y cuádriceps en suspensión baja, con las muñecas firmes y descargadas en línea neutra.',
      common_mistakes: [
        {
          error: 'Subir demasiado las rodillas y la cadera convirtiendo la mesa en una pirámide.',
          correction:
            'Mantén las rodillas rozando casi el suelo a dos dedos de altura durante todos los balanceos y pasos.',
        },
        {
          error: 'Doblar las muñecas hacia los lados perdiendo el beneficio del agarre neutro.',
          correction:
            'Aprieta las barras con toda la mano manteniendo los nudillos alineados verticalmente con los antebrazos.',
        },
        {
          error: 'Hundir el pecho entre los hombros o dejar colgar la cabeza hacia el suelo.',
          correction:
            'Empuja el suelo a través de las paralelas alejando los hombros de las orejas y sostén la nuca larga.',
        },
      ],
      stop_signal:
        'Detén el bloque en cuanto las rodillas suban por fatiga, la espalda pierda su línea plana o las muñecas y escápulas dejen de sostener una alineación firme.',
    },
    {
      exercise_id: 'exp-parallettes-neutral-deficit-pushup',
      starting_position:
        'Sitúa dos paralelas bajas en paralelo al ancho de tus hombros (o ligeramente más abiertas) sobre suelo firme. Sujétalas con agarre neutro manteniendo las muñecas totalmente rectas, extiende las piernas atrás en plancha larga con pies al ancho de caderas, glúteos y abdomen bloqueados, escápulas activas y mirada ligeramente adelantada.',
      step_summaries: [
        'Bloquea plancha neutra en barras',
        'Desciende lento en rango amplio',
        'Baja pecho justo bajo las barras',
        'Mantén hombros lejos de orejas',
        'Empuja firme a extensión limpia',
      ],
      execution_steps: [
        'Estabiliza la plancha apretando glúteos y abdomen y presiona fuerte las paralelas con las muñecas completamente alineadas con los antebrazos.',
        'Al inhalar, flexiona los codos dirigiéndolos hacia atrás a unos 45° del torso descendiendo de forma lenta y controlada sin acelerar en el último tramo.',
        'Aprovecha la altura extra de las paralelas llevando el pecho ligeramente por debajo del nivel de las barras solo hasta donde conserves total control articular.',
        'Mantén los hombros atrás y lejos de las orejas en el punto más profundo evitando que la cabeza de los hombros se hunda hacia el suelo.',
        'Al exhalar, empuja con fuerza las barras hasta extender por completo los brazos, activa suavemente las escápulas arriba y enlaza la siguiente repetición.',
      ],
      breathing_and_tempo:
        'Inhala en descenso lento de 3 segundos, pausa firme de 1 segundo en el rango profundo sin rebotar y exhala en un empuje sólido de 1–2 segundos.',
      target_sensation:
        'Estiramiento amplio y activo en el pecho y la parte anterior del hombro seguido de un empuje potente en bloque, con muñecas cómodas en línea recta.',
      common_mistakes: [
        {
          error: 'Dejarse caer en el déficit hundiendo la parte delantera de los hombros hacia adelante.',
          correction:
            'Frena el descenso justo donde sientas control limpio en los omóplatos y evita forzar profundidad si notas tirón anterior.',
        },
        {
          error: 'Arquear la espalda baja al intentar despegar desde el punto más profundo.',
          correction:
            'Mantén glúteos y abdomen bloqueados antes de empezar a empujar para que pecho y cadera suban al unísono.',
        },
        {
          error: 'Colocar las paralelas demasiado abiertas obligando a los codos a dispararse a 90°.',
          correction:
            'Ajusta las barras cerca del ancho de tus hombros y guía los codos pegados en diagonal hacia tus costillas.',
        },
      ],
      stop_signal:
        'Corta el bloque en el instante en que la trayectoria pierda limpieza, los hombros se adelanten en el fondo o la cadera se quede rezagada al subir.',
    },
    {
      exercise_id: 'exp-hill-power-march',
      starting_position:
        'Sitúate al pie de una cuesta despejada y pronunciada. Coloca los pies paralelos al ancho de tus caderas, inclina todo el tronco ligeramente hacia adelante en línea natural con la pendiente desde los tobillos, relaja los hombros dejando los brazos listos para bracear con energía y fija la mirada varios metros cuesta arriba.',
      step_summaries: [
        'Alinea el tronco con la pendiente',
        'Clava pie largo sin fase de vuelo',
        'Empuja cuesta atrás con glúteo',
        'Coordina braceo rítmico y suelto',
        'Corta al bajar ritmo y desciende',
      ],
      execution_steps: [
        'Activa suavemente el abdomen y alarga la columna manteniendo la inclinación continua desde los tobillos sin doblar la cintura.',
        'Inicia la subida con pasos largos y firmes manteniendo siempre al menos un pie en contacto con el terreno, sin trotar ni generar impacto de carrera.',
        'Apoya toda la planta en cada zancada y empuja el suelo activamente hacia atrás extendiendo rodilla, tobillo y cadera desde el glúteo y el isquiotibial.',
        'Acompaña cada paso con un braceo amplio y coordinado llevando los codos hacia atrás mientras hombros y cuello permanecen sueltos.',
        'Sostén una cadencia firme y potente hasta que caiga claramente la velocidad de empuje; entonces detén el ascenso y desciende caminando despacio recuperando la respiración nasal.',
      ],
      breathing_and_tempo:
        'Respiración profunda y rítmica acompasada a las zancadas (nasal mientras puedas sostenerla); marcha enérgica y continua de empuje sin rebotes.',
      target_sensation:
        'Trabajo intenso y limpio en glúteos, isquiotibiales, gemelos y corazón subiendo con firmeza, sin impactos bruscos en rodillas ni carga sobre el tren superior.',
      common_mistakes: [
        {
          error: 'Encorvar la espalda apoyando las manos sobre los muslos al cansarse.',
          correction:
            'Mantén el pecho abierto, los brazos braceando libres y finaliza el tramo en cuanto necesites apoyar las manos para seguir.',
        },
        {
          error: 'Subir solo de puntillas acortando los pasos y sobrecargando los gemelos.',
          correction:
            'Apoya la planta completa en cada pisada para reclutar de verdad el glúteo y la cadena posterior.',
        },
        {
          error: 'Pasar a correr dando saltos cuando la fatiga aprieta.',
          correction:
            'Conserva la marcha potente sin fase de vuelo empujando largo contra el terreno en cada paso.',
        },
      ],
      stop_signal:
        'Detén la subida en el instante en que caiga visiblemente la cadencia de empuje, se acorten las zancadas o el tronco empiece a derrumbarse hacia los muslos.',
    },
    {
      exercise_id: 'exp-hill-stair-step-drive',
      starting_position:
        'Sitúate frente a un tramo firme de escaleras o un escalón alto seguro con los pies paralelos al ancho de tus caderas. Mantén el torso erguido con ligera inclinación atlética hacia delante, brazos flexionados listos para bracear, abdomen activo y la mirada puesta dos o tres peldaños más arriba.',
      step_summaries: [
        'Planta pie completo en el peldaño',
        'Empuja arriba con talón y glúteo',
        'Eleva rodilla contraria con braceo',
        'Aterriza silencioso y alterna pie',
        'Corta al perder brío y baja suave',
      ],
      execution_steps: [
        'Eleva la pierna derecha salvando uno o dos peldaños según tu control y apoya toda la planta del pie con firmeza sobre el escalón, evitando dejar el talón colgando fuera.',
        'Exhala impulsándote de forma explosiva pero controlada desde el talón y el glúteo derecho hasta extender por completo la pierna adelantada.',
        'Al mismo tiempo que te extiendes, eleva con energía la rodilla izquierda hacia arriba y acompaña con el braceo opuesto manteniendo el torso erguido y la pelvis nivelada.',
        'Coloca el pie izquierdo en el siguiente peldaño objetivo de forma ágil y silenciosa y encadena el empuje unilateral alternando piernas con ritmo continuo.',
        'En cuanto notes caída de velocidad o pesadez en las pisadas, detén el ascenso y desciende los escalones caminando suave y controlado recuperando el aliento.',
      ],
      breathing_and_tempo:
        'Exhala breve y enérgico en cada impulso ascendente coordinando respiración y braceo; ritmo ágil, reactivo y silencioso sin golpear los peldaños.',
      target_sensation:
        'Potencia unilateral nítida en glúteo y cuádriceps de la pierna que empuja con pelvis estable, braceo ligero y pisadas silenciosas sin carga sobre los brazos.',
      common_mistakes: [
        {
          error: 'Apoyar solo la puntera en el borde del escalón generando inestabilidad en rodilla y tobillo.',
          correction:
            'Mete el pie completamente dentro del peldaño para empujar firme desde toda la planta y el talón.',
        },
        {
          error: 'Dejar que la rodilla adelantada se hunda hacia adentro al cargar el peso.',
          correction:
            'Alinea activamente la rodilla sobre el segundo dedo del pie y reduce de dos peldaños a uno si pierdes control.',
        },
        {
          error: 'Inclinar demasiado el torso hacia delante cayendo sobre el escalón siguiente.',
          correction:
            'Crece vertical en cada empuje proyectando la coronilla arriba y coordinando el brazo contrario con la rodilla que sube.',
        },
      ],
      stop_signal:
        'Corta la subida en cuanto baje claramente la velocidad del impulso, las pisadas empiecen a sonar pesadas o la rodilla pierda alineación limpia al empujar.',
    },
  ] as const
