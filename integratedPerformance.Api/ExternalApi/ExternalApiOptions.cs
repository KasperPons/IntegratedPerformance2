namespace IntegratedPerformance.Api.ExternalApi;

public class ExternalApiOptions
{
    public Dictionary<string, ExternalEnvironmentOptions> Environments { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public KeyVaultSecretNames SecretNames { get; set; } = new();
}

public class ExternalEnvironmentOptions
{
    public string BaseUrl { get; set; } = "";
    public string KeyVaultUri { get; set; } = "";
    // Obfuscated credentials file (relative to the app folder) used when Key Vault is unavailable.
    public string FallbackCredentialsFile { get; set; } = "";
}

// Same secret names are used in every environment's vault.
public class KeyVaultSecretNames
{
    public string TenantId { get; set; } = "tenant-id";
    public string ClientId { get; set; } = "client-id";
    public string ClientSecret { get; set; } = "client-secret";
    public string AppClientId { get; set; } = "app-client-id";
}
