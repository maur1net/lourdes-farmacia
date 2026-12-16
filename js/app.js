/* ============================================================
   APP — arma toda la página a partir de datos.json

   No se ejecuta sola: js/cargar.js la llama cuando terminó de
   traer el JSON. Por eso FARMACIA entra como parámetro en vez
   de ser una variable global.
   ============================================================ */
window.iniciarApp = function (FARMACIA) {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
                 "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  /* ---------- Utilidades de fecha y hora ------------------- */

  // "08:30" -> 510 (minutos desde medianoche)
  const aMinutos = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };

  const claveFecha = (d) =>
    d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");

  /* Los horarios llegan como lista (uno por día, con sus rangos) porque
     así se pueden editar desde el panel. Acá los pasamos a la forma que
     usa el resto del código: { 1: [["08:00","13:00"], ...] } */
  const HORARIOS = {};
  (FARMACIA.horarios || []).forEach((d) => {
    HORARIOS[Number(d.dia)] = (d.rangos || [])
      .filter((r) => r && r.desde && r.hasta)
      .map((r) => [r.desde, r.hasta]);
  });

  const rangosDe = (dia) => HORARIOS[dia] || [];

  const textoRangos = (rangos) =>
    rangos.length ? rangos.map(([a, b]) => a + " a " + b).join(" y ") : "Cerrado";

  const esDiaDeTurno = (d) => (FARMACIA.turnos || []).includes(claveFecha(d));

  /**
   * Calcula si la farmacia está abierta ahora mismo.
   * Devuelve { abierto, titulo, detalle }.
   */
  function estadoActual(ahora) {
    ahora = ahora || new Date();
    const dia = ahora.getDay();
    const min = ahora.getHours() * 60 + ahora.getMinutes();

    if (esDiaDeTurno(ahora)) {
      return { abierto: true, titulo: "Abierto 24 hs", detalle: "Hoy estamos de turno: atendemos toda la noche" };
    }

    for (const [desde, hasta] of rangosDe(dia)) {
      const d = aMinutos(desde), h = aMinutos(hasta);
      if (min >= d && min < h) {
        const faltan = h - min;
        const aviso = faltan <= 60 ? " (cierra en " + faltan + " min)" : "";
        return { abierto: true, titulo: "Abierto ahora", detalle: "Cerramos a las " + hasta + aviso };
      }
    }

    // Cerrado: buscamos la próxima apertura, hoy o en los próximos 7 días.
    const siguienteHoy = rangosDe(dia).find(([desde]) => aMinutos(desde) > min);
    if (siguienteHoy) {
      return { abierto: false, titulo: "Cerrado", detalle: "Abrimos hoy a las " + siguienteHoy[0] };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (dia + i) % 7;
      const rangos = rangosDe(d);
      if (rangos.length) {
        const cuando = i === 1 ? "mañana" : "el " + DIAS[d].toLowerCase();
        return { abierto: false, titulo: "Cerrado", detalle: "Abrimos " + cuando + " a las " + rangos[0][0] };
      }
    }
    return { abierto: false, titulo: "Cerrado", detalle: "Consultanos por WhatsApp" };
  }

  /** Próximos turnos 24 hs, ya filtrados y ordenados. */
  function proximosTurnos(limite) {
    const hoy = claveFecha(new Date());
    return (FARMACIA.turnos || [])
      .filter((f) => f >= hoy)
      .sort()
      .slice(0, limite || 5)
      .map((f) => {
        const [a, m, d] = f.split("-").map(Number);
        const fecha = new Date(a, m - 1, d);
        return {
          iso: f,
          dia: d,
          esHoy: f === hoy,
          etiqueta: DIAS[fecha.getDay()] + " " + d + " de " + MESES[m - 1],
          corta: d + "/" + m
        };
      });
  }

  /* ---------- Enlaces ------------------------------------- */

  // wa.me solo acepta dígitos: sacamos "+", espacios y guiones por las dudas.
  const numeroWpp = () => String(FARMACIA.whatsapp).replace(/\D/g, "");

  const linkWpp = (texto) =>
    "https://wa.me/" + numeroWpp() + "?text=" +
    encodeURIComponent(texto || "¡Hola! Quisiera hacer una consulta.");

  const direccionCompleta = () => FARMACIA.direccion + ", " + FARMACIA.ciudad;

  const linkMapa = () =>
    "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(direccionCompleta());

  /* ---------- Íconos de servicios -------------------------- */

  const ICONOS = {
    receta:     "M6 2h9l5 5v15H6zm8 1.5V8h4.5zM8 12h8v2H8zm0 4h8v2H8z",
    credencial: "M3 5h18a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V6a1 1 0 011-1zm1 3v9h16V8zm2 2h5v2H6zm0 3h8v1.5H6z",
    presion:    "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
    vacuna:     "M17 2l5 5-2 2-1.5-1.5-2 2 2 2-1.5 1.5-2-2L9 16l-3 1-3-3 1-3 5.5-5.5-2-2L9 2l2 2 2-2 1.5 1.5z",
    inyeccion:  "M19 3l2 2-3 3 1 1-1.5 1.5-1-1L6 21H3v-3L14.5 6.5l-1-1L15 4l1 1 3-3z",
    moto:       "M18 8h-3V6h3zM5 20a3 3 0 110-6 3 3 0 010 6zm14 0a3 3 0 110-6 3 3 0 010 6zM7.5 10h6l2 4H17a4 4 0 00-3.9 3H8.9A4 4 0 005 14H3l2-4z",
    bebe:       "M12 2a6 6 0 016 6v2a6 6 0 01-12 0V8a6 6 0 016-6zm-2 6a1 1 0 100 2 1 1 0 000-2zm4 0a1 1 0 100 2 1 1 0 000-2zm-5 4c.8 1.2 1.8 1.8 3 1.8s2.2-.6 3-1.8M6 17c1.8 1.5 3.8 2.2 6 2.2s4.2-.7 6-2.2v5H6z",
    dermo:      "M12 2c3 4.5 6 7.4 6 11a6 6 0 01-12 0c0-3.6 3-6.5 6-11zm0 16a4 4 0 004-4h-2a2 2 0 01-2 2z",
    // Frasco de perfume, con el vaporizador a la derecha
    perfume:    "M10.5 2h3v3h-3zM8.5 6h7A2.5 2.5 0 0118 8.5v11A2.5 2.5 0 0115.5 22h-7A2.5 2.5 0 016 19.5v-11A2.5 2.5 0 018.5 6zm.5 4v3h6v-3zM19.5 3.5h2v2h-2zM19.5 6.5h2v2h-2z",
    // Cartera: el asa (arco grueso) y el cuerpo
    cartera:    "M8.5 9.6V7a3.5 3.5 0 017 0v2.6h-2V7a1.5 1.5 0 00-3 0v2.6h-2zM4 9.6h16l-1 11.1a1.8 1.8 0 01-1.8 1.6H6.8A1.8 1.8 0 015 20.7L4 9.6z"
  };

  const iconoSVG = (nombre) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    (ICONOS[nombre] || ICONOS.receta) + '"/></svg>';

  /* ---------- Render --------------------------------------- */

  function texto(id, valor) { const el = document.getElementById(id); if (el) el.textContent = valor; }
  function attr(id, nombre, valor) { const el = document.getElementById(id); if (el) el.setAttribute(nombre, valor); }

  /**
   * El isotipo, en SVG y en línea.
   *
   * Va en línea (y no como <img>) por dos razones: el CSS puede pintar
   * cada parte con las variables del tema, y se puede animar cada trazo
   * por separado. La geometría se sacó del kit de identidad, donde el
   * isotipo está construido con las iniciales L y F entrelazadas.
   *
   * El trazo de abajo se extiende un poco más allá del círculo; en el
   * arte original eso queda recortado. Por eso los dos trazos van dentro
   * de un clipPath con la forma del disco.
   */
  const TRAZO_A =
    '<path transform="matrix(1,0,0,-1,309.9754,139.2657)" d="M0 0V-109.632C0-123.357-7.772-132.286-20.67' +
    '-132.286-33.568-132.286-41.339-123.192-41.339-109.632V-24.969H-215.792C-232.328-24.969-241.919-15.709' +
    '-241.919 0-241.919 15.709-232.328 24.969-215.792 24.969H-26.127C-9.591 24.969 0 15.709 0 0"/>';
  const TRAZO_B =
    '<path transform="matrix(1,0,0,-1,184.4345,271.5522)" d="M0 0H-189.666C-206.201 0-215.792 9.26-215.792' +
    ' 24.969-215.792 40.678-206.201 49.938-189.666 49.938H-15.213V134.601C-15.213 148.161-7.441 157.255' +
    ' 5.457 157.255 18.355 157.255 26.126 148.326 26.126 134.601V24.969C26.126 9.26 16.536 0 0 0"/>';

  let nRecorte = 0;

  /**
   * @param {boolean} animado  Si arranca con la animación de armado.
   */
  function isotipoSVG(animado) {
    const id = "iso-recorte-" + (++nRecorte);
    return '<svg viewBox="0 0 377.758 377.758" class="iso' + (animado ? " animar" : "") +
      '" role="img" aria-label="' + FARMACIA.nombre + '">' +
      '<defs><clipPath id="' + id + '">' +
      '<circle cx="188.879" cy="188.879" r="188.879"/></clipPath></defs>' +
      '<circle class="iso__disco" cx="188.879" cy="188.879" r="188.879"/>' +
      '<g clip-path="url(#' + id + ')">' +
      '<g class="iso__trazo iso__trazo--a">' + TRAZO_A + '</g>' +
      '<g class="iso__trazo iso__trazo--b">' + TRAZO_B + '</g>' +
      '</g></svg>';
  }

  function pintarLogo(el, animado) {
    if (el) el.innerHTML = isotipoSVG(animado === true);
  }

  /** Divide el nombre para poder resaltar la segunda parte. */
  function tituloPartido(nombre) {
    const partes = String(nombre).trim().split(/\s+/);
    const escapar = (t) => t.replace(/[&<>"]/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    if (partes.length < 2) return escapar(nombre);
    const primera = escapar(partes.shift());
    return primera + ' <span class="destacado">' + escapar(partes.join(" ")) + "</span>";
  }

  function renderIdentidad() {
    const nombre = FARMACIA.nombre;
    // Mismo formato que el <title> del HTML: nombre | qué es + dónde
    document.title = nombre + " | Farmacia en " + FARMACIA.ciudad;

    // El de la portada se arma solo al entrar; los chicos van quietos.
    pintarLogo(document.getElementById("logo-marca"));
    pintarLogo(document.getElementById("logo-marca-pie"));
    pintarLogo(document.getElementById("marca-grande-caja"), true);

    texto("logo-nombre", nombre);
    texto("logo-ciudad", FARMACIA.ciudad);
    const h1 = document.getElementById("hero-titulo");
    if (h1) h1.innerHTML = tituloPartido(nombre);
    texto("hero-eslogan", FARMACIA.eslogan);
    texto("barra-lugar", FARMACIA.direccion + ", " + FARMACIA.ciudad);
    texto("nosotros-titulo", "Sobre " + nombre);
    texto("nosotros-descripcion", FARMACIA.descripcion);
    texto("nosotros-matricula", FARMACIA.matricula);
    texto("pie-nombre", nombre);
    texto("pie-nombre2", nombre);
    texto("pie-ciudad", FARMACIA.ciudad);
    texto("pie-matricula", FARMACIA.matricula);
    texto("pie-anio", new Date().getFullYear());
    // Dirección y teléfono como texto plano clickeable: abren el mapa y la llamada
    texto("pie-direccion", direccionCompleta());
    attr("pie-direccion", "href", linkMapa());
    texto("pie-tel", FARMACIA.telefono);
    attr("pie-tel", "href", "tel:" + FARMACIA.telefonoLink);

    // Foto del local, si la cargaron
    const figura = document.getElementById("foto-local");
    const img = document.getElementById("foto-local-img");
    if (figura && img && FARMACIA.foto) {
      img.src = FARMACIA.foto;
      img.alt = "El local de " + nombre + " en " + FARMACIA.direccion;
      img.onerror = () => { figura.hidden = true; };
      texto("foto-local-pie", "Nuestro local en " + FARMACIA.direccion);
      figura.hidden = false;
    }

    texto("num-anios", (new Date().getFullYear() - FARMACIA.anioFundacion) + "+");
    texto("num-obras", FARMACIA.obrasSociales.length);
    texto("chat-subtitulo", "Asistente de " + FARMACIA.nombre);

    const flotante = document.getElementById("wpp-flotante");
    if (flotante) flotante.href = linkWpp("¡Hola! Quisiera hacer una consulta.");
  }

  function renderContacto() {
    const tel = "tel:" + FARMACIA.telefonoLink;
    const mail = "mailto:" + FARMACIA.email;
    const wpp = linkWpp("¡Hola " + FARMACIA.nombre + "! Quisiera hacer una consulta.");

    texto("tel-barra-texto", FARMACIA.telefono);
    attr("tel-barra", "href", tel);
    attr("nav-wpp", "href", wpp);
    attr("hero-wpp", "href", wpp);
    attr("hero-tel", "href", tel);

    texto("rapido-direccion", direccionCompleta());
    texto("rapido-tel", FARMACIA.telefono);
    attr("rapido-tel", "href", tel);
    texto("rapido-email", FARMACIA.email);
    attr("rapido-email", "href", mail);

    attr("card-wpp", "href", wpp);
    texto("card-wpp-num", FARMACIA.telefono);
    attr("card-tel", "href", tel);
    texto("card-tel-num", FARMACIA.telefono);
    attr("card-mail", "href", mail);
    texto("card-mail-dir", FARMACIA.email);
    attr("card-mapa", "href", linkMapa());
    texto("card-mapa-dir", direccionCompleta());

    // Mapa de Google embebido. El parametro output=embed no necesita
    // API key ni cuenta de Google Cloud.
    const consulta = FARMACIA.lat && FARMACIA.lng
      ? FARMACIA.lat + "," + FARMACIA.lng
      : direccionCompleta();
    attr("mapa-frame", "src",
      "https://www.google.com/maps?q=" + encodeURIComponent(consulta) +
      "&hl=es&z=17&output=embed");

    // Boton "Como llegar": abre Google Maps con las indicaciones ya cargadas
    attr("mapa-indicaciones", "href",
      "https://www.google.com/maps/dir/?api=1&destination=" +
      encodeURIComponent(consulta));
    texto("mapa-dir", direccionCompleta());

    // Instagram y Facebook, con la misma tarjeta que el resto del contacto
    const columna = document.querySelector(".contacto__datos");
    if (columna) {
      columna.insertAdjacentHTML("beforeend", redesActivas().map((r) =>
        '<a class="tarjeta-contacto tarjeta-contacto--' + r.clave + '" href="' + r.url + '" ' +
           'target="_blank" rel="noopener">' +
          '<span class="tarjeta-contacto__icono">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + r.icono + '"/></svg>' +
          '</span>' +
          '<span class="tarjeta-contacto__texto">' +
            '<strong>' + r.nombre + '</strong><small>' + r.detalle() + '</small>' +
          '</span>' +
          '<span class="tarjeta-contacto__flecha" aria-hidden="true">&rarr;</span>' +
        '</a>'
      ).join(""));
    }
  }

  function renderServicios() {
    $("#grilla-servicios").innerHTML = FARMACIA.servicios.map((s) =>
      '<article class="servicio reveal">' +
        '<span class="servicio__icono">' + iconoSVG(s.icono) + '</span>' +
        '<h3>' + s.titulo + '</h3>' +
        '<p>' + s.texto + '</p>' +
      '</article>'
    ).join("");
  }

  function renderHorarios() {
    const hoy = new Date().getDay();
    const orden = [1, 2, 3, 4, 5, 6, 0];

    $("#semana-dias").innerHTML = orden.map((d) => {
      const rangos = rangosDe(d);
      const cerrado = rangos.length === 0;
      const clases = "dia" + (d === hoy ? " es-hoy" : "") + (cerrado ? " esta-cerrado" : "");
      const horas = cerrado
        ? '<span class="dia__cerrado">Cerrado</span>'
        : rangos.map((r) => '<span>' + r[0] + '–' + r[1] + '</span>').join("");
      return '<li class="' + clases + '">' +
        '<span class="dia__nombre">' + DIAS[d] + '</span>' +
        (d === hoy ? '<span class="dia__hoy">hoy</span>' : "") +
        '<span class="dia__horas">' + horas + '</span>' +
      '</li>';
    }).join("");

    const turnos = proximosTurnos(5);
    $("#lista-turnos").innerHTML = turnos.length
      ? turnos.map((t) =>
          '<li class="' + (t.esHoy ? "es-hoy" : "") + '">' +
            '<span class="turno-dia">' + t.dia + '</span>' +
            '<span class="turno-info">' +
              '<strong>' + t.etiqueta + '</strong>' +
              '<small>' + (t.esHoy ? "Es hoy — abierto 24 hs" : "Abierto las 24 horas") + '</small>' +
            '</span>' +
          '</li>').join("")
      : '<li class="vacio"><span class="turno-info"><strong>Sin turnos cargados</strong>' +
        '<small>Consultanos por WhatsApp el cronograma vigente</small></span></li>';

    texto("rapido-turno", turnos.length ? turnos[0].etiqueta : "Consultanos");
    texto("rapido-hoy", textoRangos(rangosDe(hoy)));
  }

  /* ---------- Redes sociales -------------------------------- */

  const ICONO_WPP = "M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z";
  const ICONO_IG = "M12 2.2c3.2 0 3.6 0 4.9.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 3.2-1.6 4.8-4.9 4.9-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9C2.4 3.9 4 2.4 7.1 2.3c1.3-.1 1.7-.1 4.9-.1zm0 3.1a6.7 6.7 0 100 13.4 6.7 6.7 0 000-13.4zm0 11a4.3 4.3 0 110-8.6 4.3 4.3 0 010 8.6zm6.9-11.3a1.6 1.6 0 11-3.2 0 1.6 1.6 0 013.2 0z";
  const ICONO_FB = "M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0022 12z";

  /**
   * De un link de publicación saca la dirección del embed oficial.
   * "https://www.instagram.com/p/ABC123/" -> ".../p/ABC123/embed/captioned/"
   * Sirve para /p/ (fotos), /reel/ y /tv/.
   */
  function embedDeInstagram(url) {
    const m = String(url).match(/instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);
    if (!m) return null;
    return "https://www.instagram.com/" + m[1] + "/" + m[2] + "/embed/captioned/";
  }

  /** Instagram: publicaciones cargadas a mano, o invitación al perfil. */
  function initInstagram() {
    const tarjeta = document.getElementById("red-ig");
    if (!tarjeta) return;
    if (!FARMACIA.instagram) { tarjeta.remove(); return; }

    const usuario = FARMACIA.usuarioInstagram || "";
    texto("red-ig-nombre", usuario ? "@" + usuario : "Instagram");
    attr("red-ig-seguir", "href", FARMACIA.instagram);

    const cuerpo = document.getElementById("red-ig-cuerpo");
    const posts = (FARMACIA.publicaciones || []).map(embedDeInstagram).filter(Boolean);

    if (!posts.length) {
      // Sin publicaciones cargadas, mostramos una invitación en vez de un hueco
      cuerpo.innerHTML =
        '<a class="red__invita" href="' + FARMACIA.instagram + '" target="_blank" rel="noopener">' +
          '<span class="red__invita-icono" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24"><path d="' + ICONO_IG + '"/></svg>' +
          '</span>' +
          '<strong>Mirá las últimas fotos</strong>' +
          '<span>Promos, productos nuevos y los días de turno</span>' +
          '<span class="red__invita-boton">Abrir el perfil</span>' +
        '</a>';
      return;
    }

    cuerpo.classList.add("red__cuerpo--posts");
    cuerpo.innerHTML = posts.slice(0, 2).map((src, i) =>
      '<iframe class="post-ig" src="' + src + '" loading="lazy" frameborder="0" ' +
      'scrolling="no" title="Publicación de Instagram ' + (i + 1) + '"></iframe>'
    ).join("");
  }

  /**
   * Facebook: el plugin de página muestra el muro real y se actualiza
   * solo. No necesita token ni app id. El ancho se le pasa por la URL,
   * así que lo recalculamos cuando cambia el tamaño de la pantalla.
   */
  function initFacebook() {
    const tarjeta = document.getElementById("red-fb");
    if (!tarjeta) return;
    if (!FARMACIA.facebook) { tarjeta.remove(); return; }

    attr("red-fb-seguir", "href", FARMACIA.facebook);
    const cuerpo = document.getElementById("red-fb-cuerpo");

    const ALTO = 600;                    // alto visible del muro: el mismo que el post de Instagram
    let anchoPrevio = 0;
    const pintar = () => {
      // clientWidth incluye el padding: se lo descontamos para no pedirle
      // al plugin un ancho mayor al que realmente entra.
      const est = getComputedStyle(cuerpo);
      const disponible = cuerpo.clientWidth -
        parseFloat(est.paddingLeft || 0) - parseFloat(est.paddingRight || 0);
      if (!disponible || disponible <= 0) return;
      // El plugin acepta entre 180 y 500 px
      const ancho = Math.max(280, Math.min(500, Math.floor(disponible)));
      if (Math.abs(ancho - anchoPrevio) < 12) return;   // evitamos recargas al pedo
      anchoPrevio = ancho;

      // El encabezado propio del plugin (foto + nombre de la pagina) se
      // dibuja con menos alto del que necesita y corta el nombre. Es un
      // problema de Facebook, no nuestro: pasa igual en una pagina vacia
      // sin nada de nuestro CSS. Como ademas es redundante —la tarjeta ya
      // dice de quien es— lo recortamos: le pedimos al plugin 80px de mas
      // y escondemos justo esos 80 de arriba.
      const RECORTE = 80;
      const src = "https://www.facebook.com/plugins/page.php" +
        "?href=" + encodeURIComponent(FARMACIA.facebook) +
        "&tabs=timeline&width=" + ancho + "&height=" + (ALTO + RECORTE) +
        "&small_header=true&adapt_container_width=true" +
        "&hide_cover=true&show_facepile=false";

      // El style va ademas del atributo: si el CSS lo estirara, el
      // contenido quedaria descolocado respecto del ancho declarado arriba.
      cuerpo.innerHTML =
        '<div class="muro-fb-caja" style="width:' + ancho + 'px;height:' + ALTO + 'px">' +
          '<iframe class="muro-fb" src="' + src + '" ' +
          'width="' + ancho + '" height="' + (ALTO + RECORTE) + '" ' +
          'style="width:' + ancho + 'px;height:' + (ALTO + RECORTE) + 'px;' +
                 'margin-top:-' + RECORTE + 'px" ' +
          'loading="lazy" frameborder="0" scrolling="no" ' +
          'allow="clipboard-write; encrypted-media; picture-in-picture; web-share" ' +
          'title="Publicaciones de Facebook"></iframe>' +
        '</div>';
    };

    pintar();
    let temporizador = null;
    window.addEventListener("resize", () => {
      clearTimeout(temporizador);
      temporizador = setTimeout(pintar, 250);
    });
  }

  /** Íconos de redes para la barra de arriba. */
  function renderRedesBarra() {
    const caja = document.getElementById("barra-redes");
    if (caja) {
      caja.innerHTML = redesActivas().map((r) =>
        '<a href="' + r.url + '" target="_blank" rel="noopener" aria-label="' + r.nombre + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + r.icono + '"/></svg>' +
        '</a>'
      ).join("");
    }

    /* En el pie son links de texto con un ícono mínimo, como el resto
       de la columna: nada de pastillas. WhatsApp va con ellos porque
       es la forma en que más gente escribe. */
    const pie = document.getElementById("pie-redes");
    if (pie) {
      const redes = redesActivas().concat(FARMACIA.whatsapp
        ? [{ clave: "wpp", url: linkWpp("¡Hola! Quisiera hacer una consulta."), nombre: "WhatsApp", icono: ICONO_WPP }]
        : []);
      if (!redes.length) { pie.closest(".pie__col--social").hidden = true; return; }
      pie.innerHTML = redes.map((r) =>
        '<a class="pie__red pie__red--' + r.clave + '" href="' + r.url + '" target="_blank" rel="noopener">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + r.icono + '"/></svg>' +
          '<span>' + r.nombre + '</span>' +
        '</a>'
      ).join("");
    }
  }

  const redesActivas = () => [
    { clave: "ig", url: FARMACIA.instagram, nombre: "Instagram",
      icono: ICONO_IG, detalle: () => FARMACIA.usuarioInstagram ? "@" + FARMACIA.usuarioInstagram : "Seguinos" },
    { clave: "fb", url: FARMACIA.facebook, nombre: "Facebook",
      icono: ICONO_FB, detalle: () => "Seguinos en Facebook" }
  ].filter((r) => r.url);

  /* ---------- Marcas ---------------------------------------- */

  /**
   * Cinta de marcas que avanza sola y vuelve a empezar sin corte.
   *
   * El truco: la lista se pinta dos veces seguidas y la animación
   * recorre exactamente la mitad del ancho. Cuando termina y vuelve al
   * principio, lo que se ve es idéntico, así que no se nota el salto y
   * parece infinita.
   *
   * La duración se calcula con el ancho real, para que la velocidad no
   * cambie según cuántas marcas haya cargadas.
   */
  function initMarcas() {
    const seccion = document.getElementById("marcas");
    const cinta = document.getElementById("marcas-cinta");
    const pista = document.getElementById("marcas-pista");
    if (!seccion || !pista) return;

    const marcas = FARMACIA.marcas || [];
    if (!marcas.length) return;          // sin marcas, la sección no aparece
    seccion.hidden = false;

    const tarjeta = (m, copia) => {
      const nombre = escaparHTML(m.nombre || "");
      const contenido = m.logo
        ? '<img src="' + m.logo + '" alt="' + (copia ? "" : nombre) + '" loading="lazy">'
        : '<span class="marca__nombre marca__nombre--solo">' + nombre + '</span>';
      // La segunda copia es decorado: la escondemos de los lectores de
      // pantalla para que no lean la lista dos veces.
      return '<div class="marca"' + (copia ? ' aria-hidden="true"' : '') + '>' +
             contenido + '</div>';
    };

    pista.innerHTML = marcas.map((m) => tarjeta(m, false)).join("") +
                      marcas.map((m) => tarjeta(m, true)).join("");

    // Si un logo no carga, queda el nombre escrito en su lugar
    pista.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        const caja = img.closest(".marca");
        if (!caja) return;
        caja.innerHTML = '<span class="marca__nombre marca__nombre--solo">' +
                         escaparHTML(img.alt || "") + "</span>";
      });
    });

    const VELOCIDAD = 45;                // píxeles por segundo

    const ajustarVelocidad = () => {
      const recorrido = pista.scrollWidth / 2;   // media pista = una vuelta
      if (!recorrido) return;
      pista.style.setProperty("--duracion", (recorrido / VELOCIDAD).toFixed(1) + "s");
    };

    ajustarVelocidad();
    setTimeout(ajustarVelocidad, 400);   // por si las imágenes cambian el ancho
    window.addEventListener("resize", ajustarVelocidad);
    window.addEventListener("load", ajustarVelocidad);

    // Con "reducir movimiento" activado la cinta queda quieta, pero se
    // puede arrastrar para verlas igual.
    if (sinMovimiento() && cinta) cinta.classList.add("cinta--quieta");
  }

  /* ---------- Buscador de obras sociales ------------------- */

  // Saca acentos y mayusculas para que "medife" encuentre "Medife"
  const normalizar = (t) =>
    String(t).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const escaparHTML = (t) => String(t).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Palabras que no aportan al monograma
  const NEXOS = ["de", "del", "la", "las", "el", "los", "y", "e"];

  /**
   * "Swiss Medical" -> "SM";  "OSUNLAR" -> "OSU"
   * "Red de Seguro Médico (RSM)" -> "RSM", porque si tomaramos las dos
   * primeras palabras saldria "RD", que no le dice nada a nadie.
   * Con las de una sola palabra tomamos tres letras: con dos, OSDE,
   * OSECAC y OSUNLAR quedarian todas como "OS".
   */
  function monograma(nombre) {
    const texto = String(nombre).trim();

    // Si el nombre trae la sigla entre parentesis, esa es la buena
    const sigla = texto.match(/\(([A-ZÁÉÍÓÚÑ]{2,5})\)/);
    if (sigla) return sigla[1];

    const palabras = texto.replace(/\(.*?\)/g, "")      // fuera los parentesis
                          .trim().split(/\s+/)
                          .filter((p) => !NEXOS.includes(p.toLowerCase()));
    if (!palabras.length) return texto.slice(0, 3).toUpperCase();
    if (palabras.length === 1) return palabras[0].slice(0, 3).toUpperCase();
    return (palabras[0][0] + palabras[1][0]).toUpperCase();
  }

  /**
   * Pinta la grilla de coberturas y engancha el buscador.
   * Al escribir, filtra en vivo y resalta la parte que coincide.
   */
  function initCoberturas() {
    const grilla = document.getElementById("grilla-obras");
    const entrada = document.getElementById("buscar-obra");
    const cuenta = document.getElementById("buscar-cuenta");
    const vacio = document.getElementById("sin-resultado");
    const limpiar = document.getElementById("buscar-limpiar");
    if (!grilla) return;

    /* Cada obra social es { nombre, logo }. Los datos viejos eran solo el
       nombre: se aceptan igual, para que un datos.json anterior en caché
       no rompa nada. */
    const obras = (FARMACIA.obrasSociales || []).map((o) =>
      typeof o === "string" ? { nombre: o, logo: "" } : { nombre: o.nombre || "", logo: o.logo || "" });
    const total = obras.length;

    /* Con logo, la tarjeta lo muestra sobre una fichita blanca: asi se lee
       sea del color que sea y en los dos temas. Sin logo, el cuadradito
       con las iniciales. Y si el archivo del logo falla, vuelve el
       cuadradito en vez de dejar un hueco. */
    grilla.innerHTML = obras.map((o, i) =>
      '<li class="obra obra--c' + (i % 4) + '" data-busqueda="' + normalizar(o.nombre) + '">' +
        (o.logo
          ? '<img class="obra__logo" src="' + escaparHTML(o.logo) + '" alt="" loading="lazy" ' +
            'data-inicial="' + escaparHTML(monograma(o.nombre)) + '">'
          : '<span class="obra__inicial" aria-hidden="true">' + monograma(o.nombre) + '</span>') +
        '<span class="obra__nombre">' + escaparHTML(o.nombre) + '</span>' +
      '</li>'
    ).join("");

    // Si un logo no carga, vuelve el cuadradito con las iniciales
    grilla.querySelectorAll(".obra__logo").forEach((img) => {
      img.addEventListener("error", () => {
        const s = document.createElement("span");
        s.className = "obra__inicial"; s.setAttribute("aria-hidden", "true");
        s.textContent = img.dataset.inicial;
        img.replaceWith(s);
      });
    });

    const tarjetas = [...grilla.children];
    const nombres = obras.map((o) => o.nombre);

    const filtrar = () => {
      const q = normalizar(entrada ? entrada.value : "");
      let visibles = 0;

      tarjetas.forEach((li, i) => {
        const coincide = !q || li.dataset.busqueda.includes(q);
        li.hidden = !coincide;
        if (!coincide) return;
        visibles++;

        // Resaltamos el pedazo que coincide con lo escrito
        const nombre = nombres[i];
        const etiqueta = li.querySelector(".obra__nombre");
        if (!q) { etiqueta.textContent = nombre; return; }
        const desde = normalizar(nombre).indexOf(q);
        if (desde < 0) { etiqueta.textContent = nombre; return; }
        etiqueta.innerHTML =
          escaparHTML(nombre.slice(0, desde)) +
          "<mark>" + escaparHTML(nombre.slice(desde, desde + q.length)) + "</mark>" +
          escaparHTML(nombre.slice(desde + q.length));
      });

      if (limpiar) limpiar.hidden = !q;
      if (vacio) vacio.hidden = visibles > 0;

      if (cuenta) {
        if (!q) {
          cuenta.innerHTML = "Trabajamos con <strong>" + total + "</strong> coberturas";
        } else if (visibles === 0) {
          cuenta.textContent = "Ninguna coincide con lo que escribiste";
        } else if (visibles === 1) {
          cuenta.innerHTML = "<strong>1</strong> cobertura coincide";
        } else {
          cuenta.innerHTML = "<strong>" + visibles + "</strong> coberturas coinciden";
        }
      }
    };

    if (entrada) entrada.addEventListener("input", filtrar);
    if (limpiar) limpiar.addEventListener("click", () => {
      entrada.value = "";
      filtrar();
      entrada.focus();
    });

    const wpp = document.getElementById("sin-resultado-wpp");
    if (wpp) wpp.href = linkWpp("¡Hola! Quería saber si trabajan con mi obra social.");

    filtrar();
  }

  function renderListas() {
    initCoberturas();
    initMarcas();
    initInstagram();
    initFacebook();
    renderRedesBarra();
    $("#lista-pagos").innerHTML = FARMACIA.mediosPago.map((p) => "<li>" + p + "</li>").join("");
  }

  /* ---------- Animaciones al hacer scroll ------------------ */

  const sinMovimiento = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Cuenta de 0 hasta el número final del elemento. */
  function animarContador(el) {
    const original = el.textContent.trim();
    const destino = parseInt(original.replace(/\D/g, ""), 10);
    if (!destino || sinMovimiento()) return;
    const sufijo = original.replace(/[\d.]/g, "");
    const duracion = 1100;
    const arranque = performance.now();

    let terminado = false;
    const paso = (ahora) => {
      const t = Math.min((ahora - arranque) / duracion, 1);
      const suave = 1 - Math.pow(1 - t, 3);       // easing out-cubic
      el.textContent = Math.round(destino * suave) + sufijo;
      if (t < 1) requestAnimationFrame(paso);
      else terminado = true;
    };
    el.textContent = "0" + sufijo;
    requestAnimationFrame(paso);

    // Si el navegador frena los frames (pestaña en segundo plano, ahorro de
    // batería), igual dejamos el número final puesto.
    setTimeout(() => { if (!terminado) el.textContent = original; }, duracion + 500);
  }

  /**
   * Muestra los bloques .reveal a medida que entran en pantalla.
   * Usa un chequeo por scroll (funciona en todos los navegadores) y
   * una red de seguridad: si algo falla, a los 4 segundos se muestra
   * todo igual. Nunca puede quedar una sección invisible.
   */
  function initReveal() {
    const CONTADORES = () => document.querySelectorAll(".contador");

    /* Los números que cuentan necesitan JS igual, los revele el CSS o
       nosotros: hay que arrancarlos cuando entran en pantalla. */
    function initContadores() {
      if (sinMovimiento() || !("IntersectionObserver" in window)) {
        CONTADORES().forEach((el) => {
          const fin = parseInt(String(el.textContent).replace(/\D/g, ""), 10);
          if (!isNaN(fin)) el.dataset.listo = "1";
        });
        return;
      }
      const obs = new IntersectionObserver((entradas) => {
        entradas.forEach((e) => {
          if (!e.isIntersecting) return;
          obs.unobserve(e.target);
          animarContador(e.target);
        });
      }, { threshold: .6 });
      CONTADORES().forEach((el) => obs.observe(el));
    }

    /* Donde el navegador soporta animaciones atadas al scroll, el
       revelado lo hace el CSS: corre fuera del hilo principal y se puede
       frenar o revertir a mitad de camino. Acá solo quedan los números. */
    const conTimeline = CSS.supports && CSS.supports("animation-timeline", "view()");
    if (conTimeline && !sinMovimiento()) { initContadores(); return; }

    document.documentElement.classList.add("sin-timeline");
    initContadores();

    let pendientes = [...document.querySelectorAll(".reveal")];
    const mostrar = (el) => el.classList.add("visible");
    const mostrarTodo = () => { pendientes.forEach(mostrar); pendientes = []; };

    if (sinMovimiento()) { mostrarTodo(); return; }

    // Delay escalonado para las tarjetas de una misma grilla
    pendientes.forEach((b) => {
      const hermanos = b.parentElement ? [...b.parentElement.children].indexOf(b) : 0;
      b.style.transitionDelay = Math.min(hermanos, 6) * 70 + "ms";
    });

    const revisar = () => {
      const limite = window.innerHeight - 60;
      pendientes = pendientes.filter((el) => {
        if (el.getBoundingClientRect().top > limite) return true;
        mostrar(el);
        return false;
      });
      if (!pendientes.length) desconectar();
    };

    let pedido = null;
    const alScrollear = () => {
      if (pedido) return;
      pedido = requestAnimationFrame(() => { pedido = null; revisar(); });
    };
    const desconectar = () => {
      window.removeEventListener("scroll", alScrollear);
      window.removeEventListener("resize", alScrollear);
    };

    window.addEventListener("scroll", alScrollear, { passive: true });
    window.addEventListener("resize", alScrollear);
    revisar();                      // lo que ya se ve al cargar
    setTimeout(revisar, 300);       // por si las fuentes mueven el layout
    setTimeout(mostrarTodo, 4000);  // red de seguridad
  }

/** Refresca los carteles de abierto/cerrado. Se llama cada minuto. */
  function refrescarEstado() {
    const e = estadoActual();
    [["estado-barra", "estado-barra-texto"], [null, "hero-estado-texto"]].forEach(([cont, txt]) => {
      const t = document.getElementById(txt);
      if (!t) return;
      t.textContent = e.titulo;
      const caja = cont ? document.getElementById(cont) : t.closest(".estado");
      if (caja) {
        caja.classList.toggle("esta-abierto", e.abierto);
        caja.classList.toggle("esta-cerrado", !e.abierto);
      }
    });
    texto("hero-estado-detalle", e.detalle);

    /* El globo de al lado de Daisy dice si la farmacia está abierta:
       es lo que casi todos vienen a preguntar, y así lo ven sin abrir
       el chat. Corto, para que entre al lado de la burbuja. */
    const globo = document.getElementById("chat-badge");
    if (globo) {
      const hora = (e.detalle.match(/\d{1,2}:\d{2}/) || [""])[0];
      let corto;
      if (e.abierto && /24/.test(e.titulo)) corto = "Abierto 24 hs";
      else if (e.abierto)                    corto = hora ? "Abierto hasta " + hora : "Abierto ahora";
      else                                   corto = hora ? "Cerrado · abre " + hora : "Cerrado";
      globo.dataset.estado = corto;
      globo.classList.toggle("esta-abierto", e.abierto);
      globo.classList.toggle("esta-cerrado", !e.abierto);
      pintarGlobo();
      // El mismo texto remata el pie de página
      const pieEstado = document.getElementById("pie-estado");
      if (pieEstado) {
        pieEstado.textContent = corto;
        pieEstado.classList.toggle("esta-cerrado", !e.abierto);
        pieEstado.hidden = false;
      }
      // Arranca oculto en el HTML para no mostrarse vacio. Se muestra
      // solo si el chat no esta abierto: esto corre cada minuto y no
      // tiene que reaparecer encima de la ventana.
      const ventana = document.getElementById("chat-ventana");
      if (!ventana || ventana.hidden) globo.hidden = false;
    }
  }

  /**
   * Los datos estructurados para Google (schema.org/Pharmacy).
   *
   * En el HTML hay una copia escrita a mano para que Google la lea sin
   * correr JS. Esta función la reescribe con lo que hay en datos.json:
   * si desde el panel cambian el teléfono o los horarios, la ficha de
   * Google se entera en el próximo rastreo. Google lee JSON-LD inyectado
   * por JS, está documentado.
   */
  function pintarDatosGoogle() {
    const nodo = document.getElementById("datos-google");
    if (!nodo) return;
    const SITIO = "https://lourdesfarmacia.com.ar/";
    const DIAS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const abs = (ruta) => (ruta ? SITIO + String(ruta).replace(/^\/+/, "") : undefined);

    // Un bloque por franja horaria, agrupando los días que la comparten
    const franjas = {};
    (FARMACIA.horarios || []).forEach((h) => {
      (h.rangos || []).forEach((r) => {
        const clave = r.desde + "-" + r.hasta;
        (franjas[clave] = franjas[clave] || { dias: [], desde: r.desde, hasta: r.hasta }).dias.push(DIAS[Number(h.dia) % 7]);
      });
    });
    const horarios = Object.values(franjas).map((f) => ({
      "@type": "OpeningHoursSpecification", dayOfWeek: f.dias, opens: f.desde, closes: f.hasta
    }));

    const datos = {
      "@context": "https://schema.org",
      "@type": "Pharmacy",
      "@id": SITIO + "#farmacia",
      name: FARMACIA.nombre,
      alternateName: "Farmacia Lourdes",
      url: SITIO,
      image: abs(FARMACIA.foto),
      logo: abs(FARMACIA.logo),
      telephone: FARMACIA.telefonoLink,
      email: FARMACIA.email,
      foundingDate: FARMACIA.anioFundacion ? String(FARMACIA.anioFundacion) : undefined,
      description: FARMACIA.descripcion,
      address: {
        "@type": "PostalAddress",
        streetAddress: FARMACIA.direccion,
        addressLocality: String(FARMACIA.ciudad || "").split(",")[0].trim(),
        addressRegion: "La Rioja",
        postalCode: FARMACIA.codigoPostal ? String(FARMACIA.codigoPostal) : undefined,
        addressCountry: "AR"
      },
      geo: (FARMACIA.lat && FARMACIA.lng)
        ? { "@type": "GeoCoordinates", latitude: FARMACIA.lat, longitude: FARMACIA.lng } : undefined,
      hasMap: linkMapa(),
      openingHoursSpecification: horarios.length ? horarios : undefined,
      sameAs: [FARMACIA.instagram, FARMACIA.facebook].filter(Boolean),
      currenciesAccepted: "ARS",
      paymentAccepted: (FARMACIA.mediosPago || []).map((m) => (m && m.nombre) || m).filter(Boolean).join(", ") || undefined
    };
    nodo.textContent = JSON.stringify(datos, (k, v) => (v === undefined ? undefined : v));
  }

  /**
   * El globo de Daisy alterna dos mensajes: la invitación a preguntar
   * y el estado de la farmacia.
   *
   * Con el horario solo, el botón no decía que contesta: la cara de
   * Daisy en un círculo se leía como un adorno. Al cargar muestra
   * primero la invitación, a los seis segundos pasa al estado, y de ahí
   * alterna cada diez. Con el mouse encima queda fijo en la invitación:
   * es la señal de "esto se toca". En celular no hay mouse, y por eso
   * existe la alternancia.
   */
  const INVITACION = "¿Tenés una duda? Preguntame";
  let modoGlobo = "invitacion";

  function pintarGlobo() {
    const globo = document.getElementById("chat-badge");
    if (!globo) return;
    const texto = modoGlobo === "invitacion" ? INVITACION : (globo.dataset.estado || INVITACION);
    globo.classList.toggle("es-invitacion", modoGlobo === "invitacion");
    globo.textContent = texto;
  }

  function initGlobo() {
    const globo = document.getElementById("chat-badge");
    const burbuja = document.getElementById("chat-burbuja");
    if (!globo || !burbuja) return;

    let fijo = false;   // con el mouse encima no se alterna
    const cambiarA = (modo) => {
      if (modo === modoGlobo) return;
      modoGlobo = modo;
      if (sinMovimiento()) { pintarGlobo(); return; }
      // Fundido corto: se apaga, cambia el texto, vuelve.
      globo.classList.add("cambiando");
      setTimeout(() => { pintarGlobo(); globo.classList.remove("cambiando"); }, 180);
    };

    // Primero la invitación; a los 6 s el estado; después, cada 10 s.
    setTimeout(() => {
      if (!fijo) cambiarA("estado");
      setInterval(() => {
        if (fijo) return;
        cambiarA(modoGlobo === "estado" ? "invitacion" : "estado");
      }, 10000);
    }, 6000);

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      burbuja.addEventListener("mouseenter", () => { fijo = true; cambiarA("invitacion"); });
      burbuja.addEventListener("mouseleave", () => { fijo = false; });
    }
  }

  /**
   * Arrastrar el carrusel de servicios con el mouse.
   *
   * En celular el dedo ya lo mueve solo; en la computadora, sin esto, el
   * carrusel se ve pero no se puede correr salvo con trackpad. Se sigue
   * el puntero 1 a 1 y, al soltar, se proyecta hasta dónde iba con la
   * velocidad que traía, en vez de frenar en seco donde soltaste.
   */
  function initArrastre() {
    const cinta = document.getElementById("grilla-servicios");
    if (!cinta || !window.PointerEvent) return;

    let arrastrando = false, partida = 0, scrollPartida = 0, movido = 0;
    let historia = [];   // últimos puntos, para sacar la velocidad al soltar

    /* La misma curva de desaceleración que usa el scroll del sistema.
       Da "hasta dónde llegaría" un movimiento lanzado a esa velocidad. */
    const proyectar = (velocidad, freno) => (velocidad / 1000) * freno / (1 - freno);

    cinta.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;      // el dedo ya funciona solo
      arrastrando = true; movido = 0;
      partida = e.clientX;
      scrollPartida = cinta.scrollLeft;
      historia = [{ x: e.clientX, t: performance.now() }];
      // El imán pelea con el arrastre: se apaga mientras dura
      cinta.style.scrollSnapType = "none";
      cinta.classList.add("arrastrando");
      cinta.setPointerCapture(e.pointerId);
    });

    cinta.addEventListener("pointermove", (e) => {
      if (!arrastrando) return;
      const delta = e.clientX - partida;
      movido = Math.abs(delta);
      cinta.scrollLeft = scrollPartida - delta;   // pegado al puntero, 1 a 1
      historia.push({ x: e.clientX, t: performance.now() });
      if (historia.length > 6) historia.shift();
    });

    const soltar = (e) => {
      if (!arrastrando) return;
      arrastrando = false;
      cinta.classList.remove("arrastrando");
      try { cinta.releasePointerCapture(e.pointerId); } catch (err) { /* ya se soltó */ }

      // Velocidad de los últimos milisegundos, en px por segundo
      const a = historia[0], b = historia[historia.length - 1];
      const dt = b && a ? b.t - a.t : 0;
      const velocidad = dt > 0 ? ((b.x - a.x) / dt) * 1000 : 0;

      const destino = cinta.scrollLeft - proyectar(velocidad, .995);
      cinta.style.scrollSnapType = "";            // vuelve el imán
      cinta.scrollTo({ left: destino, behavior: sinMovimiento() ? "auto" : "smooth" });
    };

    cinta.addEventListener("pointerup", soltar);
    cinta.addEventListener("pointercancel", soltar);

    /* Si arrastraste, el "click" del final no tiene que abrir nada */
    cinta.addEventListener("click", (e) => {
      if (movido > 8) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    cinta.addEventListener("dragstart", (e) => e.preventDefault());
  }

  /* ---------- Interacciones -------------------------------- */

  /**
   * Botón de modo claro / oscuro. Arranca siempre en claro; si el
   * visitante elige oscuro, la preferencia le queda guardada en su
   * navegador. El tema se aplica en el <head> para evitar el destello.
   */
  function initTema() {
    const boton = document.getElementById("tema");
    if (!boton) return;
    const raiz = document.documentElement;

    const guardar = (valor) => {
      try {
        if (valor) localStorage.setItem("tema", valor);
        else localStorage.removeItem("tema");
      } catch (e) { /* almacenamiento bloqueado: el tema dura la visita */ }
    };

    const aplicar = (oscuro) => {
      if (oscuro) raiz.setAttribute("data-tema", "oscuro");
      else raiz.removeAttribute("data-tema");
      boton.setAttribute("aria-pressed", String(oscuro));
      boton.setAttribute("aria-label", oscuro ? "Activar modo claro" : "Activar modo oscuro");
      // El color de la barra del navegador en el celular
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", oscuro ? "#08222A" : "#64C2C8");
    };

    aplicar(raiz.getAttribute("data-tema") === "oscuro");

    boton.addEventListener("click", () => {
      const oscuro = raiz.getAttribute("data-tema") !== "oscuro";
      aplicar(oscuro);
      guardar(oscuro ? "oscuro" : null);
    });
  }

  function initNav() {
    const boton = $("#hamburguesa");
    const nav = $("#nav");
    boton.addEventListener("click", () => {
      const abierto = nav.classList.toggle("abierto");
      boton.setAttribute("aria-expanded", String(abierto));
      boton.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
    });
    nav.addEventListener("click", (e) => {
      if (e.target.tagName === "A") {
        nav.classList.remove("abierto");
        boton.setAttribute("aria-expanded", "false");
      }
    });

    const cabecera = $("#cabecera");
    const onScroll = () => cabecera.classList.toggle("pegada", window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initFormulario() {
    const form = $("#formulario");
    const msg = $("#form-msg");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const campos = ["f-nombre", "f-email", "f-mensaje"].map((id) => document.getElementById(id));
      let ok = true;
      campos.forEach((c) => {
        const vacio = !c.value.trim();
        c.classList.toggle("invalido", vacio);
        if (vacio) ok = false;
      });

      if (!ok) {
        msg.textContent = "Completá los campos obligatorios para que podamos responderte.";
        msg.className = "form-msg error";
        return;
      }

      const datos = {
        nombre: campos[0].value.trim(),
        contacto: campos[1].value.trim(),
        motivo: $("#f-motivo").value,
        mensaje: campos[2].value.trim()
      };

      if (FARMACIA.formEndpoint) {
        // Envío real (Formspree, Netlify Forms, Getform, etc.)
        msg.textContent = "Enviando…";
        msg.className = "form-msg";
        fetch(FARMACIA.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(datos)
        })
          .then((r) => {
            if (!r.ok) throw new Error("fallo");
            form.reset();
            msg.textContent = "Listo, recibimos tu consulta. Te respondemos a la brevedad.";
            msg.className = "form-msg ok";
          })
          .catch(() => {
            msg.innerHTML = 'No pudimos enviar el mensaje. Escribinos por <a href="' +
              linkWpp("¡Hola! " + datos.mensaje) + '" target="_blank" rel="noopener">WhatsApp</a>.';
            msg.className = "form-msg error";
          });
      } else {
        // Sin backend: abrimos el cliente de mail con todo precargado.
        const cuerpo =
          "Nombre: " + datos.nombre + "\n" +
          "Contacto: " + datos.contacto + "\n" +
          "Motivo: " + datos.motivo + "\n\n" + datos.mensaje;
        window.location.href = "mailto:" + FARMACIA.email +
          "?subject=" + encodeURIComponent("Consulta web — " + datos.motivo) +
          "&body=" + encodeURIComponent(cuerpo);
        msg.textContent = "Abrimos tu programa de correo con la consulta lista para enviar.";
        msg.className = "form-msg ok";
      }
    });

    form.addEventListener("input", (e) => e.target.classList.remove("invalido"));
  }

  /**
   * Destraba la página cuando el logo terminó de armarse.
   *
   * El tiempo no es arbitrario: la animación del isotipo termina a los
   * 1,17 s (el disco entra con 0,62 s de espera y dura 0,55 s), así que
   * se espera eso más un respiro. La clase la puso el script del <head>,
   * antes de pintar, para que no haya parpadeo.
   */
  function initIntro() {
    const raiz = document.documentElement;
    if (!raiz.classList.contains("intro")) return;
    const soltar = () => raiz.classList.remove("intro");
    if (sinMovimiento()) { soltar(); return; }
    setTimeout(soltar, 1350);
  }

  /* ---------- Arranque ------------------------------------- */

  renderIdentidad();
  renderContacto();
  renderServicios();
  renderHorarios();
  renderListas();
  refrescarEstado();
  initTema();
  initNav();
  initFormulario();
  initReveal();
  initArrastre();
  pintarDatosGoogle();
  initGlobo();
  initIntro();
  setInterval(refrescarEstado, 60000);

  // Lo exponemos para que el chatbot use los mismos datos y cálculos.
  window.FarmaciaUtils = {
    estadoActual, proximosTurnos, linkWpp, linkMapa,
    direccionCompleta, textoRangos, rangosDe, DIAS
  };
};
