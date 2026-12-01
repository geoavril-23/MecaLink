# Panneau administrateur MecaLink : plan à valider

Date : 30 novembre 2026. Statut : **panneau administrateur réalisé** (étapes 1, 3, 4 et pages de gestion de l’étape 2) ; restent le changement de mot de passe (7.4) et le mot de passe oublié par e-mail (7.5).

Ajouts confirmés le 30 novembre : messages de contact, reversement, mode débogage, 10 lignes par page, changement de mot de passe par le mécanicien, mot de passe oublié par e-mail.

## 1. Pourquoi

Finaliser la plateforme avant sa mise en ligne : pouvoir gérer les utilisateurs, créer les mécaniciens et voir tout ce qui se passe, sans toucher à la base de données à la main.

## 2. Objectifs

- Un espace `/app/admin` réservé aux administrateurs, dans le même site.
- Créer et gérer les mécaniciens, désactiver ou réactiver les comptes.
- Permettre au mécanicien de changer ensuite lui-même son mot de passe.
- Faire fonctionner le formulaire de contact.
- Permettre à chacun de retrouver seul un mot de passe oublié, par e-mail.
- Suivre les pannes, les paiements et les avis.
- En français, utilisable sur téléphone, tablette et ordinateur.

## 3. Ce que cette version ne fait pas

- Envoyer automatiquement les 90 % aux mécaniciens (API de décaissement PayGate).
- Rembourser un paiement.
- Supprimer définitivement un compte, une panne ou un paiement.
- Avoir plusieurs niveaux d'administrateurs.
- Afficher des graphiques.
- Réinitialiser un mot de passe par SMS (prévu plus tard, quand les revenus couvriront le coût).

## 4. Ce qui serait un échec

- Une personne non administratrice lit ou modifie des données d'administration.
- Une action d'administration efface de l'historique.
- Un montant peut être modifié, ou un paiement déclaré payé à la main.
- Des chiffres affichés ne viennent pas de la base.

## 5. Contraintes

- Technologies actuelles : Django REST et PostgreSQL, React avec Tailwind, icônes `react-icons`, cadres arrondis.
- La base contient de vraies données : sauvegarde avant toute modification, ajouts seulement.
- Le dépôt GitHub est public : aucun secret dans le code.

## 6. Approches étudiées

| Approche | Avantage | Inconvénient | Choix |
|---|---|---|---|
| Panneau dans le site | Même design, français, mobile, pages sur mesure | Plus long | **Retenue** |
| Administration Django | Très rapide | Apparence différente, peu personnalisable, non accessible par le tunnel actuel | Écartée |

## 7. Conception

### 7.1 Sécurité, à faire en premier

- L'inscription publique crée **toujours un usager** ; le rôle envoyé est ignoré. Les mécaniciens sont créés uniquement par l'administrateur.
- Un mécanicien voit les pannes en attente et les siennes. Il ne peut plus modifier ni supprimer directement une panne : seules les actions prévues restent (accepter, démarrer, terminer, annuler la sienne).
- Même règle pour les interventions : chacun les siennes, sans modification ni suppression directe.
- Le mode débogage du backend se règle dans `.env` et reste désactivé quand le site est public.

### 7.2 Compte administrateur

- Un administrateur est un compte actif marqué « équipe » (`is_staff`), avec le rôle `ADMINISTRATEUR`.
- Le premier est créé sur votre PC par une commande qui demande téléphone, e-mail et mot de passe. Vous tapez le mot de passe vous-même.
- Il se connecte par la page habituelle et arrive sur `/app/admin`. Le serveur vérifie ses droits à chaque demande.
- Il ne peut pas désactiver son propre compte.

### 7.3 Pages

Les listes ont une recherche, un filtre quand il est utile, et **10 lignes par page**. Sur téléphone, chaque ligne devient une carte.

| Page | Contenu | Actions |
|---|---|---|
| Vue d'ensemble | Comptes par rôle, mécaniciens disponibles, pannes par état, montant encaissé, commission de 10 %, montant à reverser, 5 dernières pannes | Aucune |
| Utilisateurs | Nom, e-mail, téléphone, rôle, état, date d'inscription | Désactiver, réactiver |
| Mécaniciens | Coordonnées, spécialité, garage, note, missions, position partagée ou non | Créer, modifier, désactiver, réactiver, définir un nouveau mot de passe |
| Pannes | Client, mécanicien, immatriculation, description, état, date | Voir le détail, annuler une panne non terminée |
| Paiements | Montant, commission, part du mécanicien, réseau, état, référence | Vérifier auprès de PayGate ; marquer la part comme reversée, avec une référence |
| Avis | Note, commentaire, client, mécanicien, date | Aucune |
| Messages | Messages du formulaire de contact | Marquer comme lu |

**Création d'un mécanicien :** prénom, nom, téléphone (unique), e-mail (unique), mot de passe d'au moins 8 caractères, spécialité (obligatoire), garage (facultatif). Il apparaît aussitôt dans la page « Mécaniciens » des usagers, et partage sa position à sa première connexion.

**Messages :** aujourd'hui le formulaire de contact n'envoie rien. Il enregistrerait le message dans la base, avec une limite d'envois pour éviter les abus.

### 7.4 Changement de mot de passe par le mécanicien

- Dans **Mon Profil**, le mécanicien saisit son mot de passe actuel, puis le nouveau deux fois.
- Le nouveau mot de passe a au moins 8 caractères. Un mot de passe actuel faux est refusé.
- L'ancien mot de passe ne fonctionne plus ensuite.
- Le même formulaire est offert aux usagers qui ont un mot de passe. Les comptes créés avec Google n'en ont pas et ne le voient pas.

### 7.5 Mot de passe oublié, par e-mail

- Le lien « Mot de passe oublié ? » de la page de connexion mène à une page qui demande l'adresse e-mail.
- Un code à 6 chiffres est envoyé à cette adresse. La personne saisit le code et son nouveau mot de passe.
- Le code expire après 15 minutes, ne sert qu'une fois et est annulé après 5 essais faux.
- La page répond la même chose que le compte existe ou non, et limite le nombre de demandes.
- Concerne les mécaniciens et les usagers. L'administrateur peut toujours définir un nouveau mot de passe (secours si l'e-mail est inaccessible).
- Nécessite un compte d'envoi d'e-mails. Ses identifiants sont saisis par le propriétaire dans `.env`, jamais dans le code.
- Chaque mécanicien doit donc avoir une adresse e-mail réelle.

## 8. Ordre de construction

1. Sécurité et compte administrateur.
2. Mécaniciens et utilisateurs, changement de mot de passe, mot de passe oublié par e-mail.
3. Vue d'ensemble, pannes, paiements et avis.
4. Messages de contact.

Chaque étape est testée avant la suivante.

## 9. C'est réussi si

- Un usager ou un mécanicien qui tente d'accéder à l'administration est refusé par le serveur.
- Une inscription publique demandant un autre rôle crée un usager.
- Un mécanicien créé depuis le panneau peut se connecter et apparaît chez les usagers.
- Ce mécanicien peut changer son mot de passe et se reconnecter avec le nouveau.
- Une personne qui a oublié son mot de passe en choisit un nouveau avec le code reçu ; un code expiré ou déjà utilisé est refusé.
- Un compte désactivé ne peut plus se connecter et disparaît de la liste des mécaniciens.
- Les totaux correspondent aux paiements de la base.
- Aucune page ne déborde sur un écran de 320 px.

## 10. Laissé à la réalisation

- Noms des adresses d'administration et découpage des fichiers.
- Détail visuel des tableaux, formulaires et confirmations, dans le style actuel.
- Prise en compte de l'ancien rôle `MECHANIC` encore présent sur un compte désactivé.
- Adaptation des anciens tests qui supposent qu'un mécanicien peut s'inscrire seul.
