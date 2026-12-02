namespace IntegratedPerformance.Api.ExternalApi;

public sealed class ExternalApiException(string message, int statusCode) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}
