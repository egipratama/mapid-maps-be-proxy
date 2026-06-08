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

function rewriteJsonUrls(body) {
  let str = typeof body === "string" ? body : JSON.stringify(body);
  str = str.replace(
    new RegExp(MAPID_BASE_URL, "g"),
    `${MY_BACKEND_URL}/api/map/proxy`,
  );
  str = str.replace(/\?key=\w+/g, "");
  return JSON.parse(str);
}

fastify.get("/api/map/style.json", async (request, reply) => {
  try {
    const response = await fetch(
      `${MAPID_BASE_URL}/styles/street-2d-building/style.json?key=${MAPID_KEY}`,
    );
    const data = await response.json();
    const rewritten = rewriteJsonUrls(data);
    reply.type("application/json").send(rewritten);
  } catch (error) {
    fastify.log.error(error);
    reply.code(500).send({ error: "Gagal mengambil style peta" });
  }
});

/**
 * Endpoint Proxy Utama untuk Tiles (pbf/png), Sprite, dan Glyphs (pbf)
 * Menangkap pola rute secara dinamis menggunakan wildcard '*'
 */
fastify.get("/api/map/proxy/*", async (request, reply) => {
  try {
    const path = request.params["*"];
    const targetUrl = `${MAPID_BASE_URL}/${path}?key=${MAPID_KEY}`;

    const response = await fetch(targetUrl);
    const contentType = response.headers.get("content-type") || "";

    // Atur header Cache-Control agar browser frontend menyimpannya
    reply.header("Cache-Control", "public, max-age=86400");

    if (contentType.includes("json")) {
      const data = await response.json();
      const rewritten = rewriteJsonUrls(data);
      reply.type("application/json").send(rewritten);
    } else {
      const arrayBuffer = await response.arrayBuffer();
      reply.type(contentType).send(Buffer.from(arrayBuffer));
    }
  } catch (error) {
    fastify.log.error(error);
    reply.code(500).send({ error: "Gagal mengambil resource peta" });
  }
});

// Jalankan server
await fastify.listen({ port: PORT, host: HOST });
console.log(`Proxy Server berjalan di http://${HOST}:${PORT}`);
