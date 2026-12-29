// Perfiles de cada sede para aspirantes. La clave es la misma de SEDE_INFO (roles.js).
// Para ponerle foto a una sede: guárdala en src/assets, impórtala aquí y agrega  foto: nombre
// "nuevos" = cupos presenciales anunciados en julio de 2026 (El Universal). Confírmalos antes de publicar.
import claustro from '../assets/claustro.jpg'

export const PERFILES = {
  san_agustin: {
    foto: claustro,
    lema: 'Donde la historia de la universidad sigue viva',
    descripcion: [
      'En pleno Centro Histórico de Cartagena, este claustro acoge a la universidad desde 1828. Es su sede más emblemática: arcos, patios y balcones que han visto pasar generaciones de estudiantes.',
      'Es el lugar ideal si te apasionan las leyes, las letras, la historia, los idiomas o el trabajo con las comunidades.',
    ],
  },
  la_merced: {
    lema: 'Posgrados en el corazón del Centro Histórico',
    descripcion: [
      'El Claustro de la Merced es la sede de posgrados: un espacio patrimonial para quienes ya tienen un título y quieren seguir creciendo como profesionales e investigadores.',
    ],
  },
  piedra_bolivar: {
    lema: 'Para quienes quieren construir, crear y emprender',
    descripcion: [
      'Es el campus de la ingeniería y las ciencias económicas. La formación en ingeniería llegó aquí en 2001 y la de ciencias económicas en 2003.',
      'Si te gustan los números, la tecnología, las obras o los negocios, aquí está tu punto de partida.',
    ],
  },
  zaragocilla: {
    lema: 'Vocación por cuidar la vida',
    descripcion: [
      'Es el campus de las ciencias de la salud, en funcionamiento desde 1989. Aquí se forman médicos, enfermeros, odontólogos y químicos farmacéuticos.',
      'Es para quienes quieren poner la ciencia al servicio de las personas.',
    ],
  },
  san_pablo: {
    lema: 'Ciencia, curiosidad y laboratorio',
    descripcion: [
      'Ubicado en el barrio Zaragocilla, donde funcionó el antiguo Hospital San Pablo, hoy es la casa de las ciencias exactas y naturales.',
      'Si te preguntas cómo funciona el mundo y quieres comprobarlo tú mismo, este campus es para ti.',
    ],
  },
  carmen: {
    lema: 'La universidad en los Montes de María',
    descripcion: ['Este centro tutorial acerca la universidad a El Carmen de Bolívar y sus alrededores, para estudiar sin tener que irte de tu región.'],
    nuevos: ['Contaduría Pública'],
  },
  magangue: {
    lema: 'Estudiar a orillas del Magdalena',
    descripcion: ['Desde Magangué, puerto del río Magdalena, puedes formarte como profesional cerca de tu familia y de tu comunidad.'],
    nuevos: ['Enfermería'],
  },
  mompox: {
    lema: 'Formación en una ciudad patrimonio',
    descripcion: ['En Mompox, cuyo centro histórico es Patrimonio de la Humanidad, la universidad abre sus puertas a los jóvenes de la depresión momposina.'],
    nuevos: ['Derecho'],
  },
  san_juan: {
    lema: 'Tu carrera, cerca de casa',
    descripcion: ['El centro tutorial de San Juan Nepomuceno lleva la universidad a este municipio de los Montes de María.'],
    nuevos: ['Licenciatura en Educación Infantil'],
  },
  cerete: {
    lema: 'La universidad en el valle del Sinú',
    descripcion: ['En Cereté, Córdoba, este centro permite estudiar con la Universidad de Cartagena sin salir del departamento.'],
    nuevos: ['Licenciatura en Educación Infantil'],
  },
  lorica: {
    lema: 'Aprender junto al río Sinú',
    descripcion: ['En Santa Cruz de Lorica, este centro tutorial ofrece formación universitaria a los habitantes del bajo Sinú.'],
    nuevos: ['Contaduría Pública', 'Derecho'],
  },
}