using System.Text.Json.Serialization;

namespace IntegratedPerformance.Domain.IntegratedPerformance;

public class PerformanceVariant
{
    [JsonPropertyName("power_curve_id")]
    public string PowerCurveId { get; set; } = string.Empty;

    [JsonPropertyName("power_curve_type")]
    public string PowerCurveType { get; set; } = string.Empty;

    [JsonPropertyName("attributes")]
    public Dictionary<string, object?> Attributes { get; set; } = new();

    [JsonPropertyName("metadata_tags")]
    public Dictionary<string, object?> MetadataTags { get; set; } = new();

    public int Version { get; set; }
}
