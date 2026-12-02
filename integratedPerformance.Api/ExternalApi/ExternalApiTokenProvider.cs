using System.Collections.Concurrent;
using System.Text.Json.Serialization;

namespace IntegratedPerformance.Api.ExternalApi;

public class ExternalApiTokenProvider(IHttpClientFactory httpClientFactory, ExternalApiEnvironments environments)
{
    private sealed record CachedToken(string Value, DateTimeOffset ExpiresAt);

    private readonly SemaphoreSlim _lock = new(1, 1);
    private readonly ConcurrentDictionary<string, CachedToken> _tokens = new(StringComparer.OrdinalIgnoreCase);

    public async Task<string> GetAccessTokenAsync(string environment, CancellationToken ct, bool refresh = false)
    {
        if (!refresh && TryGetValid(environment, out var cached)) return cached;

        await _lock.WaitAsync(ct);
        try
        {
            if (!refresh && TryGetValid(environment, out cached)) return cached;

            if (refresh)
            {
                _tokens.TryRemove(environment, out _);
                environments.Forget(environment);
            }

            var credentials = await environments.GetCredentialsAsync(environment, refresh, ct);
            var form = new Dictionary<string, string>
            {
                ["grant_type"] = "client_credentials",
                ["client_id"] = credentials.ClientId,
                ["client_secret"] = credentials.ClientSecret,
                ["scope"] = $"api://{credentials.AppClientId}/.default",
            };

            var httpClient = httpClientFactory.CreateClient("ExternalApiToken");
            using var response = await httpClient.PostAsync(
                $"https://login.microsoftonline.com/{credentials.TenantId}/oauth2/v2.0/token",
                new FormUrlEncodedContent(form), ct);
            if (!response.IsSuccessStatusCode)
                throw new ExternalApiException($"Token request failed (HTTP {(int)response.StatusCode}).", 502);

            var payload = await response.Content.ReadFromJsonAsync<TokenResponse>(cancellationToken: ct);
            if (string.IsNullOrEmpty(payload?.AccessToken))
                throw new ExternalApiException("Token response has no access token.", 502);

            var token = new CachedToken(payload.AccessToken, DateTimeOffset.UtcNow.AddSeconds(Math.Max(0, payload.ExpiresIn ?? 3600) - 60));
            _tokens[environment] = token;
            return token.Value;
        }
        finally
        {
            _lock.Release();
        }
    }

    private bool TryGetValid(string environment, out string token)
    {
        if (_tokens.TryGetValue(environment, out var entry) && DateTimeOffset.UtcNow < entry.ExpiresAt)
        {
            token = entry.Value;
            return true;
        }
        token = "";
        return false;
    }

    private sealed record TokenResponse(
        [property: JsonPropertyName("access_token")] string? AccessToken,
        [property: JsonPropertyName("expires_in")] int? ExpiresIn);
}
