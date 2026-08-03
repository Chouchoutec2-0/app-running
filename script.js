const promptInput = document.getElementById('prompt-input');
const promptSubmitBtn = document.getElementById('prompt-submit-btn');
const promptContainerInner = document.getElementById('prompt-container-inner');
const heroSection = document.getElementById('hero-section');
const bottomPromptWrapper = document.getElementById('bottom-prompt-wrapper');
const resultsSection = document.getElementById('results-section');
const favoritesSection = document.getElementById('favorites-section');
const zoneResultat = document.getElementById('shoe-result');
const titreResultats = document.getElementById('results-title');
const zoneStats = document.getElementById('stats-container');
const aiLoader = document.getElementById('ai-loader');
const zoneFavoris = document.getElementById('favorites-list');
const boutonViderFav = document.getElementById('clear-fav-btn');

const searchView = document.getElementById('search-view');
const detailView = document.getElementById('detail-view');
const detailContent = document.getElementById('detail-content');
const boutonRetour = document.getElementById('back-btn');

const menuBtn = document.getElementById('menu-btn');
const navModal = document.getElementById('nav-modal');
const closeNavBtn = document.getElementById('close-nav-btn');
const navShoesBtn = document.getElementById('nav-shoes-btn');
const historyListContainer = document.getElementById('history-list');

// Stockage propre des paires complètes dans le LocalStorage
let favoris = JSON.parse(localStorage.getItem('running_favoris_v3')) || [];
let historiqueRecherches = JSON.parse(sessionStorage.getItem('running_history')) || [];

if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
        const offset = window.innerHeight - window.visualViewport.height;
        if (offset > 100) {
            bottomPromptWrapper.style.transform = `translateY(-${offset}px)`;
        } else {
            bottomPromptWrapper.style.transform = 'translateY(0)';
        }
    });
}

menuBtn.addEventListener('click', () => { 
    afficherHistorique();
    navModal.style.display = 'flex'; 
});
closeNavBtn.addEventListener('click', () => { navModal.style.display = 'none'; });
navModal.addEventListener('click', (e) => { if (e.target === navModal) navModal.style.display = 'none'; });

navShoesBtn.addEventListener('click', () => {
    reinitialiserRecherche();
    navModal.style.display = 'none';
});

function enregistrerRecherche(promptText) {
    const propre = promptText.trim();
    if (!propre) return;
    historiqueRecherches = historiqueRecherches.filter(item => item.toLowerCase() !== propre.toLowerCase());
    historiqueRecherches.unshift(propre);
    if (historiqueRecherches.length > 8) historiqueRecherches.pop();
    sessionStorage.setItem('running_history', JSON.stringify(historiqueRecherches));
}

function afficherHistorique() {
    if (historiqueRecherches.length === 0) {
        historyListContainer.innerHTML = `<p style="font-size:12px; color:#64748b; text-align:center;">Aucune recherche récente.</p>`;
        return;
    }
    let html = "";
    historiqueRecherches.forEach(query => {
        const queryClean = query.replace(/'/g, "\\'");
        html += `
            <div class="history-item" onclick="relancerDepuisHistorique('${queryClean}')">
                <span>🕒</span>
                <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${query}</span>
            </div>
        `;
    });
    historyListContainer.innerHTML = html;
}

window.relancerDepuisHistorique = function(query) {
    navModal.style.display = 'none';
    promptInput.value = query;
    lancerAnalysePrompt();
};

window.effacerHistorique = function() {
    historiqueRecherches = [];
    sessionStorage.removeItem('running_history');
    afficherHistorique();
};

window.remplirPrompt = function(texte) {
    promptInput.value = texte;
    lancerAnalysePrompt();
};

async function obtenirRecommandationsGemini(promptTexte) {
    const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptTexte })
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Erreur serveur (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.recommendations.slice(0, 5);
}

async function lancerAnalysePrompt() {
    const promptTexte = promptInput.value;
    if (!promptTexte.trim()) return;

    enregistrerRecherche(promptTexte);
    promptContainerInner.classList.add('gemini-searching');

    heroSection.style.opacity = '0';
    heroSection.style.transform = 'translateY(-8px)';

    setTimeout(async () => {
        heroSection.style.display = 'none';
        resultsSection.style.display = 'block';
        zoneResultat.style.display = 'none';
        zoneStats.innerHTML = '';
        aiLoader.style.display = 'flex';
        titreResultats.textContent = "Gemini analyse ta demande...";

        try {
            const top5 = await obtenirRecommandationsGemini(promptTexte);

            promptContainerInner.classList.remove('gemini-searching');
            bottomPromptWrapper.style.display = 'none';
            aiLoader.style.display = 'none';
            zoneResultat.style.display = 'block';
            afficherResultatsIA(top5, promptTexte);
        } catch (error) {
            console.error("Erreur critique :", error);
            promptContainerInner.classList.remove('gemini-searching');
            aiLoader.style.display = 'none';
            zoneResultat.style.display = 'block';
            titreResultats.textContent = "Erreur de génération";
            zoneResultat.innerHTML = `<div class="error-msg" style="padding:15px; color:#f87171; font-size:13px; text-align:center;">Une erreur est survenue : ${error.message}</div>`;
        }
    }, 120);
}

window.reinitialiserRecherche = function() {
    resultsSection.style.display = 'none';
    zoneResultat.innerHTML = '';
    promptInput.value = '';
    promptContainerInner.classList.remove('gemini-searching');

    heroSection.style.display = 'block';
    bottomPromptWrapper.style.display = 'flex';

    setTimeout(() => {
        heroSection.style.opacity = '1';
        heroSection.style.transform = 'translateY(0)';
        bottomPromptWrapper.style.opacity = '1';
        bottomPromptWrapper.style.transform = 'translateY(0)';
        promptInput.focus();
    }, 30);
};

promptSubmitBtn.addEventListener('click', lancerAnalysePrompt);
promptInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') lancerAnalysePrompt();
});

function genererScoreRingHTML(score) {
    let couleur = "#38bdf8";
    if (score >= 85) couleur = "#10b981";
    else if (score < 65) couleur = "#f59e0b";

    return `
        <div class="score-ring-wrapper" title="Match : ${score}%">
            <svg class="score-ring-svg" viewBox="0 0 36 36">
                <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                <path class="circle-fill" stroke="${couleur}" stroke-dasharray="${score}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
            </svg>
            <div class="score-text" style="color:${couleur};">${score}%</div>
        </div>
    `;
}

function genererMediaVisuel(imageStr) {
    if (imageStr && imageStr.startsWith("http")) {
        return `<img src="${imageStr}" alt="Photo" class="shoe-img-tag" onerror="this.onerror=null;this.replaceWith('👟');">`;
    } else {
        return `<span class="shoe-emoji">${imageStr || '👟'}</span>`;
    }
}

// Graphique d'évolution du prix ultra-pro en SVG avec dégradé
function genererCourbePrixSVG(historiquePrix, prixActuel) {
    const prix = (historiquePrix && historiquePrix.length >= 4) ? historiquePrix : [prixActuel + 30, prixActuel + 20, prixActuel + 10, prixActuel];
    const max = Math.max(...prix) + 5;
    const min = Math.min(...prix) - 5;
    const height = 80;
    const width = 280;

    const points = prix.map((val, idx) => {
        const x = (idx / (prix.length - 1)) * (width - 40) + 20;
        const y = height - ((val - min) / (max - min)) * (height - 30) - 10;
        return { x, y, val };
    });

    const pathD = `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}`;
    const areaD = `${pathD} L ${points[points.length - 1].x},${height} L ${points[0].x},${height} Z`;

    let pointsHTML = points.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="#38bdf8" stroke="#0f172a" stroke-width="2" />
        <text x="${p.x}" y="${p.y - 8}" font-size="9.5" fill="#e2e8f0" text-anchor="middle" font-weight="700">${p.val}€</text>
    `).join('');

    return `
        <div style="background: rgba(15, 23, 42, 0.7); padding: 14px; border-radius: 14px; border: 1px solid var(--border-subtle); margin-top: 14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 12px;">
                <span style="font-size: 11px; color: var(--accent-cyan); font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">📈 Évolution du prix (4 mois)</span>
                <span style="font-size: 11px; color: #10b981; font-weight: 700;">Meilleur prix : ${prixActuel} €</span>
            </div>
            <svg viewBox="0 0 ${width} ${height}" style="width: 100%; height: auto; overflow: visible;">
                <defs>
                    <linearGradient id="gradArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.3"/>
                        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
                    </linearGradient>
                </defs>
                <path d="${areaD}" fill="url(#gradArea)" />
                <path d="${pathD}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
                ${pointsHTML}
            </svg>
            <div style="display:flex; justify-content:space-between; font-size: 9px; color: #64748b; margin-top: 6px;">
                <span>Mois -3</span>
                <span>Mois -2</span>
                <span>Mois dernier</span>
                <span>Aujourd'hui</span>
            </div>
        </div>
    `;
}

function estDansLesFavoris(chaussure) {
    return favoris.some(f => f.marque === chaussure.marque && f.modele === chaussure.modele);
}

window.toggleFavoriIndex = function(index, e) {
    if (e) e.stopPropagation();
    const chaussure = window._derniersResultatsWeb[index];
    if (!chaussure) return;

    const favIndex = favoris.findIndex(f => f.marque === chaussure.marque && f.modele === chaussure.modele);
    if (favIndex > -1) {
        favoris.splice(favIndex, 1);
    } else {
        favoris.push(chaussure);
    }
    localStorage.setItem('running_favoris_v3', JSON.stringify(favoris));
    afficherResultatsIA(window._derniersResultatsWeb);
    afficherFavoris();
};

window.supprimerFavori = function(favIndex, e) {
    if (e) e.stopPropagation();
    favoris.splice(favIndex, 1);
    localStorage.setItem('running_favoris_v3', JSON.stringify(favoris));
    afficherFavoris();
    if (window._derniersResultatsWeb) {
        afficherResultatsIA(window._derniersResultatsWeb);
    }
};

function afficherResultatsIA(top5, promptOrigin) {
    window._derniersResultatsWeb = top5;
    if (top5 && top5.length > 0) {
        titreResultats.textContent = `Paires recommandées ⚡`;
        
        const sommePrix = top5.reduce((acc, curr) => acc + (curr.prix || 140), 0);
        const prixMoyen = Math.round(sommePrix / top5.length);
        zoneStats.innerHTML = `<div style="font-size: 11px; color: var(--accent-cyan); margin-bottom: 12px; background: rgba(56,189,248,0.06); padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border-subtle);">Prix moyen : <strong>${prixMoyen} €</strong></div>`;

        let texteResultat = "";
        top5.forEach(function(chaussure, index) {
            const isFav = estDansLesFavoris(chaussure);
            
            texteResultat += `
                <div class="shoe-card" onclick="ouvrirFicheProduitWeb(${index})">
                    <div class="shoe-info">
                        ${genererMediaVisuel(chaussure.image)}
                        <div class="shoe-details">
                            <span>#${index + 1} • ${chaussure.marque}</span>
                            <strong>${chaussure.modele}</strong>
                        </div>
                    </div>
                    <div class="shoe-right">
                        ${genererScoreRingHTML(chaussure.score || 90)}
                        <div class="shoe-price">${chaussure.prix || '140'} €</div>
                        <button class="fav-btn" onclick="toggleFavoriIndex(${index}, event)">
                            ${isFav ? '❤️' : '🤍'}
                        </button>
                    </div>
                </div>
            `;
        });
        
        zoneResultat.innerHTML = texteResultat;
    } else {
        titreResultats.textContent = "Résultats (0)";
        zoneStats.innerHTML = "";
        zoneResultat.innerHTML = `<div class="error-msg">Aucun résultat renvoyé.</div>`;
    }
}

// Fiche Produit Complète (Détail + Analyse Profil + Courbe de Prix + Bouton Achat)
window.ouvrirFicheProduitWeb = function(index) {
    const chaussure = window._derniersResultatsWeb[index];
    if (!chaussure) return;
    afficherDetailObjet(chaussure);
};

window.ouvrirFicheDepuisFavori = function(favIndex) {
    const chaussure = favoris[favIndex];
    if (!chaussure) return;
    afficherDetailObjet(chaussure);
};

function afficherDetailObjet(chaussure) {
    const lienGoogle = `https://www.google.com/search?q=acheter+${encodeURIComponent(chaussure.marque + ' ' + chaussure.modele)}`;

    let mediaGrandDetail = "";
    if (chaussure.image && chaussure.image.startsWith("http")) {
        mediaGrandDetail = `<img src="${chaussure.image}" alt="Photo" class="detail-big-img" onerror="this.onerror=null;this.replaceWith('👟');">`;
    } else {
        mediaGrandDetail = `<div class="detail-big-emoji">${chaussure.image || '👟'}</div>`;
    }

    let pointsClesHTML = "";
    if (chaussure.points_cles && chaussure.points_cles.length > 0) {
        pointsClesHTML = `
            <div style="background: rgba(15, 23, 42, 0.6); padding: 12px; border-radius: 12px; border: 1px solid var(--border-subtle); margin-top: 12px;">
                <h3 style="font-size:10.5px; margin:0 0 8px 0; color:var(--accent-cyan); text-transform:uppercase; letter-spacing:0.5px;">✦ Atouts Techniques</h3>
                <ul style="margin:0; padding-left:14px; font-size:12px; color:#cbd5e1; line-height:1.5;">
                    ${chaussure.points_cles.map(pt => `<li>${pt}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    const explicationGabaritFoulee = chaussure.explication_gabarit_foulee || 
        `Cette paire s'adapte spécifiquement aux exigences de ton profil pour t'offrir un compromis optimal entre amorti, stabilité et relance.`;

    const marchandText = chaussure.meilleur_marchand ? `Meilleur prix identifié chez <strong>${chaussure.meilleur_marchand}</strong>` : `Offres en ligne disponibles`;

    const courbePrixHTML = genererCourbePrixSVG(chaussure.historique_prix, chaussure.prix || 140);

    detailContent.innerHTML = `
        <div class="detail-hero">
            ${mediaGrandDetail}
            <div class="detail-brand">${chaussure.marque}</div>
            <h2 class="detail-title">${chaussure.modele}</h2>
            <div style="display:flex; justify-content:center; gap:6px; flex-wrap:wrap;">
                <span style="background:rgba(56,189,248,0.1); color:#38bdf8; padding:3px 8px; border-radius:6px; font-size:10px; font-weight:700;">TERRAIN: ${(chaussure.terrain || 'ROUTE').toUpperCase()}</span>
                <span style="background:rgba(16,185,129,0.1); color:#10b981; padding:3px 8px; border-radius:6px; font-size:10px; font-weight:700;">FOULÉE: ${(chaussure.foulee || 'NEUTRE').toUpperCase()}</span>
                <span style="background:rgba(245,158,11,0.1); color:#f59e0b; padding:3px 8px; border-radius:6px; font-size:10px; font-weight:700;">GABARIT: ${(chaussure.poids_coureur || 'STANDARD').toUpperCase()}</span>
            </div>
        </div>

        <div style="background: rgba(56,189,248,0.05); padding: 12px 14px; border-radius: 12px; border: 1px solid rgba(56,189,248,0.18);">
            <h3 style="font-size:10.5px; margin:0 0 6px 0; color:#38bdf8; text-transform:uppercase; letter-spacing:0.5px;">💡 Analyse Gabarit & Foulée</h3>
            <p style="font-size:12px; line-height:1.45; color:#e2e8f0; margin:0;">${explicationGabaritFoulee}</p>
        </div>

        ${pointsClesHTML}

        ${courbePrixHTML}

        <div style="margin-top:18px; text-align:center;">
            <p style="font-size:11px; color:#94a3b8; margin-bottom:8px;">🛒 ${marchandText} à <strong style="color:#fff;">${chaussure.prix || 140} €</strong> ${(chaussure.prix_conseille ? `<span style="text-decoration:line-through; color:#64748b; margin-left:4px;">${chaussure.prix_conseille}€</span>` : '')}</p>
            <a href="${lienGoogle}" target="_blank" style="display:block; text-decoration:none; background:linear-gradient(135deg, #10b981, #059669); color:#fff; font-weight:700; padding:12px; border-radius:12px; font-size:13px; box-shadow:0 4px 15px rgba(16,185,129,0.25);">Acheter au meilleur prix 🛍️</a>
        </div>
    `;

    searchView.style.display = 'none';
    detailView.style.display = "block";
    window.scrollTo(0, 0);
}

boutonRetour.addEventListener('click', function() {
    detailView.style.display = "none";
    searchView.style.display = "block";
    window.scrollTo(0, 0);
});

// Affichage détaillé des Favoris
function afficherFavoris() {
    if (favoris.length === 0) {
        favoritesSection.style.display = 'none';
        zoneFavoris.innerHTML = '';
        return;
    }
    favoritesSection.style.display = 'block';
    let texteFav = "";
    favoris.forEach((chaussure, favIndex) => {
        texteFav += `
            <div class="shoe-card" onclick="ouvrirFicheDepuisFavori(${favIndex})">
                <div class="shoe-info">
                    ${genererMediaVisuel(chaussure.image)}
                    <div class="shoe-details">
                        <span>${chaussure.marque}</span>
                        <strong>${chaussure.modele}</strong>
                    </div>
                </div>
                <div class="shoe-right">
                    <div class="shoe-price">${chaussure.prix || '140'} €</div>
                    <button class="fav-btn" onclick="supprimerFavori(${favIndex}, event)">❤️</button>
                </div>
            </div>
        `;
    });
    zoneFavoris.innerHTML = texteFav;
}

boutonViderFav.addEventListener('click', function() {
    favoris = [];
    localStorage.removeItem('running_favoris_v3');
    afficherFavoris();
    if (window._derniersResultatsWeb) {
        afficherResultatsIA(window._derniersResultatsWeb);
    }
});

promptInput.value = "";
afficherFavoris();
