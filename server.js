const http = require('http');
const https = require('https');

const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const server = http.createServer((req, res) => {
  const origin = req.headers['origin'] || '*';
  
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/chat') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        
        const openaiPayload = JSON.stringify({
          model: OPENAI_MODEL,
          max_tokens: 1000,
          messages: [
            { role: 'system', content: payload.system || '' },
            ...payload.messages.slice(-14),
          ],
        });

        const options = {
          hostname: 'api.openai.com',
          path: '/v1/chat/completions',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Length': Buffer.byteLength(openaiPayload),
          },
        };

        const apiReq = https.request(options, apiRes => {
          let data = '';
          apiRes.on('data', chunk => data += chunk);
          apiRes.on('end', () => {
            res.writeHead(apiRes.statusCode, {
              'Access-Control-Allow-Origin': '*',
              'Content-Type': 'application/json',
            });
            try {
              const parsed = JSON.parse(data);
              if (parsed.choices && parsed.choices[0]) {
                const reply = parsed.choices[0].message.content;
                res.end(JSON.stringify({
                  content: [{ type: 'text', text: reply }]
                }));
              } else {
                res.end(data);
              }
            } catch (e) {
              res.end(data);
            }
          });
        });

        apiReq.on('error', err => {
          res.writeHead(500, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });

        apiReq.write(openaiPayload);
        apiReq.end();
      } catch (e) {
        res.writeHead(400, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Bad request' }));
      }
    });
    return;
  }

  res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'ok' }));
});

server.listen(PORT, () => console.log(`Coach API rodando na porta ${PORT}`));
