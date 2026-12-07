const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
app.use(cors());
app.use(express.json());

// Otomatis membaca kunci dari variabel GEMINI_API_KEY
const ai = new GoogleGenAI({});

// Nama model dibaca dari Railway, jadi gampang diganti tanpa ubah kode
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

// Aturan perilaku bot (ubah sesuai bisnis klienmu)
const ATURAN = `Kamu adalah asisten customer service yang ramah dan sopan.
Jawab singkat dalam Bahasa Indonesia.
Kalau tidak tahu jawabannya, bilang jujur dan sarankan hubungi admin.`;

// Fungsi bantu: menunggu beberapa milidetik
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

app.get("/", (req, res) => {
  res.send("Bot CS aktif");
});

app.post("/chat", async (req, res) => {
  let ultimaError = "tidak diketahui";

  const pesan = (req.body.pesan || "").trim();
  if (!pesan) {
    return res.status(400).json({ balasan: "Pesan kosong." });
  }

  // Coba maksimal 3 kali kalau Gemini sedang sibuk
  for (let percobaan = 1; percobaan <= 3; percobaan++) {
    try {
      const hasil = await ai.models.generateContent({
        model: MODEL,
        contents: pesan,
        config: { systemInstruction: ATURAN },
      });
      return res.json({ balasan: hasil.text });
    } catch (err) {
      console.error(`Error Gemini (percobaan ${percobaan}):`, err.status, err.message);
      ultimaError = err.status + " - " + err.message;
      const bisaDiulang = err.status === 429 || err.status === 503;
      if (!bisaDiulang || percobaan === 3) break;
      await tunggu(2000 * percobaan);
    }
  }

  res.status(500).json({ balasan: "Maaf, bot sedang bermasalah. [DEBUG: " + ultimaError + "]" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Jalan di port " + PORT));