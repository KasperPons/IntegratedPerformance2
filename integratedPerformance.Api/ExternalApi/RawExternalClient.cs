using System.Net.Http.Headers;
using System.Text;

namespace IntegratedPerformance.Api.ExternalApi;

public sealed class RawExternalClient(HttpClient httpClient, PostmanCollectionCatalog catalog, ExternalApiTokenProvider tokenProvider, ExternalApiEnvironments environments)
{
    public async Task<(string Body, int Status)> LoadAsync(string endpointId, string? environmentName, IReadOnlyDictionary<string, string> values, string method, string? body, CancellationToken ct)
    {
        var environment = environments.ResolveName(environmentName);
        var endpoint = catalog.Find(endpointId)
            ?? throw new ExternalApiException("Select a valid endpoint and provide its inputs.", 400);
        if (endpoint.Method != method)
            throw new ExternalApiException("The request method does not match the selected endpoint.", 400);

        var url = catalog.BuildUpstreamUrl(environments.GetBaseUrl(environment), endpoint, values);
        var token = await tokenProvider.GetAccessTokenAsync(environment, ct);

        using var request = new HttpRequestMessage(new HttpMethod(method), url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        if (method == "POST")
            request.Content = new StringContent(body!, Encoding.UTF8, "application/json");

        using var response = await httpClient.SendAsync(request, ct);
        var responseBody = await response.Content.ReadAsStringAsync(ct);
        if (!response.IsSuccessStatusCode)
            throw new ExternalApiException($"Upstream request failed (HTTP {(int)response.StatusCode}).", (int)response.StatusCode);

        return (responseBody, (int)response.StatusCode);
    }
}
