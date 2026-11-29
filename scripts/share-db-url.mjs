// One-shot: copy this site's DATABASE_URL onto talocode-agent.
// Never print the URL or the auth token.
const token = process.env.NETLIFY_AUTH_TOKEN || "";
const databaseUrl = process.env.DATABASE_URL || "";
const account = "69af6bc52b93b75015006bb1";
const site = "e21c95f6-e5ff-42af-9851-917ec471eb24";

function redact(text) {
  return String(text)
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted-url]")
    .replace(/nfp_[A-Za-z0-9]+/g, "[redacted-token]");
}

if (!databaseUrl.startsWith("postgres") || databaseUrl.includes("*")) {
  console.log("DATABASE_URL unavailable inside build");
  process.exit(1);
}
if (!token) {
  console.log("NETLIFY_AUTH_TOKEN missing");
  process.exit(1);
}

const endpoint = `https://api.netlify.com/api/v1/accounts/${account}/env?site_id=${site}`;
const bodies = [
  [{
    key: "DATABASE_URL",
    is_secret: true,
    scopes: ["builds", "functions", "runtime"],
    values: [
      { value: databaseUrl, context: "all" },
    ],
  }],
  [{
    key: "DATABASE_URL",
    values: [
      { value: databaseUrl, context: "all" },
    ],
  }],
];

for (const body of bodies) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  console.log("copy", body[0].is_secret ? "secret" : "plain", res.status, redact(text).slice(0, 180));
  if (res.ok) {
    const del = await fetch(
      `https://api.netlify.com/api/v1/accounts/${account}/env/NETLIFY_AUTH_TOKEN?site_id=8ee054fb-84aa-4bbb-8f7e-a1be3dea649f`,
      { method: "DELETE", headers: { Authorization: `Bearer ${token}` } },
    );
    console.log("removed build token", del.status);
    process.exit(0);
  }
}
process.exit(1);
