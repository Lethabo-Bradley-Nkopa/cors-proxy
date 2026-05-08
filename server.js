import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const BLOCKED_HEADERS = [
    "host",
    "connection",
    "content-length"
];

app.all("/proxy", async (req, res) => {

    const targetUrl = req.query.url;

    if (!targetUrl) {
        return res.status(400).json({
            error: "Missing url parameter"
        });
    }

    try {

        const headers = {};

        for (const [key, value] of Object.entries(req.headers)) {
            if (!BLOCKED_HEADERS.includes(key.toLowerCase())) {
                headers[key] = value;
            }
        }

        const response = await fetch(targetUrl, {
            method: req.method,
            headers,
            body:
                ["GET", "HEAD"].includes(req.method)
                    ? undefined
                    : JSON.stringify(req.body),
            redirect: "follow"
        });

        res.status(response.status);

        response.headers.forEach((value, key) => {

            if (
                !BLOCKED_HEADERS.includes(key.toLowerCase())
            ) {
                res.setHeader(key, value);
            }
        });

        const buffer = Buffer.from(await response.arrayBuffer());

        res.send(buffer);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            error: error.message
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Proxy server running on port ${PORT}`);
});