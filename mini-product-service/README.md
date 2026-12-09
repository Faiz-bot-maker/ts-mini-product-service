# Latihan Docker & GitHub Actions

Repository ini berisi latihan penggunaan **Docker Compose**, **MySQL Database**, **Bun (TypeScript)**, serta **GitHub Actions CI**.

## Project Structure

- **`mini-product-service/`**: Microservice sederhana berbasis Bun + MySQL untuk manajemen produk.
  - REST API (Bun)
  - Database MySQL 8.4
  - Docker Compose (`compose.yaml`)
  - Testing dengan Postman
- **`.github/workflows/ci.yml`**: Pipeline GitHub Actions untuk Type Check & Docker Integration Test.

## Quick Start

```bash
cd mini-product-service
docker compose up -d
```

Akses API di `http://localhost:3000/products` atau hubungkan MySQL di `localhost:3306`.

Detail selengkapnya dapat dibaca pada [README mini-product-service](./mini-product-service/README.md).
