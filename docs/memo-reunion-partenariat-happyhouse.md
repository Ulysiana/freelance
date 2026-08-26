# Mémo réunion — Partenariat Happy House & besoin BDD

**Date :** 15 juin 2026
**Pour :** Corinne — Creahub Solutions
**Interlocuteur :** Patrice — Happy House

---

## 0. Les deux sujets du jour

1. **Partenariat** : Patrice apporte des clients (création de sites), prend une marge ; ces clients deviennent aussi clients Creahub.
2. **Besoin BDD** : Patrice / Happy House a un besoin propre en gestion de bases de données → à traiter **séparément** (client direct, tarif plein).

---

## 1. Partenariat — le principe de tarification

**Règle d'or : un seul prix net, jamais de double décote.**
On ne cumule pas « remise au client » **+** « commission au partenaire » : les deux sortiraient de ta poche.

- Creahub fixe **un prix net partenaire = tarif public − 20 %**.
- Patrice vend au client au prix qu'il veut **au-dessus** de ce net → c'est sa marge.
- S'il veut faire payer son client moins cher, ça se prend sur **sa marge**, pas sur ton net.

**Exemple (site public 1 500 €) :**
- Ton net garanti : **1 200 €**
- Patrice vend 1 350 € → sa marge 150 €, son client économise 150 €

---

## 2. Partenariat — points à verrouiller

- **Périmètre de la marge** : sur les **projets que Patrice apporte** (premier site + nouveaux projets qu'il génère).
  ❌ **Pas** de commission « à vie » sur tout ce que le client paiera ensuite.
- **Après livraison** : maintenance, évolutions, nouveaux projets directs = **tarif plein 75 €/h, sans commission**. Le client est devenu le tien.
- **Relation client** : c'est Creahub qui porte le suivi technique après livraison.
- **Paliers d'entrée** : appliquer la remise de préférence aux projets **> 2 500 €** (l'entrée à 1 500 € est déjà serrée).
- **Confidentialité** : le taux partenaire **ne figure pas** sur le site, il se négocie au cas par cas.

---

## 3. Partenariat — modèle de facturation recommandé : marque blanche

- **Patrice facture son client**, et te règle **ton net partenaire**.
- Avantages : revenu **garanti et prévisible** pour toi, pas de double décote, Patrice gère lui-même sa marge.

---

## 4. Partenariat — questions à poser à Patrice

- Quel **volume** envisagé (nombre de projets / an) ?
- Qui **facture le client final** — Patrice (marque blanche, recommandé) ou Creahub ?
- Quels **types de projets** (vitrine, réservation, sur-mesure) ?
- **Engagement / exclusivité** attendus de part et d'autre ?
- Qui gère le **premier contact** et le recueil du besoin ?

---

## 5. Besoin BDD de Patrice (engagement distinct)

⚠️ **Ce n'est pas un client apporté → pas de remise partenaire.** C'est le besoin propre de Patrice = **client direct, tarif plein.**

**Questions de cadrage :**
- Quelle base (PostgreSQL, MySQL, autre) et quel hébergement ?
- Le besoin : **migration · optimisation/perf · modélisation · requêtes-reporting · nettoyage · maintenance** ?
- **Volume / taille** des données ? Criticité (base de production ?) ?
- Existant : douleurs actuelles, niveau d'urgence ?

**Proposition d'entrée :**
- Démarrer par un **forfait Audit BDD (à partir de 490 €)** : état des lieux + recommandations priorisées + chiffrage.
- Puis **régie 75 €/h** pour les travaux, ou forfait selon le périmètre une fois l'audit fait.

---

## 6. Tarifs de référence (à avoir en tête)

| Prestation | Tarif |
|---|---|
| Site simple | à partir de 1 500 € |
| Audit (site ou BDD) | à partir de 490 € |
| Migration | à partir de 790 € |
| Régie horaire | 75 €/h HT |
| **Net partenaire** | **tarif public − 20 %** (négocié, hors site) |

---

## 7. Ce qu'il faut obtenir en sortie de réunion

- [ ] Accord de principe sur le **net partenaire (−20 %)** et le périmètre de la marge (par projet, pas à vie).
- [ ] Qui facture le client final (viser marque blanche).
- [ ] Estimation du **volume** côté Patrice.
- [ ] Pour la **BDD** : type de base + nature du besoin → caler un **audit à 490 €** comme première étape.
