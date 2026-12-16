/* ============================================================
   CARGADOR

   Trae datos.json y recién ahí arma la página. Los datos viven
   en JSON para que se puedan editar desde el panel de
   administración.

   Efecto secundario a tener en cuenta: al leer un archivo con
   fetch, el sitio necesita estar servido. Abrir index.html con
   doble clic ya no alcanza; hay que levantar un servidor local
   o entrar por la dirección publicada.
   ============================================================ */
(function () {
  "use strict";

  /** Mensaje visible si los datos no llegan, para no dejar la página en blanco. */
  function avisarFalla(detalle) {
    console.error("No se pudieron cargar los datos:", detalle);
    const caja = document.createElement("div");
    caja.setAttribute("role", "alert");
    caja.style.cssText =
      "margin:14vh auto;max-width:560px;padding:2rem;text-align:center;" +
      "font-family:system-ui,sans-serif;color:#17383D;line-height:1.6";
    caja.innerHTML =
      '<h1 style="font-size:1.4rem;margin-bottom:.6rem">No pudimos cargar la página</h1>' +
      '<p style="color:#5F8189">Probá recargar. Si sigue igual, escribinos por WhatsApp ' +
      'o llamanos, que te atendemos igual.</p>';
    const main = document.getElementById("contenido");
    if (main) main.prepend(caja);
    else document.body.prepend(caja);
  }

  // ?v= para que al publicar cambios nadie quede con los datos viejos
  // guardados en el caché del navegador.
  fetch("datos.json?v=5", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (datos) {
      // Lo dejamos accesible por si hace falta mirarlo desde la consola
      window.FARMACIA = datos;
      if (typeof window.iniciarApp === "function") window.iniciarApp(datos);
      // El chatbot va después: usa lo que app.js deja en window.FarmaciaUtils
      if (typeof window.iniciarChatbot === "function") window.iniciarChatbot(datos);
    })
    .catch(avisarFalla);
})();
