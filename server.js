const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
app.use(cors());
app.use(express.json());

// Kumpulkan semua kunci yang terisi, lalu buat satu "klien" untuk tiap kunci
const daftarKunci = [
  process.env.GEMINI_API_KEY_1,
  process.env.GEMINI_API_KEY_2,
].filter(Boolean);
const daftarKlien = daftarKunci.map((apiKey) => new GoogleGenAI({ apiKey }));

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

// Isi variabel DEBUG=ya di Railway kalau mau lihat penyebab error di chat
const MODE_DEBUG = process.env.DEBUG === "ya";

const ATURAN = `Kamu adalah asisten customer service yang ramah dan sopan.
Jawab singkat dalam Bahasa Indonesia.
Kalau tidak tahu jawabannya, bilang jujur dan sarankan hubungi admin.`;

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

  if (daftarKlien.length === 0) {
    ultimaError = "tidak ada API key terbaca";
  }

  // Coba kunci satu per satu
  for (let i = 0; i < daftarKlien.length; i++) {
    // Tiap kunci dicoba maksimal 2 kali (untuk error "model sibuk")
    for (let percobaan = 1; percobaan <= 2; percobaan++) {
      try {
        const hasil = await daftarKlien[i].models.generateContent({
          model: MODEL,
          contents: pesan,
          config: { systemInstruction: ATURAN },
        });
        return res.json({ balasan: hasil.text });
      } catch (err) {
        console.error(`Error kunci ${i + 1} (percobaan ${percobaan}):`, err.status);
        ultimaError = `kunci ${i + 1}: ${err.status} - ${err.message}`;
        if (err.status === 503 && percobaan < 2) {
          await tunggu(2000);
          continue; // coba lagi dengan kunci yang sama
        }
        break; // kuota habis atau error lain: pindah ke kunci berikutnya
      }
    }
  }

  let balasan = "Maaf, bot sedang bermasalah.";
  if (MODE_DEBUG) balasan += " [DEBUG: " + ultimaError + "]";
  res.status(500).json({ balasan });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Jalan di port " + PORT));