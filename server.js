const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Cek apakah server hidup
app.get("/", (req, res) => {
  res.send("Bot CS aktif");
});

// Tempat website kirim pesan pelanggan
app.post("/chat", (req, res) => {
  const pesan = req.body.pesan || "";
  res.json({ balasan: "Kamu bilang: " + pesan });
});

// Railway menentukan PORT sendiri
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Jalan di port " + PORT));