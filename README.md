# Brique de templating d'un générateur de PDF

Cette brique transforme un template et ses données en une page HTML complète, prête à être convertie en PDF par Chromium. Le template est un composant React. L'exemple livré est une facture du BTP, avec des lots, des lignes de texte et plusieurs taux de TVA.

Seule cette brique est codée. L'architecture du générateur et les décisions qui la structurent sont dans le [support d'architecture](docs/architecture.md).

## Démarrer

Prérequis : Node.js 24 ou plus récent.

```bash
npm install
npm test            # les tests
npm run typecheck   # la vérification des types
npm run sample      # écrit out/sample-invoice.html, une facture de 300 lignes
```

Pour obtenir le PDF avec Gotenberg, le convertisseur prévu en production, il faut Docker. Lancer Gotenberg :

```bash
docker run --rm -p 3000:3000 gotenberg/gotenberg:9
```

Puis, dans un autre terminal, lui envoyer la page. Il attend un fichier nommé `index.html` :

```bash
curl --request POST http://localhost:3000/forms/chromium/convert/html --form "files=@out/sample-invoice.html;filename=index.html" --form preferCssPageSize=true -o out/sample-invoice.pdf
```

Sous Windows PowerShell, taper `curl.exe` au lieu de `curl`. Le PDF obtenu fait 12 pages A4.

Sans Docker : ouvrir `out/sample-invoice.html` dans Chrome, puis Imprimer > Enregistrer au format PDF, en décochant « En-têtes et pieds de page ».

## Utilisation

```ts
import { InvoiceTemplate, renderDocument } from './src/index.js';

const html = renderDocument(InvoiceTemplate, {
  invoice, // la facture telle que figée à l'émission
  settings: { accentColor: 'blue', separateQuantityAndUnit: true },
});
```

`renderDocument` est le seul point d'entrée : un template et ses données en entrée, la page HTML complète en sortie (doctype, CSS inclus, aucune ressource externe). La page sort d'un seul bloc, sans indentation : elle est faite pour Chromium. Pour la lire, mieux vaut l'ouvrir dans un navigateur et l'inspecter.

## Organisation

```
src/
  render-document.tsx     template + données → page HTML complète
  index.ts                ce que la brique expose
  invoice/
    invoice.ts            les données d'entrée : la facture figée et les réglages du client
    invoice-template.tsx  le HTML de la facture, en composants React
    invoice-view.ts       le view-model : numérotation et mise en forme des valeurs affichées
    invoice-styles.ts     le CSS d'impression et la palette de couleurs
    french-format.ts      montants, pourcentages, quantités et dates à la française
scripts/
  sample-invoice.ts       les données d'une facture de 300 lignes
  render-sample.ts        écrit cette facture, qui sert à vérifier la pagination
```

Les tests (`*.test.ts`) et leurs données (`invoice.fixtures.ts`) sont à côté du code qu'ils vérifient. Pour relire la brique : `invoice-template.tsx` d'abord (le HTML de la facture), puis `invoice-view.ts` (d'où viennent les valeurs affichées), puis les deux fichiers de tests.

## Choix propres à la brique

Le choix de React et d'un view-model est expliqué dans le support (décision 3). Les autres choix ne concernent que la brique :

- **Une bibliothèque, sans NestJS.** La brique est une fonction pure, qui ne lit ni la base ni le réseau. Le worker NestJS l'appelle depuis l'un de ses services.
- **Les montants arrivent calculés.** La brique les met en forme et ne les calcule jamais. Le module de facturation reste la seule source des montants et de leurs arrondis : un PDF ne peut pas contredire la comptabilité d'un centime.
- **Des réglages bornés.** Deux exemples, inspirés des configurateurs du marché : la couleur, choisie dans une palette, et les colonnes quantité et unité, séparées ou non. Chaque combinaison doit s'afficher correctement. Une couleur libre demanderait de valider sa valeur avant de l'écrire dans le CSS.
- **Un contrat avec le convertisseur.** Le CSS d'impression pagine : en-tête du tableau répété sur chaque page, lignes jamais coupées, totaux gardés ensemble, « Page X sur Y » en bas de page. Les couleurs s'impriment même si le convertisseur n'imprime pas les fonds. Le convertisseur doit en revanche respecter la taille de page du CSS, sinon Chromium imprime au format Letter : avec Gotenberg, c'est l'option `preferCssPageSize`.

## Tests

Quatre tests, choisis pour ce qu'ils protègent. Vitest en compte cinq, parce que le deuxième tourne avec et sans colonnes séparées.

1. **Ligne de texte** (view-model) : elle n'a ni numéro ni montant, et la numérotation continue après elle (1.1, texte, 1.2). C'est ainsi que nous lisons la « ligne vide » de l'énoncé : une ligne sans prix.
2. **Colonnes** (HTML produit) : avec ou sans colonnes quantité et unité séparées, chaque ligne du tableau couvre exactement les colonnes de l'en-tête. Un réglage du client ne doit jamais décaler le tableau.
3. **Couleur hors palette** (view-model) : un réglage enregistré avant un changement de palette fait échouer le rendu avec une erreur claire, plutôt que d'imprimer un en-tête illisible.
4. **HTML saisi par un utilisateur** (HTML produit) : dans chacun des champs affichés, il ressort comme du texte. Chromium interprète tout le HTML qu'il reçoit : une balise injectée pourrait lui faire appeler une adresse du réseau interne. Le test échoue dès qu'un seul champ n'est plus échappé, par exemple avec `dangerouslySetInnerHTML`.

Ce qui n'est pas testé ici :

- **Le calcul des totaux** : il appartient au module de facturation, avec ses règles d'arrondi, la retenue de garantie et les acomptes.
- **La pagination** : c'est Chromium qui découpe les pages. Elle a été vérifiée à l'œil sur la facture de 300 lignes (12 pages) : en-tête répété, aucune ligne coupée, pages numérotées, totaux groupés. Pour l'automatiser : rendre quelques factures de référence avec Gotenberg en CI et comparer les images des pages.
- **Les formats** (montants, dates) : ils viennent d'`Intl`, fourni par Node.

## Limites connues

- Les données sont supposées valides : le worker les valide en les relisant depuis la base. Seule la couleur est revérifiée ici, parce que la palette appartient à la brique.
- Un titre de lot peut se retrouver seul en bas de page.
- Les polices sont celles du système (Arial, ou Liberation Sans dans l'image de Gotenberg). Pour un rendu identique partout, il faudrait inclure la police dans le CSS.
- Pas de logo : il viendrait dans les données sous forme d'image incluse (data URI), jamais par une URL.
