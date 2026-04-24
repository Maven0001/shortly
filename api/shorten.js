export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { url } = req.body;
  if (!url) return res.status(400).json({ error: "Missing url" });

  const form = new URLSearchParams();
  form.append("url", url);

  const upstream = await fetch("https://cleanuri.com/api/v1/shorten", {
    method: "POST",
    body: form,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  const data = await upstream.json();
  res.status(upstream.status).json(data);
}
