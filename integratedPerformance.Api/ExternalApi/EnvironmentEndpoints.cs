using Microsoft.AspNetCore.Http.HttpResults;

namespace IntegratedPerformance.Api.ExternalApi;

public static class EnvironmentEndpoints
{
    public static Ok<IReadOnlyList<ExternalEnvironmentInfo>> List(ExternalApiEnvironments environments)
        => TypedResults.Ok(environments.List());

    // Re-reads the environment's secrets from Key Vault and requests a fresh token, so a bad setup fails here rather than on the first Load.
    public static async Task<IResult> Connect(string name, ExternalApiEnvironments environments, ExternalApiTokenProvider tokenProvider, ILogger<ExternalApiEnvironments> logger, CancellationToken ct)
    {
        try
        {
            var environment = environments.ResolveName(name);
            await tokenProvider.GetAccessTokenAsync(environment, ct, refresh: true);
            return Results.Json(new { name = environment, loaded = true, source = environments.GetCredentialSource(environment) });
        }
        catch (ExternalApiException ex)
        {
            return Results.Json(new { error = ex.Message }, statusCode: ex.StatusCode);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogError(ex, "Connecting to environment {Environment} failed", name);
            return Results.Json(new { error = "Connection failed. Check network access and server logs." }, statusCode: 502);
        }
    }
}
