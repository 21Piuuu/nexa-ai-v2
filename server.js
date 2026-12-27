import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || "gemini-3.8-flash";
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-3";

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "8mb" }));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false }));

const ai = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Nexa AI backend", configured: Boolean(ai) });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!ai) return res.status(503).json({ error: "Backend belum dikonfigurasi. Tambahkan GEMINI_API_KEY pada environment server." });

    const { message = "", history = [], mode = "chat", image = null } = req.body || {};
    if (typeof message !== "string" || (!message.trim() && !image)) {
      return res.status(400).json({ error: "Pesan kosong." });
    }

    const modeInstructions = {
      chat: "Kamu adalah Nexa AI, asisten serbaguna yang ramah, akurat, jujur, dan menjawab dalam bahasa pengguna.",
      tutorial: "Bertindak sebagai tutor. Berikan tutorial bertahap, jelas, aman, dan sebutkan jika ada langkah yang memerlukan bantuan orang dewasa atau profesional.",
      coding: "Bertindak sebagai asisten pemrograman. Berikan kode yang rapi, jelaskan cara menjalankan, dan jangan mengklaim kode sudah diuji jika belum.",
      writing: "Bertindak sebagai editor dan penulis. Buat tulisan sesuai tujuan dan gaya yang diminta.",
      study: "Bertindak sebagai tutor belajar. Jelaskan konsep, beri contoh, lalu rangkum.",
      translate: "Bertindak sebagai penerjemah. Pertahankan maksud dan nada teks.",
      photo: "Analisis gambar yang diberikan dengan hati-hati. Jelaskan hanya hal yang tampak, dan nyatakan ketidakpastian.",
      image: "Bantu pengguna menyusun prompt gambar. Jika pengguna meminta gambar, arahkan ke fitur Image Studio."
    };
    const systemText = (modeInstructions[mode] || modeInstructions.chat) +
      " Jangan mengarang fakta, sumber, atau kemampuan. Untuk informasi penting, jelaskan keterbatasan dan sarankan verifikasi.";

    const parts = [];
    if (message.trim()) parts.push({ text: message.trim() });
    if (image && typeof image === "string") {
      const match = image.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) return res.status(400).json({ error: "Format gambar tidak didukung." });
      parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
    }

    const safeHistory = Array.isArray(history) ? history.slice(-12) : [];
    const contents = safeHistory
      .filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
      .slice(0, 12)
      .map(item => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content.slice(0, 6000) }]
      }));
    contents.push({ role: "user", parts });

    const result = await ai.models.generateContent({
      model: CHAT_MODEL,
      contents,
      config: { systemInstruction: systemText, maxOutputTokens: 1800 }
    });

    const reply = result.text || "Maaf, model tidak mengembalikan teks. Coba kirim ulang.";
    res.json({ reply });
  } catch (error) {
    console.error("Chat API error:", error?.message || error);
    res.status(500).json({ error: "Permintaan AI gagal. Periksa konfigurasi model/API dan coba lagi." });
  }
});

app.post("/api/image", async (req, res) => {
  try {
    if (!ai) return res.status(503).json({ error: "Backend belum dikonfigurasi." });
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!prompt) return res.status(400).json({ error: "Deskripsi gambar wajib diisi." });
    if (prompt.length > 1500) return res.status(400).json({ error: "Prompt terlalu panjang (maksimal 1500 karakter)." });

    const interaction = await ai.interactions.create({
      model: IMAGE_MODEL,
      input: prompt
    });
    const image = interaction.output_image;
    if (!image?.data) {
      const textOutput = (interaction.output || [])
        .filter(item => item.type === "text")
        .map(item => item.text)
        .join("\n");
      return res.status(502).json({ error: textOutput || "Model tidak mengembalikan gambar." });
    }
    const mime = image.mime_type || "image/png";
    res.json({ imageUrl: `data:${mime};base64,${image.data}`, reply: "Gambar berhasil dibuat." });
  } catch (error) {
    console.error("Image API error:", error?.message || error);
    res.status(500).json({ error: "Pembuatan gambar gagal. Periksa akses model dan konfigurasi API." });
  }
});

app.use(express.static("public"));
app.get("*", (_req, res) => res.sendFile(process.cwd() + "/public/index.html"));

app.listen(PORT, () => {
  console.log(`Nexa AI berjalan pada port ${PORT}`);
  if (!API_KEY) console.warn("GEMINI_API_KEY belum diatur. Tambahkan melalui Environment Variables.");
});
