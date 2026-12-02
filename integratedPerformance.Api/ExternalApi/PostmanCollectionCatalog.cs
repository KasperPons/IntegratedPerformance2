using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.WebUtilities;

namespace IntegratedPerformance.Api.ExternalApi;

public sealed partial class PostmanCollectionCatalog
{
    private static readonly string[] ExcludedGroups = ["Authentication", "Prototype app proxy (optional)"];

    public IReadOnlyList<RawEndpointDefinition> Endpoints { get; }

    public PostmanCollectionCatalog(IWebHostEnvironment env)
    {
        var collectionPath = Path.Combine(env.ContentRootPath, "ExternalApi", "PostmanCollection", "Integrated_Performance.postman_collection.json");
        using var document = JsonDocument.Parse(File.ReadAllText(collectionPath));
        var root = document.RootElement;

        var endpoints = new List<RawEndpointDefinition>();
        foreach (var group in root.GetProperty("item").EnumerateArray())
        {
            var groupName = group.GetProperty("name").GetString() ?? "";
            if (ExcludedGroups.Contains(groupName)) continue;

            foreach (var item in group.GetProperty("item").EnumerateArray())
            {
                var request = item.GetProperty("request");
                var method = request.GetProperty("method").GetString();
                if (method is not ("GET" or "POST")) continue;

                var itemName = item.GetProperty("name").GetString() ?? "";
                var description = request.TryGetProperty("description", out var descProp) ? descProp.GetString() ?? "" : "";
                var url = request.GetProperty("url");
                var raw = (url.ValueKind == JsonValueKind.String ? url.GetString() : url.GetProperty("raw").GetString()) ?? "";
                raw = raw.Replace("{{intperf_base_url}}", "");
                var path = raw.Split('?')[0];
                var body = request.TryGetProperty("body", out var bodyProp) && bodyProp.TryGetProperty("raw", out var rawBody)
                    ? rawBody.GetString()
                    : null;

                var pathParams = PathParamPattern().Matches(path)
                    .Select(m => new RawEndpointParam(m.Groups[1].Value, true, "", "path"))
                    .ToList();

                var queryParams = new List<RawEndpointParam>();
                if (url.ValueKind == JsonValueKind.Object && url.TryGetProperty("query", out var queryArray))
                {
                    foreach (var param in queryArray.EnumerateArray())
                    {
                        var key = param.GetProperty("key").GetString() ?? "";
                        var value = param.TryGetProperty("value", out var v) ? v.GetString() ?? "" : "";
                        var disabled = param.TryGetProperty("disabled", out var d) && d.GetBoolean();
                        var required = PlaceholderPattern().IsMatch(value);
                        queryParams.Add(new RawEndpointParam(key, required, disabled ? "" : value, "query"));
                    }
                }

                endpoints.Add(new RawEndpointDefinition(
                    Id: $"{groupName}/{itemName}",
                    Group: groupName,
                    Name: itemName,
                    Description: description,
                    Path: path,
                    Params: [.. pathParams, .. queryParams],
                    Method: method,
                    Body: body));
            }
        }

        Endpoints = endpoints;
    }

    public RawEndpointDefinition? Find(string id) => Endpoints.FirstOrDefault(e => e.Id == id);

    public Uri BuildUpstreamUrl(string baseUrl, RawEndpointDefinition endpoint, IReadOnlyDictionary<string, string> values)
    {
        var path = endpoint.Path;
        foreach (var param in endpoint.Params.Where(p => p.Location == "path"))
        {
            var value = values.GetValueOrDefault(param.Key)?.Trim();
            if (string.IsNullOrEmpty(value))
                throw new ExternalApiException($"{param.Key} is required", 400);
            path = path.Replace($"{{{{{param.Key}}}}}", Uri.EscapeDataString(value));
        }

        // The upstream answers a trailing-slash list path with a 307 to http://, which HttpClient will not follow.
        var baseWithPath = new Uri(new Uri(baseUrl), path.TrimEnd('/')).ToString();
        var queryPairs = new List<KeyValuePair<string, string?>>();
        foreach (var param in endpoint.Params.Where(p => p.Location == "query"))
        {
            var value = (values.GetValueOrDefault(param.Key) ?? param.Value ?? "").Trim();
            if (param.Required && string.IsNullOrEmpty(value))
                throw new ExternalApiException($"{param.Key} is required", 400);
            if (string.IsNullOrEmpty(value)) continue;

            var parts = param.Key is "curveIds" or "ids" ? value.Split(',') : [value];
            foreach (var part in parts)
            {
                var trimmed = part.Trim();
                if (trimmed.Length == 0)
                    throw new ExternalApiException($"{param.Key} contains an empty ID", 400);
                queryPairs.Add(new(param.Key, trimmed));
            }
        }
        return new Uri(QueryHelpers.AddQueryString(baseWithPath, queryPairs));
    }

    [GeneratedRegex(@"\{\{(\w+)\}\}")]
    private static partial Regex PathParamPattern();

    [GeneratedRegex(@"\{\{\w+\}\}")]
    private static partial Regex PlaceholderPattern();
}
