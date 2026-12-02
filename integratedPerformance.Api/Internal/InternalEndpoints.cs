using Microsoft.AspNetCore.Http.HttpResults;
using IntegratedPerformance.Api.ExternalApi;

namespace IntegratedPerformance.Api.Internal;

public sealed record InternalEndpointDefinition(string Id, string Group, string Name, string Description, string Path, IReadOnlyList<RawEndpointParam> Params);

public static class InternalEndpoints
{
    public static readonly IReadOnlyList<InternalEndpointDefinition> Catalog =
    [
        new("power-curves", "Power curves", "Power curves", "Typed power curve variants, grounded against the real upstream schema.", "/internal/power-curves", []),
    ];

    public static Ok<IReadOnlyList<InternalEndpointDefinition>> List()
        => TypedResults.Ok(Catalog);
}
