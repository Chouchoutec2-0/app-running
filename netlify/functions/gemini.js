exports.handler = async function(event, context) {
    if (event.httpMethod !== 'POST') {
        return { 
            statusCode: 405, 
            body: JSON.stringify({ error: 'Méthode non autorisée' }) 
        };
    }

    try {
        const body = JSON.parse(event.body || '{}');
        const prompt = body.prompt;

        if (!prompt) {
            return { 
                statusCode: 400, 
                body: JSON.stringify({ error: 'Prompt manquant' }) 
            };
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return {
                statusCode: 500,
                body: JSON.stringify({ error: "La variable GEMINI_API_KEY est manquante dans Netlify." })
            };
        }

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

        const apiResponse = await fetch(url, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'X-goog-api-key': apiKey
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: systemPrompt }] }]
            })
        });

        if (!apiResponse.ok) {
            const errText = await apiResponse.text();
            return { 
                statusCode: apiResponse.status, 
                body: JSON.stringify({ error: `Erreur Google: ${errText}` }) 
            };
        }

        const data = await apiResponse.json();
        const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
        const jsonMatch = textResponse ? textResponse.match(/\{[\s\S]*\}/) : null;
        
        if (!jsonMatch) {
            return { 
                statusCode: 500, 
                body: JSON.stringify({ error: "Format JSON introuvable dans la réponse de l'IA" }) 
            };
        }

        return {
            statusCode: 200,
            headers: { "Content-Type": "application/json" },
            body: jsonMatch[0]
        };

    } catch (error) {
        return { 
            statusCode: 500, 
            body: JSON.stringify({ error: error.message }) 
        };
    }
};
