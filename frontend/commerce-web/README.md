# Commerce Web

The Angular frontend lives in this directory. The storefront at `/catalog`
reads the product catalog from Inventory Service. `/admin` opens the
administration shell.

## Development

Use the Node.js version in `.node-version` with npm 11.19.1.
The project uses its local Angular CLI. On macOS or Linux, use `npm` in
place of `npm.cmd`.

From the repository root, start PostgreSQL and Inventory Service in a
PowerShell terminal.

```powershell
docker compose -f infrastructure/docker-compose.yml up -d inventory-db
cd services/inventory-service
.\mvnw.cmd spring-boot:run
```

In a second terminal, start Angular.

```powershell
cd frontend/commerce-web
npm.cmd ci
npm.cmd start
```

Open [the catalog](http://localhost:4200/catalog). It shows products returned
by Inventory Service or an empty state when the database has no products.

## API routing

Angular uses the relative base path `/api/v1`. During development, the proxy
sends product, stock, and reservation requests to port 8082 and customer
requests to port 8080. If a local service uses a different port, update its
target in `proxy.conf.json` and restart the dev server.

The proxy applies to development only. A deployment must serve `/api/v1`
through the gateway or a reverse proxy on the application's origin and
route frontend deep links to `index.html`.

## HTTP communication

Feature API services use the same-origin `/api/v1` path for products,
inventory, reservations, and customers. The catalog facade owns request
state and translates an `ApiError` into display text. Forms can read server
validation messages with `error.fieldErrors.get(field)`.

The HTTP pipeline retries GET and HEAD requests and keyed reservation creation
after a network failure or HTTP 429, 502, 503, or 504. It makes up to two retries,
with 250 ms and 500 ms waits when the server provides no valid `Retry-After`.
A server-directed wait above five seconds surfaces the error to the caller.

Create a reservation with `ReservationsApi.createReservation(request, key)`.
Generate and retain the key before submitting and reuse it with the same request
values if the outcome is unknown. The response exposes `Location` and
`Idempotency-Replayed`. On `concurrent-modification`, fetch the resource again
before offering a new submission. On `idempotency-conflict`, check the original
operation and its payload.

Each logical HTTP request carries an `X-Correlation-ID` that stays stable across
automatic retries. Configure the gateway to forward it upstream and preserve any
echoed response header. `ApiError.correlationId` exposes the server-provided
identifier when available and falls back to the sent identifier.

## Checks

Run from this directory.

```powershell
npm.cmd run format:check
npm.cmd run lint
npm.cmd test
npm.cmd run build -- --configuration development
npm.cmd run build
```

The production build is written to `dist/commerce-web/browser`. Vitest checks
routing and catalog loading, empty results, and recovery after a failed
request. The frontend GitHub Actions workflow runs formatting, lint, tests,
and the production build from the lockfile.
