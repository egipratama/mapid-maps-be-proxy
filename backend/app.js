import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";

const fastify = Fastify({ logger: true });

await fastify.register(cors, { origin: "*" });

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || "0.0.0.0";
const MAPID_KEY = process.env.MAPID_API_KEY;
const MAPID_BASE_URL = "https://basemap.mapid.io";
const MY_BACKEND_URL = `http://localhost:${PORT}`;

/**
 * 1. Endpoint Proxy untuk Style JSON
 */
fastify.get("/api/map/style.json", async (request, reply) => {
  try {
    // Ambil style asli dari Mapid
    const response = await fetch(
      `${MAPID_BASE_URL}/styles/street-2d-building/style.json?key=${MAPID_KEY}`,
    );
    const data = await response.json();

    // MANIPULASI URL: Ganti semua referensi server Mapid dengan server kita
    // Ini memastikan MapLibre akan mencari tiles ke backend ini, bukan ke Mapid langsung
    let styleString = JSON.stringify(data);
    styleString = styleString.replace(
      new RegExp(MAPID_BASE_URL, "g"),
      `${MY_BACKEND_URL}/api/map/proxy`,
    );

    reply.type("application/json").send(JSON.parse(styleString));
  } catch (error) {
    fastify.log.error(error);
    reply.code(500).send({ error: "Gagal mengambil style peta" });
  }
});

/**
 * 2. Endpoint Proxy Utama untuk Tiles (pbf/png), Sprite, dan Glyphs (pbf)
 * Menangkap pola rute secara dinamis menggunakan wildcard '*'
 */
fastify.get("/api/map/proxy/*", async (request, reply) => {
  try {
    // Menangkap sisa path URL (misal: /tiles/v1/12/3241/2134.pbf)
    const path = request.params["*"];
    const targetUrl = `${MAPID_BASE_URL}/${path}?key=${MAPID_KEY}`;

    // Fetch data biner/vektor dari Mapid
    const response = await fetch(targetUrl);
    const arrayBuffer = await response.arrayBuffer();

    // Meneruskan Header Content-Type sangat penting agar MapLibre
    // tahu apakah ini vektor (.pbf), gambar (.png), atau json.
    reply.type(response.headers.get("content-type"));

    // Atur header Cache-Control agar browser frontend menyimpannya
    // Ini mengurangi beban request berulang ke backend Anda.
    reply.header("Cache-Control", "public, max-age=86400"); // Cache 1 hari

    return Buffer.from(arrayBuffer);
  } catch (error) {
    fastify.log.error(error);
    reply.code(500).send({ error: "Gagal mengambil resource peta" });
  }
});

// Jalankan server
await fastify.listen({ port: PORT, host: HOST });
console.log(`Proxy Server berjalan di http://${HOST}:${PORT}`);
