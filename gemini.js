export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405.json({ error: 'Méthode non autorisée' }));
    }

    const { prompt } = req.body;
    if (!prompt) {
        return res.status(400).json({ error: 'Prompt manquant' });
    }

    const apiKey = process.env.GEMINI_API_KEY; // Récupéré de manière ultra-sécurisée par Vercel
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";

    const systemPrompt = `Tu es l'expert mondial du running. En te basant sur les meilleures paires du marché correspondant précisément à cette recherche : "${prompt}", sélectionne les 5 meilleures paires de chaussures actuelles.
Retourne STRICTEMENT un objet JSON valide (sans texte autour, sans markdown) respectant exactement ce format :
{
  "recommendations": [
    {
      "id": 1,
      "marque": "NomMarque",
      "modele": "NomModele",
      "terrain": "route",
      "poids_coureur": "standard",
      "niveau": "intermediaire",
      "prix": 140,
      "score": 95,
      "image": "👟",
      "points_cles": ["Point fort 1", "Point fort 2", "Point fort 3"]
    }
  ]
}`;

    try {
        const apiResponse = await fetch(url, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'X-goog-api-key': apiKey
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: systemPrompt }]
                }]
            })
        });

        if (!apiResponse.ok) {
            const errText = await apiResponse.text();
            throw new Error(`Erreur Google: ${errText}`);
        }

        const data = await apiResponse.json();
        const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
        
        const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("Format JSON introuvable");

        const parsedData = JSON.parse(jsonMatch[0]);
        return res.status(200).json(parsedData);

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
