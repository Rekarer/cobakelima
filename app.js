<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Web Speech API ke Webhook Make</title>
    <!-- Load Tailwind CSS -->
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        /* Custom styles for better aesthetics */
        body {
            font-family: 'Inter', sans-serif;
            background-color: #f7f9fb;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
        }
    </style>
</head>
<body class="p-4">

    <div class="w-full max-w-lg bg-white shadow-xl rounded-2xl p-6 md:p-8 space-y-6 border border-gray-100">
        <h1 class="text-3xl font-extrabold text-gray-900 text-center">Rekam & Kirim Suara</h1>
        <p class="text-center text-sm text-gray-500">Ubah ucapan menjadi data terstruktur (Waktu, Tanggal, Nama, Kelas) dan kirim ke webhook Make Anda.</p>

        <!-- Status & Output Section -->
        <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-3">
            <div id="status" class="text-lg font-semibold text-indigo-700">Status: Belum dimulai</div>
            <div id="message" class="text-sm font-medium text-red-600 min-h-[1.25rem]"></div>
            <div class="mt-2 bg-white p-4 rounded-lg border border-gray-200 min-h-[6rem] whitespace-pre-wrap">
                <p class="text-gray-400 text-xs mb-1">Hasil Transkrip (Terakhir):</p>
                <p id="output" class="text-gray-800 font-medium"></p>
            </div>
        </div>

        <!-- Control Buttons -->
        <div class="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
            <button id="startBtn" class="flex-1 px-6 py-3 bg-green-600 text-white font-bold rounded-lg shadow-md hover:bg-green-700 transition duration-150 disabled:opacity-50">
                Mulai Rekam Suara
            </button>
            <button id="stopBtn" disabled class="flex-1 px-6 py-3 bg-red-600 text-white font-bold rounded-lg shadow-md hover:bg-red-700 transition duration-150 disabled:opacity-50">
                Stop
            </button>
        </div>
        <button id="sendBtn" disabled class="w-full px-6 py-3 bg-blue-600 text-white font-bold rounded-lg shadow-xl hover:bg-blue-700 transition duration-150 disabled:opacity-50">
            Kirim Data ke Make Webhook
        </button>

        <p class="text-xs text-gray-400 text-center">
            Catatan: Pastikan Anda mengucapkan data dalam format "Nama: [Nama], Kelas: [Kelas], Nilai: [Nilai]" atau hanya "Nama, Kelas, Nilai" (dipisahkan koma) agar data dapat diurai dengan baik.
        </p>

    </div>

    <script type="text/javascript">
        // Global Constants and Setup
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        const startBtn = document.getElementById("startBtn");
        const stopBtn = document.getElementById("stopBtn");
        const sendBtn = document.getElementById("sendBtn");
        const statusEl = document.getElementById("status");
        const outputEl = document.getElementById("output");
        const messageEl = document.getElementById("message");

        // Ganti URL ini dengan URL Webhook Make (Integromat) Anda yang sebenarnya
        const MAKE_WEBHOOK_URL = 'https://hook.us2.make.com/1495j6mu8j78953nxz4fv8dhuqt7emrw'; 
        // const MAKE_WEBHOOK_URL = 'https://hooks.zapier.com/hooks/catch/10648238/uzc3yi5/'; // Contoh URL dari kode lama

        // Telegram Constants (from user's original code)
        const TELEGRAM_TOKEN = "8094088254:AAHhx11hS3pBMyWrqjxKrd3oeRbA3joeB5c";
        const TELEGRAM_CHAT_ID = "1389280044";

        let rec;
        let lastTranscript = "";

        // Function to display temporary messages instead of alert()
        function showMessage(text, isError = true) {
            messageEl.textContent = text;
            messageEl.classList.toggle('text-red-600', isError);
            messageEl.classList.toggle('text-green-600', !isError);
            setTimeout(() => {
                messageEl.textContent = "";
            }, 5000);
        }

        if (!SpeechRecognition) {
            outputEl.textContent = "Browser Anda tidak mendukung Web Speech API.";
            showMessage("Browser Anda tidak mendukung Web Speech API.", true);
        } else {
            rec = new SpeechRecognition();
            rec.lang = "id-ID";
            rec.interimResults = false;
            rec.continuous = true;

            rec.onstart = () => {
                statusEl.textContent = "Status: mendengarkan...";
                startBtn.disabled = true;
                stopBtn.disabled = false;
                sendBtn.disabled = true;
                messageEl.textContent = "";
            };

            rec.onend = () => {
                statusEl.textContent = "Status: idle";
                startBtn.disabled = false;
                stopBtn.disabled = true;
            };

            rec.onerror = (event) => {
                console.error("Speech Recognition Error:", event.error);
                statusEl.textContent = "Status: Error (" + event.error + ")";
                showMessage("Error pengenalan suara: " + event.error, true);
            }

            rec.onresult = (event) => {
                // Ambil hasil terakhir yang sudah final
                const result = event.results[event.results.length - 1];
                if (result.isFinal) {
                    const text = result[0].transcript;
                    lastTranscript = text.trim(); // simpan hasil terakhir
                    outputEl.textContent = lastTranscript;
                    sendBtn.disabled = false; // aktifkan tombol kirim
                    statusEl.textContent = "Status: Selesai merekam. Siap dikirim.";
                }
            };

            startBtn.onclick = () => {
                try { 
                    rec.start(); 
                    lastTranscript = "";
                    outputEl.textContent = "";
                } catch (e) { 
                    console.error("Gagal memulai perekaman:", e);
                    showMessage("Gagal memulai perekaman. Mungkin sudah berjalan?", true);
                }
            };

            stopBtn.onclick = () => rec.stop();
        }

        // === FUNGSI KIRIM ===

        // Mengambil waktu dan tanggal saat ini
        function getCurrentDateTime() {
            const now = new Date();
            const dateOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
            const timeOptions = { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
            
            return {
                date: now.toLocaleDateString('id-ID', dateOptions), // Contoh: 24/11/2025
                time: now.toLocaleTimeString('id-ID', timeOptions)  // Contoh: 21.30.45
            };
        }

        // FUNGSI UTAMA: Mengirim ke Webhook Make
        sendBtn.onclick = () => {
            if (!lastTranscript) return showMessage("Belum ada hasil ucapan yang final untuk dikirim!", true);
            
            // 1. Kirim ke Webhook Make (Fungsi utama yang diminta)
            sendTranscriptToMakeWebhook(lastTranscript);

            // 2. Kirim ke Telegram (Fungsi opsional dari kode lama)
            sendToTelegram(lastTranscript);
        };

        function sendToTelegram(text) {
            const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;

            fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: TELEGRAM_CHAT_ID,
                    text: "Hasil ucapan: " + text
                })
            })
            .then(res => console.log("Telegram response:", res.status))
            .catch(err => console.error("Telegram upload failed:", err));
        }

        // --- Make Webhook sender and parsing ---
        function parseTranscript(text) {
            // Coba pola berlabel: "nama: Alice, grade: 10, class: A"
            const labelled = /name[:\s]+([^,;]+)[,;\s]+grade[:\s]+([^,;]+)[,;\s]+class[:\s]+(.+)/i;
            let m = text.match(labelled);
            if (m) return { name: m[1].trim(), grade: m[2].trim(), class: m[3].trim() };

            // Coba pola koma-terpisah: "Alice, 10, A"
            const parts = text.split(',').map(p => p.trim()).filter(Boolean);
            if (parts.length >= 3) return { name: parts[0], grade: parts[1], class: parts[2] };

            // Fallback: anggap dua token terakhir yang dipisahkan spasi sebagai grade dan class
            const toks = text.trim().split(/\s+/).filter(Boolean);
            if (toks.length >= 3) {
                const classToken = toks.pop();
                const gradeToken = toks.pop();
                return { name: toks.join(' '), grade: gradeToken, class: classToken };
            }

            // Jika tidak ada yang cocok, kembalikan teks mentah
            return { name: "N/A", grade: "N/A", class: "N/A" };
        }

        function sendTranscriptToMakeWebhook(text) {
            const parsedData = parseTranscript(text);
            const dateTime = getCurrentDateTime();
            
            // Payload yang akan dikirim ke Make, mencakup semua field yang diminta
            const payload = { 
                time: dateTime.time, 
                date: dateTime.date, 
                name: parsedData.name, 
                grade: parsedData.grade, 
                class: parsedData.class, 
                raw_transcript: text // Menyimpan teks mentah juga
            };

            if (MAKE_WEBHOOK_URL.includes('replace/me')) {
                console.error('ERROR: Ganti MAKE_WEBHOOK_URL dengan URL Anda yang sebenarnya.');
                showMessage('GAGAL KIRIM: Harap ganti placeholder MAKE_WEBHOOK_URL di kode!', true);
                return;
            }

            fetch(MAKE_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(response => {
                if (!response.ok) throw new Error(`Non-OK response from Make: ${response.status}`);
                console.log('Data sukses dikirim ke Webhook Make!', payload);
                showMessage('Data sukses dikirim ke Make Webhook!', false);
            })
            .catch(error => {
                console.error('Gagal mengirim data ke Make Webhook:', error);
                showMessage('Gagal mengirim data ke Make Webhook. Cek konsol untuk detailnya.', true);
            });
        }
    </script>
</body>
</html>