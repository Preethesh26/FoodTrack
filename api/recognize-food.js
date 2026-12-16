export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Food recognition is not configured yet. Add GEMINI_API_KEY in Vercel.' });
  try {
    const { image, mimeType } = req.body || {};
    if (!image || typeof image !== 'string' || !/^image\/(jpeg|png|webp|heic|heif)$/.test(mimeType || '')) {
      return res.status(400).json({ error: 'Upload a JPEG, PNG, WebP or HEIC food photo.' });
    }
    if (image.length > 12_000_000) return res.status(413).json({ error: 'Image is too large. Choose a smaller photo (under about 9 MB).' });
    const prompt = `Identify the visible food in this meal photo and estimate the edible serving shown. Return ONLY valid JSON with this exact shape: {"foodName":"short descriptive meal name","estimatedGrams":250,"calories":420,"protein":22,"carbs":48,"fat":14,"confidence":"medium","notes":"Brief uncertainty or portion note"}. Nutrition numbers must represent the whole visible serving, not per 100g. Use realistic estimates; do not claim exact measurement. If multiple foods are visible, describe them together as one meal and estimate combined nutrition. If the image is not food or cannot be identified, return {"error":"Please upload a clear photo of food."}.`;
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: image } }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      console.error('Gemini request failed:', response.status, payload?.error?.message);
      return res.status(502).json({ error: 'Gemini API error (' + response.status + '): ' + String(payload?.error?.message || 'Please try again.').slice(0, 220) });
    }
    const text = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
    if (!text) return res.status(502).json({ error: 'No food analysis was returned. Try another photo.' });
    const result = JSON.parse(text);
    if (result.error) return res.status(422).json({ error: result.error });
    const fields = ['estimatedGrams', 'calories', 'protein', 'carbs', 'fat'];
    if (!result.foodName || fields.some(k => !Number.isFinite(Number(result[k])) || Number(result[k]) < 0)) {
      return res.status(502).json({ error: 'The food estimate was incomplete. Please try again.' });
    }
    return res.status(200).json({
      foodName: String(result.foodName).slice(0, 120),
      estimatedGrams: Math.min(5000, Math.round(Number(result.estimatedGrams))),
      calories: Math.round(Number(result.calories)),
      protein: Math.round(Number(result.protein) * 10) / 10,
      carbs: Math.round(Number(result.carbs) * 10) / 10,
      fat: Math.round(Number(result.fat) * 10) / 10,
      confidence: ['low', 'medium', 'high'].includes(String(result.confidence).toLowerCase()) ? String(result.confidence).toLowerCase() : 'medium',
      notes: String(result.notes || 'Nutrition values are estimates from the photo.').slice(0, 240)
    });
  } catch (error) {
    console.error('Food recognition error:', error);
    return res.status(500).json({ error: 'Could not analyse this photo. Please try again.' });
  }
}
