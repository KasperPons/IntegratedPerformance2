using System.Net.Http.Headers;
using IntegratedPerformance.Domain.IntegratedPerformance;

namespace IntegratedPerformance.Api.ExternalApi;

public class PowerCurvesClient(HttpClient httpClient, ExternalApiEnvironments environments, ExternalApiTokenProvider tokenProvider)
{
    public async Task<List<PerformanceVariant>> GetPowerCurvesAsync(string? environmentName, CancellationToken ct)
    {
        var environment = environments.ResolveName(environmentName);
        var token = await tokenProvider.GetAccessTokenAsync(environment, ct);
        using var request = new HttpRequestMessage(HttpMethod.Get, $"{environments.GetBaseUrl(environment)}/api/v1/power-curves");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await httpClient.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
        var upstream = await response.Content.ReadFromJsonAsync<UpstreamPowerCurveListResponse>(cancellationToken: ct);
        return upstream?.PowerCurves ?? [];
    }
}
