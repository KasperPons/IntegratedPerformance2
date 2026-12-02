namespace IntegratedPerformance.Api.ExternalApi;

public sealed record RawEndpointParam(string Key, bool Required, string Value, string Location);

public sealed record RawEndpointDefinition(string Id, string Group, string Name, string Description, string Path, IReadOnlyList<RawEndpointParam> Params, string Method, string? Body);
