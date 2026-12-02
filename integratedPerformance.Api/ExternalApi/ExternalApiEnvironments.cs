using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Azure;
using Azure.Core;
using Azure.Identity;
using Azure.Security.KeyVault.Secrets;
using Microsoft.Extensions.Options;

namespace IntegratedPerformance.Api.ExternalApi;

public sealed record ExternalApiCredentials(string TenantId, string ClientId, string ClientSecret, string AppClientId);

public sealed record ExternalEnvironmentInfo(string Name, bool Configured, bool Loaded);

public sealed class ExternalApiEnvironments(IOptions<ExternalApiOptions> options, TokenCredential credential, ILogger<ExternalApiEnvironments> logger)
{
    // Obscurity only: the key is derived from a constant, so anyone holding the repo can decode the file.
    private static readonly byte[] FallbackKey = SHA256.HashData(Encoding.UTF8.GetBytes("integration-performance/config/v1"));

    private readonly ConcurrentDictionary<string, ExternalApiCredentials> _credentials = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, string> _sources = new(StringComparer.OrdinalIgnoreCase);

    // "keyvault" or "fallback"; null until credentials have been loaded.
    public string? GetCredentialSource(string environment) => _sources.GetValueOrDefault(environment);

    public IReadOnlyList<ExternalEnvironmentInfo> List() =>
        [.. options.Value.Environments.Select(e => new ExternalEnvironmentInfo(
            e.Key,
            IsConfigured(e.Value),
            _credentials.ContainsKey(e.Key)))];

    public string ResolveName(string? name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ExternalApiException("Select an environment and load it first.", 400);
        var match = options.Value.Environments.Keys.FirstOrDefault(k => k.Equals(name.Trim(), StringComparison.OrdinalIgnoreCase))
            ?? throw new ExternalApiException($"Unknown environment '{name}'.", 400);
        return match;
    }

    public string GetBaseUrl(string environment)
    {
        var settings = GetConfigured(environment);
        return settings.BaseUrl.TrimEnd('/');
    }

    public async Task<ExternalApiCredentials> GetCredentialsAsync(string environment, bool refresh, CancellationToken ct)
    {
        if (!refresh && _credentials.TryGetValue(environment, out var cached)) return cached;

        var settings = GetConfigured(environment);
        ExternalApiCredentials loaded;
        string source;

        if (!HasKeyVault(settings))
        {
            loaded = LoadFallback(settings);
            source = "fallback";
        }
        else
        {
            try
            {
                loaded = await LoadFromKeyVaultAsync(environment, settings, ct);
                source = "keyvault";
            }
            catch (ExternalApiException ex) when (HasFallback(settings))
            {
                logger.LogWarning("{Environment} Key Vault failed ({Reason}); using the fallback credentials file.", environment, ex.Message);
                loaded = LoadFallback(settings);
                source = "fallback";
            }
        }

        _credentials[environment] = loaded;
        _sources[environment] = source;
        return loaded;
    }

    private async Task<ExternalApiCredentials> LoadFromKeyVaultAsync(string environment, ExternalEnvironmentOptions settings, CancellationToken ct)
    {
        var names = options.Value.SecretNames;
        var client = new SecretClient(new Uri(settings.KeyVaultUri), credential);

        try
        {
            return new ExternalApiCredentials(
                await ReadAsync(client, names.TenantId, ct),
                await ReadAsync(client, names.ClientId, ct),
                await ReadAsync(client, names.ClientSecret, ct),
                await ReadAsync(client, names.AppClientId, ct));
        }
        catch (RequestFailedException ex) when (ex.Status is 401 or 403)
        {
            throw new ExternalApiException($"No permission to read secrets in the {environment} Key Vault. The signed-in identity needs the 'Key Vault Secrets User' role.", 403);
        }
        catch (RequestFailedException ex) when (ex.Status == 404)
        {
            throw new ExternalApiException($"A required secret was not found in the {environment} Key Vault. Expected: {names.TenantId}, {names.ClientId}, {names.ClientSecret}, {names.AppClientId}.", 502);
        }
        catch (Exception ex) when (ex is AuthenticationFailedException or CredentialUnavailableException)
        {
            throw new ExternalApiException("Could not sign in to Azure for Key Vault access. Sign in with Visual Studio, VS Code or 'az login' and try again.", 401);
        }
        catch (Exception ex) when (ex is RequestFailedException or HttpRequestException)
        {
            throw new ExternalApiException($"Could not reach the {environment} Key Vault. Check network access.", 502);
        }
    }

    public void Forget(string environment) => _credentials.TryRemove(environment, out _);

    private static ExternalApiCredentials LoadFallback(ExternalEnvironmentOptions settings)
    {
        var path = Path.Combine(AppContext.BaseDirectory, settings.FallbackCredentialsFile);
        if (!File.Exists(path))
            throw new ExternalApiException($"Fallback credentials file '{settings.FallbackCredentialsFile}' was not found.", 502);

        try
        {
            using var doc = JsonDocument.Parse(File.ReadAllText(path));
            return new ExternalApiCredentials(
                Unprotect(doc.RootElement.GetProperty("tenant_id")),
                Unprotect(doc.RootElement.GetProperty("client_id")),
                Unprotect(doc.RootElement.GetProperty("client_secret")),
                Unprotect(doc.RootElement.GetProperty("app_client_id")));
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException or CryptographicException or FormatException)
        {
            throw new ExternalApiException("Fallback credentials file could not be read.", 502);
        }
    }

    // Layout: [2-byte length][12-byte IV][ciphertext][16-byte GCM tag][padding], written as GUID-shaped chunks.
    private static string Unprotect(JsonElement chunks)
    {
        var hex = string.Concat(chunks.EnumerateArray().Select(c => c.GetString()!.Replace("-", "")));
        var raw = Convert.FromHexString(hex);
        var length = (raw[0] << 8) | raw[1];
        var body = raw.AsSpan(2, length);
        var cipherLength = body.Length - 12 - 16;
        var plain = new byte[cipherLength];
        using var aes = new AesGcm(FallbackKey, 16);
        aes.Decrypt(body[..12], body.Slice(12, cipherLength), body[^16..], plain);
        return Encoding.UTF8.GetString(plain);
    }

    private static async Task<string> ReadAsync(SecretClient client, string name, CancellationToken ct)
    {
        var secret = await client.GetSecretAsync(name, cancellationToken: ct);
        return secret.Value.Value;
    }

    private ExternalEnvironmentOptions GetConfigured(string environment)
    {
        if (!options.Value.Environments.TryGetValue(environment, out var settings) || !IsConfigured(settings))
            throw new ExternalApiException($"Environment {environment} is not configured. Set ExternalApi:Environments:{environment}:BaseUrl and KeyVaultUri.", 400);
        return settings;
    }

    private static bool HasKeyVault(ExternalEnvironmentOptions settings) =>
        Uri.TryCreate(settings.KeyVaultUri, UriKind.Absolute, out _);

    private static bool HasFallback(ExternalEnvironmentOptions settings) =>
        !string.IsNullOrWhiteSpace(settings.FallbackCredentialsFile);

    private static bool IsConfigured(ExternalEnvironmentOptions settings) =>
        Uri.TryCreate(settings.BaseUrl, UriKind.Absolute, out _) && (HasKeyVault(settings) || HasFallback(settings));
}
