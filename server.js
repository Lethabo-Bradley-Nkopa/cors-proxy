import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const BLOCKED_HEADERS = new Set([
    "host",
    "connection",
    "content-length",
    "transfer-encoding"
]);

app.all("/proxy", async (req, res) => {
    const targetUrl = req.query.url;

    if (!targetUrl || !targetUrl.startsWith("http")) {
        return res.status(400).send("Invalid or missing url");
    }

    try {
        // Copy headers safely
        const headers = {};

        for (const [key, value] of Object.entries(req.headers)) {
            if (!BLOCKED_HEADERS.has(key.toLowerCase())) {
                headers[key] = value;
            }
        }

        // Force no compression (fixes decoding errors)
        headers["accept-encoding"] = "identity";

        const response = await fetch(targetUrl, {
            method: req.method,
            headers,
            body: ["GET", "HEAD"].includes(req.method)
                ? undefined
                : JSON.stringify(req.body),
            redirect: "follow"
        });

        res.status(response.status);

        // Forward safe headers only
        response.headers.forEach((value, key) => {
            const k = key.toLowerCase();

            if (!BLOCKED_HEADERS.has(k)) {
                res.setHeader(key, value);
            }
        });

        // FIX: Always use arrayBuffer (prevents decoding errors)
        const buffer = Buffer.from(await response.arrayBuffer());

        res.send(buffer);

    } catch (err) {
        console.error("Proxy error:", err);
        res.status(500).send(err.message);
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Proxy server running on port ${PORT}`);
});