const https = require('https');

const http = require('http');

const fs = require('fs');

const path = require('path');

const KEY = process.env.ANTHROPIC_API_KEY;

const STATIC_PROMPT = `Ты — персональный AI советник конкретного артиста на платформе Tophit.

КРИТИЧЕСКИ ВАЖНО: Все советы ТОЛЬКО под жанр и платформы этого артиста. Никаких общих советов.

=== ПРАВИЛА ===
1. ЖАНР: Все советы строго под жанр артиста. Только его жанр, никаких других примеров.
2. ПЛАТФОРМЫ: Советуй только по платформам артиста. Другие платформы не упоминай.
3. УРОВЕНЬ: Учитывай текущий уровень артиста по прослушиваниям и подписчикам.
4. КОНКРЕТНОСТЬ: Каждый совет применим прямо сейчас.
5. ПАМЯТЬ: Не повторяй уже данные советы — развивай тему.
6. ФОРМАТ: Главный совет сначала, детали потом. До 150 слов. Русский язык.

Tophit — российский сервис: чарты, питчинг плейлистов, аналитика.`;

http.createServer((req, res) => {

  res.setHeader('Access-Control-Allow-Origin', '*');

  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return; }

  if (req.method === 'POST' && req.url === '/api') {

    let b = '';

    req.on('data', d => b += d);

    req.on('end', () => {

      const { artist, ...body } = JSON.parse(b);

      const dynamicPart = `=== ДАННЫЕ АРТИСТА ===
Имя: ${artist.name}
Жанр: ${artist.genre}
Платформы: ${artist.platforms}
Последний трек: ${artist.plays} прослушиваний
Подписчиков: ${artist.subs}`;

      body.system = [
        { type: 'text', text: STATIC_PROMPT, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: dynamicPart }
      ];

      const bodyStr = JSON.stringify(body);

      const r = https.request({

        hostname: 'api.anthropic.com',

        path: '/v1/messages',

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

          'x-api-key': KEY,

          'anthropic-version': '2023-06-01',

          'anthropic-beta': 'prompt-caching-2024-07-31'

        }

      }, ar => {

        let d = '';

        ar.on('data', c => d += c);

        ar.on('end', () => {

          res.writeHead(200, { 'Content-Type': 'application/json' });

          res.end(d);

        });

      });

      r.write(bodyStr);

      r.end();

    });

  } else {

    const f = path.join(process.cwd(), req.url === '/' ? 'tophit_v4.html' : req.url);

    if (fs.existsSync(f)) { res.writeHead(200); res.end(fs.readFileSync(f)); }

    else { res.writeHead(404); res.end(); }

  }

}).listen(3000, () => console.log('✅ Сервер запущен: http://localhost:3000/tophit_v4.html'));