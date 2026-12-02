# Integrated Performance

## Run locally

If the app is already running, open **http://localhost:5273**.

Otherwise, install the .NET 9 SDK and Node.js 20.19+ or 22.12+, and connect to the corporate network or VPN. Open two PowerShell terminals in the `IntegratedPerformance2` folder.

**Terminal 1 — API:**

```powershell
dotnet build .\integratedPerformance.Api\IntegratedPerformance.Api.csproj
Set-Location .\integratedPerformance.Api
$env:ASPNETCORE_URLS = "http://localhost:5399"
$env:ASPNETCORE_ENVIRONMENT = "Development"
dotnet .\bin\Debug\net9.0\IntegratedPerformance.Api.dll
```

**Terminal 2 — frontend:**

```powershell
Set-Location .\integratedPerformance.App
npm install  # First time, or when dependencies change
npm run dev
```

Open **http://localhost:5273**. Keep both terminals open; press Ctrl+C in each to stop the processes started there. The API listens at http://localhost:5399 and Swagger is at http://localhost:5399/swagger.

The page attempts to connect to DEV automatically. It needs access to the upstream and to the configured credentials; a VPN connection alone may not grant those permissions. TEST needs a configured base URL.

## About

Local Integrated Performance explorer, using the React, Vite, Tailwind and ASP.NET Core stack used by ValueOptimisation. Open `IntegratedPerformance2.code-workspace` in VS Code to include the original IntegratedPerformance and ValueOptimisation reference projects.

## Endpoints

The Explorer reads the included Postman collection and exposes its direct IntPerf GET and POST requests. POST requests have an editable JSON body. Requests other than the read-only attribute-set POST require confirmation because they can modify upstream data. Example bodies are templates and must be reviewed before sending. Authentication and the optional prototype proxy group are excluded from the Explorer.

The meeting document's power-curve search, curve data and IP attribute sets are included. Attribute sets return combinations of selected columns; metadata tags are not included. The VE Downstream tab provides the existing typed power-curves endpoint.

Select an environment in the header. DEV is attempted automatically; TEST requires a configured base URL. Credentials are loaded by the backend from Key Vault or the existing fallback file; access to the upstream still requires the appropriate network and permissions.

## Verification

```powershell
dotnet build .\integratedPerformance.Api\IntegratedPerformance.Api.csproj
Set-Location .\integratedPerformance.App
npm run build
npm run lint
```
