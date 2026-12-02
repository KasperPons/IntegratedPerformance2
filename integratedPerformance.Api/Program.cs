using System.Text.Json.Serialization;
using Azure.Core;
using Azure.Identity;
using IntegratedPerformance.Domain.IntegratedPerformance;
using IntegratedPerformance.Api.ExternalApi;
using IntegratedPerformance.Api.Internal;
using IntegratedPerformance.Api.PowerCurves;
using Microsoft.AspNetCore.ResponseCompression;
using Swashbuckle.AspNetCore.SwaggerUI;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();

// Allow the Integrated Performance Vite dev server to call this API during local development.
builder.Services.AddCors(options => options.AddPolicy("IntegratedPerformanceApp",
    policy => policy.WithOrigins("http://localhost:5273", "http://localhost:4273")
                     .AllowAnyMethod()
                     .AllowAnyHeader()));

// Brotli or gzip for the UI's static files and the API's JSON. NDJSON is excluded, as in ValueOptimisation.
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Append("image/svg+xml");
});

builder.Services.Configure<ExternalApiOptions>(builder.Configuration.GetSection("ExternalApi"));

builder.Services.AddHttpClient("ExternalApiToken");
// Uses the signed-in developer identity locally and a managed identity when hosted.
builder.Services.AddSingleton<TokenCredential>(new DefaultAzureCredential());
builder.Services.AddSingleton<ExternalApiEnvironments>();
builder.Services.AddSingleton<ExternalApiTokenProvider>();
builder.Services.AddSingleton<PostmanCollectionCatalog>();
builder.Services.AddHttpClient<RawExternalClient>();
builder.Services.AddHttpClient<PowerCurvesClient>();

builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});

builder.Services.AddOpenApi();

var app = builder.Build();

app.MapHealthChecks("/healthz");

app.UseResponseCompression();

// Auth is disabled for this app, so Swagger/OpenAPI is served on every run, as in ValueOptimisation's disabled-auth mode.
app.MapOpenApi();
app.UseSwaggerUI(o => o.SwaggerEndpoint("/openapi/v1.json", "Integrated Performance API v1"));

app.UseCors("IntegratedPerformanceApp");

app.UseDefaultFiles();
app.UseStaticFiles();

var api = app.MapGroup("/api");

api.MapGet("/environments", EnvironmentEndpoints.List).WithTags("Environments");
api.MapPost("/environments/{name}/connect", EnvironmentEndpoints.Connect).WithTags("Environments");

api.MapGet("/external/endpoints", ExternalEndpoints.List).WithTags("External");
api.MapGet("/external/load", ExternalEndpoints.Load).WithTags("External");
api.MapPost("/external/load", ExternalEndpoints.Post).WithTags("External");

api.MapGet("/internal/endpoints", InternalEndpoints.List).WithTags("Internal");
api.MapGet("/internal/power-curves", PowerCurveEndpoints.List).WithTags("Power curves").Produces<List<PerformanceVariant>>();

// SPA fallback so client-side routes load index.html on refresh; /api/* stays a real 404. "nonfile" keeps asset requests out of it.
app.MapFallbackToFile("{*path:nonfile:regex(^(?!api/).*$)}", "index.html");

app.Run();

// Lets a test project host the API in-process (WebApplicationFactory<Program>).
public partial class Program { }
