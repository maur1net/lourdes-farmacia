/* ============================================================
   CHATBOT DE CONSULTAS FRECUENTES  (sin IA, 100% local)
   ------------------------------------------------------------
   Cómo funciona:
   - Responde con botones (menú guiado) y también entiende texto
     libre por palabras clave.
   - Las respuestas se arman con los datos reales de datos.js,
     así que horarios y turnos siempre están actualizados.
   - Las palabras clave se comparan sin acentos ni mayúsculas,
     así que podés escribirlas como quieras.

   REGLA DE SEGURIDAD (importante, no la saques):
   El bot NUNCA da consejo médico, ni recomienda medicamentos,
   ni indica dosis. Cualquier consulta de salud se deriva al
   farmacéutico. Ver la lista TEMAS_SALUD más abajo.
   ============================================================ */
window.iniciarChatbot = function (FARMACIA) {
  "use strict";

  const U = window.FarmaciaUtils;
  const $ = (sel) => document.querySelector(sel);

  const burbuja   = $("#chat-burbuja");
  const ventana   = $("#chat-ventana");
  const cuerpo    = $("#chat-cuerpo");
  const opciones  = $("#chat-opciones");
  const form      = $("#chat-form");
  const input     = $("#chat-input");
  const badge     = $("#chat-badge");

  let iniciado = false;

  /* ---------- Texto: normalización y búsqueda -------------- */

  // Pasa a minúsculas, saca acentos y signos. "¿Están abiertos?" -> "estan abiertos"
  const normalizar = (t) =>
    t.toLowerCase()
     .normalize("NFD").replace(/[̀-ͯ]/g, "")
     .replace(/[^a-z0-9\s]/g, " ")
     .replace(/\s+/g, " ")
     .trim();

  const contiene = (texto, lista) => lista.some((p) => texto.includes(normalizar(p)));

  /* ---------- Guardia sanitaria ----------------------------
     Si el mensaje pide consejo clínico, no respondemos:
     derivamos al farmacéutico. Esto se evalúa ANTES que
     cualquier otro tema.
     -------------------------------------------------------- */
  const TEMAS_SALUD = [
    "me duele", "duele", "dolor de", "para el dolor", "que tomo", "que puedo tomar",
    "puedo tomar", "puedo darle", "cuanto tomo", "cada cuantas horas", "dosis",
    "sirve para", "me sirve", "es bueno para", "recomiendan", "que me recomiendan",
    "recomendas", "efecto secundario", "efectos adversos", "contraindic", "interacc",
    "fiebre", "sintoma", "estoy embaraz", "embarazo", "lactancia", "mi bebe tiene",
    "mi hijo tiene", "tengo covid", "tengo gripe", "angina", "infeccion", "antibiotico para",
    "presion alta", "diabetes", "alergia a", "me hace mal", "es peligroso", "puedo mezclar",
    "en ayunas", "sobredosis", "me tome", "tome de mas"
  ];

  const respuestaSalud = () => ({
    alerta: true,
    texto:
      "<strong>Esa consulta la tiene que responder un profesional.</strong><br>" +
      "Por seguridad no damos indicaciones sobre medicamentos, dosis ni tratamientos por este canal. " +
      "Nuestro farmacéutico te asesora sin cargo:",
    chips: [
      { texto: "Hablar con el farmacéutico", wpp: "¡Hola! Necesito hacer una consulta con el farmacéutico." },
      { texto: "Ver teléfono y dirección", ir: "contacto" },
      { texto: "Volver al menú", ir: "menu" }
    ]
  });

  /* ---------- Temas del bot -------------------------------- */

  const TEMAS = {

    menu: {
      chip: "Volver al menú",
      claves: ["menu", "opciones", "ayuda", "hola", "buenas", "buen dia", "buenas tardes", "buenas noches"],
      responder: () => ({
        texto: "¿Con qué te puedo ayudar?",
        // Cuatro, no diez. La gente entra a preguntar UNA cosa: las
        // cuatro que mas se preguntan a la vista y el resto en un
        // segundo nivel, sin scroll dentro del chat.
        chips: [
          { ir: "abierto" }, { ir: "horarios" }, { ir: "obras" },
          { ir: "humano" }, { ir: "mas" }
        ]
      })
    },

    mas: {
      chip: "Más opciones",
      claves: ["mas opciones", "otras opciones", "otra cosa", "que mas", "más"],
      responder: () => ({
        texto: "También te puedo ayudar con:",
        chips: [
          { ir: "turnos" }, { ir: "ubicacion" }, { ir: "stock" },
          { ir: "receta" }, { ir: "productos" }, { ir: "pagos" },
          { ir: "envios" }, { ir: "vacunas" }, { ir: "servicios" }, { ir: "menu" }
        ]
      })
    },

    abierto: {
      chip: "¿Están abiertos ahora?",
      claves: ["abierto", "abiertos", "estan abiertos", "cerrado", "cerrados", "ahora", "atienden ahora",
               "abierta", "esta abierta", "abrieron", "abrio", "cerrada", "cerraron", "cerro", "hay alguien"],
      responder: () => {
        const e = U.estadoActual();
        return {
          texto: "<strong>" + e.titulo + ".</strong> " + e.detalle + ".",
          chips: [
            { texto: "Cómo llegar", url: U.linkMapa() },
            { ir: "horarios" }, { ir: "turnos" }, { ir: "menu" }
          ]
        };
      }
    },

    horarios: {
      chip: "Horarios y turnos",
      claves: ["horario", "horarios", "a que hora", "hasta que hora", "abren", "cierran", "atienden",
               "domingo", "sabado", "feriado"],
      responder: () => {
        const orden = [1, 2, 3, 4, 5, 6, 0];
        const filas = orden.map((d) =>
          "<li><strong>" + U.DIAS[d] + ":</strong> " + U.textoRangos(U.rangosDe(d)) + "</li>"
        ).join("");
        return {
          texto: "Nuestro horario de atención es:<ul>" + filas + "</ul>" +
                 "Los días de turno abrimos las 24 horas.",
          chips: [
            { texto: "Cómo llegar", url: U.linkMapa() },
            { ir: "turnos" }, { ir: "abierto" }, { ir: "menu" }
          ]
        };
      }
    },

    turnos: {
      chip: "Turnos 24 hs",
      claves: ["turno", "turnos", "guardia", "24 horas", "24 hs", "de noche", "madrugada", "urgencia"],
      responder: () => {
        const t = U.proximosTurnos(5);
        if (!t.length) {
          return {
            texto: "Por el momento no tenemos cargado el cronograma de turnos. Escribinos y te contamos cuándo nos toca.",
            chips: [
              { texto: "Consultar por WhatsApp", wpp: "¡Hola! ¿Cuándo les toca turno de 24 hs?" },
              { ir: "menu" }
            ]
          };
        }
        return {
          texto: (t[0].esHoy ? "<strong>Hoy estamos de turno:</strong> abrimos las 24 horas.<br>" : "") +
                 "Próximos turnos de 24 horas:<ul>" +
                 t.map((x) => "<li>" + x.etiqueta + (x.esHoy ? " <strong>(hoy)</strong>" : "") + "</li>").join("") +
                 "</ul>",
          chips: [
            { texto: "Cómo llegar", url: U.linkMapa() },
            { ir: "horarios" }, { ir: "menu" }
          ]
        };
      }
    },

    ubicacion: {
      chip: "¿Dónde están?",
      claves: ["donde", "direccion", "ubicacion", "mapa", "como llego", "llegar", "estacionar", "calle", "sucursal"],
      responder: () => ({
        texto: "Estamos en <strong>" + U.direccionCompleta() + "</strong>.<br>" +
               '<a href="' + U.linkMapa() + '" target="_blank" rel="noopener">Abrir en Google Maps</a>',
        chips: [
          { texto: "Abrir en el mapa", url: U.linkMapa() },
          { ir: "horarios" }, { ir: "abierto" }, { ir: "menu" }
        ]
      })
    },

    obras: {
      chip: "Obras sociales",
      claves: ["obra social", "obras sociales", "prepaga", "prepagas", "cobertura", "coberturas",
               "osde", "swiss", "swiss medical", "sancor", "pami", "osecac",
               "red de seguro medico", "rsm", "boreal", "jerarquicos",
               "descuento", "credencial", "afiliado"],
      responder: () => ({
        texto: "Trabajamos con estas coberturas:<ul>" +
               FARMACIA.obrasSociales.map((o) => "<li>" + (o.nombre || o) + "</li>").join("") + "</ul>" +
               "Vení con tu <strong>credencial, DNI y la receta</strong> (en papel o electrónica) " +
               "y hacemos el trámite en el momento.",
        chips: [
          { texto: "Consultar por mi cobertura", wpp: "¡Hola! Quería consultar si trabajan con mi obra social." },
          { ir: "receta" }, { ir: "menu" }
        ]
      })
    },

    receta: {
      chip: "Cómo uso mi receta",
      claves: ["receta", "recetas", "receta electronica", "prescripcion", "token", "codigo de receta"],
      responder: () => ({
        texto: "Aceptamos <strong>recetas en papel y electrónicas</strong>. Si es electrónica alcanza con el código " +
               "o el QR desde la app de tu obra social.<br>" +
               "Podés mandarnos una foto de la receta por WhatsApp y te decimos si está disponible y cuánto te cubre, " +
               "así cuando venís ya lo tenés listo.",
        chips: [
          { texto: "Mandar foto de la receta", wpp: "¡Hola! Les mando la receta para consultar disponibilidad y cobertura." },
          { ir: "obras" }, { ir: "menu" }
        ]
      })
    },

    stock: {
      chip: "¿Tienen un producto?",
      claves: ["tienen", "hay stock", "stock", "disponible", "disponibilidad", "consigue", "conseguir",
               "precio", "cuanto sale", "cuanto cuesta", "vale", "encargar", "pedido"],
      responder: () => ({
        texto: "Para consultar <strong>disponibilidad y precio</strong> lo mejor es escribirnos: te confirmamos al toque " +
               "y, si no lo tenemos, lo encargamos y suele llegar en el día.<br>" +
               "Contanos el nombre del producto y la presentación.",
        chips: [
          { texto: "Consultar disponibilidad", wpp: "¡Hola! Quería saber si tienen disponible: " },
          { ir: "pagos" }, { ir: "menu" }
        ]
      })
    },

    // No hacemos envios. Igual dejamos el tema, porque la gente lo pregunta
    // y es mejor responderlo claro que caer en el "no entendi".
    envios: {
      chip: "¿Hacen envíos?",
      claves: ["envio", "envios", "delivery", "domicilio", "reparto", "mandan",
               "llevan", "moto", "cadeteria", "me lo acercan", "a domicilio"],
      responder: () => ({
        texto: "Por ahora <strong>no hacemos envíos a domicilio</strong>: la entrega es en el local, " +
               "en " + U.direccionCompleta() + ".<br>" +
               "Lo que sí podés hacer es escribirnos antes para que te lo dejemos preparado, " +
               "y pasás a retirarlo sin esperar.",
        chips: [
          { texto: "Encargar para retirar", wpp: "¡Hola! Quería encargar un producto para pasar a retirarlo." },
          { ir: "horarios" }, { ir: "ubicacion" }, { ir: "menu" }
        ]
      })
    },

    pagos: {
      chip: "Medios de pago",
      claves: ["pago", "pagos", "pagar", "puedo pagar", "se puede pagar", "formas de pago",
               "medios de pago", "aceptan tarjeta", "tarjeta", "debito", "credito", "cuotas",
               "mercado pago", "transferencia", "efectivo", "cuenta corriente"],
      responder: () => ({
        texto: "Aceptamos:<ul>" + FARMACIA.mediosPago.map((p) => "<li>" + p + "</li>").join("") + "</ul>" +
               "Consultanos por promociones bancarias vigentes.",
        chips: [
          { texto: "Consultar por un producto", wpp: "¡Hola! Quería saber si tienen disponible: " },
          { ir: "obras" }, { ir: "menu" }
        ]
      })
    },

    servicios: {
      chip: "Servicios",
      claves: ["servicio", "servicios", "presion", "control",
               "dermocosmetica", "panales", "leche", "que hacen"],
      responder: () => ({
        texto: "Además de la venta de medicamentos ofrecemos:<ul>" +
               FARMACIA.servicios.map((s) => "<li><strong>" + s.titulo + "</strong></li>").join("") + "</ul>" +
               "Contanos cuál te interesa y te damos los detalles.",
        chips: [
          { texto: "Consultar por un servicio", wpp: "¡Hola! Quería consultar por uno de los servicios de la farmacia." },
          { ir: "horarios" }, { ir: "menu" }
        ]
      })
    },

    // No aplican ni vacunas ni inyectables. Igual dejamos el tema, porque
    // lo van a preguntar y una respuesta clara vale mas que un "no
    // entendi" -- y mucho mas que mandar a alguien al local al pedo.
    vacunas: {
      chip: "¿Aplican vacunas o inyectables?",
      claves: ["vacuna", "vacunas", "vacunacion", "antigripal", "antigripales",
               "calendario nacional", "me vacuno", "dan vacunas",
               "inyectable", "inyectables", "inyeccion", "inyecciones",
               "aplican inyecciones", "poner una inyeccion", "aplicar"],
      responder: () => ({
        texto: "Por ahora <strong>no estamos aplicando vacunas ni inyectables</strong>.<br>" +
               "Lo que sí hacemos es <strong>control de presión arterial</strong>, sin turno " +
               "y sin cargo: pasá cuando quieras y te lo anotamos para que lo lleves al médico.",
        chips: [
          { texto: "Hacer otra consulta por WhatsApp", wpp: "¡Hola! Quería hacer una consulta." },
          { ir: "servicios" }, { ir: "menu" }
        ]
      })
    },

    // No es solo farmacia: tambien venden perfumeria y carteras, y la gente
    // pregunta por eso. Mejor una respuesta directa que la lista completa.
    productos: {
      chip: "Perfumes y carteras",
      claves: ["perfume", "perfumes", "fragancia", "fragancias", "perfumeria",
               "cartera", "carteras", "bolso", "bolsos", "accesorio", "accesorios",
               "regalo", "regalos", "venden carteras", "tienen perfumes"],
      responder: () => ({
        texto: "Sí. Además de la farmacia tenemos <strong>perfumes</strong> —fragancias para " +
               "mujer y para hombre— y <strong>carteras y accesorios</strong>.<br>" +
               "Las carteras van cambiando seguido, así que las novedades las subimos a Instagram.",
        chips: [
          { texto: "Consultar por un producto", wpp: "¡Hola! Quería consultar por los perfumes y las carteras." },
          { ir: "servicios" }, { ir: "menu" }
        ]
      })
    },

    humano: {
      chip: "Hablar con una persona",
      claves: ["humano", "persona", "hablar con alguien", "farmaceutico", "atencion", "telefono", "llamar",
               "whatsapp", "contacto", "mail", "email"],
      responder: () => ({
        texto: "Te paso los canales de contacto:<ul>" +
               "<li><strong>WhatsApp:</strong> " + FARMACIA.telefono + "</li>" +
               "<li><strong>Teléfono:</strong> " + FARMACIA.telefono + "</li>" +
               "<li><strong>Email:</strong> " + FARMACIA.email + "</li>" +
               "<li><strong>Dirección:</strong> " + U.direccionCompleta() + "</li></ul>" +
               "Respondemos dentro del horario de atención.",
        chips: [
          { texto: "Abrir WhatsApp", wpp: "¡Hola! Quería hacer una consulta." },
          { ir: "horarios" }, { ir: "menu" }
        ]
      })
    },

    contacto: { alias: "humano" }
  };

  /* ---------- Motor de respuestas -------------------------- */

  function resolverTema(id) {
    const t = TEMAS[id];
    if (!t) return null;
    return t.alias ? TEMAS[t.alias] : t;
  }

  /** Elige el tema que mejor coincide con el texto libre. */
  function buscarTema(textoUsuario) {
    const t = normalizar(textoUsuario);
    if (!t) return null;

    if (contiene(t, TEMAS_SALUD)) return "__salud__";

    let mejor = null, mejorPuntaje = 0;
    for (const id in TEMAS) {
      const tema = resolverTema(id);
      if (!tema || !tema.claves) continue;
      let puntaje = 0;
      tema.claves.forEach((c) => {
        const clave = normalizar(c);
        // Pesamos por largo en caracteres: cuanto más larga la palabra,
        // más específica es. Así "delivery" (8) le gana a "tienen" (6) en
        // "¿tienen delivery?", que si no caía en el tema de disponibilidad.
        if (t.includes(clave)) puntaje += clave.length;
      });
      if (puntaje > mejorPuntaje) { mejorPuntaje = puntaje; mejor = id; }
    }
    return mejor;
  }

  /* ---------- Render de la conversación -------------------- */

  function scrollAbajo() { cuerpo.scrollTop = cuerpo.scrollHeight; }

  function agregarMensaje(html, quien, alerta) {
    const div = document.createElement("div");
    div.className = "msj msj--" + quien + (alerta ? " msj--alerta" : "");
    div.innerHTML = html;
    cuerpo.appendChild(div);
    scrollAbajo();
    return div;
  }

  function mostrarEscribiendo() {
    const div = document.createElement("div");
    div.className = "escribiendo";
    div.innerHTML = "<span></span><span></span><span></span>";
    cuerpo.appendChild(div);
    scrollAbajo();
    return div;
  }

  function pintarChips(chips) {
    opciones.innerHTML = "";
    (chips || []).forEach((c) => {
      const tema = c.ir ? resolverTema(c.ir) : null;
      const etiqueta = c.texto || (tema && tema.chip) || c.ir;

      if (c.wpp || c.url) {
        // Chip que abre algo afuera: WhatsApp con el mensaje armado, o
        // un enlace (el mapa). Es la "accion que sigue" de la respuesta,
        // por eso va primera y distinta de las de navegacion.
        const a = document.createElement("a");
        a.className = "chip " + (c.wpp ? "chip--wpp" : "chip--link");
        a.href = c.wpp ? U.linkWpp(c.wpp) : c.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = etiqueta;
        opciones.appendChild(a);
      } else {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip";
        b.textContent = etiqueta;
        b.addEventListener("click", () => {
          agregarMensaje(etiqueta, "user");
          responderTema(c.ir);
        });
        opciones.appendChild(b);
      }
    });
  }

  /** Muestra la respuesta de un tema con un pequeño delay de "escribiendo". */
  function responder(respuesta) {
    opciones.innerHTML = "";
    const puntos = mostrarEscribiendo();
    setTimeout(() => {
      puntos.remove();
      agregarMensaje(respuesta.texto, "bot", respuesta.alerta);
      pintarChips(respuesta.chips);
    }, 420);
  }

  function responderTema(id) {
    if (id === "__salud__") return responder(respuestaSalud());
    const tema = resolverTema(id);
    if (!tema || !tema.responder) return responder(noEntendi());
    responder(tema.responder());
  }

  function noEntendi() {
    return {
      texto: "Perdón, no estoy seguro de haber entendido. Puedo ayudarte con horarios, turnos, " +
             "ubicación, obras sociales, disponibilidad de productos y medios de pago.<br>" +
             "Si es otra cosa, escribinos y te responde una persona:",
      chips: [
        { texto: "Escribir por WhatsApp", wpp: "¡Hola! Quería hacer una consulta." },
        { ir: "menu" }
      ]
    };
  }

  /* ---------- Inicio de la conversación -------------------- */

  function saludar() {
    const e = U.estadoActual();
    agregarMensaje(
      "¡Hola! Soy <strong>Daisy</strong>, la asistente de " + FARMACIA.nombre + ". " +
      "Puedo responderte consultas sobre horarios, turnos, coberturas y disponibilidad.<br>" +
      "Ahora mismo estamos <strong>" + (e.abierto ? "abiertos" : "cerrados") + "</strong> — " + e.detalle + ".",
      "bot"
    );
    setTimeout(() => responderTema("menu"), 500);
  }

  /* ---------- Abrir / cerrar ------------------------------- */

  function abrir() {
    ventana.hidden = false;
    burbuja.classList.add("abierto");
    burbuja.setAttribute("aria-expanded", "true");
    burbuja.setAttribute("aria-label", "Cerrar el chat con Daisy");
    badge.hidden = true;
    if (!iniciado) { iniciado = true; saludar(); }
    setTimeout(() => input.focus(), 120);
  }

  function cerrar() {
    ventana.hidden = true;
    badge.hidden = false;   // ya no es un contador de no leidos: dice si esta abierta
    burbuja.classList.remove("abierto");
    burbuja.setAttribute("aria-expanded", "false");
    burbuja.setAttribute("aria-label", "Hablar con Daisy");
    burbuja.focus();
  }

  burbuja.addEventListener("click", () => (ventana.hidden ? abrir() : cerrar()));
  $("#chat-cerrar").addEventListener("click", cerrar);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !ventana.hidden) cerrar();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const texto = input.value.trim();
    if (!texto) return;
    agregarMensaje(texto.replace(/[<>]/g, ""), "user");
    input.value = "";
    const id = buscarTema(texto);
    responder(id === "__salud__" ? respuestaSalud() : (id ? resolverTema(id).responder() : noEntendi()));
  });
};
