using Microsoft.AspNetCore.Http.HttpResults;
using IntegratedPerformance.Domain.IntegratedPerformance;
using IntegratedPerformance.Api.ExternalApi;

namespace IntegratedPerformance.Api.PowerCurves;

public static class PowerCurveEndpoints
{
    public static async Task<IResult> List(string? environment, PowerCurvesClient client, ILogger<PowerCurvesClient> logger, CancellationToken ct)
    {
        try
        {
            return TypedResults.Ok(await client.GetPowerCurvesAsync(environment, ct));
        }
        catch (ExternalApiException ex)
        {
            return Results.Json(new { error = ex.Message }, statusCode: ex.StatusCode);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogError(ex, "Power curve load failed for environment {Environment}", environment);
            return Results.Json(new { error = "Connection failed. Check network access and server logs." }, statusCode: 502);
        }
    }
}
