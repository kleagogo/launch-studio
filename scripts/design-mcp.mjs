// Read-only discovery for account-authorized MCP servers. Never forward a credential across redirects.
const providers = {
  rebrand: "https://mcp.rebrand.gallery/mcp",
  curated: "https://curated.design/api/mcp/",
  lapa: "https://mcp.lapa.ninja/mcp",
  saasframe: "https://www.saasframe.io/api/mcp",
};
const [provider, tool, params] = process.argv.slice(2);
if (!Object.hasOwn(providers, provider))
  throw Error("Choose " + Object.keys(providers).join(", "));
const env = provider.toUpperCase() + "_MCP_TOKEN";
const token = process.env[env];
let session,
  version = "2025-03-26",
  seq = 0;
async function rpc(method, args = {}, notify = false) {
  const id = ++seq;
  const res = await fetch(providers[provider], {
    redirect: "error",
    method: "POST",
    signal: AbortSignal.timeout(25000),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(session ? { "Mcp-Session-Id": session } : {}),
      ...(id > 1 ? { "MCP-Protocol-Version": version } : {}),
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      ...(!notify ? { id } : {}),
      method,
      params: args,
    }),
  });
  if (!res.ok)
    throw Error(
      res.status === 401
        ? "Sign in with the provider. For token access set " + env
        : "Provider returned " + res.status,
    );
  session = res.headers.get("mcp-session-id") || session;
  if (notify) return;
  const raw = await res.text();
  const packet = raw.startsWith("{")
    ? JSON.parse(raw)
    : raw
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => JSON.parse(l.slice(5)))
        .find((p) => p.id === id);
  if (!packet || packet.error) throw Error("MCP request failed for " + method);
  return packet.result;
}
const init = await rpc("initialize", {
  protocolVersion: version,
  capabilities: {},
  clientInfo: { name: "LaunchStudio", version: "1" },
});
version = init.protocolVersion;
await rpc("notifications/initialized", {}, true);
const list = await rpc("tools/list");
if (!tool) console.log(JSON.stringify(list.tools, null, 2));
else {
  if (
    !list.tools.some((t) => t.name === tool) ||
    !/^search(?:_|[A-Z])/.test(tool)
  )
    throw Error("Only advertised search tools supported");
  console.log(
    JSON.stringify(
      await rpc("tools/call", {
        name: tool,
        arguments: JSON.parse(params || "{}"),
      }),
      null,
      2,
    ),
  );
}
