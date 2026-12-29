# Château Belle au Bois Dormant — Site vitrine

Site vitrine léger en HTML, CSS et JavaScript natif pour le **Château Belle au Bois Dormant** *(anciennement Château Fontguitard)* à Cambounet-sur-le-Sor (Tarn).

## Ajouter vos photos Facebook

Créez (ou utilisez) le dossier `images/` à la racine du projet et déposez-y vos photos avec ces noms exacts — elles remplaceront automatiquement les emplacements prévus sur le site :

- `images/facade-chateau.jpg` — Façade du château et parc arboré (photo de couverture)
- `images/chambre-double.jpg` — Chambre en pierres apparentes / lit double
- `images/chambre-twin.jpg` — Chambre à deux lits simples
- `images/piscine-parc.jpg` — Grande piscine 12 × 6 m dans le parc
- `images/toiture-ardoises.jpg` — Rénovation de la toiture en ardoises de Dourgne

## Modifier les textes, tarifs ou travaux

Tout le contenu est dans `index.html` :
- **Chambres & tarifs** : section `#chambres`
- **Piscine** : section `#piscine`
- **Privatisation & événements** : section `#evenements`
- **Journal de chantier** : section `#travaux`
- **Coordonnées** : section `#contact`

## Héberger gratuitement le site

Comme il s'agit d'un site statique (aucune base de données ni serveur requis), vous pouvez le mettre en ligne gratuitement en quelques minutes sur :
- **GitHub Pages** (comme votre portfolio `github.io`),
- **Cloudflare Pages**, ou
- **Netlify** (glisser-déposer du dossier).

Si vous souhaitez que le formulaire envoie directement un e-mail sans ouvrir le client mail du visiteur, vous pourrez brancher un service gratuit comme [Formspree](https://formspree.io/) ou [Web3Forms](https://web3forms.com/) sur l'attribut `action` du `<form>`.
