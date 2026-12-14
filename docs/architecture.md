# Générateur de PDF : support d'architecture

Seule la brique de templating est codée (voir le [README](../README.md)) ; le reste est une proposition.

## 1. Cadrage

Avant toute technique : comprendre pourquoi refaire l'existant, fixer les règles métier et légales, puis mesurer volumes et délais.

| Question | À qui | Hypothèse retenue |
|---|---|---|
| Que reproche-t-on à l'existant ? | Équipe tech | inconnu : on part de zéro |
| Qui écrit les templates ? | Produit | les développeurs |
| Que règle le client lui-même ? | Produit, support | des options bornées, comme sur Obat |
| Faut-il un aperçu avant d'émettre ? | Produit | oui, immédiat ; le PDF en secondes |
| Quels documents figer, et quand ? | Produit, juridique | facture au numéro, devis à l'envoi |
| Que veut dire « ne plus changer » ? | Juridique | le fichier, gardé 10 ans (à confirmer) |
| Et la facture électronique ? | Comptabilité | Factur-X à anticiper |
| Combien de pages ? | Data | 500 au plus |
| Quel pic en fin de mois ? | Data, ops | 40 % des factures en 2 jours |
| Un sous-total reporté par page ? | Produit | non |

## 2. Architecture et arbitrages

```mermaid
flowchart LR
    FRONT["Front React"]

    subgraph AWS
        API["API NestJS"]
        DB[("PostgreSQL<br/>copies figées, statuts")]
        QUEUE[["Files SQS"]]
        DLQ[["File des échecs<br/>→ alerte"]]
        subgraph FARGATE["ECS Fargate"]
            WORKER["Worker NestJS<br/>données → HTML"]
            GOTENBERG["Gotenberg<br/>HTML → PDF"]
        end
        S3[("S3<br/>HTML ; PDF verrouillé")]
    end

    FRONT -->|"1. émettre, 4. suivre"| API
    API -->|"1. numéro, copie figée"| DB
    API -->|"1. message"| QUEUE
    QUEUE -.->|"échecs répétés"| DLQ
    QUEUE -->|"2. message"| WORKER
    DB -->|"2. copie figée"| WORKER
    WORKER -->|"3. statut"| DB
    WORKER <-->|"3. HTML → PDF"| GOTENBERG
    WORKER -->|"2. HTML, 3. PDF"| S3
    FRONT -.->|"4. lien signé"| S3
```

1. **Émettre** : l'API attribue le numéro, fige une copie des données et dépose un message dans la file.
2. **Préparer** : un worker lit la copie, en tire le HTML avec la brique de templating et le range dans S3.
3. **Convertir** : Gotenberg produit le PDF ; le worker le verrouille dans S3 et marque le document prêt.
4. **Télécharger** : le front suit le statut auprès de l'API, puis télécharge le PDF par un lien signé.

**Tenir la charge** : 10 000 PDF par jour, sur une journée de dix heures, font 0,3 par seconde. Mais si 40 % des 300 000 PDF du mois partent sur les deux derniers jours, chacun en compte 60 000, et l'heure de pointe, supposée double de la moyenne, 3,3 par seconde. Limité à 2 vCPU sur un poste de dev, Gotenberg convertit 12 pages en 0,3 s ; supposé trois fois plus lent sur Fargate, il met près d'une seconde par PDF. Il faut donc 3 à 4 conteneurs à ce pic, 1 ou 2 le reste du mois, et une trentaine au pic à dix fois le volume.

### Décision 1 : rendre hors de l'API, avec une file et Gotenberg

Un rendu lourd ne doit gêner personne, et une petite équipe l'opère. Options considérées :

- **Dans l'API** : rien à ajouter, mais 300 pages ralentissent l'API pour tout le monde.
- **Lambda** : élastique, mais limitée à 15 minutes, et Chromium relancé à chaque démarrage.
- **Un worker avec puppeteer-cluster** : tout en TypeScript, un service de moins, avec pool et relances ; mais l'image Chromium est à nous, sans plafond de mémoire, redémarrage préventif ni PDF/A.
- **Retenue : un worker et Gotenberg**, chacun dans son conteneur sur ECS Fargate. Gotenberg gère Chromium par configuration (redémarrage préventif, plafond de mémoire, délais), produit du PDF/A et du Factur-X, et tourne à l'identique en local, où docker compose lance toute la chaîne avec S3 et SQS émulés.

La file absorbe le pic : un message n'en sort qu'après succès, une relance repart du HTML rangé, et des échecs répétés lèvent une alerte. ECS ajuste le nombre de workers et de Gotenberg aux messages en attente, et une action planifiée en ajoute avant chaque fin de mois. Les gros documents et les envois groupés ont leur propre file, servie par des conteneurs de 8 Go (451 pages : 13 s et 3,5 Go de mémoire mesurés) : un PDF attendu à l'écran ne patiente pas derrière eux. Pour grossir, on relève le plafond de conteneurs ; SQS et S3 suivent sans changement. Gotenberg est en Go, mais on consomme son image sans écrire de Go.

**Ce qu'on sacrifie** : un service de plus à opérer, le contrôle fin de Puppeteer, un PDF instantané.

### Décision 2 : figer le document à l'émission

Un document émis ne doit plus changer, même si la mise en forme évolue. Options considérées :

- **Régénérer à chaque téléchargement** : rien à stocker, mais le document change avec les données.
- **Figer les données, régénérer le PDF** : peu de stockage, mais un autre Chromium change le fichier.
- **Retenue : figer les données et produire le PDF une seule fois.** La copie est prise dans la même transaction que le numéro ; le PDF est verrouillé dans S3 (Object Lock, mode conformité) jusqu'à la fin de la conservation. Un nouveau template ne touche que les brouillons et les documents à venir.

**Ce qu'on sacrifie** : du stockage pendant toute la conservation ; aucune retouche d'un document émis (on corrige par un avoir) ; une durée de conservation mal réglée ne se rattrape pas.

### Décision 3 : des templates en React, et un view-model pour les valeurs

Des templates en HTML, relus entre développeurs, sans code spaghetti. Options considérées :

- **Des chaînes à la main** : aucune dépendance, mais l'échappement est manuel, donc des failles.
- **Handlebars** : du HTML à trous, sans logique ; mais aucun champ vérifié avant l'exécution.
- **Retenue : des composants React (TSX)**, versionnés dans git et relus en PR. Un champ renommé casse la compilation, pas un PDF ; React échappe le texte ; c'est la stack de l'équipe, et le front réutilise le composant pour l'aperçu. Un view-model testé prépare les valeurs, le template écrit le HTML, Chromium pagine selon le CSS d'impression.

**Ce qu'on sacrifie** : rien n'interdit de calculer dans un composant (la revue y veille) ; modifier un template demande un déploiement ; React entre dans le back.
