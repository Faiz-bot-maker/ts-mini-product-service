import mysql, { type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

type Product = {
  id: number;
  name: string;
  price: number;
  created_at?: string;
};

const PORT = Number(Bun.env.PORT ?? 3000);

const pool = mysql.createPool({
  host: Bun.env.DB_HOST ?? "127.0.0.1",
  port: Number(Bun.env.DB_PORT ?? 3306),
  user: Bun.env.DB_USER ?? "toko_app",
  password: Bun.env.DB_PASSWORD ?? "toko_password",
  database: Bun.env.DB_NAME ?? "toko",
  waitForConnections: true,
  connectionLimit: 10,
  // Hanya untuk jaringan Compose lokal; gunakan TLS di production.
  allowPublicKeyRetrieval: Bun.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
});

async function waitForDatabase(attempts = 20): Promise<void> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const connection = await pool.getConnection();
      await connection.ping();
      connection.release();
      console.log("MySQL tersambung");
      return;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.warn(`MySQL belum siap (${attempt}/${attempts}), retry...`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

await waitForDatabase();

const server = Bun.serve({
  hostname: "0.0.0.0",
  port: PORT,
  async fetch(request) {
    const url = new URL(request.url);

    try {
      if (url.pathname === "/healthz") {
        return json({ status: "ok" });
      }

      if (url.pathname === "/products" && request.method === "GET") {
        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT id, name, price, created_at FROM products ORDER BY id",
        );
        return json(rows);
      }

      if (url.pathname === "/products" && request.method === "POST") {
        const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

        if (!body || typeof body.name !== "string" || body.name.trim() === "") {
          return json({ error: "name wajib diisi" }, 400);
        }

        const price = Number(body.price);
        if (!Number.isFinite(price) || price < 0) {
          return json({ error: "price harus angka >= 0" }, 400);
        }

        const [result] = await pool.query<ResultSetHeader>(
          "INSERT INTO products (name, price) VALUES (?, ?)",
          [body.name.trim(), price],
        );
        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT id, name, price, created_at FROM products WHERE id = ?",
          [result.insertId],
        );

        return json(rows[0] ?? null, 201);
      }

      const match = url.pathname.match(/^\/products\/(\d+)$/);
      if (match && request.method === "GET") {
        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT id, name, price, created_at FROM products WHERE id = ?",
          [Number(match[1])],
        );

        const product = rows[0] as Product | undefined;
        if (!product) {
          return json({ error: "Product tidak ditemukan" }, 404);
        }
        return json(product);
      }

      return json({ error: "Not found" }, 404);
    } catch (error) {
      console.error(error);
      return json({ error: "Internal server error" }, 500);
    }
  },
});

console.log(`menyala di : http://${server.hostname}:${server.port}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    console.log(`Menerima ${signal}, menutup koneksi...`);
    server.stop();
    await pool.end();
    process.exit(0);
  });
}
