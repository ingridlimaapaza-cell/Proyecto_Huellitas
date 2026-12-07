/*script.js*/

"use strict";

/* =====================================================
   1. ELEMENTOS DEL HTML
   ===================================================== */

// Sección donde se encuentra la API.
const seccionAdopcion = document.getElementById("adopcion");

// Contenedor de las tarjetas de animales.
const listaAnimales = document.getElementById("lista-animales");

// Elementos para mostrar mensajes.
const mensajeCarga = document.getElementById("mensaje-carga");
const mensajeError = document.getElementById("mensaje-error");
const textoError = document.getElementById("texto-error");

// Formulario y campo de búsqueda.
const formularioBusqueda = document.getElementById("formulario-busqueda");
const campoBusqueda = document.getElementById("buscar-animal");

// Botones del tema y de reintento.
const botonTema = document.getElementById("cambiar-tema");
const botonReintentar = document.getElementById("reintentar-carga");

// Botones de categorías.
const botonesFiltro = document.querySelectorAll("[data-filtro]");

// Contenedor de favoritos.
const listaFavoritos = document.getElementById("lista-favoritos");


/* =====================================================
   2. VARIABLES
   ===================================================== */

// Aquí se almacenarán todos los animales recibidos de la API.
let animales = [];

// Aquí estarán los animales que cumplen los filtros.
let animalesFiltradosActuales = [];

// Categoría seleccionada.
let categoriaSeleccionada = "todos";

// Posición actual del mazo.
let indiceMazo = 0;

// Set almacena los identificadores de los favoritos.
const favoritos = new Set();


/* =====================================================
   3. FUNCIONES AUXILIARES
   ===================================================== */

// Convierte caracteres especiales en entidades HTML
// para evitar que los datos se interpreten como etiquetas.

function escaparHTML(valor) {

    return String(valor ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}


// Normaliza textos.
// Elimina tildes y convierte todo a minúsculas.

function normalizar(valor) {

    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}


// Comprueba que una dirección web utilice HTTP o HTTPS.

function obtenerURLSegura(valor) {

    try {

        const url = new URL(String(valor));

        if (url.protocol === "https:" || url.protocol === "http:") {
            return url.href;
        }

        return "";

    } catch {

        return "";

    }

}


// Obtiene una imagen válida o una cadena vacía.

function obtenerImagen(animal) {

    return obtenerURLSegura(animal.imagen);

}


/* =====================================================
   4. VENTANA DE DETALLES
   ===================================================== */

// Crea la ventana emergente solamente una vez.

function crearVentanaDetalles() {

    let ventana = document.querySelector(".ventana-detalles");

    if (ventana) {
        return ventana;
    }

    ventana = document.createElement("dialog");

    ventana.className = "ventana-detalles";

    ventana.setAttribute("aria-labelledby", "detalle-nombre");

    ventana.innerHTML = `

        <div class="ventana-detalles__contenido">

            <button
                class="ventana-detalles__cerrar"
                type="button"
                aria-label="Cerrar detalles"
            >
                ×
            </button>

            <img
                class="ventana-detalles__imagen"
                alt=""
                hidden
            >

            <h2
                class="ventana-detalles__nombre"
                id="detalle-nombre"
            ></h2>

            <p class="ventana-detalles__tipo"></p>

            <p class="ventana-detalles__edad"></p>

            <p class="ventana-detalles__genero"></p>

            <p class="ventana-detalles__ubicacion"></p>

            <a
                class="ventana-detalles__enlace"
                target="_blank"
                rel="noopener noreferrer"
                hidden
            >
                Ver publicación original
            </a>

        </div>

    `;

    document.body.appendChild(ventana);


    // Cerrar la ventana con el botón X.

    ventana.querySelector(".ventana-detalles__cerrar")
        .addEventListener("click", () => {

            ventana.close();

        });


    // Cerrar al hacer clic fuera del contenido.

    ventana.addEventListener("click", (evento) => {

        if (evento.target === ventana) {
            ventana.close();
        }

    });


    return ventana;

}


/* =====================================================
   5. MOSTRAR DETALLES DE UN ANIMAL
   ===================================================== */

function mostrarDetalles(idAnimal) {

    // Buscamos el animal seleccionado.

    const animal = animales.find((item) =>
        String(item.id) === String(idAnimal)
    );

    if (!animal) {
        return;
    }


    const ventana = crearVentanaDetalles();

    const imagen = ventana.querySelector(".ventana-detalles__imagen");

    const enlace = ventana.querySelector(".ventana-detalles__enlace");


    // Nombre.

    ventana.querySelector(".ventana-detalles__nombre").textContent =
        animal.nombre || "Animal sin nombre";


    // Tipo.

    ventana.querySelector(".ventana-detalles__tipo").textContent =
        `Tipo: ${animal.tipo || "No informado"}`;


    // Edad.

    ventana.querySelector(".ventana-detalles__edad").textContent =
        `Edad: ${animal.edad || "No informada"}`;


    // Género.

    ventana.querySelector(".ventana-detalles__genero").textContent =
        `Género: ${animal.genero || "No informado"}`;


    // Ubicación.

    const ubicacion = [
        animal.comuna,
        animal.region
    ].filter(Boolean).join(", ");


    ventana.querySelector(".ventana-detalles__ubicacion").textContent =
        `Ubicación: ${ubicacion || "No informada"}`;


    // Fotografía.

    const imagenURL = obtenerImagen(animal);

    if (imagenURL) {

        imagen.src = imagenURL;

        imagen.alt = `Fotografía de ${animal.nombre || "un animal"}`;

        imagen.hidden = false;

        imagen.onerror = () => {

            imagen.hidden = true;

        };

    } else {

        imagen.removeAttribute("src");

        imagen.hidden = true;

    }


    // Publicación original.

    const urlOriginal = obtenerURLSegura(animal.url);

    if (urlOriginal) {

        enlace.href = urlOriginal;

        enlace.hidden = false;

    } else {

        enlace.removeAttribute("href");

        enlace.hidden = true;

    }


    // Mostrar ventana.

    if (!ventana.open) {

        ventana.showModal();

    }

}


/* =====================================================
   6. CREAR TARJETAS DE ANIMALES
   ===================================================== */

function crearTarjeta(animal, posicion) {

    // Datos del animal.

    const id = escaparHTML(animal.id);

    const nombre = escaparHTML(
        animal.nombre || "Animal sin nombre"
    );

    const tipo = escaparHTML(
        animal.tipo || "Animal"
    );

    const edad = escaparHTML(
        animal.edad || "Edad no informada"
    );

    const ubicacion = escaparHTML(
        [animal.comuna, animal.region]
            .filter(Boolean)
            .join(", ") || "Ubicación no informada"
    );


    // Comprobar si está en favoritos.

    const esFavorito = favoritos.has(String(animal.id));


    // Obtener fotografía.

    const imagenURL = obtenerImagen(animal);


    let imagenHTML;

    if (imagenURL) {

        imagenHTML = `

            <img
                src="${escaparHTML(imagenURL)}"
                alt="Fotografía de ${nombre}"
                loading="lazy"
            >

        `;

    } else {

        imagenHTML = `

            <div
                class="adopcion__imagen-sin-foto"
                role="img"
                aria-label="Sin fotografía disponible"
            >
                🐾
                <span>Sin fotografía</span>
            </div>

        `;

    }


    // Enlace a la publicación original.

    const urlOriginal = obtenerURLSegura(animal.url);

    const enlaceHTML = urlOriginal
        ? `

            <a
                class="adopcion__enlace-original"
                href="${escaparHTML(urlOriginal)}"
                target="_blank"
                rel="noopener noreferrer"
            >
                Ver publicación original →
            </a>

        `
        : "";


    // Crear elemento HTML.

    const tarjeta = document.createElement("article");

    tarjeta.className = "adopcion__tarjeta-animal";

    tarjeta.dataset.idAnimal = id;

    tarjeta.dataset.posicion = String(posicion);


    // Contenido de la tarjeta.

    tarjeta.innerHTML = `

        <button
            class="adopcion__boton-favorito"
            type="button"
            data-accion="favorito"
            data-id="${id}"
            aria-pressed="${esFavorito}"
            aria-label="${esFavorito ? "Quitar de favoritos" : "Agregar a favoritos"}"
        >
            ${esFavorito ? "♥" : "♡"}
        </button>

        ${imagenHTML}

        <span class="adopcion__etiqueta">
            ${tipo}
        </span>

        <h3>${nombre}</h3>

        <p>
            <strong>Edad:</strong> ${edad}
        </p>

        <p>
            <strong>Ubicación:</strong> ${ubicacion}
        </p>

        <div class="adopcion__acciones-tarjeta">

            <button
                class="adopcion__boton-anterior"
                type="button"
                data-accion="anterior"
            >
                ← Anterior
            </button>

            <button
                class="adopcion__boton-detalles"
                type="button"
                data-accion="detalles"
                data-id="${id}"
            >
                Detalles
            </button>

            <button
                class="adopcion__boton-siguiente"
                type="button"
                data-accion="siguiente"
            >
                Siguiente →
            </button>

        </div>

        ${enlaceHTML}

    `;


    // Devolver tarjeta creada.

    return tarjeta;

}


/* =====================================================
   7. MOSTRAR FAVORITOS
   ===================================================== */

function mostrarFavoritos() {

    listaFavoritos.replaceChildren();


    // Obtener animales guardados.

    const animalesFavoritos = animales.filter((animal) =>
        favoritos.has(String(animal.id))
    );


    // Comprobar si existen favoritos.

    if (animalesFavoritos.length === 0) {

        const mensaje = document.createElement("p");

        mensaje.className = "favoritos__vacio";

        mensaje.textContent =
            "Todavía no tienes favoritos. ¡Ve a conocer a nuestros peluditos!";

        listaFavoritos.appendChild(mensaje);

        return;

    }


    // Recorrer los favoritos.

    animalesFavoritos.forEach((animal) => {

        const tarjeta = document.createElement("article");

        tarjeta.className = "favoritos__tarjeta";


        const nombre = escaparHTML(
            animal.nombre || "Sin nombre"
        );

        const tipo = escaparHTML(
            animal.tipo || "Animal"
        );

        const edad = escaparHTML(
            animal.edad || "No informada"
        );

        const imagenURL = obtenerImagen(animal);


        // Imagen o fotografía alternativa.

        const imagenHTML = imagenURL
            ? `

                <img
                    class="favoritos__imagen"
                    src="${escaparHTML(imagenURL)}"
                    alt="Fotografía de ${nombre}"
                    loading="lazy"
                >

            `
            : `

                <div class="favoritos__imagen adopcion__imagen-sin-foto">
                    🐾
                    <span>Sin fotografía</span>
                </div>

            `;


        tarjeta.innerHTML = `

            ${imagenHTML}

            <span class="adopcion__etiqueta">
                ${tipo}
            </span>

            <h3 class="favoritos__nombre">
                ${nombre}
            </h3>

            <p class="favoritos__detalle">
                Edad: ${edad}
            </p>

            <button
                class="adopcion__boton-detalles"
                type="button"
                data-accion="detalles"
                data-id="${escaparHTML(animal.id)}"
            >
                Ver detalles
            </button>

        `;


        listaFavoritos.appendChild(tarjeta);

    });

}


/* =====================================================
   8. FILTRAR ANIMALES
   ===================================================== */

function obtenerAnimalesFiltrados() {

    // Texto escrito en el buscador.

    const busqueda = normalizar(campoBusqueda.value);


    // Filtrar animales.

    return animales.filter((animal) => {

        // Comprobar disponibilidad para adopción.

        const disponible =
            normalizar(animal.estado) === "adopcion";


        // Tipo de animal.

        const tipo = normalizar(animal.tipo);


        // Comprobar categoría seleccionada.

        const coincideCategoria =
            categoriaSeleccionada === "todos" ||
            tipo.includes(categoriaSeleccionada);


        // Comprobar nombre.

        const coincideNombre =
            normalizar(animal.nombre).includes(busqueda);


        return disponible &&
            coincideCategoria &&
            coincideNombre;

    });

}


/* =====================================================
   9. MOSTRAR ANIMALES EN EL MAZO
   ===================================================== */

function mostrarAnimales(reiniciarMazo = false) {

    // Actualizar animales filtrados.

    animalesFiltradosActuales = obtenerAnimalesFiltrados();


    // Reiniciar posición cuando sea necesario.

    if (reiniciarMazo) {

        indiceMazo = 0;

    }


    // Evitar posiciones fuera del arreglo.

    if (indiceMazo >= animalesFiltradosActuales.length) {

        indiceMazo = 0;

    }


    // Limpiar tarjetas anteriores.

    listaAnimales.replaceChildren();


    // Si no existen resultados.

    if (animalesFiltradosActuales.length === 0) {

        const mensaje = document.createElement("p");

        mensaje.className = "adopcion__mensaje-vacio";

        mensaje.textContent =
            "No encontramos animalitos con esos criterios. Prueba otra búsqueda o categoría.";

        listaAnimales.appendChild(mensaje);

        return;

    }


    // Mostrar máximo tres tarjetas superpuestas.

    const cantidad = Math.min(
        3,
        animalesFiltradosActuales.length
    );


    for (let posicion = 0; posicion < cantidad; posicion++) {

        const indice =
            (indiceMazo + posicion) %
            animalesFiltradosActuales.length;


        const animal = animalesFiltradosActuales[indice];


        const tarjeta = crearTarjeta(animal, posicion);


        listaAnimales.appendChild(tarjeta);

    }

}


/* =====================================================
   10. CARGAR ANIMALES DESDE HUACHITOS
   ===================================================== */

async function cargarAnimales() {

    // Mostrar mensaje de carga.

    mensajeCarga.hidden = false;

    mensajeError.hidden = true;

    mensajeCarga.textContent =
        "Buscando nuevas huellitas para ti...";


    listaAnimales.replaceChildren();


    try {

        // Solicitar información a la API.

        const respuesta = await fetch(
            seccionAdopcion.dataset.apiUrl
        );


        // Comprobar respuesta.

        if (!respuesta.ok) {

            throw new Error(
                `Error HTTP: ${respuesta.status}`
            );

        }


        // Convertir respuesta a JSON.

        const resultado = await respuesta.json();


        // Comprobar estructura de los datos.

        if (!resultado || !Array.isArray(resultado.data)) {

            throw new Error(
                "El formato de respuesta no es válido."
            );

        }


        // Guardar animales.

        animales = resultado.data;


        // Reiniciar mazo.

        indiceMazo = 0;


        // Mostrar animales y favoritos.

        mostrarAnimales(true);

        mostrarFavoritos();


        // Ocultar mensaje de carga.

        mensajeCarga.hidden = true;


    } catch (error) {

        console.error(
            "Error al cargar los animales:",
            error
        );


        mensajeCarga.hidden = true;

        mensajeError.hidden = false;

        textoError.textContent =
            "No pudimos cargar los perfiles. Comprueba tu conexión e inténtalo nuevamente.";

    }

}


/* =====================================================
   11. CAMBIAR MODO CLARO Y OSCURO
   ===================================================== */

function cambiarTema() {

    // Alternar clase del body.

    const oscuro = document.body.classList.toggle(
        "modo-oscuro"
    );


    // Actualizar estado del botón.

    botonTema.setAttribute(
        "aria-pressed",
        String(oscuro)
    );


    // Cambiar símbolo.

    botonTema.textContent = oscuro ? "☀" : "☾";

}


/* =====================================================
   12. EVENTO DEL BUSCADOR
   ===================================================== */

formularioBusqueda.addEventListener("submit", (evento) => {

    evento.preventDefault();

    mostrarAnimales(true);

});


/* =====================================================
   13. EVENTOS DE LOS FILTROS
   ===================================================== */

botonesFiltro.forEach((boton) => {

    boton.addEventListener("click", () => {

        // Guardar categoría seleccionada.

        categoriaSeleccionada = boton.dataset.filtro;


        // Actualizar apariencia de los botones.

        botonesFiltro.forEach((otro) => {

            const activo = otro === boton;


            otro.classList.toggle(
                "categorias__boton--activo",
                activo
            );


            otro.setAttribute(
                "aria-pressed",
                String(activo)
            );

        });


        // Actualizar tarjetas.

        mostrarAnimales(true);

    });

});


/* =====================================================
   14. EVENTOS DE LAS TARJETAS
   ===================================================== */

listaAnimales.addEventListener("click", (evento) => {

    // Identificar botón presionado.

    const boton = evento.target.closest(
        "button[data-accion]"
    );


    if (!boton) {
        return;
    }


    const accion = boton.dataset.accion;


    // SIGUIENTE.

    if (accion === "siguiente") {

        if (animalesFiltradosActuales.length > 1) {

            indiceMazo =
                (indiceMazo + 1) %
                animalesFiltradosActuales.length;

            mostrarAnimales();

        }

        return;

    }


    // ANTERIOR.

    if (accion === "anterior") {

        if (animalesFiltradosActuales.length > 1) {

            indiceMazo =
                (indiceMazo - 1 +
                animalesFiltradosActuales.length) %
                animalesFiltradosActuales.length;

            mostrarAnimales();

        }

        return;

    }


    // FAVORITOS.

    if (accion === "favorito") {

        const id = String(boton.dataset.id);


        if (favoritos.has(id)) {

            favoritos.delete(id);

        } else {

            favoritos.add(id);

        }


        mostrarAnimales();

        mostrarFavoritos();

        return;

    }


    // DETALLES.

    if (accion === "detalles") {

        mostrarDetalles(boton.dataset.id);

    }

});


/* =====================================================
   15. EVENTOS DE LOS FAVORITOS
   ===================================================== */

listaFavoritos.addEventListener("click", (evento) => {

    const boton = evento.target.closest(
        "button[data-accion]"
    );


    if (!boton) {
        return;
    }


    if (boton.dataset.accion === "detalles") {

        mostrarDetalles(boton.dataset.id);

    }

});


/* =====================================================
   16. EVENTOS GENERALES
   ===================================================== */

// Cambiar tema.

botonTema.addEventListener(
    "click",
    cambiarTema
);


// Volver a cargar animales.

botonReintentar.addEventListener(
    "click",
    cargarAnimales
);


/* =====================================================
   17. INICIAR LA PÁGINA
   ===================================================== */

// Cargar animales al abrir la página.

cargarAnimales();