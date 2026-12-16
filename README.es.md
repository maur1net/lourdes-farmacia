# Lourdes Farmacia

[English](README.md) · **Español**

Sitio web de una farmacia real e independiente de Aimogasta, La Rioja (Argentina), con un panel de contenido para que los dueños actualicen horarios, turnos de guardia y el resto de la información sin tocar código.

**Sitio en vivo:** [lourdesfarmacia.com.ar](https://lourdesfarmacia.com.ar)

> El teléfono, el mail y el nombre de la directora técnica de este repositorio son datos de ejemplo. Todo lo demás coincide con el sitio en producción.

## Capturas

| Portada (computadora) | Asistente (celular) |
|---|---|
| ![Portada en computadora](docs/screenshots/home-desktop.png) | ![Asistente Daisy en celular](docs/screenshots/assistant-mobile.png) |

| Horarios y turnos | Panel de administración |
|---|---|
| ![Horarios de la semana y turnos de guardia](docs/screenshots/hours.png) | ![Panel de Decap CMS](docs/screenshots/admin-panel.png) |

## Funcionalidades

- **Panel de administración con Decap CMS.** La farmacia edita horarios, turnos de guardia, servicios, marcas, obras sociales con sus logos y publicaciones de Instagram desde `/admin`. Cada cambio guardado es un commit en GitHub, y Netlify vuelve a publicar el sitio. El acceso es solo por invitación, con Netlify Identity.
- **Indicador de abierto o cerrado en tiempo real.** La portada, el pie y el botón del chat muestran si la farmacia está abierta y hasta qué hora. Se calcula en el navegador a partir de los horarios de la semana y las fechas de turno, y se actualiza cada minuto.
- **Asistente virtual basado en reglas.** "Daisy" responde las consultas frecuentes (horarios, obras sociales, recetas, stock, cómo llegar) reconociendo palabras clave en 16 temas. Cada respuesta termina con una acción, como abrir WhatsApp con el mensaje ya escrito o abrir el mapa. No usa servidor ni tiene costo de API.
- **Integración con WhatsApp y Google Maps.** Enlaces que abren el chat con el mensaje precargado, un botón flotante de WhatsApp, un mapa embebido y enlaces para llegar.
- **SEO técnico.** Datos estructurados `schema.org/Pharmacy` (dirección, coordenadas, horarios, teléfono, redes) sincronizados con el contenido, `sitemap.xml`, `robots.txt`, URL canónica, etiquetas Open Graph y redirección 301 del subdominio de Netlify al dominio propio.
- **Buscador de obras sociales.** Filtra mientras se escribe, sin importar tildes ni mayúsculas. Cada obra social muestra su logo y, si falta la imagen, sus iniciales.
- **Identidad de marca.** El logo se anima con la "L" y la "F" uniéndose. Los trazos se extrajeron como vectores del PDF del manual de marca del cliente.
- **Detalles de interfaz.** Animaciones ligadas al scroll con CSS y respaldo para navegadores viejos, carrusel que se arrastra con inercia, modo oscuro y respeto por la preferencia de movimiento reducido del sistema.

## Tecnologías

| Área | Herramientas |
|---|---|
| Frontend | HTML5, CSS3 (Grid, Flexbox, custom properties, animaciones ligadas al scroll), JavaScript sin frameworks (ES6+), SVG |
| Contenido | Decap CMS, Netlify Identity, Git Gateway, JSON |
| Hosting | Netlify (despliegue continuo desde GitHub), Netlify DNS, Let's Encrypt |
| SEO | schema.org JSON-LD, sitemap, robots.txt, Open Graph, Google Search Console |
| Herramientas | Git, Python (Pillow y PyMuPDF para imágenes y vectores) |

El sitio no usa frameworks, ni paso de compilación, ni dependencias de npm.

## Estructura

```
index.html          Estructura de la página, metadatos SEO y datos estructurados
datos.json          Todo el contenido de la farmacia (lo edita el panel)
css/estilos.css     Todos los estilos; colores y medidas en variables de :root
js/cargar.js        Carga datos.json y después arranca la página
js/app.js           Arma la página: horarios, estado abierto/cerrado, contacto, mapa, animaciones
js/chatbot.js       El asistente basado en reglas
admin/              Panel de Decap CMS (index.html + config.yml)
img/                Logos, fotos e íconos
netlify.toml        Publicación, encabezado noindex del panel y redirección del dominio
```

## Correrlo en local

La página carga `datos.json` con `fetch`, así que necesita un servidor. Abrir `index.html` con doble clic no alcanza.

```bash
python -m http.server 8010
```

Después abrí `http://localhost:8010`.

Para probar el panel sin iniciar sesión, corré el backend local de Decap en otra terminal y abrí `http://localhost:8010/admin/`. Los cambios se escriben directo en tu `datos.json` local.

```bash
npx decap-server
```

## Despliegue

1. **Netlify.** Conectar el repositorio de GitHub. No hay comando de compilación y la carpeta a publicar es la raíz del repositorio (ver `netlify.toml`). Cada push a `main` publica el sitio.
2. **Panel de administración.** En Netlify, activar Identity, dejar el registro solo por invitación y activar Git Gateway. Invitar a las personas que van a editar el contenido.
3. **Dominio y DNS.** Agregar el dominio propio en Netlify y usar Netlify DNS. Netlify da cuatro servidores de nombres. El dominio `.com.ar` está registrado en NIC Argentina, donde se delega a esos servidores.
4. **HTTPS.** Netlify emite y renueva solo un certificado de Let's Encrypt cuando el DNS resuelve. El subdominio `www` y el de Netlify redirigen al dominio principal.

## Licencia

El código se publica bajo la [licencia MIT](LICENSE).

La licencia MIT cubre solo el código. El nombre, el logo y las fotos de la farmacia pertenecen a Lourdes Farmacia. Los logos de obras sociales y de marcas son marcas registradas de sus dueños. El logo de OSDE proviene de Wikimedia Commons, bajo licencia CC BY-SA 4.0. Ninguno de estos recursos está cubierto por la licencia MIT.

## Autor

Diseñado y desarrollado por Mauricio Herrera, con desarrollo asistido por IA usando Claude Code.
