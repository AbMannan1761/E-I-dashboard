const { get, put } = require('@vercel/blob');

const ALLOWED_KEYS = {
  calendar: 'ei-data/calendar.json',
  rd: 'ei-data/rd.json',
};

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const key = req.query && req.query.key;
  const pathname = ALLOWED_KEYS[key];
  if (!pathname) {
    return res.status(400).json({ error: 'Invalid store key' });
  }

  try {
    if (req.method === 'GET') {
      const result = await get(pathname, { access: 'private' });
      if (!result || !result.stream) {
        return res.status(200).json({ items: null });
      }
      const text = await new Response(result.stream).text();
      const items = JSON.parse(text);
      return res.status(200).json({ items });
    }

    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') {
        body = JSON.parse(body);
      }
      if (!body || !Array.isArray(body.items)) {
        return res.status(400).json({ error: 'Body must contain an items array' });
      }
      await put(pathname, JSON.stringify(body.items), {
        access: 'private',
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json',
      });
      return res.status(200).json({ ok: true, count: body.items.length });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    if (err && err.name === 'BlobNotFoundError') {
      return res.status(200).json({ items: null });
    }
    console.error('Store error:', err);
    return res.status(500).json({ error: 'Cloud storage error' });
  }
};
