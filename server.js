const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());

app.get('/api/tiktok', async (req, res) => {
    let tiktokUrl = req.query.url;
    if (!tiktokUrl) {
        return res.status(400).json({ status: false, error: "Please provide a TikTok URL using ?url=" });
    }

    try {
        // Handle short links like vt.tiktok.com
        if (tiktokUrl.includes('vt.tiktok.com') || tiktokUrl.includes('vm.tiktok.com')) {
            const redirectRes = await axios.get(tiktokUrl, { 
                maxRedirects: 5, 
                validateStatus: (status) => status < 400,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1'
                }
            });
            tiktokUrl = redirectRes.request.res.responseUrl || tiktokUrl;
        }

        const response = await axios.post("https://api.tikmate.app/api/lookup", new URLSearchParams({
            url: tiktokUrl
        }), {
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            }
        });

        if (response.data && response.data.success && response.data.token) {
            const token = response.data.token;
            const id = response.data.id;
            const videoUrl = `https://tikmate.app/download/${token}/${id}.mp4?hd=1`;
            const wmVideoUrl = `https://tikmate.app/download/${token}/${id}.mp4`;

            return res.json({
                status: true,
                result: {
                    noWatermark: videoUrl,
                    watermark: wmVideoUrl
                }
            });
        } else {
            return res.status(404).json({ status: false, message: "Could not fetch TikTok video. Check your link!" });
        }
    } catch (error) {
        return res.status(500).json({ status: false, error: "Failed to process TikTok link." });
    }
});

// Download Proxy to force direct file download
app.get('/api/download-proxy', async (req, res) => {
    const fileUrl = req.query.url;
    if (!fileUrl) return res.status(400).send("Missing URL");

    try {
        const response = await axios({
            method: 'get',
            url: fileUrl,
            responseType: 'stream',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
            }
        });

        res.setHeader('Content-Disposition', 'attachment; filename="TikTok-Video.mp4"');
        res.setHeader('Content-Type', 'video/mp4');
        response.data.pipe(res);
    } catch (error) {
        res.status(500).send("Download failed.");
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`TikTok Server running on port ${PORT}`));
