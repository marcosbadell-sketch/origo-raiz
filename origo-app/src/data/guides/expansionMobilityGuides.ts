import type { ExerciseExecutionGuide } from './types'

/**
 * Guías técnicas paso a paso para los 18 ejercicios de `src/data/catalog/expansionMobility.ts`
 * (Expansión Autónoma PRD v1.4 — Sección 4.10, ejercicios 71 a 88).
 * Módulo de datos puro (sin dependencias de React, DOM ni IndexedDB).
 */
export const EXPANSION_MOBILITY_EXECUTION_GUIDES: readonly ExerciseExecutionGuide[] =
  [
    {
      exercise_id: 'exp-dns-three-month-supine',
      starting_position:
        'Túmbate boca arriba sobre una esterilla con toda la espalda apoyada en su curvatura natural y la pelvis neutra, sin aplastar ni arquear la lumbar. Eleva caderas y rodillas a 90 grados con los muslos ligeramente abiertos al ancho de caderas y los pies y tobillos completamente sueltos. Apoya primero las manos suaves sobre tus costillas bajas con los hombros anchos y dirige la mirada relajada hacia el techo.',
      step_summaries: [
        'Coloca caderas y rodillas a 90°',
        'Suelta tobillos, cuello y nuca',
        'Inhala en 360° hacia el abdomen',
        'Sostén la presión al exhalar',
        'Alarga los brazos hacia el techo',
        'Encadena ciclos sin tensar cuello',
      ],
      execution_steps: [
        'Alinea los muslos en vertical sobre las caderas y las espinillas paralelas al suelo, dejando que las rodillas se separen ligeramente hacia fuera sin tensión en las ingles.',
        'Relaja por completo los pies, los tobillos y la mandíbula, manteniendo la nuca larga sobre el suelo sin levantar la barbilla hacia atrás.',
        'Inhala lento por la nariz dirigiendo el aire hacia el abdomen bajo, los costados y la espalda lumbar contra la esterilla, como si llenaras un cilindro en 360 grados.',
        'Al exhalar largo por la nariz o labios suaves, mantén una presión interna firme y cómoda en las paredes abdominales evitando que el ombligo se hunda hacia la columna.',
        'Eleva suavemente ambos brazos hacia el techo con codos relajados y escápulas anchas apoyadas en el suelo, sintiendo cómo el pecho permanece abierto.',
        'Sostén las piernas flotando sin esfuerzo lumbar durante varios ciclos respiratorios continuos y, al terminar, baja un pie y luego el otro con calma.',
      ],
      breathing_and_tempo:
        'Inhala en 4 segundos expandiendo costillas y cintura en 360 grados y exhala en 5–6 segundos manteniendo el cilindro abdominal activo. Ritmo estático, sereno y completamente continuo.',
      target_sensation:
        'Faja abdominal firme y elástica por delante, por los costados y contra el suelo, con la espalda baja descargada, las ingles libres y el cuello completamente blando.',
      common_mistakes: [
        {
          error:
            'Aplastar la zona lumbar contra el suelo metiendo el ombligo hacia dentro.',
          correction:
            'Deja el sacro pesado en posición neutra y expande suavemente el abdomen hacia tus manos al respirar.',
        },
        {
          error:
            'Dejar caer los talones hacia los glúteos o juntar las rodillas con tensión.',
          correction:
            'Mantén las espinillas paralelas al techo y abre las rodillas al ancho de caderas con los tobillos sueltos.',
        },
        {
          error:
            'Elevar el pecho y tensar el cuello al inhalar en lugar de bajar el aire.',
          correction:
            'Dirige la inhalación hacia las costillas inferiores y apoya la lengua relajada en el paladar.',
        },
      ],
      stop_signal:
        'Baja los pies al suelo y descansa si la respiración se acorta hacia el pecho, aparece tensión en el cuello o las ingles empiezan a tirar para sostener las piernas.',
    },
    {
      exercise_id: 'exp-forearm-quadruped-rock',
      starting_position:
        'Colócate en cuadrupedia apoyando las rodillas al ancho de tus caderas con los pies y empeines relajados en el suelo, y apoya los antebrazos paralelos con los codos exactamente bajo los hombros y las manos planas sin cargar las muñecas. Mantén la pelvis neutra, la columna larga desde el sacro hasta la coronilla y la mirada suave entre tus antebrazos.',
      step_summaries: [
        'Empuja suave con los antebrazos',
        'Alarga la columna y abre el pecho',
        'Exhala llevando glúteos atrás',
        'Frena antes de doblar la lumbar',
        'Inhala volviendo sobre los codos',
        'Fluye en vaivén rítmico continuo',
      ],
      execution_steps: [
        'Presiona suavemente el suelo con toda la longitud de ambos antebrazos para alejar el pecho de la esterilla y evitar que los hombros se hundan entre las escápulas.',
        'Conecta ligeramente las costillas inferiores con la pelvis manteniendo las curvas naturales de la espalda y el cuello alineado con el tronco.',
        'Al exhalar despacio, desliza los glúteos hacia los talones doblando únicamente desde el pliegue profundo de las caderas mientras el pecho sigue mirando al suelo.',
        'Detén el recorrido atrás en el punto exacto previo a que la zona lumbar empiece a redondearse o las rodillas sientan presión incómoda.',
        'Al inhalar con fluidez, desplaza el tronco hacia adelante hasta volver a situar los hombros encima de los codos sin dejar caer la barriga.',
        'Enlaza el balanceo adelante y atrás como un péndulo suave, ganando milímetros de soltura en caderas y espalda alta en cada ciclo respiratorio.',
      ],
      breathing_and_tempo:
        'Exhala en 3–4 segundos mientras deslizas la cadera hacia atrás e inhala en 3 segundos al volver hacia adelante sobre los codos. Vaivén cadencioso de 6–7 segundos por ciclo, sin golpes al final.',
      target_sensation:
        'Deslizamiento aceitado y profundo dentro de las caderas junto a una espalda larga y estable, con descarga total en las muñecas y calor suave en los hombros.',
      common_mistakes: [
        {
          error:
            'Redondear la espalda baja y meter el coxis al intentar llegar hasta los talones.',
          correction:
            'Recorta el recorrido atrás unos centímetros y mantén los isquiones apuntando hacia la pared posterior.',
        },
        {
          error:
            'Dejar caer el pecho entre los hombros y colgar la cabeza hacia el suelo.',
          correction:
            'Empuja de forma continua con los antebrazos y mantén la mirada suave entre las muñecas.',
        },
        {
          error:
            'Apretar los puños o descargar el peso sobre las manos tensando las muñecas.',
          correction:
            'Apoya las palmas planas y relajadas repartiendo el apoyo a lo largo de todo el antebrazo.',
        },
      ],
      stop_signal:
        'Reduce la amplitud del balanceo o detén el bloque si pierdes la respiración nasal fluida, aparece redondeo lumbar repetido o notas compresión en rodillas u hombros.',
    },
    {
      exercise_id: 'exp-forearm-dolphin-flow',
      starting_position:
        'Sitúate en plancha sobre antebrazos apoyando los codos justo debajo de los hombros, los antebrazos paralelos y las manos con las palmas planas y abiertas para proteger por completo las muñecas. Planta las puntas de los pies al ancho de tus caderas, coloca la pelvis en línea con los hombros manteniendo la columna larga y dirige la mirada hacia el espacio entre tus pulgares.',
      step_summaries: [
        'Fija la plancha en antebrazos',
        'Empuja el suelo y eleva la cadera',
        'Acerca el pecho hacia los muslos',
        'Suelta talones y respira arriba',
        'Vuelve controlado a la plancha',
        'Encadena con hombros activos',
      ],
      execution_steps: [
        'Activa abdomen y glúteos en la plancha sobre antebrazos, empujando con los codos contra el suelo para mantener las escápulas firmes y alejadas de las orejas.',
        'Al exhalar, presiona con fuerza uniforme toda la longitud de los antebrazos hacia abajo y adelante mientras elevas la cadera hacia el techo formando una "V" invertida.',
        'Dirige el pecho y las axilas suavemente en dirección a los muslos, alargando la columna dorsal y dejando que la cabeza cuelgue neutra entre los brazos sin tocar el suelo.',
        'Deja descender los talones hacia la esterilla hasta donde tu cadena posterior permita sin perder la espalda larga; flexiona ligeramente las rodillas si los isquiotibiales tiran demasiado.',
        'Al inhalar con control, desplaza de nuevo los hombros sobre los codos bajando la cadera despacio hasta recuperar la línea larga de la plancha.',
        'Repite la transición de forma fluida cuidando que la lumbar no se hunda al regresar a la plancha y que los codos no se abran hacia los lados.',
      ],
      breathing_and_tempo:
        'Exhala en 3–4 segundos al subir la cadera hacia el delfín, haz una pausa breve de 1 segundo arriba abriendo la espalda e inhala en 3 segundos al bajar a plancha. Ritmo lento de 7–8 segundos por ciclo.',
      target_sensation:
        'Apertura profunda en axilas, espalda alta y parte trasera de las piernas combinada con empuje sólido de escápulas y abdomen firme sin ninguna carga en las muñecas.',
      common_mistakes: [
        {
          error:
            'Dejar que los codos se separen hacia fuera y juntar las manos en triángulo.',
          correction:
            'Mantén los antebrazos paralelos al ancho de hombros presionando también con el dedo índice y el pulgar.',
        },
        {
          error:
            'Hundir la espalda baja al volver a la plancha por bajar con prisa.',
          correction:
            'Frena el descenso apretando ligeramente abdomen y glúteos antes de alinear cadera con hombros.',
        },
        {
          error:
            'Redondear la espalda dorsal intentando forzar los talones hasta el suelo.',
          correction:
            'Dobla un poco las rodillas para priorizar una columna larga y un empuje limpio de los hombros.',
        },
      ],
      stop_signal:
        'Apoya las rodillas y detén el flujo si la respiración se entrecorta, los hombros se encogen hacia las orejas o la zona lumbar empieza a caer en cada retorno.',
    },
    {
      exercise_id: 'exp-wall-scapular-slide',
      starting_position:
        'Colócate de pie frente a una pared lisa o un tronco recto, a un paso corto de distancia, con los pies firmes al ancho de tus caderas y las rodillas apenas desbloqueadas. Apoya el borde cubital (lado del meñique) de ambas manos y antebrazos en paralelo sobre la pared a la altura del pecho, mantén la pelvis neutra, la columna alargada hacia el techo y la mirada serena al frente.',
      step_summaries: [
        'Apoya antebrazos en paralelo',
        'Conecta costillas con la pelvis',
        'Desliza los brazos hacia arriba',
        'Alarga espalda sin encoger hombros',
        'Pausa en tu alcance más limpio',
        'Desciende codos al exhalar lento',
      ],
      execution_steps: [
        'Presiona suavemente los bordes externos de manos y antebrazos contra la pared, manteniendo las palmas mirándose entre sí y los codos exactamente bajo las muñecas.',
        'Activa de forma ligera el abdomen y los glúteos para fijar las costillas inferiores sobre la pelvis, evitando que la espalda baja se arquee al mover los brazos.',
        'Mientras inhalas por la nariz, desliza ambos antebrazos hacia arriba por la pared manteniendo un empuje suave y constante contra la superficie.',
        'Siente cómo las escápulas rodean tu caja torácica hacia arriba y hacia fuera mientras la coronilla crece, sin elevar los hombros hacia las orejas ni adelantar la barbilla.',
        'Detente en el punto más alto donde puedas mantener contacto limpio, costillas conectadas y cero pinchazo en los hombros, sosteniendo un segundo de apertura.',
        'Al exhalar despacio, desliza los antebrazos hacia abajo con control hasta regresar a la altura del pecho y enlaza la siguiente subida sin perder la postura.',
      ],
      breathing_and_tempo:
        'Inhala en 3–4 segundos al deslizar los antebrazos hacia arriba abriendo la espalda y exhala en 4 segundos durante el descenso controlado. Ritmo pausado de unos 8 segundos por repetición.',
      target_sensation:
        'Trabajo limpio y envolvente bajo las axilas y alrededor de las escápulas junto a una sensación de columna más larga, con cuello blando y lumbar completamente neutra.',
      common_mistakes: [
        {
          error:
            'Arquear la espalda baja y sacar las costillas al frente para subir más los brazos.',
          correction:
            'Recoge suavemente las costillas hacia el pubis y acorta el recorrido superior hasta donde no se mueva tu lumbar.',
        },
        {
          error:
            'Separar los codos hacia fuera perdiendo el paralelismo de los antebrazos.',
          correction:
            'Mantén los codos alineados bajo las muñecas durante todo el deslizamiento como si siguieras dos raíles.',
        },
        {
          error:
            'Subir los hombros hacia las orejas y apretar el trapecio superior al alcanzar arriba.',
          correction:
            'Empuja suave hacia la pared en lugar de tirar hacia arriba y suelta el cuello en cada exhalación.',
        },
      ],
      stop_signal:
        'Baja los brazos y descansa si pierdes la fluidez respiratoria, notas fatiga quemante en el cuello o necesitas arquear la zona lumbar para completar la subida.',
    },
    {
      exercise_id: 'exp-primal-squat-to-stand',
      starting_position:
        'Sitúate de pie con los pies algo más anchos que tus caderas y las puntas rotadas ligeramente hacia afuera, repartiendo el peso entre talón y base de los dedos. Desciende despacio a una sentadilla profunda sujetando suavemente tus espinillas, tobillos o punteras con las manos por dentro de las rodillas, deja la pelvis hundirse cómoda entre los talones, alarga la espalda y dirige la mirada al frente.',
      step_summaries: [
        'Ancla pies y agarra espinillas',
        'Abre el pecho en la sentadilla',
        'Exhala y eleva la cadera arriba',
        'Estira la cadena posterior suave',
        'Inhala bajando de nuevo al fondo',
        'Enlaza el flujo sin perder ritmo',
      ],
      execution_steps: [
        'Desde el fondo de la sentadilla, fija toda la planta de ambos pies contra el suelo y sujeta con suavidad tus espinillas o punteras sin tirar con fuerza de los hombros.',
        'Empuja ligeramente las rodillas hacia afuera con los codos o antebrazos mientras alargas la columna y elevas el esternón mirando hacia delante.',
        'Al exhalar largo, mantén el agarre en piernas o pies y empuja los isquiones hacia el techo extendiendo progresivamente las rodillas mientras sueltas la cabeza hacia el suelo.',
        'Detén la extensión en un estiramiento activo y cómodo de isquiotibiales y gemelos, dejando las rodillas ligeramente flexionadas si sientes tirantez excesiva o redondeo molesto.',
        'Al inhalar profundo, vuelve a flexionar rodillas y tobillos bajando la pelvis entre los talones, devolviendo el pecho abierto y la mirada al frente.',
        'Encadena subidas y bajadas de manera continua y fluida, dejando que caderas, tobillos y parte posterior de las piernas se suelten un poco más en cada ciclo.',
      ],
      breathing_and_tempo:
        'Exhala en 3–4 segundos al extender la cadera hacia el techo e inhala en 3 segundos al descender abriendo el pecho en la sentadilla. Flujo continuo de unos 6–7 segundos por ciclo, sin rebotes.',
      target_sensation:
        'Alternancia limpia entre apertura profunda de caderas y tobillos abajo y un estiramiento largo, cálido y elástico desde los talones hasta los glúteos arriba.',
      common_mistakes: [
        {
          error:
            'Despegar los talones del suelo al bajar a la sentadilla profunda.',
          correction:
            'Abre un poco más el ancho de pies o detén la bajada justo donde puedas mantener ambos talones pegados al suelo.',
        },
        {
          error:
            'Bloquear las rodillas de golpe y encorvar en exceso la zona lumbar al subir.',
          correction:
            'Sube las manos más arriba en tus espinillas y conserva una microflexión suave de rodillas.',
        },
        {
          error:
            'Dejar caer las rodillas hacia adentro al regresar al fondo de la sentadilla.',
          correction:
            'Alinea las rodillas en la misma dirección que las puntas de los pies guiándolas ligeramente hacia fuera con los brazos.',
        },
      ],
      stop_signal:
        'Ponte de pie despacio y finaliza el flujo si la respiración se agita, aparece mareo al alternar cabeza arriba y abajo o notas molestia punzante en rodillas o espalda baja.',
    },
    {
      exercise_id: 'exp-contrology-spine-stretch',
      starting_position:
        'Siéntate erguido sobre los isquiones con la pelvis vertical, las piernas extendidas al frente al ancho de tus caderas y los pies en flexión suave mirando al techo (flexiona ligeramente las rodillas si hay rigidez). Extiende ambos brazos paralelos al suelo a la altura de los hombros con las manos largas, alarga la columna contra una pared imaginaria y fija la mirada al horizonte.',
      step_summaries: [
        'Crece vertical desde los isquiones',
        'Lleva barbilla hacia el pecho',
        'Enrolla la espalda hacia delante',
        'Sostén la pelvis fija y erguida',
        'Inhala abriendo la espalda atrás',
        'Reconstruye vértebra por vértebra',
      ],
      execution_steps: [
        'Inhala profundo creciendo desde la coronilla hacia el techo mientras dejas caer los hombros lejos de las orejas y mantienes los brazos flotando largos al frente.',
        'Al iniciar la exhalación, asiente suavemente acercando la barbilla hacia el pecho para movilizar primero las vértebras cervicales sin hundir la garganta.',
        'Continúa articulando la columna hacia delante vértebra a vértebra (dorsales y luego zona media), imaginando que pasas por encima de una gran esfera colocada sobre tu abdomen.',
        'Mantén los isquiones anclados y la pelvis vertical mientras los brazos acompañan el arco al frente, evitando inclinarte en bloque desde las caderas para tocar los pies.',
        'Al llegar a tu máxima curva cómoda, realiza una inhalación amplia dirigiendo el aire hacia las costillas posteriores para abrir espacio entre las escápulas.',
        'Al exhalar de nuevo, reconstruye la espalda muy despacio de abajo hacia arriba apoyando imaginariamente cada vértebra contra la pared hasta recuperar la mirada al frente.',
      ],
      breathing_and_tempo:
        'Inhala 3 segundos creciendo arriba, exhala 4–5 segundos al enrollarte hacia delante, inhala 3 segundos expandiendo la espalda abajo y exhala 4 segundos al apilar la columna. Ritmo pausado de 14–15 segundos por ciclo.',
      target_sensation:
        'Sensación de desenrollar y crear espacio real entre cada vértebra dorsal y lumbar junto a un estiramiento elástico y uniforme por detrás de los muslos y las pantorrillas.',
      common_mistakes: [
        {
          error:
            'Doblarte en bloque desde la cadera buscando llegar a los pies con los hombros encogidos.',
          correction:
            'El objetivo es curvar la columna en C hacia arriba y adelante, no tocar las punteras; mantén la pelvis erguida.',
        },
        {
          error:
            'Dejar caer los brazos hacia las piernas y hundir el pecho en la bajada.',
          correction:
            'Mantén los brazos flotando paralelos al suelo a la altura de los hombros durante todo el recorrido.',
        },
        {
          error:
            'Empezar con la espalda baja redondeada por rigidez en isquiotibiales.',
          correction:
            'Flexiona suavemente las rodillas lo necesario para sentarte alto sobre ambos isquiones antes de empezar.',
        },
      ],
      stop_signal:
        'Detén el bloque si pierdes la respiración pausada, notas tirón nervioso incómodo detrás de las rodillas o dejas de poder sentarte erguido sin tensar el cuello.',
    },
    {
      exercise_id: 'exp-contrology-spine-twist',
      starting_position:
        'Siéntate alto sobre los isquiones con la pelvis estable y vertical, las piernas largas y juntas al frente con los pies suaves mirando arriba (o cómodamente cruzadas si hay tirantez). Abre ambos brazos en cruz a la altura de los hombros con las manos largas y las palmas hacia abajo, alarga la columna en eje vertical y dirige la mirada relajada al frente.',
      step_summaries: [
        'Ancla isquiones y abre en cruz',
        'Inhala creciendo hacia el techo',
        'Exhala rotando el torso a derecha',
        'Mantén caderas y talones quietos',
        'Inhala regresando alto al centro',
        'Repite la torsión hacia izquierda',
      ],
      execution_steps: [
        'Fija ambos isquiones con el mismo peso sobre el suelo y conecta suavemente los omóplatos hacia abajo para que los brazos se sostengan desde la espalda y no desde el cuello.',
        'Inhala por la nariz imaginando que un hilo tira de tu coronilla hacia el techo, creando espacio vertical entre tus costillas y tu pelvis antes de girar.',
        'Al exhalar despacio, gira toda la caja torácica, los hombros y la cabeza en un solo bloque fluido hacia la derecha, siguiendo suavemente la línea del esternón con la mirada.',
        'Comprueba que tus caderas y talones no se deslizan ni un milímetro hacia adelante o atrás, evitando empujar el brazo trasero para forzar más giro.',
        'Al inhalar con control, vuelve al centro manteniendo intacta tu altura vertical sin dejarte caer hacia atrás ni soltar la alineación de los brazos.',
        'Repite exactamente la misma secuencia hacia el lado izquierdo y alterna ambos lados de forma simétrica al compás de tu respiración.',
      ],
      breathing_and_tempo:
        'Inhala en 3 segundos alargando la columna en el centro y exhala en 4 segundos durante un giro continuo y progresivo sin rebotes. Ritmo fluido de unos 7 segundos por cada lado.',
      target_sensation:
        'Torsión limpia y activa a lo largo de la cintura y la columna dorsal (como girar un sacacorchos hacia arriba) mientras la pelvis permanece pesada y estable.',
      common_mistakes: [
        {
          error:
            'Desplazar una pierna más adelante que la otra al girar la pelvis con el tronco.',
          correction:
            'Mantén los talones y los muslos completamente parejos; gira únicamente desde la cintura hacia arriba.',
        },
        {
          error:
            'Llevar el brazo trasero hacia atrás doblando el hombro para aparentar más rotación.',
          correction:
            'Conserva ambos brazos alineados en una cruz firme dentro de tu visión periférica y gira desde las costillas.',
        },
        {
          error:
            'Encorvar la espalda baja y subir los hombros por fatiga postural.',
          correction:
            'Cruza las piernas o siéntate sobre un apoyo bajo y baja los hombros en cada exhalación.',
        },
      ],
      stop_signal:
        'Baja los brazos y finaliza el ejercicio si la respiración deja de ser fluida, la lumbar empieza a colapsar hacia atrás o notas sobrecarga persistente en los hombros.',
    },
    {
      exercise_id: 'exp-contrology-breaststroke-glide',
      starting_position:
        'Túmbate boca abajo sobre una esterilla con las piernas largas, los pies y empeines relajados apoyados en el suelo y el hueso púbico en contacto suave para estabilizar la pelvis en posición neutra. Recoge ligeramente el abdomen, coloca las manos junto a los hombros flotando unos milímetros del suelo y mantén la columna larga con la mirada hacia abajo sobre la esterilla.',
      step_summaries: [
        'Ancla la pelvis y flota las manos',
        'Exhala alargando brazos adelante',
        'Inhala trazando círculo amplio',
        'Eleva el esternón con cuello largo',
        'Vuelve con manos junto al pecho',
        'Enlaza ciclos sin cargar lumbar',
      ],
      execution_steps: [
        'Estabiliza la pelvis contra el suelo, activa suavemente glúteos y abdomen profundo y separa frente, pecho alto y manos apenas unos centímetros de la esterilla.',
        'Al exhalar despacio, desliza y extiende ambos brazos hacia adelante junto a las orejas manteniendo los hombros bajos, el cuello largo y la mirada fija hacia la esterilla.',
        'Al inhalar con amplitud, abre ambos brazos dibujando un gran círculo lateral hacia tus caderas con las palmas orientadas hacia el cuerpo.',
        'Aprovecha ese barrido de brazos para deslizar las escápulas hacia la cintura y elevar ligeramente el esternón en una extensión dorsal larga, nunca doblando la nuca hacia atrás.',
        'Al iniciar la siguiente exhalación, flexiona suavemente los codos acercando las manos de nuevo junto a los hombros mientras desciendes el pecho unos centímetros con control.',
        'Encadena cada brazada como un nado lento y aéreo, priorizando siempre alargar la columna hacia delante en lugar de subir demasiado alto.',
      ],
      breathing_and_tempo:
        'Exhala en 3–4 segundos al estirar los brazos al frente e inhala en 3–4 segundos mientras trazas el círculo abriendo el pecho hacia las caderas. Cadencia fluida y pausada de 7–8 segundos por brazada.',
      target_sensation:
        'Activación cálida y uniforme entre los omóplatos y la espalda media, sensación de abrir el pecho por delante y cero compresión ni pinzamiento en la zona lumbar o cervical.',
      common_mistakes: [
        {
          error:
            'Mirar hacia la pared del frente doblando el cuello para intentar subir más el torso.',
          correction:
            'Mantén la mirada en la esterilla delante de tu nariz y alarga la coronilla hacia la pared frontal.',
        },
        {
          error:
            'Soltar el abdomen y quebrar la zona lumbar subiendo demasiado el pecho.',
          correction:
            'Presiona suavemente el hueso púbico contra el suelo y eleva el torso solo unos centímetros desde la espalda alta.',
        },
        {
          error:
            'Encoger los hombros hacia las orejas cuando los brazos se extienden hacia adelante.',
          correction:
            'Abre ligeramente los brazos en una "V" suave al extenderlos para dar espacio a las escápulas.',
        },
      ],
      stop_signal:
        'Apoya frente y manos en el suelo para descansar si la respiración pierde suavidad, aparece carga concentrada en la espalda baja o notas fatiga punzante en el cuello.',
    },
    {
      exercise_id: 'exp-contrology-corkscrew-control',
      starting_position:
        'Túmbate boca arriba sobre una esterilla con toda la espalda y la pelvis apoyadas de forma estable y la mirada relajada hacia el techo. Extiende ambos brazos largos a los lados del cuerpo presionando suavemente las palmas de las manos y los hombros contra el suelo para anclar las escápulas. Eleva ambas piernas juntas hacia la vertical con los pies suaves, extendidas o con ligera flexión de rodillas.',
      step_summaries: [
        'Ancla brazos y eleva las piernas',
        'Inhala inclinando a la derecha',
        'Exhala trazando arco hacia abajo',
        'Sube por izquierda hasta el eje',
        'Invierte el sentido del círculo',
        'Mantén ambos hombros pegados',
      ],
      execution_steps: [
        'Junta los muslos por la cara interna, presiona suavemente el suelo con la parte trasera de los brazos y conecta el abdomen manteniendo la espalda baja estable.',
        'Al inhalar con control, inclina ambas piernas juntas unos grados hacia la derecha dejando que el glúteo izquierdo se aligere ligeramente sin despegar el omóplato izquierdo.',
        'Al exhalar despacio, lleva las piernas dibujando un semicírculo compacto hacia abajo (solo hasta donde tu lumbar permanezca firme) y crúzalas hacia el lado izquierdo.',
        'Completa la curva subiendo suavemente por la izquierda hasta detenerte un instante en el eje central con las caderas perfectamente alineadas.',
        'Sin pausa brusca, invierte el recorrido en la siguiente repetición: inhala inclinando hacia la izquierda y exhala trazando el arco controlado hacia la derecha.',
        'Alterna ambos sentidos conservando el cuello completamente suelto y adaptando el tamaño del círculo a tu control real del tronco.',
      ],
      breathing_and_tempo:
        'Inhala en 2–3 segundos al inclinar las piernas hacia un lado y exhala en 4 segundos recorriendo la parte baja del círculo hasta regresar al centro. Velocidad lenta de 6–7 segundos por espiral.',
      target_sensation:
        'Conexión profunda y envolvente de oblicuos y abdomen bajo guiando el peso de las piernas, mientras los hombros y las costillas superiores permanecen pesados contra el suelo.',
      common_mistakes: [
        {
          error:
            'Despegar el hombro contrario o arquear la lumbar al dibujar círculos demasiado grandes.',
          correction:
            'Haz el círculo mucho más pequeño y dobla ligeramente las rodillas para mantener los omóplatos anclados.',
        },
        {
          error:
            'Dejar que las piernas caigan por inercia y frenarlas de golpe abajo.',
          correction:
            'Reduce la velocidad a la mitad y frena activamente con el abdomen desde el primer centímetro del giro.',
        },
        {
          error:
            'Tensar la mandíbula y empujar la nuca contra el suelo para hacer fuerza.',
          correction:
            'Relaja el rostro, presiona suavemente con las palmas y guía todo el control desde la exhalación.',
        },
      ],
      stop_signal:
        'Flexiona las rodillas al pecho y descansa en cuanto necesites contener la respiración, la lumbar se despegue de golpe al bajar las piernas o los hombros pierdan contacto con el suelo.',
    },
    {
      exercise_id: 'exp-contrology-mermaid-arch',
      starting_position:
        'Siéntate en el suelo en posición Z con una espinilla por delante y la otra doblada hacia un costado dejando ambos pies sueltos (o cruza las piernas si notas sensibilidad en rodillas). Busca repartir el peso de la pelvis sobre ambos isquiones, apoya las manos ligeras a los lados, alarga la columna en vertical y dirige la mirada tranquila al frente.',
      step_summaries: [
        'Siéntate largo en posición Z',
        'Inhala elevando el brazo lateral',
        'Exhala arqueando hacia el costado',
        'Apoya mano o antebrazo suave',
        'Respira abriendo las costillas',
        'Vuelve creciendo al eje central',
        'Cambia de piernas y repite igual',
      ],
      execution_steps: [
        'Coloca la pelvis lo más nivelada posible sobre el suelo y alarga la coronilla hacia el techo, evitando desplomarte hacia el lado de la pierna adelantada.',
        'Al inhalar profundo, eleva el brazo del lado de la pierna trasera junto a tu oreja, creciendo hacia arriba antes de inclinarte con el hombro alejado del cuello.',
        'Al exhalar despacio, flexiona toda la columna en un arco lateral largo y amplio hacia el lado contrario, manteniendo pecho y pelvis mirando de frente sin rotar.',
        'Apoya la mano o el antebrazo contrario suavemente en el suelo para acompañar el arco sin cargar todo tu peso ni hundir ese hombro hacia la oreja.',
        'Permanece arriba 2 respiraciones lentas enviando el aire a las costillas del costado abierto mientras el glúteo de ese mismo lado busca pesar hacia el suelo.',
        'Al inhalar de nuevo, empuja ligeramente con la mano de apoyo y reconstruye el tronco creciendo hacia el techo hasta recuperar la vertical.',
        'Realiza varios arcos fluidos completando la mitad del tiempo, luego invierte la posición de tus piernas en Z y repite de manera simétrica hacia el lado opuesto.',
      ],
      breathing_and_tempo:
        'Inhala 3 segundos elevando el brazo y creciendo, exhala 4 segundos abriendo el arco lateral y haz 1–2 respiraciones lentas expandiendo las costillas antes de subir. Unos 45 segundos por costado.',
      target_sensation:
        'Apertura elástica y espaciosa en todo el costado, desde la cadera y las costillas hasta la axila y la yema de los dedos, sin pellizco en el lado que se acorta.',
      common_mistakes: [
        {
          error:
            'Desplomar el torso hacia el suelo comprimiendo el costado inferior en lugar de alargar.',
          correction:
            'Piensa en pasar por encima de una valla alta al inclinarte y mantén activo el empuje ligero de la mano de apoyo.',
        },
        {
          error:
            'Rotar el pecho hacia el suelo y dejar caer el brazo superior delante de la cara.',
          correction:
            'Mantén el pecho abierto al frente y conserva el brazo de arriba alineado junto a tu oreja.',
        },
        {
          error:
            'Forzar la posición Z cuando la cadera o la rodilla trasera protestan.',
          correction:
            'Siéntate con las piernas cruzadas o coloca una manta doblada bajo los glúteos para liberar las articulaciones.',
        },
      ],
      stop_signal:
        'Regresa suave al centro y cambia de lado o detén el ejercicio si la respiración se bloquea en las costillas, aparece pellizco en el costado cerrado o molesta la rodilla en el suelo.',
    },
    {
      exercise_id: 'exp-feline-constructive-rest',
      starting_position:
        'Túmbate boca arriba sobre una superficie cómoda con las rodillas flexionadas, los pies apoyados algo más anchos que tus caderas y deja que las rodillas caigan suavemente hacia dentro hasta descansar una contra la otra. Coloca ambas manos ligeras sobre tus costillas inferiores con los codos reposando en el suelo, deja la pelvis y toda la columna pesadas sin forzar postura y mantén la mirada suave al techo o cierra los ojos.',
      step_summaries: [
        'Apoya pies anchos y junta rodillas',
        'Hunde sacro y hombros por su peso',
        'Coloca manos en costillas bajas',
        'Inhala nasal lento en 4 segundos',
        'Exhala largo soltando psoas y cara',
      ],
      execution_steps: [
        'Ajusta la distancia de tus talones respecto a los glúteos hasta que las piernas se sostengan entre sí sin que los muslos ni los pies necesiten hacer ningún esfuerzo.',
        'Deja que el peso de la pelvis caiga sobre el centro del sacro, suelta los hombros hacia la esterilla y apoya la nuca larga (usa un cojín fino bajo la cabeza si la barbilla apunta atrás).',
        'Descansa las manos sobre las costillas bajas, entreabre ligeramente los dientes para relajar la mandíbula y deja que la lengua repose suelta.',
        'Inhala despacio y en silencio por la nariz durante 4 segundos sintiendo cómo tus costillas se ensanchan con suavidad bajo las palmas y el abdomen sube sin esfuerzo.',
        'Exhala de forma muy larga y pasiva durante 6 a 8 segundos, imaginando que las ingles, el psoas profundo, la espalda baja y el cuello se derriten hacia el suelo.',
      ],
      breathing_and_tempo:
        'Respiración estrictamente nasal: inhala en 4 segundos y exhala muy despacio en 6–8 segundos, dejando una pequeña pausa natural al vacío antes del siguiente ciclo. Quietud total y ritmo parasimpático.',
      target_sensation:
        'Sensación progresiva de pesadez cálida en la pelvis y los omóplatos, suavización profunda en la zona lumbar y las ingles y descenso claro del ritmo cardíaco.',
      common_mistakes: [
        {
          error:
            'Mantener las piernas tensas intentando sujetar las rodillas separadas en el aire.',
          correction:
            'Abre un poco más los pies y deja que las rodillas se apoyen mutuamente sin activar los muslos.',
        },
        {
          error:
            'Forzar la espalda baja a aplanarse contra el suelo apretando glúteos o abdomen.',
          correction:
            'No empujes nada: deja que sea la gravedad y la exhalación larga quien relaje tu columna poco a poco.',
        },
        {
          error:
            'Respirar rápido con el pecho alto o apretar los labios al soltar el aire.',
          correction:
            'Alarga la exhalación nasal sin empujar el aire y afloja conscientemente mandíbula, ceño y manos.',
        },
      ],
      stop_signal:
        'Cuando completes el tiempo sintiendo la respiración calmada y la espalda suelta, gira suavemente de costado para incorporarte sin tirones; ajusta el apoyo cervical si notas tensión en el cuello.',
    },
    {
      exercise_id: 'exp-feline-figure-four-release',
      starting_position:
        'Túmbate boca arriba con ambas rodillas flexionadas y las plantas de los pies apoyadas en el suelo al ancho de tus caderas. Cruza el tobillo derecho apoyando su cara externa sobre el muslo izquierdo por encima de la rodilla, manteniendo el pie derecho activo. Deja la pelvis plana, toda la columna relajada sobre la esterilla, las manos listas a los costados y la mirada tranquila hacia el techo.',
      step_summaries: [
        'Cruza tobillo derecho en cuatro',
        'Mantén el pie derecho activo',
        'Abraza suave el muslo izquierdo',
        'Deja sacro y cabeza en el suelo',
        'Suelta cadera en cada exhalación',
        'Baja con control y cambia de lado',
      ],
      execution_steps: [
        'Coloca la cara externa del tobillo derecho sobre el muslo izquierdo permitiendo que la rodilla derecha se abra suavemente hacia afuera sin empujarla con fuerza.',
        'Conserva una dorsiflexión suave en el pie derecho (punta recogida hacia la espinilla) durante todo el estiramiento para blindar y estabilizar la articulación de la rodilla.',
        'Despega el pie izquierdo del suelo, pasa una mano entre las piernas y la otra por fuera para abrazar suavemente la parte trasera del muslo izquierdo acercándolo hacia tu pecho.',
        'Comprueba que el sacro, los hombros y la parte posterior de la cabeza permanecen apoyados en el suelo; si se levantan, sujeta una toalla detrás del muslo o deja el pie izquierdo apoyado.',
        'Mantén la postura durante 45 segundos respirando lento por la nariz y dejando que el glúteo profundo derecho se ablande milímetro a milímetro en cada exhalación.',
        'Suelta el agarre con suavidad, apoya primero el pie izquierdo en la esterilla, descruza las piernas y repite exactamente el mismo proceso con el tobillo izquierdo arriba.',
      ],
      breathing_and_tempo:
        'Inhala suave por la nariz en 4 segundos hacia el abdomen bajo y exhala largo en 6 segundos aflojando la cadera. Estiramiento estático y respirado de unos 45 segundos por cada lado.',
      target_sensation:
        'Descarga profunda, cálida y liberadora en el centro del glúteo y la cara externa de la cadera cruzada, sin ningún tirón ni torsión en la rodilla.',
      common_mistakes: [
        {
          error:
            'Levantar cabeza, hombros y sacro del suelo tirando con demasiada fuerza de la pierna.',
          correction:
            'Afloja la tracción o usa una cinta alrededor del muslo para mantener toda la espalda y la nuca relajadas en el suelo.',
        },
        {
          error:
            'Dejar el pie cruzado completamente flojo provocando molestia en el lateral de la rodilla.',
          correction:
            'Activa suavemente el tobillo acercando los dedos hacia la espinilla y reduce ligeramente el acercamiento al pecho.',
        },
        {
          error:
            'Contener la respiración cuando aparece tensión profunda en el glúteo.',
          correction:
            'Retrocede unos centímetros la pierna hasta un punto amable donde puedas exhalar largo sin resistirte.',
        },
      ],
      stop_signal:
        'Reduce la tracción o deshaz el cruce despacio si la respiración se tensa, aparece hormigueo ciático intenso o sientes cualquier pinchazo en la rodilla o la ingle.',
    },
    {
      exercise_id: 'exp-feline-supine-hip-wiper',
      starting_position:
        'Túmbate boca arriba sobre la esterilla con las rodillas flexionadas y los pies separados al ancho completo de la esterilla (más anchos que tus caderas) para dar espacio libre a ambas piernas. Abre los brazos relajados a los costados con las palmas de las manos hacia el techo, deja la pelvis y la columna neutras sobre el suelo y dirige la mirada serena hacia arriba.',
      step_summaries: [
        'Separa pies al ancho de esterilla',
        'Abre brazos y ancla omóplatos',
        'Exhala dejando caer a la derecha',
        'Suelta ambas caderas sin forzar',
        'Inhala guiando rodillas al centro',
        'Alterna suave hacia la izquierda',
      ],
      execution_steps: [
        'Apoya las plantas de los pies bien separadas y paralelas, asegurando que al caer hacia un lado las rodillas no choquen entre sí y cada cadera tenga recorrido propio.',
        'Suelta el peso de ambos omóplatos, brazos y cabeza contra la esterilla manteniendo el pecho abierto y el cuello completamente relajado.',
        'Al exhalar despacio, deja caer ambas rodillas a la vez hacia la derecha girando sobre los bordes de los pies, mientras ambos hombros permanecen pegados al suelo.',
        'Permite que la gravedad guíe la rotación interna de la cadera izquierda y la externa de la derecha con una pausa breve abajo, sin empujar las rodillas a la fuerza.',
        'Al inhalar con suavidad, activa ligeramente el abdomen bajo para devolver ambas rodillas al centro pasando por el apoyo plano de los pies.',
        'Al exhalar de nuevo, deja caer ambas rodillas hacia la izquierda y mantén un vaivén continuo, blando y simétrico de lado a lado.',
      ],
      breathing_and_tempo:
        'Exhala en 3–4 segundos al dejar caer las rodillas hacia un costado e inhala en 2–3 segundos al volver al centro. Vaivén fluido y sin apuro de unos 6–7 segundos por cada lado.',
      target_sensation:
        'Lubricación suave en el fondo de ambas caderas y una torsión lumbar ligera y reconfortante mientras la espalda alta descansa pesada en el suelo.',
      common_mistakes: [
        {
          error:
            'Colocar los pies juntos haciendo que una pierna aplaste a la otra y se limite la cadera.',
          correction:
            'Separa los pies al ancho de la esterilla para que cada fémur gire con libertad en su propia articulación.',
        },
        {
          error:
            'Despegar el hombro contrario intentando que las rodillas toquen el suelo a toda costa.',
          correction:
            'Detén la caída de las piernas justo donde ambos omóplatos siguen apoyados y deja que el rango crezca solo.',
        },
        {
          error:
            'Mover las piernas rápido de lado a lado usando rebote sin coordinar la respiración.',
          correction:
            'Ralentiza el movimiento dejándolo durar toda tu exhalación y pausa un segundo en cada extremo.',
        },
      ],
      stop_signal:
        'Reduce la amplitud del giro o detén el vaivén si la respiración pierde suavidad, aparece tirón agudo en la espalda baja o notas bloqueo doloroso en la cara interna de la cadera.',
    },
    {
      exercise_id: 'exp-feline-side-rib-breath',
      starting_position:
        'Túmbate de costado en posición fetal cómoda con las caderas y rodillas recogidas hacia el pecho y ambos pies relajados descansando uno sobre el otro. Apoya la cabeza con el cuello neutro sobre el antebrazo inferior o un cojín firme, deja la pelvis y toda la columna sueltas sin tensión, coloca la mano superior abierta sobre tus costillas laterales y relaja la mirada al frente o cierra los ojos.',
      step_summaries: [
        'Acomoda cabeza y postura fetal',
        'Coloca mano superior en costillas',
        'Inhala 4 s hacia mano y lumbar',
        'Exhala 8 s aflojando todo el peso',
        'Completa 5 ciclos profundos',
        'Rueda despacio al otro costado',
      ],
      execution_steps: [
        'Ajusta el apoyo de la cabeza y la flexión de tus piernas hasta que tu espalda baja se sienta completamente descargada y no necesites sostener ninguna parte del cuerpo.',
        'Descansa la palma de tu mano superior suavemente sobre el lateral de las costillas bajas, dejando el codo relajado y el hombro lejos de la oreja.',
        'Inhala lento por la nariz durante 4 segundos dirigiendo el aire hacia tu mano superior y hacia la zona lumbar posterior, sintiendo cómo el costado se abre como un acordeón.',
        'Exhala de forma larga y silenciosa durante 8 segundos dejando que las costillas bajen solas mientras sueltas hombros, mandíbula, cadera y pies hacia el suelo.',
        'Completa 5 respiraciones profundas y continuas en este costado sin forzar el llenado ni apretar el pecho superior.',
        'Al terminar el quinto ciclo, rueda con suavidad boca arriba y luego al costado opuesto para repetir exactamente otras 5 respiraciones lentas.',
      ],
      breathing_and_tempo:
        'Inhala nasal lento en 4 segundos expandiendo costillas laterales y espalda baja; exhala largo en 8 segundos vaciando sin empujar. Cinco ciclos completos por costado (~45 segundos por lado).',
      target_sensation:
        'Expansión elástica y tridimensional de las costillas bajo tu mano, sensación inmediata de alivio en la espalda baja y calma profunda en todo el cuerpo.',
      common_mistakes: [
        {
          error:
            'Dejar la cabeza colgando sin apoyo tensando el lado del cuello durante el descanso.',
          correction:
            'Apoya la cabeza sobre el antebrazo doblado o una almohada a la altura exacta de tu hombro inferior.',
        },
        {
          error:
            'Hacer respiraciones bruscas levantando el hombro hacia la oreja en lugar de abrir costillas.',
          correction:
            'Suaviza la entrada de aire por la nariz imaginando que llenas únicamente la zona debajo de tu palma lateral.',
        },
        {
          error:
            'Acortar la exhalación por impaciencia antes de que el cuerpo se relaje.',
          correction:
            'Cuenta despacio hasta ocho mientras sueltas el aire como un suspiro nasal fino y constante.',
        },
      ],
      stop_signal:
        'Acorta la cuenta de exhalación a 5–6 segundos si notas falta de aire o agobio, y finaliza cuando hayas completado ambos costados con la respiración serena y la espalda suelta.',
    },
    {
      exercise_id: 'exp-feline-standing-calf-hip-flow',
      starting_position:
        'Colócate de pie frente a una pared o un tronco firme y apoya suavemente ambos antebrazos y manos relajadas a la altura del pecho manteniendo los hombros bajos. Da un paso atrás con la pierna derecha dejando ambos pies paralelos apuntando al frente y el talón trasero firmemente pegado al suelo. Alinea la pelvis mirando de frente, mantén la columna larga en ligera diagonal y dirige la mirada serena hacia la pared.',
      step_summaries: [
        'Apoya antebrazos y ancla talón',
        'Estira gemelo con rodilla larga',
        'Flexiona rodilla para el sóleo',
        'Acompaña el oleaje con la pelvis',
        'Alterna ambas fases sin rebotes',
        'Cambia de pierna tras 45 segundos',
      ],
      execution_steps: [
        'Apoya los antebrazos relajados contra la pared, ajusta la distancia del pie trasero hasta sentir una tensión suave y amable y fija todo el talón posterior contra el suelo.',
        'Al exhalar, mantén la rodilla trasera extendida mientras llevas ligeramente la pelvis hacia la pared para abrir el gemelo alto y toda la línea posterior de la pierna.',
        'Al inhalar suavemente, flexiona ligeramente la rodilla trasera en dirección a la punta del pie sin despegar el talón del suelo, trasladando el estiramiento hacia el sóleo y el tendón de Aquiles.',
        'Deja que la pelvis acompañe este vaivén con un deslizamiento sutil adelante y atrás mientras el tronco permanece largo y los hombros descansan alejados de las orejas.',
        'Encadena ambas fases como un oleaje lento y respirado durante 45 segundos, evitando cualquier rebote brusco o empuje violento contra la pared.',
        'Da un paso suave al frente para descansar ambos pies, sacude ligeramente los tobillos y repite exactamente igual con la pierna izquierda atrás.',
      ],
      breathing_and_tempo:
        'Exhala en 3–4 segundos abriendo el gemelo con la rodilla extendida e inhala en 3 segundos flexionando suave hacia el sóleo y tobillo. Oleaje fluido de 6–7 segundos por ciclo, 45 segundos por pierna.',
      target_sensation:
        'Estiramiento alterno, cálido y elástico entre la parte alta del gemelo y la zona baja del tendón de Aquiles, con el tobillo ganando holgura y la columna totalmente relajada.',
      common_mistakes: [
        {
          error:
            'Girar el pie trasero hacia fuera perdiendo la alineación real del tobillo y la cadera.',
          correction:
            'Alinea ambos pies paralelos apuntando derechos hacia la pared como si estuvieran sobre dos raíles.',
        },
        {
          error:
            'Despegar el talón trasero del suelo o dar rebotes secos para estirar más.',
          correction:
            'Acorta un poco el paso atrás para mantener el talón bien anclado y muévete despacio al compás del aire.',
        },
        {
          error:
            'Arquear la zona lumbar y hundir los hombros empujando con demasiada fuerza la pared.',
          correction:
            'Mantén una ligera conexión abdominal y apoya los antebrazos solo como referencia suave de equilibrio.',
        },
      ],
      stop_signal:
        'Acorta el paso o detén el oleaje si pierdes la fluidez respiratoria, el talón deja de sostenerse en el suelo o aparece pellizco agudo en la parte delantera del tobillo o detrás de la rodilla.',
    },
    {
      exercise_id: 'exp-bar-toe-assisted-hang',
      starting_position:
        'Sitúate bajo una barra baja o coloca un escalón estable debajo de una barra alta de modo que puedas sujetarla con las manos al ancho de los hombros (agarre prono con pulgares rodeando la barra) manteniendo las puntas de los pies firmemente apoyadas en el suelo. Alinea la pelvis debajo de la barra, alarga la columna con el pecho relajado y dirige la mirada neutra al frente.',
      step_summaries: [
        'Agarra la barra con pies firmes',
        'Flexiona rodillas y baja pelvis',
        'Dosifica tracción con los pies',
        'Respira amplio abriendo dorsales',
        'Sostén 20 a 30 s sin tensar cuello',
        'Sube con pies y haz otra ronda',
      ],
      execution_steps: [
        'Sujeta la barra con agarre cómodo y seguro comprobando antes de soltar peso que ambos antepiés tienen un contacto estable y sin deslizamiento.',
        'Flexiona suavemente las rodillas y deja descender la pelvis en vertical hacia el suelo mientras los brazos se estiran progresivamente.',
        'Regula con tus piernas exactamente cuánto peso transfieres a la barra, manteniendo solo una tracción agradable que tus hombros, codos y muñecas acepten con total calma.',
        'Inhala lento por la nariz expandiendo las costillas laterales y los dorsales, y exhala largo dejando que la columna vertebral se alargue hacia el suelo sin encoger el cuello.',
        'Sostén esta descompresión respirada entre 20 y 30 segundos permitiendo que los hombros cedan con suavidad dentro de un rango totalmente libre de dolor.',
        'Empuja el suelo con los pies para volver erguido despacio antes de soltar el agarre, sacude los brazos unos segundos y realiza una segunda ronda igual de controlada.',
      ],
      breathing_and_tempo:
        'Inhala en 4 segundos abriendo las axilas y las costillas inferiores y exhala en 5–6 segundos dejando caer el peso de la pelvis. Dos rondas estáticas y pausadas de 20–30 segundos cada una.',
      target_sensation:
        'Tracción larga y reconfortante desde los dorsales y las costillas hasta la zona lumbar, sintiendo que la columna crea espacio mientras las piernas dosifican la carga con seguridad.',
      common_mistakes: [
        {
          error:
            'Dejar caer todo el peso de golpe colgándote bruscamente de hombros o muñecas frías.',
          correction:
            'Flexiona las rodillas muy despacio y conserva siempre parte del peso apoyado en las puntas de los pies.',
        },
        {
          error:
            'Arquear la espalda baja sacando la barriga hacia delante al bajar la pelvis.',
          correction:
            'Deja colgar el sacro pesado hacia tus talones con las costillas suaves para alargar también la lumbar.',
        },
        {
          error:
            'Apretar la mandíbula y contener el aire mientras los brazos se estiran.',
          correction:
            'Aligera un poco la carga con las piernas hasta que puedas respirar lento y fluido por la nariz.',
        },
      ],
      stop_signal:
        'Transfiere el peso a los pies y ponte erguido despacio si la respiración se bloquea, aparece pinchazo en el techo del hombro o los antebrazos empiezan a tensarse en exceso.',
    },
    {
      exercise_id: 'exp-staff-seated-thoracic-spiral',
      starting_position:
        'Siéntate erguido sobre los isquiones en un banco con los pies planos y firmes en el suelo (o en el suelo con las piernas cómodamente cruzadas). Sujeta un palo de madera con ambas manos en agarre ancho apoyado suave por delante del pecho o sobre la espalda alta carnosa, nunca en el cuello. Mantén la pelvis nivelada, la columna alargada hacia el techo y la mirada serena al frente.',
      step_summaries: [
        'Coloca el palo y alarga el eje',
        'Inhala creciendo hacia el techo',
        'Exhala rotando torso y mirada',
        'Añade inclinación lateral suave',
        'Inhala volviendo al centro alto',
        'Alterna la espiral al otro lado',
      ],
      execution_steps: [
        'Fija ambos isquiones equilibrados sobre el asiento y sujeta el palo con manos relajadas y codos bajos para evitar cualquier tensión en hombros o muñecas.',
        'Inhala profundo creciendo verticalmente desde la coronilla, creando espacio entre la cintura y las costillas antes de iniciar el movimiento.',
        'Al exhalar despacio, gira toda la cintura escapular y el palo hacia la derecha manteniendo la pelvis quieta mientras tu cabeza y mirada acompañan con naturalidad el giro.',
        'Al llegar al final cómodo de tu rotación, enlaza una inclinación lateral sutil abriendo el costado izquierdo y alargando el extremo superior del palo hacia la diagonal.',
        'Al inhalar con fluidez, deshaz primero la inclinación y regresa suavemente al eje central conservando intacta la altura de tu columna.',
        'Repite exactamente la misma espiral y ligera inclinación hacia el lado izquierdo, encadenando alternancias rítmicas sin forzar los topes.',
      ],
      breathing_and_tempo:
        'Inhala en 3 segundos alargando la columna en el centro y exhala en 4–5 segundos dibujando la rotación y la suave inclinación lateral. Cadencia continua de unos 8 segundos por cada lado.',
      target_sensation:
        'Giro fluido y amplio en la zona dorsal y las costillas guiado con claridad por el palo, seguido de una apertura lateral limpia con la pelvis anclada y las rodillas descargadas.',
      common_mistakes: [
        {
          error:
            'Apoyar el palo sobre las vértebras cervicales empujando la cabeza hacia adelante.',
          correction:
            'Descansa el palo más abajo sobre los omóplatos o sujétalo por delante del pecho apoyado en el esternón.',
        },
        {
          error:
            'Empujar fuerte con el brazo adelantado para retorcer los hombros sin girar el torso.',
          correction:
            'Deja que las manos acompañen suaves al palo y dirige todo el giro desde el esternón y las costillas.',
        },
        {
          error:
            'Levantar un glúteo del asiento o encorvar la espalda al hacer la inclinación lateral.',
          correction:
            'Mantén ambos isquiones pesados en el asiento y reduce la inclinación hasta sentir alargamiento sin colapso.',
        },
      ],
      stop_signal:
        'Baja el palo al regazo y detén el bloque si la respiración pierde continuidad, aparece molestia en los hombros al sostener el agarre o sientes compresión en la espalda baja.',
    },
    {
      exercise_id: 'exp-feline-neck-scapula-decompress',
      starting_position:
        'Colócate de pie o sentado erguido con los pies firmemente apoyados al ancho de tus caderas y la pelvis en posición neutra. Alarga la columna desde el sacro hasta la coronilla dejando ambos brazos sueltos a los lados del cuerpo con las manos abiertas y relajadas, suaviza la mandíbula y dirige la mirada horizontal hacia un punto fijo al frente.',
      step_summaries: [
        'Alarga palma derecha hacia abajo',
        'Inclina oreja izquierda suave',
        'Explora el cuello con la barbilla',
        'Respira lento hacia pecho alto',
        'Vuelve al centro sin tirones',
        'Repite el alcance al otro lado',
      ],
      execution_steps: [
        'Extiende suavemente el brazo derecho hacia el suelo empujando la palma hacia abajo y rotando el pulgar hacia afuera para descender y abrir la escápula derecha.',
        'Al exhalar despacio, inclina la oreja izquierda hacia el hombro izquierdo dejando que el peso de la cabeza haga el trabajo, sin tirar nunca de la cabeza con la mano contraria.',
        'Realiza microgiros muy lentos de la barbilla ligeramente hacia abajo (mirando la axila) y hacia arriba (mirando en diagonal) para explorar sin prisas la línea lateral del cuello.',
        'Cuando encuentres una zona de tensión amable y segura, detente allí y mantén 30 a 35 segundos respirando despacio hacia el pecho alto y la clavícula derecha.',
        'Afloja primero la tensión del brazo derecho, inhala y devuelve la cabeza con mucha suavidad al eje vertical evitando cualquier rebote rápido.',
        'Haz una pausa breve sintiendo la diferencia entre ambos hombros y repite toda la secuencia alargando la palma izquierda hacia el suelo e inclinando la cabeza a la derecha.',
      ],
      breathing_and_tempo:
        'Inhala en 4 segundos suavizando la clavícula y el pecho alto y exhala en 5–6 segundos dejando que el hombro descienda un poco más. Ritmo muy lento, manteniendo 30–35 segundos en cada lado.',
      target_sensation:
        'Alargamiento continuo, limpio y descompresivo desde debajo de la oreja hasta el hombro y la punta de los dedos, con la garganta blanda y cero hormigueo en la mano.',
      common_mistakes: [
        {
          error:
            'Tirar de la cabeza con la mano contraria forzando un estiramiento brusco del cuello.',
          correction:
            'Deja la mano opuesta descansando relajada y usa únicamente el descenso suave del brazo contrario para regular la tensión.',
        },
        {
          error:
            'Elevar el hombro hacia el que inclinas la cabeza o inclinar todo el tronco de lado.',
          correction:
            'Mantén el torso vertical y ambos hombros pesados hacia abajo moviendo solo la cabeza y el cuello.',
        },
        {
          error:
            'Empujar demasiado fuerte la palma hacia el suelo hasta provocar hormigueo en los dedos.',
          correction:
            'Reduce a la mitad la intensidad del alcance hacia abajo; busca una tensión suave y agradable, nunca tensión nerviosa.',
        },
      ],
      stop_signal:
        'Relaja el brazo y vuelve suave al centro de inmediato si la respiración se tensa, aparece hormigueo o corriente hacia la mano o notas mareo o pinchazo en el lado comprimido del cuello.',
    },
  ] as const
