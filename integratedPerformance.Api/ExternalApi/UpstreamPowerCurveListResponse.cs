using System.Text.Json.Serialization;
using IntegratedPerformance.Domain.IntegratedPerformance;

namespace IntegratedPerformance.Api.ExternalApi;

internal sealed class UpstreamPowerCurveListResponse
{
    public int Total { get; set; }
    public int Count { get; set; }

    [JsonPropertyName("power_curves")]
    public List<PerformanceVariant> PowerCurves { get; set; } = new();
}
