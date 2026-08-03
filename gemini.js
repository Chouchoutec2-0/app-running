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

        const systemPrompt = `Tu es l'expert mondial du running. En te basant sur la recherche utilisateur : "${prompt}", sélectionne les 5 meilleures paires de chaussures actuelles.
Pour chaque paire, génère une analyse ultradétaillée incluant :
- Une justification personnalisée du choix selon le gabarit et la foulée.
- Le nom du revendeur où trouver la paire au meilleur prix actuellement (ex: i-Run, Alltricks, Top4Running, Running Warehouse, etc.).
- L'historique d'évolution du prix sur les 4 derniers mois.

Retourne STRICTEMENT un objet JSON valide (sans texte autour, sans markdown) respectant ce format :
{
  "recommendations": [
    {
      "id": 1,
      "marque": "NomMarque",
      "modele": "NomModele",
      "terrain": "Route / Sous-bois",
      "poids_coureur": "Coureur < 85 kg",
      "foulee": "Neutre / Universelle",
      "niveau": "Intermédiaire / Marathon",
      "prix": 140,
      "prix_conseille": 170,
      "meilleur_marchand": "i-Run.fr",
      "score": 95,
      "image": "👟",
      "points_cles": ["Amorti dynamique et moelleux", "Excellente tenue de cheville", "Tige mesh ultra-respirante"],
      "explication_gabarit_foulee": "Cette paire convient parfaitement à ton profil grâce à sa mousse haute densité qui absorbe efficacement les impacts. Elle offre un maintien idéal pour une foulée neutre sur les moyennes et longues distances.",
      "historique_prix": [170, 160, 150, 140]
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
