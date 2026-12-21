// Prompts sent inside the delivery email, by resource slug. Resources without an entry get the plain email.
// Keep them niche-agnostic: whatever the reader must fill in goes in [CORCHETES].
// A step without `prompt` (and `where`) is shown as plain advice.

export const RESOURCE_PROMPTS = {
  "web-cinematografica-scroll": {
    intro:
      "Sirven para cualquier negocio. Copia cada uno, en orden, y cambia lo que va entre [CORCHETES].",
    prompts: [
      {
        title: "Crea la imagen inicial",
        where: "ChatGPT",
        note: "Es lo primero que se verá en tu web. Elige un objeto de tu negocio que se pueda abrir, girar o destapar: será el que dé paso a la escena.",
        prompt: `Foto principal, estilo editorial de alta gama, de [OBJETO] para [TU NEGOCIO].
[OBJETO] de [MATERIAL] en color [COLOR], con [DETALLE QUE LO HACE ÚNICO], [CÓMO EMPIEZA: cerrado, tapado, apagado…].
Vista frontal a la altura de los ojos, centrado y simétrico, sobre un fondo liso de color [COLOR DE FONDO].
Luz natural suave desde arriba a la izquierda, sombra suave y textura sutil del material.
Composición limpia y minimalista, con mucho espacio vacío alrededor (un 40 % de la imagen).
Formato horizontal 16:9, máxima nitidez, fotografía real, no 3D.
Sin personas, sin texto, sin logos.`,
      },
      {
        title: "Prepara el pack",
        where: "Claude Code",
        note: "Crea una carpeta vacía, ábrela con Claude Code y mete dentro el .zip. Para generar el vídeo necesitas una clave de kie.ai: guárdala en un archivo .env como KIE_API_KEY=tu_clave y no la pegues nunca en el chat.",
        prompt: `Descomprime el .zip que hay en esta carpeta, deja el pack en una carpeta llamada scroll-site y haz el setup siguiendo su INSTALL.md.
Háblame en español y explícame cada paso sin tecnicismos.`,
      },
      {
        title: "Genera la web",
        where: "Claude Code",
        note: "Guarda la imagen del paso 1 en la carpeta y adjunta otra con la escena que quieres que aparezca: una foto tuya, una con permiso o una creada con IA. El vídeo cuesta unos 1,89 $ por 6 segundos en Kie AI (precio de octubre de 2026).",
        prompt: `Read the scroll site folder and build my scroll website.
Mi negocio es [TU NEGOCIO] y con la web quiero conseguir [RESERVAS, LLAMADAS, VENTAS…].
La imagen inicial es [NOMBRE DE TU IMAGEN]. Te adjunto otra con la escena que tiene que aparecer.
El vídeo: la cámara se acerca despacio a [OBJETO] mientras [QUÉ PASA: se abre, se destapa, se enciende…] y aparece la escena. Después avanza hacia [ZONA CLARA DE LA ESCENA: una ventana, una luz…] hasta que todo queda de un color liso, para acabar ahí con una frase y un botón.
Todo en una sola toma, sin cortes. El fondo del vídeo tiene que coincidir con el de la página y la escena no puede cambiar mientras nos acercamos.
Háblame en español, dime el precio y espera mi «go» antes de generar nada de pago.`,
      },
      {
        title: "Pon tus frases",
        note: "Investiga. Habla con tus clientes y pregúntales por qué se quedaron contentos. Tus frases están en sus respuestas.",
      },
    ],
  },
};
