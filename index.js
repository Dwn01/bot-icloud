const TelegramBot = require('node-telegram-bot-api');
const { google } = require('googleapis');
const express = require('express');

// KONFIGURASI
const token = '8620084204:AAFD7N_ahpKU0SOQcyP_wxCdg_bpf5aOrKU';
const SPREADSHEET_ID = '1AlwDxfnes43X-B8G9riLy_h4h_XsnjXcIcSx4wPA8wE';

// SERVER TIRUAN (Agar server gratis tidak tidur)
const app = express();
app.get('/', (req, res) => res.send('Bot Aktif'));
app.listen(process.env.PORT || 3000);

// BOT CONFIG
const bot = new TelegramBot(token, { polling: true });
const auth = new google.auth.GoogleAuth({
  keyFile: 'credentials.json',
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

let DATA_MEMBER = [];

// FUNGSI SINKRONISASI
async function syncData() {
  try {
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });
    const res = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Sheet1!A:K' });
    DATA_MEMBER = (res.data.values || []).filter(r => r[1] && r[1].toLowerCase() !== 'nama').map(r => ({data: r}));
    console.log("Data tersinkronisasi!");
  } catch (err) { console.error("Sync Error:", err); }
}
syncData();

// OTOMATIS REFRESH DATA SETIAP 15 MENIT
setInterval(syncData, 900000);

// LOGIKA BOT
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = (msg.text || "").toLowerCase().trim();

  if (text.includes('cek ')) {
    const query = text.split('cek ')[1];
    const found = DATA_MEMBER.filter(m => String(m.data[1]).toLowerCase().includes(query));
    if (found.length === 0) return bot.sendMessage(chatId, "❌ Tidak ditemukan.");
    let res = found.map(m => `📋 <b>${m.data[1]}</b>\n├ ID: <code>${m.data[2]}</code>\n└ Exp: ${m.data[6]}`).join('\n\n');
    bot.sendMessage(chatId, res, { parse_mode: 'HTML' });
  } else if (text === 'list') {
    let res = DATA_MEMBER.map(m => `• ${m.data[1]} (${m.data[8]})`).join('\n');
    bot.sendMessage(chatId, `📊 <b>Daftar Member:</b>\n${res}`, { parse_mode: 'HTML' });
  }
});

console.log("Bot berjalan...");