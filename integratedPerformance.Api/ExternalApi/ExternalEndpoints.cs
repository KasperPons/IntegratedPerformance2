using System.Text.Json;
using Microsoft.AspNetCore.Http.HttpResults;

namespace IntegratedPerformance.Api.ExternalApi;

public static class ExternalEndpoints
{
    public sealed record PostRequest(string Id, string? Environment, Dictionary<string, string>? Values, string? Body);

    public static Ok<IReadOnlyList<RawEndpointDefinition>> List(PostmanCollectionCatalog catalog)
        => TypedResults.Ok(catalog.Endpoints);

    public static async Task<IResult> Load(HttpRequest request, RawExternalClient client, ILogger<RawExternalClient> logger, CancellationToken ct)
    {
        var id = request.Query["id"].ToString();
        if (string.IsNullOrEmpty(id))
            return Results.Json(new { error = "Select a valid endpoint and provide its inputs." }, statusCode: 400);

        var values = request.Query
            .Where(q => q.Key is not ("id" or "environment"))
            .ToDictionary(q => q.Key, q => q.Value.ToString());

        try
        {
            var (body, status) = await client.LoadAsync(id, request.Query["environment"].ToString(), values, "GET", null, ct);
            return Response(body, status);
        }
        catch (ExternalApiException ex)
        {
            return Results.Json(new { error = ex.Message }, statusCode: ex.StatusCode);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogError(ex, "External load failed for endpoint {EndpointId}", id);
            return Results.Json(new { error = "Connection failed. Check network access and server logs." }, statusCode: 502);
        }
    }

    public static async Task<IResult> Post(PostRequest request, RawExternalClient client, ILogger<RawExternalClient> logger, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Id) || string.IsNullOrWhiteSpace(request.Body))
            return Results.Json(new { error = "Select an endpoint and provide a JSON request body." }, statusCode: 400);

        try
        {
            using var input = JsonDocument.Parse(request.Body);
        }
        catch (JsonException)
        {
            return Results.Json(new { error = "The request body must be valid JSON." }, statusCode: 400);
        }

        try
        {
            var (body, status) = await client.LoadAsync(request.Id, request.Environment, request.Values ?? new(), "POST", request.Body, ct);
            return Response(body, status);
        }
        catch (ExternalApiException ex)
        {
            return Results.Json(new { error = ex.Message }, statusCode: ex.StatusCode);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogError(ex, "External POST failed for endpoint {EndpointId}", request.Id);
            return Results.Json(new { error = "Connection failed. Check network access and server logs." }, statusCode: 502);
        }
    }

    private static IResult Response(string body, int status)
    {
        if (string.IsNullOrWhiteSpace(body))
            return Results.Json(new { data = (object?)null, status });
        try
        {
            using var document = JsonDocument.Parse(body);
            return Results.Json(new { data = document.RootElement.Clone(), status });
        }
        catch (JsonException)
        {
            return Results.Json(new { error = $"Upstream returned HTTP {status}, but its response was not valid JSON. The operation may have succeeded." }, statusCode: 502);
        }
    }
}
