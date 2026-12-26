# Postman

| Fichier | Pour quoi |
|---|---|
| `SmartParking-demo.postman_collection.json` | **La démo** : scanner une carte, avoir le code, le taper sur le téléphone. Variable `simKey` à remplir. |
| `SmartParking-demo.local.postman_collection.json` | La même, clé déjà remplie. **Ignoré par git, ne pas partager.** |
| `SmartParking-live.postman_collection.json` | **À partager.** L'API en ligne (https://smartparking.reinersbot.space). Aucun secret dedans. |
| `SmartParking.postman_collection.json` | Tout : A. microservices via la gateway (local, port 3000) + B. ancien serveur (local, port 3100). |
| `SmartParking.local.postman_environment.json` | Mots de passe et clés locaux, lus dans `backend/.env`. **Ignoré par git, ne pas partager.** |

Dans Postman : **Import**, choisir le fichier, puis clic droit sur la collection > **Run collection**. Les requêtes
s'enchaînent dans l'ordre : chacune enregistre l'id, le jeton ou le code utilisé par les suivantes.

## Démo : Postman + téléphone + dashboard

1. PC : ouvrir https://smartparking.reinersbot.space/home. Téléphone : https://smartparking.reinersbot.space/app
2. Postman : importer `SmartParking-demo.local.postman_collection.json`, ouvrir le dossier **A** et envoyer les requêtes
   **une par une** (pas « Run collection » : la sortie partirait avant que le code soit tapé).
3. `0. Remettre à zéro`, puis `1. SCANNER LA CARTE` : la réponse contient `code` (6 chiffres, valable 2 min).
4. Téléphone : « J'ai mon code », taper le code, choisir une durée.
5. Dashboard : la carte `04:5A:C3:7E` est la dernière carte scannée ; la modifier dans **Cards & Clients** (connexion admin).
6. `2`, `3`, `4`, `5` : voiture garée, pluie, etc. Puis « Quitter le parking » sur le téléphone, ou `6. SCANNER ENCORE`.

Le temps est accéléré (1 minute réelle = 1 heure facturée). Le simulateur s'arrête seul après 1 h, ou dès que la vraie
borne ESP32 est en ligne. Recréer les fichiers : `node postman/make-demo.js` (avec `SIM_KEY` pour la version locale).

## API en ligne

- Par défaut `readOnly = true` : seules les lectures publiques partent (11 requêtes) et rien n'est modifié.
  Les autres ne sont pas envoyées au serveur : Postman affiche « Could not send request » avec l'adresse
  `bloque-readonly-true-mettre-readonly-false-dans-les-variables.invalid` (c'est voulu).
- Test complet : dans les variables de la collection, mettre `readOnly` à `false` et `legacyPassword` au mot de passe admin.
  Cela crée une carte de test, fait une entrée et une sortie (la vraie barrière s'ouvre si la borne est en ligne),
  puis bloque la carte.

## Local (gateway + microservices)

```powershell
cd backend
docker compose up -d
```

Choisir l'environnement **Smart Parking (local)**, puis Run collection et le dossier **A. Microservices**.
Le dossier B a besoin de l'ancien serveur sur le port 3100 (`$env:PORT=3100; node server.js` dans `backend/`) et de son
mot de passe admin dans `legacyPassword`.

En ligne de commande : `npx newman run SmartParking.postman_collection.json -e SmartParking.local.postman_environment.json`
