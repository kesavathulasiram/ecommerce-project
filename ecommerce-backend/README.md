# SKP Shopping - Backend

Spring Boot 4.1.0 REST API (Maven, Java 26) with MongoDB Atlas, BCrypt passwords and JWT login.
Main class: `ecommerce_backend.EcommerceBackendApplication`. Step-by-step setup: `../LOCAL-SETUP-GUIDE.md`.

## Run from PowerShell (alternative to IntelliJ)

```powershell
$env:MONGODB_URI   = "mongodb+srv://<user>:<password>@<cluster>.mongodb.net/ecommerce_db?retryWrites=true&w=majority"
$env:JWT_SECRET    = "<at least 32 random characters>"
$env:COOKIE_SECURE = "false"
.\mvnw.cmd spring-boot:run
```

## Build and test

```powershell
.\mvnw.cmd clean package      # compiles, runs tests, builds target\*.jar
.\mvnw.cmd test               # tests only
```

Tests: `PaymentSecurityTest` and `BusinessRulesTest` are pure unit tests. `ApiIntegrationTest` runs only when
`TEST_MONGODB_URI` is set, forces database `ecommerce_test` and drops it afterwards; it never touches `ecommerce_db`.
NOTE: this code was written without being able to download Maven dependencies, so it has not been compiled yet. See `../TESTING-REPORT.md`.

## Configuration

See `.env.example` for every variable. `JWT_SECRET` has no default on purpose: the app refuses to start without it.

## Folder map

`controller/` REST endpoints, `service/` business rules (stock checks, order lifecycle, reviews), `repository/` MongoDB access,
`model/` documents, `dto/` request/response shapes, `security/` + `config/` JWT, CORS, admin bootstrap.
Endpoint list: `../API-DOCUMENTATION.md`.
